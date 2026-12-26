/** 平行歷史：2 至 6 個地區共用同一條時間軸。 */
import { Map as MapIcon, Plus, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { useTitle } from '@/app/ui'
import { formatYear, parseYearInput, shortYear, yearToText } from '@/core/history'
import { tr } from '@/core/i18n'
import { YearInput } from './Controls'
import { isConflictEvent, lanes, type HistoryEntity } from './engine'
import { regionName, spanOf, typeOf } from './panels'
import { clampDomain, DEFAULT_DOMAIN, THIS_YEAR, ticks, zoomDomain, type Domain } from './Timeline'
import { stillAt } from '@/app/url'
import { useHistoryIndex } from './useHistory'

const DEFAULT = ['taiwan', 'japan', 'china', 'europe']
const LANE = 26
const DOTS = 24

export default function ComparePage() {
  useTitle(tr('平行歷史', 'Parallel History'))
  const index = useHistoryIndex()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [regions, setRegions] = useState(() => {
    const asked = (params.get('regions') ?? '').split(',').filter((id) => index.regionById.has(id))
    return (asked.length >= 2 ? [...new Set(asked)] : DEFAULT).slice(0, 6)
  })
  const [year, setYear] = useState(() => parseYearInput(params.get('year') ?? '') ?? 1600)
  const [domain, setDomain] = useState<Domain>(() => (year >= 500 ? clampDomain([year - 500, year + 500]) : DEFAULT_DOMAIN))
  const [picked, setPicked] = useState<HistoryEntity | null>(null)
  const [width, setWidth] = useState(800)
  const plot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = setTimeout(() => stillAt('/museum/compare') && setParams({ regions: regions.join(','), year: yearToText(year).replace(' ', '') }, { replace: true }), 300)
    return () => clearTimeout(id)
  }, [regions, year, setParams])
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, e.contentRect.width)))
    ro.observe(plot.current!)
    return () => ro.disconnect()
  }, [])

  const [a, b] = domain
  const x = (y: number) => ((y - a) / (b - a)) * width
  const latest = useRef({ domain, width })
  useEffect(() => { latest.current = { domain, width } })
  useEffect(() => {
    const el = plot.current!
    const onWheel = (e: WheelEvent) => {
      const { domain: d, width: w } = latest.current
      const s = d[1] - d[0]
      const pan = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey
      // 一般滾輪留給頁面捲動；按住 Ctrl 或 Alt 才縮放
      if (!pan && !e.ctrlKey && !e.altKey) return
      e.preventDefault()
      if (pan) return setDomain(clampDomain([d[0] + ((e.deltaX || e.deltaY) / w) * s, d[1] + ((e.deltaX || e.deltaY) / w) * s]))
      setDomain(zoomDomain(d, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.006), d[0] + ((e.clientX - el.getBoundingClientRect().left) / w) * s))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  /* 拖曳平移；沒有移動就視為設定游標 */
  const drag = useRef<{ x: number; domain: Domain; moved: boolean } | null>(null)
  const down = (e: React.PointerEvent) => {
    if (e.button || (e.target as Element).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, domain, moved: false }
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (Math.abs(e.clientX - d.x) > 4) d.moved = true
    const shift = ((d.x - e.clientX) / width) * (d.domain[1] - d.domain[0])
    if (d.moved) setDomain(clampDomain([d.domain[0] + shift, d.domain[1] + shift]))
  }
  const up = (e: React.PointerEvent) => {
    if (drag.current && !drag.current.moved) setYear(Math.min(THIS_YEAR, Math.round(a + ((e.clientX - plot.current!.getBoundingClientRect().left) / width) * (b - a))))
    drag.current = null
  }

  const rows = useMemo(() => regions.map((id) => {
    const h = index.getHistoryByRegion(id)
    return { region: index.regionById.get(id)!, lanes: lanes(h.timeline), events: h.events }
  }), [index, regions])
  const marks = ticks(domain, width)
  const tolerance = Math.max(2, Math.round((b - a) / 80))
  /** 與選取項目時間重疊的時期在其他地區一起強調 */
  const overlaps = (e: HistoryEntity) => !!picked && e.start < picked.end && e.end > picked.start

  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界歷史博物館', 'World History Museum'), to: '/museum' }, { label: tr('平行歷史', 'Parallel history') }]} />
      <div className="px-4 py-6 sm:px-6">
        <h1 className="text-3xl">{tr('平行歷史', 'Parallel History')}</h1>
        <p className="mt-1 max-w-2xl text-ink-2">{tr('把不同地區放在同一條時間軸上。拖曳可平移，點空白處移動游標，按住 Ctrl 捲動可縮放。', 'Regions on one shared time axis. Drag to pan, click empty space to move the cursor, and hold Ctrl while scrolling to zoom.')}</p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {regions.map((id) => (
            <span key={id} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line bg-surface pl-3 pr-1 text-sm">
              {regionName(index.regionById.get(id)!)}
              <button type="button" className="grid size-7 place-items-center rounded text-ink-3 hover:bg-sunken hover:text-ink disabled:opacity-35" disabled={regions.length <= 2} onClick={() => setRegions(regions.filter((r) => r !== id))} aria-label={tr(`移除${regionName(index.regionById.get(id)!)}`, `Remove ${regionName(index.regionById.get(id)!)}`)}><X size={14} aria-hidden /></button>
            </span>
          ))}
          {regions.length < 6 && (
            <label className="inline-flex items-center gap-1.5"><Plus size={16} aria-hidden className="text-ink-3" />
              <select className="input min-h-9 w-auto py-1 text-sm" aria-label={tr('加入地區', 'Add a region')} value="" onChange={(e) => e.target.value && setRegions([...regions, e.target.value])}>
                <option value="">{tr('加入地區', 'Add a region')}</option>
                {index.regions.filter((r) => !regions.includes(r.id)).map((r) => <option key={r.id} value={r.id}>{regionName(r)}</option>)}
              </select>
            </label>
          )}
          <div className="ml-auto flex items-center gap-1">
            <YearInput value={year} onChange={setYear} label={tr('游標年份', 'Cursor year')} />
            <button type="button" className="btn btn-icon size-9" aria-label={tr('縮小', 'Zoom out')} onClick={() => setDomain(zoomDomain(domain, 1.7, year))}><ZoomOut size={16} aria-hidden /></button>
            <button type="button" className="btn btn-icon size-9" aria-label={tr('放大', 'Zoom in')} onClick={() => setDomain(zoomDomain(domain, 1 / 1.7, year))}><ZoomIn size={16} aria-hidden /></button>
          </div>
        </div>

        <div className="panel mt-4 overflow-hidden">
          <div ref={plot} className="relative cursor-grab touch-pan-y select-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null }}>
            <div className="relative h-7 border-b border-line">{marks.map((m) => <span key={m} className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap text-xs tabular-nums text-ink-2" style={{ left: x(m) }}>{shortYear(m)}</span>)}</div>
            {marks.map((m) => <span key={m} aria-hidden className="absolute bottom-0 top-7 w-px bg-line/70" style={{ left: x(m) }} />)}
            {rows.map(({ region, lanes: list, events }) => (
              <section key={region.id} aria-label={regionName(region)} className="relative border-b border-line pb-1 last:border-0">
                <h2 className="sticky left-0 px-3 pb-1 pt-2 text-sm"><span className="mr-1.5 inline-block size-2.5 rounded-full align-baseline" style={{ background: region.color }} aria-hidden />{regionName(region)}</h2>
                <div className="relative" style={{ height: list.length * LANE + DOTS }}>
                  {list.flatMap((row, i) => row.map((e) => {
                    const x0 = Math.max(-4, x(e.start)), x1 = Math.min(width + 4, x(e.end))
                    if (x1 < 0 || x0 > width || x1 - x0 < 0.5) return null
                    const on = e.startYear <= year && e.endYear >= year
                    return (
                      <button
                        key={e.id} type="button" onClick={() => setPicked(e)} title={`${e.title}（${spanOf(e)}）`} aria-label={`${e.title}, ${spanOf(e)}`}
                        className="absolute truncate rounded px-1.5 text-left text-xs text-white hover:brightness-110"
                        style={{ left: x0, width: Math.max(3, x1 - x0 - 1), top: i * LANE, height: LANE - 4, background: `color-mix(in srgb, ${region.color} 82%, black)`, opacity: picked ? (overlaps(e) ? 1 : 0.32) : on ? 1 : 0.68, outline: picked?.id === e.id ? '2px solid var(--brass)' : undefined }}
                      >{x1 - x0 > 26 && e.title}</button>
                    )
                  }))}
                  {events.filter((e) => e.start >= a && e.start <= b).map((e) => (
                    <button
                      key={e.id} type="button" onClick={() => setPicked(e)} title={`${e.title}（${spanOf(e)}）`} aria-label={`${e.title}, ${spanOf(e)}`}
                      className={`absolute size-[18px] -translate-x-1/2 p-1 ${picked?.id === e.id ? 'z-10' : ''}`} style={{ left: x(e.start), top: list.length * LANE + 2 }}
                    ><span className={`block size-2.5 border border-surface ${isConflictEvent(e) ? 'rotate-45 bg-coral-ink' : 'rounded-full bg-ink-2'} ${picked?.id === e.id ? 'ring-2 ring-brass' : ''}`} /></button>
                  ))}
                </div>
              </section>
            ))}
            <span aria-hidden className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-coral-ink" style={{ left: x(year + 0.5) }} />
          </div>
        </div>

        {picked && (
          <div className="panel mt-4 flex flex-wrap items-start gap-4 p-5" data-testid="picked">
            <div className="min-w-0 flex-1 basis-72">
              <p className="text-sm text-ink-3">{typeOf(picked)} · {spanOf(picked)}</p>
              <h2 className="text-xl">{picked.title}</h2>
              <p className="mt-1 max-w-2xl text-ink-2">{picked.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/book/${picked.id}`} className="btn btn-primary">{tr('閱讀', 'Read')}</Link>
              <button type="button" className="btn" onClick={() => navigate(`/museum?e=${picked.id}`)}><MapIcon size={16} aria-hidden />{tr('在地圖上看', 'See on map')}</button>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setPicked(null)} aria-label={tr('取消選取', 'Clear selection')}><X size={16} aria-hidden /></button>
            </div>
          </div>
        )}

        <h2 className="mt-8 text-xl" data-testid="moment">{tr(`${formatYear(year)}，各地正在發生什麼`, `What was happening in ${formatYear(year)}`)}</h2>
        <div className="mt-3 grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ region, lanes: list, events }) => {
            const now = list.flat().filter((e) => e.startYear <= year && e.endYear >= year)
            const near = events.filter((e) => e.startYear <= year + tolerance && e.endYear >= year - tolerance).slice(0, 4)
            return (
              <section key={region.id} className="border-t-2 pt-3" style={{ borderColor: region.color }}>
                <h3 className="text-base">{regionName(region)}</h3>
                {now.length > 0 ? now.map((e) => <button key={e.id} type="button" className="mt-1 block text-left text-sm text-moss-ink hover:underline" onClick={() => setPicked(e)}>{e.title}</button>) : <p className="mt-1 text-sm text-ink-3">{tr('館藏沒有這個時間點的分期資料。', 'No period recorded for this moment.')}</p>}
                {near.length > 0 && <ul className="mt-2 space-y-1 text-sm text-ink-2">{near.map((e) => <li key={e.id}><button type="button" className="text-left hover:underline" onClick={() => setPicked(e)}><span className="tabular-nums text-ink-3">{shortYear(e.startYear)}</span> {e.title}</button></li>)}</ul>}
              </section>
            )
          })}
        </div>
        <p className="mt-6 text-sm text-ink-3">{tr(`列出游標前後 ${tolerance} 年內的事件。時間相近不代表有因果關係。`, `Lists events within ${tolerance} years of the cursor. Being close in time does not imply cause and effect.`)}</p>
      </div>
    </>
  )
}
