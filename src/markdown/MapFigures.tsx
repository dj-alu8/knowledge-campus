/** ```map-figure```：以真實海岸線畫出各種投影，或比較國家在地圖上與實際的大小。延後載入，需要時才下載底圖。 */
import { feature, merge } from 'topojson-client'
import { useEffect, useMemo, useState } from 'react'
import { tr } from '@/core/i18n'
import { fetchBase, nameOf } from '@/history/geo'
import { circle, parseMapFigures, PROJECTIONS, trueSize, type FigureLine, type Projection } from './projections'

type Polygons = number[][][][]
interface Atlas { land: Polygons; countries: Map<string, { name: string; at: [number, number]; shape: Polygons }> }
const polygons = (g: { type: string; coordinates: unknown }) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as Polygons

let atlas: Promise<Atlas> | null = null
export function loadAtlas(): Promise<Atlas> {
  atlas ??= fetchBase().then(({ topology: t }) => ({
    land: merge(t, t.objects.countries.geometries as never).coordinates,
    countries: new Map(feature(t, t.objects.countries).features.map((f) => [String(f.id), { name: nameOf(f.properties), at: [f.properties.x, f.properties.y] as [number, number], shape: polygons(f.geometry as never) }])),
  })).catch((e) => {
    atlas = null
    throw e
  })
  return atlas
}

const f1 = (n: number) => n.toFixed(1)
/** 點與點太近時略過，太小的島不畫，讓插圖保持輕巧 */
function path(shape: Polygons, to: (lon: number, lat: number) => [number, number]): string {
  let d = ''
  for (const ring of shape.flat()) {
    const kept: [number, number][] = []
    for (const [lon, lat] of ring) {
      const p = to(lon, lat), last = kept.at(-1)
      if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.8) kept.push(p)
    }
    if (kept.length > 3) d += `M${kept.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`
  }
  return d
}
const line = (points: [number, number][], to: Projection) => `M${points.map((p) => to(...p).map(f1).join(' ')).join('L')}`
const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step)

const W = 600
function World({ data, projection }: { data: Atlas; projection: keyof typeof PROJECTIONS }) {
  const { h, land, frame, grid, dots } = useMemo(() => {
    const p: Projection = PROJECTIONS[projection]
    // 麥卡托與 Miller 的兩極會被拉得很高，只畫到有陸地的範圍
    const [north, south] = projection === 'mercator' || projection === 'miller' ? [84, -72] : [90, -90]
    const k = (W - 4) / (2 * p(180, 0)[0]), top = p(0, north)[1]
    const to: Projection = (lon, lat) => { const [x, y] = p(lon, lat); return [W / 2 + x * k, 2 + (top - y) * k] }
    const side = (lon: number, a: number, b: number): [number, number][] => range(0, 40, 1).map((i) => [lon, a + ((b - a) * i) / 40])
    return {
      h: to(0, south)[1] + 2,
      land: path(data.land, to),
      frame: `${line([...side(-180, south, north), ...side(180, north, south)], to)}Z`,
      grid: [...range(-150, 150, 30).map((lon) => line(side(lon, south, north), to)), ...range(-60, 60, 30).map((lat) => line([[-180, lat], [180, lat]], to))].join(''),
      dots: range(-60, 60, 30).flatMap((lat) => range(-150, 150, 60).map((lon) => `${line(circle(lon, lat, 7), to)}Z`)).join(''),
    }
  }, [data, projection])
  return (
    <svg viewBox={`0 0 ${W} ${f1(h)}`} className="w-full" aria-hidden>
      <path d={frame} className="fill-sky" />
      <path d={land} className="fill-moss" fillRule="evenodd" opacity={0.72} />
      <path d={grid} className="fill-none stroke-surface" strokeWidth={0.8} opacity={0.7} />
      <path d={dots} className="fill-coral stroke-coral-ink" fillOpacity={0.45} strokeWidth={1.6} />
      <path d={frame} className="fill-none stroke-ink-3" strokeWidth={1.2} />
    </svg>
  )
}

