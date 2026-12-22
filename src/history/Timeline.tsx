/** 時間軸：事件密度、分期色帶與年份游標。只計算目前可見的範圍。 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatYear, shortYear } from '@/core/history'
import { tr } from '@/core/i18n'
import { ERAS, type HistoryEntity, type HistoryIndex } from './engine'

export type Domain = [number, number]
export const THIS_YEAR = new Date().getFullYear()
export const FULL: Domain = [-30000, THIS_YEAR + 5]
/** 預設從西元前 3000 年開始，更早的史前時代縮小後才看得到 */
export const DEFAULT_DOMAIN: Domain = [-3049, THIS_YEAR + 40]
const MIN_SPAN = 8

export const clampDomain = ([a, b]: Domain): Domain => {
  const span = Math.max(MIN_SPAN, Math.min(b - a, FULL[1] - FULL[0] + 80))
  const lo = Math.max(FULL[0], Math.min(a, FULL[1] + 40 - span))
  return [lo, lo + span]
}
export const zoomDomain = ([a, b]: Domain, f: number, at: number): Domain => clampDomain([at - (at - a) * f, at + (b - at) * f])

const NICE = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000]
export function ticks([a, b]: Domain, width: number): number[] {
  const step = NICE.find((s) => (width / (b - a)) * s >= 72) ?? 10000
  const out: number[] = []
  // 刻度以傳統紀年取整：西元前 1000 年是內部的 -999
  for (let h = Math.ceil(a / step) * step - step; h <= b + step; h += step) {
    const y = h <= 0 ? h + 1 : h
    if (h === 0) {
      if (step > 1) out.push(1)
    } else if (y >= a && y <= b) out.push(y)
  }
  return [...new Set(out)]
}

interface Props {
  index: HistoryIndex
  year: number
  range: Domain | null
  domain: Domain
  regionId?: string
  step: number
  periods: HistoryEntity[]
  onYear(y: number): void
  onRange(r: Domain): void
  onDomain(d: Domain): void
}
const H = { era: 17, periods: 16, bars: 44, axis: 22 }

