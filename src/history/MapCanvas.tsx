/**
 * 世界地圖。歷史圖層畫疆界與事件，其他知識圖層用 fills 為現代國家上色；兩者共用視野。
 * 底圖、疆界與標籤畫在 canvas；事件標記是真正的按鈕，因此可用鍵盤與螢幕閱讀器操作。
 * 幾何只投影一次並存成 Path2D，縮放與平移只改變繪圖矩陣。
 */
import { select } from 'd3-selection'
import { zoom as d3zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior, type ZoomTransform } from 'd3-zoom'
import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { formatYear } from '@/core/history'
import { tr } from '@/core/i18n'
import { boundariesAt, visibleBoundaries, type Boundary } from './boundaries'
import type { HistoryEntity } from './engine'
import { isConflict } from '@/core/history'
import { countryAt, project, unproject, WORLD_BBOX, WORLD_H, WORLD_W, type BaseMap, type Bbox, type Country } from './geo'
import { cluster, type MapItem, type Marker } from './markers'
import { routeLayer, routeNear, routeShape } from './routes'
import { polityColor, PALETTES, type Layer, type MapStyle } from './style'

export interface Pick { lonlat: [number, number]; country?: Country; boundaries: Boundary[]; route?: HistoryEntity }
/**
 * fit 與 world 設定「目標」：地圖尺寸還沒量好時會等到可以移動才執行；移動後面板才打開、遮住目標時，會重新對準。
 * 使用者自己拖曳、縮放或點擊地圖後，目標就失效。因此呼叫端不需要等待或計時。
 */
export interface MapHandle { fit(b: Bbox, opts?: { maxZoom?: number }): void; zoomBy(f: number): void; world(): void }
/** 為一個現代國家上色；faded 用於沒有查證紀錄的年份，dot 讓面積太小的國家仍看得見、點得到 */
export interface CountryFill { color: string; faded?: boolean; dot?: boolean }
export interface Outline { boundary: Boundary; dash: 'start' | 'end' }