const FILLS = ['fill-sky stroke-sky-ink', 'fill-brass-soft stroke-brass-ink', 'fill-moss-soft stroke-moss-ink']
const UNIT = 200
type Sizing = ReturnType<typeof layoutSizes>
function layoutSizes(data: Atlas, { as, countries }: Extract<FigureLine, { kind: 'size' }>) {
  let x = 0
  const items = countries.map((id) => {
    const c = data.countries.get(id)
    if (!c) throw new Error(id)
    const p = as === 'mercator' ? PROJECTIONS.mercator : trueSize(...c.at)
    const points = c.shape.flat(2).map(([lon, lat]) => p(lon, lat))
    const xs = points.map((q) => q[0]), ys = points.map((q) => q[1])
    const [left, right, bottom, top] = [xs, ys].flatMap((v) => [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))])
    const width = Math.max((right - left) * UNIT, 96), start = x + (width - (right - left) * UNIT) / 2
    x += width + 20
    return { id, name: c.name, center: x - 20 - width / 2, height: (top - bottom) * UNIT, d: path(c.shape, (lon, lat) => { const q = p(lon, lat); return [start + (q[0] - left) * UNIT, (bottom - q[1]) * UNIT] }) }
  })
  return { items, w: x - 20, h: Math.max(...items.map((i) => i.height)) }
}
/** width 是同一組圖中最寬的一張：每張圖的畫布一樣寬，比例尺才會相同 */
function Sizes({ layout: { items, w, h }, width }: { layout: Sizing; width: number }) {
  return (
    <svg viewBox={`${f1((w - width) / 2 - 6)} ${f1(-h - 6)} ${f1(width + 12)} ${f1(h + 40)}`} style={{ maxWidth: width + 12 }} className="mx-auto w-full" aria-hidden>
      {items.map((c, i) => (
        <g key={c.id}>
          <path d={c.d} className={FILLS[i]} strokeWidth={1.4} strokeLinejoin="round" fillRule="evenodd" />
          <text x={c.center} y={24} textAnchor="middle" className="fill-ink-2 text-[15px]">{c.name}</text>
        </g>
      ))}
    </svg>
  )
}

export default function MapFigures({ code }: { code: string }) {
  const [state, setState] = useState<{ data?: Atlas; failed?: boolean }>({})
  const parsed = useMemo((): FigureLine[] | string => {
    try { return parseMapFigures(code) } catch (e) { return e instanceof Error ? e.message : String(e) }
  }, [code])
  useEffect(() => {
    let alive = true
    loadAtlas().then((data) => alive && setState({ data }), () => alive && setState({ failed: true }))
    return () => { alive = false }
  }, [])
  const { data } = state
  const unknown = data && typeof parsed !== 'string' ? parsed.flatMap((f) => (f.kind === 'size' ? f.countries.filter((c) => !data.countries.has(c)) : [])) : []
  if (typeof parsed === 'string' || unknown.length) return <div className="rounded-xl bg-coral-soft p-4 text-sm text-coral-ink"><p className="font-semibold">{tr('地圖插圖語法有誤', 'The map figure has a syntax error')}</p><p className="mt-1">{typeof parsed === 'string' ? parsed : unknown.join(', ')}</p></div>
  const sizes = data ? parsed.map((f) => (f.kind === 'size' ? layoutSizes(data, f) : null)) : []
  const width = Math.max(0, ...sizes.map((s) => s?.w ?? 0))
  const world = parsed.some((f) => f.kind === 'world')
  return (
    <figure className="panel my-4 p-4">
      <div className={`grid items-end gap-x-6 gap-y-5 ${parsed.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {parsed.map((f, i) => (
          <div key={i} role="img" aria-label={f.caption} className="min-w-0 text-center">
            {data ? (f.kind === 'world' ? <World data={data} projection={f.projection} /> : <Sizes layout={sizes[i]!} width={width} />)
              : <div className="grid h-44 place-items-center rounded-lg bg-sunken text-sm text-ink-3">{state.failed ? tr('地圖資料無法載入', 'The map data could not be loaded') : tr('繪製地圖中…', 'Drawing the map…')}</div>}
            {f.caption && <p className="mt-2 text-sm leading-snug text-ink-2">{f.caption}</p>}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-center text-xs text-ink-3">
        {world ? tr('橘色的圓在地面上都一樣大（半徑 7 度）。底圖資料：Natural Earth，未畫出南極洲。', 'The orange circles are all the same size on the ground (7° radius). Map data: Natural Earth; Antarctica is not drawn.') : tr('各圖使用相同的比例尺。底圖資料：Natural Earth。', 'All pictures use the same scale. Map data: Natural Earth.')}
      </figcaption>
    </figure>
  )
}