export function Timeline({ index, year, range, domain, regionId, step, periods, onYear, onRange, onDomain }: Props) {
  const ref = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(800)
  const [a, b] = domain
  const span = b - a
  const x = (y: number) => ((y - a) / span) * width
  const at = (px: number) => a + (px / width) * span
  const lanes = periods.length ? H.periods : 0
  const top = H.era + lanes
  const axis = top + H.bars
  const height = axis + H.axis

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, e.contentRect.width)))
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])

  const latest = useRef({ domain, onDomain, width })
  useEffect(() => { latest.current = { domain, onDomain, width } })
  useEffect(() => {
    const el = ref.current!
    // React 的 onWheel 是 passive，無法阻止頁面捲動
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { domain: d, onDomain: set, width: w } = latest.current
      const s = d[1] - d[0]
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) return set(clampDomain([d[0] + ((e.deltaX || e.deltaY) / w) * s, d[1] + ((e.deltaX || e.deltaY) / w) * s]))
      const px = e.clientX - el.getBoundingClientRect().left
      set(zoomDomain(d, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.005), d[0] + (px / w) * s))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const bins = Math.max(20, Math.floor(width / 9))
  const bars = useMemo(() => index.density(a, b, bins, regionId), [index, a, b, bins, regionId])
  const peak = Math.max(1, ...bars)
  const marks = useMemo(() => ticks([a, b], width), [a, b, width])

  /* 拖曳：上半部移動游標或範圍端點，刻度區平移，兩指縮放 */
  const pointers = useRef(new Map<number, number>())
  const drag = useRef<{ kind: 'cursor' | 'from' | 'to' | 'pan' | 'pinch'; x: number; domain: Domain; gap: number } | null>(null)
  const place = (px: number, kind: 'cursor' | 'from' | 'to') => {
    const y = Math.round(Math.max(FULL[0], Math.min(THIS_YEAR, at(px))))
    if (kind === 'cursor' || !range) onYear(y)
    else onRange(kind === 'from' ? [Math.min(y, range[1]), range[1]] : [range[0], Math.max(y, range[0])])
  }
  const local = (e: React.PointerEvent) => e.clientX - ref.current!.getBoundingClientRect().left
  const down = (e: React.PointerEvent) => {
    if (e.button) return
    ref.current!.setPointerCapture(e.pointerId)
    const px = local(e)
    pointers.current.set(e.pointerId, px)
    if (pointers.current.size === 2) {
      const [p, q] = [...pointers.current.values()]
      drag.current = { kind: 'pinch', x: (p + q) / 2, domain, gap: Math.max(20, Math.abs(p - q)) }
      return
    }
    const y = e.clientY - ref.current!.getBoundingClientRect().top
    const near = (v: number) => Math.abs(x(v) - px) < 9
    const kind = y > axis ? 'pan' : range && near(range[0]) ? 'from' : range && near(range[1]) ? 'to' : 'cursor'
    drag.current = { kind, x: px, domain, gap: 0 }
    if (kind === 'cursor') place(px, kind)
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || !pointers.current.has(e.pointerId)) return
    const px = local(e)
    pointers.current.set(e.pointerId, px)
    if (d.kind === 'pinch') {
      const [p, q] = [...pointers.current.values()]
      if (q !== undefined) onDomain(zoomDomain(d.domain, d.gap / Math.max(20, Math.abs(p - q)), d.domain[0] + (d.x / width) * (d.domain[1] - d.domain[0])))
    } else if (d.kind === 'pan') {
      const shift = ((d.x - px) / width) * (d.domain[1] - d.domain[0])
      onDomain(clampDomain([d.domain[0] + shift, d.domain[1] + shift]))
    } else place(px, d.kind)
  }
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (!pointers.current.size) drag.current = null
  }
  const onKey = (e: React.KeyboardEvent) => {
    const by = { ArrowLeft: -step, ArrowRight: step, PageDown: -step * 10, PageUp: step * 10 }[e.key]
    if (!by) return
    e.preventDefault()
    onYear(Math.max(FULL[0], Math.min(THIS_YEAR, year + by)))
  }

  return (
    <svg
      ref={ref} role="slider" tabIndex={0} height={height} className="block w-full touch-none select-none"
      aria-label={tr('年份。左右鍵改變年份', 'Year. Use the arrow keys to change it')} aria-valuemin={FULL[0]} aria-valuemax={THIS_YEAR} aria-valuenow={year} aria-valuetext={formatYear(year)}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={onKey}
    >
      {ERAS.map((e, i) => {
        const x0 = Math.max(0, x(e.from)), x1 = Math.min(width, x(e.to))
        if (x1 <= x0) return null
        const name = tr(e.zh, e.en)
        return (
          <g key={e.id}>
            <rect x={x0} width={x1 - x0} height={H.era - 2} className={i % 2 ? 'fill-brass-soft' : 'fill-sunken'} />
            {x1 - x0 > name.length * 13 && <text x={(x0 + x1) / 2} y={11.5} textAnchor="middle" className="fill-ink-2 text-[11px]">{name}</text>}
          </g>
        )
      })}
      {periods.map((p) => {
        const x0 = Math.max(0, x(p.start)), x1 = Math.min(width, x(p.end))
        if (x1 <= x0 + 1) return null
        const chars = Math.floor((x1 - x0 - 8) / (/[^\x00-\xff]/.test(p.title) ? 11 : 6))
        return (
          <g key={p.id}>
            <rect x={x0 + 0.5} y={H.era} width={x1 - x0 - 1} height={H.periods - 3} rx={2} className="fill-moss-soft" />
            {chars >= Math.min(p.title.length, 4) && <text x={x0 + 4} y={H.era + 10} className="fill-moss-ink text-[10.5px]">{p.title.length > chars ? `${p.title.slice(0, Math.max(1, chars - 1))}…` : p.title}</text>}
          </g>
        )
      })}
      {range && <rect x={x(range[0])} width={Math.max(2, x(range[1] + 1) - x(range[0]))} y={top} height={H.bars} className="fill-brass opacity-20" />}
      {bars.map((n, i) => n > 0 && <rect key={i} x={(i / bins) * width + 1} width={width / bins - 2} y={axis - 4 - (n / peak) * (H.bars - 10)} height={4 + (n / peak) * (H.bars - 10)} rx={1.5} className="fill-moss opacity-55" />)}
      <line x1={0} x2={width} y1={axis} y2={axis} className="stroke-line" />
      {marks.map((m) => (
        <g key={m} transform={`translate(${x(m)},0)`}>
          <line y1={axis} y2={axis + 5} className="stroke-ink-3" />
          <text y={axis + 17} textAnchor="middle" className="fill-ink-2 text-[11px] tabular-nums">{shortYear(m)}</text>
        </g>
      ))}
      {range?.map((v, i) => (
        <g key={i} transform={`translate(${x(i ? v + 1 : v)},0)`} className="cursor-ew-resize">
          <line y1={top} y2={axis} className="stroke-brass-ink" strokeWidth={2} />
          <rect x={-5} y={top + H.bars / 2 - 9} width={10} height={18} rx={3} className="fill-brass stroke-surface" />
        </g>
      ))}
      <g transform={`translate(${x(year + 0.5)},0)`} className="pointer-events-none">
        <line y1={H.era} y2={axis + 4} className="stroke-coral-ink" strokeWidth={2} />
        <path d={`M-6 ${H.era - 5}H6L0 ${H.era + 4}Z`} className="fill-coral-ink" />
      </g>
    </svg>
  )
}