/** 只有歷史圖層需要的內容；其他知識圖層省略 */
export interface HistoryScene {
  year: number
  boundaries: Boundary[]
  civilizations: HistoryEntity[]
  routes: HistoryEntity[]
  /** 強調的疆界名稱 */
  highlight: ReadonlySet<string>
  outlines: Outline[]
}
export interface MapCanvasProps<T extends MapItem = HistoryEntity> {
  ref?: Ref<MapHandle>
  base: BaseMap
  style?: MapStyle
  layers: ReadonlySet<Layer>
  history?: HistoryScene
  markers?: T[]
  /** 外框要強調的國家代碼 */
  countries: ReadonlySet<string>
  selectedId?: string
  /** 右側（或下方）面板遮住的像素，定位時避開；由 MapFrame 提供 */
  inset: { right: number; bottom: number }
  onPick(p: Pick): void
  onEntity?(id: string): void
  /** 同一地點有多筆資料，再放大也分不開 */
  onMany?(items: T[]): void
  /** 主題地圖：國家代碼 → 顏色；沒有列出的國家畫成 unknown 的灰色 */
  fills?: ReadonlyMap<string, CountryFill>
  /** 滑鼠停留時的說明；省略時顯示疆界與現代國名 */
  describe?(p: Pick): string
  label: string
}
interface Hover { boundary?: Boundary; country?: Country; route?: HistoryEntity }
const NO_MARKERS: never[] = []
const NO_HISTORY: HistoryScene = { year: 0, boundaries: [], civilizations: [], routes: [], highlight: new Set(), outlines: [] }
const nothing = () => undefined
export const UNKNOWN_COLOR = '#c6c8c2'
/** 圖層與頁面之間共用的視野：世界座標中心與縮放倍率 */
let lastView: { x: number; y: number; k: number } | null = null

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export function MapCanvas<T extends MapItem = HistoryEntity>(props: MapCanvasProps<T>) {
  const { ref, base, layers, markers = NO_MARKERS as T[], selectedId, onPick, onEntity = nothing, onMany = nothing } = props
  const { boundaries } = props.history ?? NO_HISTORY
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pins = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const t = useRef<ZoomTransform>(zoomIdentity)
  const size = useRef({ w: 0, h: 0 })
  const behavior = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null)
  const frame = useRef(0)
  const flight = useRef(0)
  const hover = useRef<Hover>({})
  const scene = useRef(props)
  const goal = useRef<(() => void) | null>(null)
  /** 縮放停下後的視野，標記聚合與可視範圍裁切由此計算 */
  const [view, setView] = useState({ k: 1, x: 0, y: 0, w: 0, h: 0 })

  const minK = () => Math.min(size.current.w / WORLD_W, size.current.h / WORLD_H) || 1
  const detailed = (k: number) => k > 3.2

  const draw = useCallback(() => {
    frame.current = 0
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    paint(ctx, scene.current, t.current, size.current, hover.current, detailed(t.current.k))
  }, [])
  const redraw = useCallback(() => { frame.current ||= requestAnimationFrame(draw) }, [draw])

  // 每次 render 都把最新資料交給繪圖函式；真正重畫只在下一個 frame 發生一次
  useEffect(() => {
    const before = scene.current.inset
    scene.current = props
    if (size.current.w && (props.inset.right > before.right || props.inset.bottom > before.bottom)) goal.current?.()
    redraw()
  })

  useEffect(() => {
    const el = box.current!
    const sel = select(el)
    let settle = 0
    const z = d3zoom<HTMLDivElement, unknown>()
      .filter((e: Event) => !(e.target as Element).closest?.('[data-map-ui]') && !((e as MouseEvent).ctrlKey && e.type !== 'wheel') && !(e as MouseEvent).button)
      .clickDistance(6)
      .on('start', (e: D3ZoomEvent<HTMLDivElement, unknown>) => { if (e.sourceEvent) { goal.current = null; cancelAnimationFrame(flight.current) } })
      .on('zoom', (e: D3ZoomEvent<HTMLDivElement, unknown>) => {
        t.current = e.transform
        const { w, h } = size.current
        if (w) lastView = { x: e.transform.invertX(w / 2), y: e.transform.invertY(h / 2), k: e.transform.k }
        const p = pins.current
        if (p) {
          p.style.transform = `translate(${e.transform.x}px, ${e.transform.y}px)`
          p.style.setProperty('--k', String(e.transform.k))
        }
        redraw()
        clearTimeout(settle)
        settle = window.setTimeout(() => setView({ ...pickView(e.transform), w: size.current.w, h: size.current.h }), 90)
      })
    behavior.current = z
    sel.call(z).on('dblclick.zoom', null)
    const ro = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      if (!w || !h) return
      const first = !size.current.w
      const old = size.current
      size.current = { w, h }
      const dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.current!.width = Math.round(w * dpr)
      canvas.current!.height = Math.round(h * dpr)
      z.extent([[0, 0], [w, h]]).scaleExtent([minK(), 90]).translateExtent([[0, 0], [WORLD_W, WORLD_H]])
      if (first) {
        const cover = Math.max(w / WORLD_W, h / WORLD_H)
        // 切換圖層時保留位置與縮放；否則以歐亞非為中心，手機畫面較窄時裁掉兩側海洋
        const at = project(w < 700 ? 60 : 30, 25)
        const { x: cx, y: cy, k } = lastView ?? { x: at[0], y: at[1], k: cover }
        z.transform(sel, zoomIdentity.translate(w / 2 - cx * k, h / 2 - cy * k).scale(k))
        goal.current?.()
      } else z.translateBy(sel, (w - old.w) / 2 / t.current.k, (h - old.h) / 2 / t.current.k)
      redraw()
    })
    ro.observe(el)
    // 標題字型分段下載，下載完成後寬度會改變
    let fonts = 0
    const remeasure = () => { clearTimeout(fonts); fonts = window.setTimeout(() => { widths.clear(); redraw() }, 300) }
    document.fonts.addEventListener('loadingdone', remeasure)
    return () => {
      ro.disconnect()
      document.fonts.removeEventListener('loadingdone', remeasure)
      sel.on('.zoom', null)
      clearTimeout(settle)
      clearTimeout(fonts)
      cancelAnimationFrame(frame.current)
      cancelAnimationFrame(flight.current)
      frame.current = 0
      size.current = { w: 0, h: 0 }
    }
  }, [redraw])

  const flyTo = useCallback((k1: number, wx: number, wy: number, ms = 650) => {
    const el = box.current, z = behavior.current
    if (!el || !z || !size.current.w) return
    const sel = select(el)
    const { w, h } = size.current
    const inset = scene.current.inset
    const cx = (w - inset.right) / 2, cy = (h - inset.bottom) / 2
    k1 = clamp(k1, minK(), 90)
    const from = t.current
    const x0 = from.invertX(cx), y0 = from.invertY(cy), k0 = from.k
    cancelAnimationFrame(flight.current)
    const at = (u: number) => {
      const k = k0 * (k1 / k0) ** u
      // 放大時先移動再靠近，縮小時相反，路徑才不會離開目標
      const s = k0 === k1 ? u : (1 / k0 - 1 / k) / (1 / k0 - 1 / k1)
      const x = x0 + (wx - x0) * s, y = y0 + (wy - y0) * s
      z.transform(sel, zoomIdentity.translate(cx - x * k, cy - y * k).scale(k))
    }
    if (reduced()) return at(1)
    const began = performance.now()
    const tick = (now: number) => {
      const u = clamp((now - began) / ms, 0, 1)
      at(u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2)
      if (u < 1) flight.current = requestAnimationFrame(tick)
    }
    flight.current = requestAnimationFrame(tick)
  }, [])

  const aim = useCallback((run: () => void) => {
    goal.current = run
    if (size.current.w) run()
  }, [])
  /** 使用者自己移動地圖 */
  const nudge = useCallback((...to: Parameters<typeof flyTo>) => {
    goal.current = null
    flyTo(...to)
  }, [flyTo])

  useImperativeHandle(ref, () => ({
    fit: (b, { maxZoom = 14 } = {}) => aim(() => {
      const [x0, y1] = project(b[0], b[1]), [x1, y0] = project(b[2], b[3])
      const { w, h } = size.current
      const inset = scene.current.inset
      const k = Math.min((w - inset.right) / Math.max(1, (x1 - x0) * 1.15), (h - inset.bottom) / Math.max(1, (y1 - y0) * 1.15))
      flyTo(Math.min(k, maxZoom), (x0 + x1) / 2, (y0 + y1) / 2)
    }),
    zoomBy(f) {
      const { w, h } = size.current
      nudge(t.current.k * f, t.current.invertX((w - scene.current.inset.right) / 2), t.current.invertY((h - scene.current.inset.bottom) / 2), 220)
    },
    world: () => aim(() => {
      const [x0, y1] = project(WORLD_BBOX[0], WORLD_BBOX[1]), [x1, y0] = project(WORLD_BBOX[2], WORLD_BBOX[3])
      flyTo(minK(), (x0 + x1) / 2, (y0 + y1) / 2)
    }),
  }), [aim, flyTo, nudge])

  const pickAt = (clientX: number, clientY: number): Pick => {
    const r = box.current!.getBoundingClientRect()
    const x = t.current.invertX(clientX - r.left), y = t.current.invertY(clientY - r.top)
    const rows = layers.has('polities') ? boundariesAt(visibleBoundaries(boundaries, detailed(t.current.k)), x, y) : []
    const { fills } = scene.current
    const near = fills && base.countries.find((c) => fills.get(c.id)?.dot && isDot(c, t.current.k) && Math.hypot(c.at[0] - x, c.at[1] - y) * t.current.k < 9)
    const route = routeNear((props.history ?? NO_HISTORY).routes.filter((e) => routeShown(e, layers, selectedId)), x, y, 7 / t.current.k)
    return { lonlat: unproject(x, y), country: near || countryAt(base, x, y), boundaries: rows, route }
  }

  const onMove = (e: React.PointerEvent) => {
    const el = tip.current!
    if (e.pointerType === 'touch' || e.buttons || (e.target as Element).closest('[data-map-ui], button')) {
      el.hidden = true
      return
    }
    const p = pickAt(e.clientX, e.clientY)
    const b = p.boundaries[0]
    if (hover.current.boundary?.id !== b?.id || hover.current.country?.id !== p.country?.id || hover.current.route?.id !== p.route?.id) {
      hover.current = { boundary: b, country: p.country, route: p.route }
      redraw()
    }
    const text = props.describe ? props.describe(p) : p.route ? p.route.title : [b?.title, p.country && tr(`今 ${p.country.name}`, `today ${p.country.name}`)].filter(Boolean).join(' · ')
    el.hidden = !text
    el.textContent = text
    const r = box.current!.getBoundingClientRect()
    el.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - 220)}px, ${e.clientY - r.top + 16}px)`
  }
  const onLeave = () => {
    hover.current = {}
    tip.current!.hidden = true
    redraw()
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== box.current) return
    const { w, h } = size.current
    const move = (dx: number, dy: number) => nudge(t.current.k, t.current.invertX((w - props.inset.right) / 2 + dx), t.current.invertY((h - props.inset.bottom) / 2 + dy), 180)
    const run = { ArrowLeft: () => move(-120, 0), ArrowRight: () => move(120, 0), ArrowUp: () => move(0, -120), ArrowDown: () => move(0, 120), '+': () => zoomKey(1.5), '=': () => zoomKey(1.5), '-': () => zoomKey(1 / 1.5) }[e.key]
    if (!run) return
    e.preventDefault()
    run()
  }
  const zoomKey = (f: number) => nudge(t.current.k * f, t.current.invertX((size.current.w - props.inset.right) / 2), t.current.invertY((size.current.h - props.inset.bottom) / 2), 200)

  const clusters = useMemo(() => cluster(markers, view, selectedId), [markers, view, selectedId])
  const openCluster = useCallback((c: Marker<any>) => {
    const [x, y] = [c.x, c.y]
    nudge(t.current.k * 2.4, x, y)
  }, [nudge])

  return (
    <div
      ref={box}
      tabIndex={0}
      role="application"
      aria-label={props.label}
      className="absolute inset-0 cursor-grab touch-none overflow-hidden outline-offset-[-3px] active:cursor-grabbing"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onKeyDown={onKey}
      onClick={(e) => !(e.target as Element).closest('button') && onPick(pickAt(e.clientX, e.clientY))}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <Pins ref={pins} clusters={clusters} selectedId={selectedId} onEntity={onEntity} onCluster={openCluster} onMany={onMany} />
      <div ref={tip} hidden className="pointer-events-none absolute left-0 top-0 z-10 max-w-[13rem] rounded-md bg-ink px-2 py-1 text-xs text-paper" />
    </div>
  )
}
/** 畫面上不到 7 像素寬的國家改畫圓點 */
const isDot = (c: Country, k: number) => Math.max(c.shape.box[2] - c.shape.box[0], c.shape.box[3] - c.shape.box[1]) * k < 7
const pickView = (z: ZoomTransform) => ({ k: z.k, x: z.x, y: z.y })

/** 標記圖層：容器跟著地圖平移，個別標記的位置由 CSS 變數 --k 換算 */
const Pins = memo(function Pins({ ref, clusters, selectedId, onEntity, onCluster, onMany }: { ref: Ref<HTMLDivElement>; clusters: Marker[]; selectedId?: string; onEntity(id: string): void; onCluster(c: Marker): void; onMany(items: any[]): void }) {
  return (
    <div ref={ref} className="absolute left-0 top-0 size-0">
      {clusters.map((c) => {
        const e = c.items[0]
        const many = c.items.length > 1
        const place = e.type === 'historical-place'
        const selected = c.items.some((x) => x.id === selectedId)
        const tone = e.pin ? 'landmark' : e.type === 'historical-event' && isConflict(e.kind) ? 'conflict' : place ? 'place' : 'event'
        const note = e.pin?.note ?? (e.startYear === undefined ? '' : formatYear(e.startYear))
        return (
          <button
            key={c.key}
            type="button"
            className={`map-pin map-pin-${tone}`}
            data-many={many || undefined}
            data-glyph={(!many && !!e.pin?.glyph) || undefined}
            data-selected={selected || undefined}
            style={{ transform: `translate(calc(var(--k) * ${c.x}px), calc(var(--k) * ${c.y}px)) translate(-50%, -50%)`, ...(e.pin && !many ? { '--tone': e.pin.color } : {}) } as React.CSSProperties}
            aria-label={many ? tr(`${c.items.length} 個項目：${c.items.slice(0, 3).map((x) => x.title).join('、')}`, `${c.items.length} items: ${c.items.slice(0, 3).map((x) => x.title).join(', ')}`) : `${e.title}, ${note}`}
            title={many ? c.items.slice(0, 8).map((x) => x.title).join('\n') : `${e.title}（${note}）`}
            onClick={() => (!many ? onEntity(e.id) : c.spread ? onCluster(c) : onMany(c.items))}
          >
            {!many && e.pin?.glyph ? <svg aria-hidden viewBox="0 0 24 24"><path d={e.pin.glyph} /></svg> : <span aria-hidden>{many ? c.items.length : ''}</span>}
            {!many && c.label && <span className="map-pin-label" aria-hidden>{e.title}</span>}
          </button>
        )
      })}
    </div>
  )
})

/* ---------- 繪圖 ---------- */
const routeShown = (e: HistoryEntity, layers: ReadonlySet<Layer>, selectedId?: string) => !!e.meta.path && (layers.has(routeLayer(e)) || e.id === selectedId)
const routePaths = new WeakMap<object, Path2D>()
function routePath(e: HistoryEntity): Path2D {
  let path = routePaths.get(e.meta)
  if (!path) {
    routePaths.set(e.meta, (path = new Path2D()))
    for (const line of routeShape(e.meta).lines) line.forEach(([x, y], i) => (i ? path!.lineTo(x, y) : path!.moveTo(x, y)))
  }
  return path
}
type Rect = [number, number, number, number]

/** 量測文字是重畫地圖最慢的一步，寬度又和字級成正比：每段文字只以固定字級量一次，再依字級換算 */
const widths = new Map<string, number>()
const MEASURE = 100
/** 文字寬度的下限（以字級為單位）；面積太小、一定放不下的標籤不必量測 */
const atLeast = (label: string) => { let n = 0; for (const c of label) n += c >= '\u2e80' ? 0.9 : 0.2; return n }
function textWidth(ctx: CanvasRenderingContext2D, label: string, font: string): number {
  const size = parseFloat(font.match(/([\d.]+)px/)![1])
  // 字級依縮放變動，不能當成鍵的一部分
  const face = font.replace(/[\d.]+px/, `${MEASURE}px`), key = `${face}|${label}`
  let w = widths.get(key)
  if (w === undefined) {
    ctx.font = face
    widths.set(key, (w = ctx.measureText(label).width))
  }
  return (w * size) / MEASURE
}
function paint(ctx: CanvasRenderingContext2D, { style = 'modern', history = NO_HISTORY, ...rest }: Omit<MapCanvasProps<any>, 'ref'>, t: ZoomTransform, { w, h }: { w: number; h: number }, hover: Hover, detailed: boolean) {
  const dpr = ctx.canvas.width / w || 1
  const s = { ...rest, ...history }
  const p = PALETTES[style]
  const { base, layers } = s
  const k = t.k
  const px = 1 / k
  const world = () => ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * t.x, dpr * t.y)
  const screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const stroke = (path: Path2D, color: string, width: number, dash: number[] = []) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width * px
    ctx.setLineDash(dash.map((d) => d * px))
    ctx.stroke(path)
  }
  const [vx0, vy0] = t.invert([0, 0]), [vx1, vy1] = t.invert([w, h])
  const seen = (b: Bbox) => b[0] < vx1 && b[2] > vx0 && b[1] < vy1 && b[3] > vy0

  ctx.globalAlpha = 1
  screen()
  ctx.fillStyle = p.sea
  ctx.fillRect(0, 0, w, h)
  world()
  ctx.lineJoin = 'round'
  stroke(base.coast, p.coastGlow, 7)
  ctx.fillStyle = p.land
  ctx.fill(base.land)

  if (s.fills) for (const c of base.countries) {
    if (!seen(c.shape.box)) continue
    const f = s.fills.get(c.id)
    ctx.globalAlpha = f?.faded ? 0.38 : 1
    ctx.fillStyle = f?.color ?? UNKNOWN_COLOR
    ctx.fill(c.shape.path, 'evenodd')
  }
  ctx.globalAlpha = 1
  const rows = layers.has('polities') ? visibleBoundaries(s.boundaries, detailed).filter((b) => seen(b.shape.box)) : []
  const strong = (b: Boundary) => s.highlight.has(b.key) || b.parents.some((x) => s.highlight.has(x))
  for (const b of [...rows].sort((a, c) => c.shape.area - a.shape.area)) {
    ctx.globalAlpha = s.highlight.size && !strong(b) ? p.fill * 0.42 : p.fill
    ctx.fillStyle = polityColor(p, b.key)
    ctx.fill(b.shape.path, 'evenodd')
  }
  ctx.globalAlpha = 1
  if (layers.has('terrain') && base.relief) {
    ctx.save()
    ctx.clip(base.land)
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = p.relief
    ctx.drawImage(base.relief, 0, 0, WORLD_W, WORLD_H)
    ctx.restore()
    if (k > 2) stroke(base.rivers, p.river, Math.min(1.6, 0.5 + k / 14))
  }
  ctx.fillStyle = p.lake
  ctx.fill(base.lakes)
  for (const b of rows) stroke(b.shape.path, strong(b) ? p.accent : p.border, strong(b) ? 1.8 : 0.9, b.book ? [5, 3] : [])
  if (s.fills) stroke(base.borders, '#ffffff', 0.8)
  else if (layers.has('modern')) stroke(base.borders, p.label, 0.7, [2, 3])
  stroke(base.coast, p.coast, 0.8)
  for (const c of base.countries) if (s.countries.has(c.id) && seen(c.shape.box)) stroke(c.shape.path, p.accent, 1.4, [6, 3])
  for (const o of s.outlines) stroke(o.boundary.shape.path, p.accent, 2, o.dash === 'start' ? [7, 5] : [1.5, 4])
  if (s.fills) for (const c of base.countries) {
    const f = s.fills.get(c.id)
    if (!f?.dot || !isDot(c, k)) continue
    const dot = new Path2D()
    dot.arc(c.at[0], c.at[1], 4.5 * px, 0, 7)
    ctx.fillStyle = f.color
    ctx.fill(dot)
    stroke(dot, s.countries.has(c.id) ? p.accent : '#ffffff', 1.5)
  }
  const target = hover.route ? undefined : (hover.boundary ?? hover.country)
  if (target) {
    ctx.fillStyle = p.label
    ctx.globalAlpha = 0.1
    ctx.fill(target.shape.path, 'evenodd')
    ctx.globalAlpha = 1
    stroke(target.shape.path, p.label, 1.6)
  }

  const routes = s.routes.filter((e) => routeShown(e, layers, s.selectedId) && seen(routeShape(e.meta).box))
  for (const e of routes) {
    const path = routePath(e)
    const on = e.id === s.selectedId || e.id === hover.route?.id
    stroke(path, p.halo, on ? 6 : 4)
    stroke(path, on ? p.accent : p.route, on ? 2.6 : 1.7, e.meta.routeKind === 'trade' ? [] : [6, 4])
  }

  /* 標籤一律以螢幕座標繪製，重要的先畫，重疊就略過 */
  screen()
  ctx.setLineDash([])
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const taken: Rect[] = []
  /** 畫不下（超出畫面或與其他標籤重疊）時回傳 false */
  const text = (label: string, wx: number, wy: number, font: string, sizePx: number, color: string, force = false): boolean => {
    const x = t.applyX(wx), y = t.applyY(wy)
    const half = textWidth(ctx, label, font) / 2 + 3
    const r: Rect = [x - half, y - sizePx * 0.62, x + half, y + sizePx * 0.62]
    if (r[2] < 0 || r[0] > w || r[3] < 0 || r[1] > h) return false
    if (!force && taken.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false
    taken.push(r)
    ctx.font = font
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.2
    ctx.strokeStyle = p.halo
    ctx.strokeText(label, x, y)
    ctx.fillStyle = color
    ctx.fillText(label, x, y)
    return true
  }
  const display = "'LXGW WenKai TC', 'Noto Serif TC', serif"
  const sans = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif"
  for (const e of [...routes].sort((a, b) => Number(b.id === s.selectedId) - Number(a.id === s.selectedId) || a.importance - b.importance)) {
    routeShape(e.meta).anchors.some(([x, y]) => text(e.title, x, y, `600 12px ${sans}`, 13, e.id === s.selectedId ? p.accent : p.route))
  }
  for (const b of [...rows].sort((a, c) => Number(strong(c)) - Number(strong(a)) || c.shape.area - a.shape.area)) {
    const room = b.shape.label.w * k
    // 整數字級可以重用已經畫過的字形
    const fs = Math.round(clamp(Math.sqrt(b.shape.area) * k * 0.13, 11, 26))
    const font = `700 ${fs}px ${display}`
    if (!strong(b) && atLeast(b.title) * fs > room * 1.5) continue
    if (!strong(b) && textWidth(ctx, b.title, font) > room * 1.5) continue
    text(b.title, b.shape.label.x, b.shape.label.y, font, fs, p.label, strong(b))
  }
  if (layers.has('civilizations')) for (const c of s.civilizations) {
    if (!c.coords) continue
    const [x, y] = project(...c.coords)
    const sx = t.applyX(x), sy = t.applyY(y), r = clamp(12 * k, 26, 120)
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r)
    const color = polityColor(p, c.id)
    g.addColorStop(0, `${color}cc`)
    g.addColorStop(1, `${color}00`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(sx, sy, r, 0, 7)
    ctx.fill()
    text(c.title, x, y, `italic 700 14px ${display}`, 14, p.accent, true)
  }
  if (layers.has('modern')) {
    for (const c of base.countries) if (k > 1.4 * c.rank) text(c.name, ...c.at, `500 11px ${sans}`, 11, p.landLabel)
    for (const c of base.cities) {
      if (k < [2, 5, 9, 16, 24][Math.min(4, c.rank)]) continue
      const x = t.applyX(c.at[0]), y = t.applyY(c.at[1])
      if (x < 0 || x > w || y < 0 || y > h) continue
      ctx.fillStyle = p.city
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3)
      text(c.name, c.at[0], c.at[1] + 9 * px, `400 11px ${sans}`, 11, p.city)
    }
  }
  if (layers.has('terrain')) for (const l of base.labels) {
    if (k < (l.kind === 'sea' ? [0, 0, 2.5, 5, 9] : [0, 2.5, 5, 9, 14])[Math.min(4, l.rank)]) continue
    text(l.name, ...l.at, `italic 400 ${l.kind === 'sea' ? 13 : 11.5}px ${display}`, 13, l.kind === 'sea' ? p.seaLabel : p.landLabel)
  }
}
