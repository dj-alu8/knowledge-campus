/** 世界歷史博物館：以歷史地圖為主畫面，時間軸、地區面板與歷史播放共用同一個年份。 */
import { Clapperboard, Info, Layers, Maximize, Minimize, Rows3, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { LayerSwitcher } from '@/atlas/common'
import { useTitle } from '@/app/ui'
import { stillAt, wantsLocate } from '@/app/url'
import { formatYear, parseHistoryDate, parseYearInput, routeBounds, shortYear, stepYear, yearToText, type Tour } from '@/core/history'
import { language, tr } from '@/core/i18n'
import { boundaryStore, type Boundary } from './boundaries'
import { MapSearch, TimeControls, type Hit } from './Controls'
import { ERAS, isConflictEvent, type HistoryEntity } from './engine'
import { boxToBbox, contains, project } from './geo'
import type { HistoryScene, MapHandle, Outline, Pick } from './MapCanvas'
import { MapButton, MapFrame, MapPanel, PanelBelow } from './MapFrame'
import { EntityPanel, EntityRow, regionName, RegionPanel } from './panels'
import { routeLayer } from './routes'
import * as choose from './selection'
import { DEFAULT_LAYERS, LAYER_LABELS, LAYERS, PALETTES, type Layer, type MapStyle } from './style'
import { clampDomain, DEFAULT_DOMAIN, FULL, THIS_YEAR, Timeline, zoomDomain, type Domain } from './Timeline'
import { tours, useBaseMap, useBoundaries, useHistoryIndex } from './useHistory'

const PREFS = 'kc-museum'
/** 第一版的預設圖層不含路線；從未改過圖層的人改用新的預設 */
const FIRST_DEFAULT = 'terrain,polities,cities,events,conflicts'
const readPrefs = (): { layers: Layer[]; style: MapStyle } => {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) ?? '{}') as { layers?: unknown; style?: unknown; v?: unknown }
    return {
      layers: Array.isArray(p.layers) && (p.v === 2 || p.layers.join() !== FIRST_DEFAULT) ? LAYERS.filter((l) => (p.layers as unknown[]).includes(l)) : [...DEFAULT_LAYERS],
      style: p.style === 'modern' ? 'modern' : 'parchment',
    }
  } catch {
    return { layers: [...DEFAULT_LAYERS], style: 'parchment' }
  }
}
const clampYear = (y: number) => Math.max(FULL[0], Math.min(THIS_YEAR, y))
const param = (y: number) => yearToText(y).replace(' ', '')
const yearOf = (d: string | number) => parseHistoryDate(d)!.year
/** 時間範圍改變時，時間軸同時留出前後空間 */
const around = (a: number, b: number): Domain => clampDomain([a - Math.max(10, (b - a) * 0.25), b + Math.max(10, (b - a) * 0.25)])

/** 網址由外部改變時（貼上連結、從書籍連回來）重新開始；自己寫入的網址不算 */
export default function MuseumPage() {
  const [params] = useSearchParams()
  const current = params.toString()
  const { key, state } = useLocation()
  const seen = useRef({ url: current, key, turn: 0 })
  // 由搜尋或其他館前來時，即使網址相同也要重新定位
  if (seen.current.url !== current || (wantsLocate(state) && seen.current.key !== key)) seen.current = { url: current, key, turn: seen.current.turn + 1 }
  return <Museum key={seen.current.turn} onWrite={(url) => { seen.current.url = url }} />
}

function Museum({ onWrite }: { onWrite(url: string): void }) {
  useTitle(tr('世界歷史博物館', 'World History Museum'))
  const index = useHistoryIndex()
  const source = useBaseMap()
  const { base } = source
  const [params, setParams] = useSearchParams()
  const write = useRef(onWrite)
  const map = useRef<MapHandle>(null)
  const stage = useRef<HTMLDivElement>(null)

  /* ---------- 狀態；初始值來自網址，因此畫面可以分享與加入書籤 ---------- */
  const [initial] = useState(() => {
    const entity = index.byId.get(params.get('e') ?? '')
    const from = parseYearInput(params.get('from') ?? ''), to = parseYearInput(params.get('to') ?? '')
    const range: Domain | null = from !== null && to !== null && to >= from ? [clampYear(from), clampYear(to)] : null
    const year = parseYearInput(params.get('y') ?? '') ?? (entity ? anchorYear(entity) : (range?.[0] ?? 1270))
    return { entity, range, year: clampYear(year), tour: tours.find((t) => t.id === params.get('tour')), region: index.regionById.get(params.get('region') ?? '') }
  })
  const [year, setYearRaw] = useState(initial.year)
  const [mode, setMode] = useState<'point' | 'range'>(initial.range ? 'range' : 'point')
  const [range, setRangeRaw] = useState<Domain>(initial.range ?? [1200, 1300])
  const [step, setStep] = useState(10)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [domain, setDomain] = useState<Domain>(initial.range ? around(...initial.range) : DEFAULT_DOMAIN)
  const [selection, setSelection] = useState<choose.Selection>(() => ({ ...(initial.region ? choose.chooseRegion(initial.region) : choose.NOTHING), entityId: initial.entity?.id }))
  const { entityId, place, many, periodId, focusKeys } = selection
  const [tour, setTour] = useState<Tour | null>(null)
  const [menu, setMenu] = useState<'layers' | 'tours' | null>(null)
  const [prefs, setPrefs] = useState(readPrefs)
  const [full, setFull] = useState(false)

  const layers = useMemo(() => new Set(prefs.layers), [prefs.layers])
  const { rows, ready, error: boundaryError } = useBoundaries(index, year)
  const entity = entityId ? index.byId.get(entityId) : undefined
  const regionId = place?.region?.id

  const setYear = useCallback((y: number) => {
    const v = clampYear(y)
    setYearRaw(v)
    setDomain((d) => (v >= d[0] && v <= d[1] ? d : clampDomain([v - (d[1] - d[0]) / 2, v + (d[1] - d[0]) / 2])))
  }, [])
  const setRange = useCallback((r: Domain) => {
    const next: Domain = [clampYear(r[0]), clampYear(r[1])]
    setRangeRaw(next)
    setYearRaw((y) => Math.max(next[0], Math.min(next[1], y)))
  }, [])

  useEffect(() => localStorage.setItem(PREFS, JSON.stringify({ ...prefs, v: 2 })), [prefs])
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => document.removeEventListener('fullscreenchange', onFull)
  }, [])
  useEffect(() => {
    if (playing) return
    const id = setTimeout(() => {
      if (!stillAt('/museum')) return
      const next = new URLSearchParams({ y: param(year) })
      if (mode === 'range') {
        next.set('from', param(range[0]))
        next.set('to', param(range[1]))
      }
      if (regionId) next.set('region', regionId)
      if (entityId) next.set('e', entityId)
      if (tour) next.set('tour', tour.id)
      write.current(next.toString())
      setParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(id)
  }, [year, mode, range, regionId, entityId, tour, playing, setParams])

  /* ---------- 導覽 ---------- */
  const locate = useCallback((e: HistoryEntity) => {
    const route = routeBounds(e.meta)
    if (route) return map.current?.fit(route)
    if (e.coords) {
      const r = e.importance === 1 && e.type !== 'historical-event' ? 16 : 9
      return map.current?.fit([e.coords[0] - r, e.coords[1] - r * 0.7, e.coords[0] + r, e.coords[1] + r * 0.7])
    }
    const region = index.regionById.get(e.regionIds[0] ?? '')
    if (region) map.current?.fit(region.bbox)
  }, [index])

  const show = useCallback((id: string) => {
    const e = index.byId.get(id)
    if (!e) return
    setSelection((s) => choose.chooseEntity(s, e))
    setPlaying(false)
    setYearRaw((y) => {
      const v = y >= e.startYear && y <= e.endYear ? y : anchorYear(e)
      setDomain((d) => (v >= d[0] && v <= d[1] ? d : clampDomain([v - (d[1] - d[0]) / 2, v + (d[1] - d[0]) / 2])))
      if (mode === 'range' && (v < range[0] || v > range[1])) setMode('point')
      return v
    })
  }, [index, mode, range])
  const open = useCallback((id: string) => {
    show(id)
    const e = index.byId.get(id)
    if (e) locate(e)
  }, [index, locate, show])

  const goRegion = useCallback((id: string) => {
    const region = index.regionById.get(id)
    if (!region) return
    setSelection(choose.chooseRegion(region))
    map.current?.fit(region.bbox)
  }, [index])

  const pick = useCallback((p: Pick) => {
    setMenu(null)
    if (p.route) return show(p.route.id)
    setSelection(choose.choosePoint(index, p))
  }, [index, show])

  // 移動時間後，重新查詢選取位置當時屬於誰
  const pointRows = useMemo<Boundary[]>(() => (place?.lonlat ? rows.filter((b) => inside(b, place.lonlat!)).sort((a, b) => a.shape.area - b.shape.area) : []), [rows, place])

  const entityRows = useMemo(() => (entity?.type === 'historical-place' && entity.coords ? rows.filter((b) => inside(b, entity.coords!)) : []), [rows, entity])

  const choosePeriod = useCallback((e: HistoryEntity) => {
    setSelection((s) => choose.togglePeriod(s, e))
    if (periodId === e.id) return
    setPlaying(false)
    setMode('range')
    setRangeRaw([e.startYear, e.endYear])
    setYearRaw(anchorYear(e))
    setDomain(around(e.startYear, e.endYear))
    const region = index.regionById.get(e.regionIds[0] ?? '')
    if (e.coords) locate(e)
    else if (region) map.current?.fit(region.bbox)
  }, [periodId, index, locate])

  const hit = (h: Hit) => {
    if (h.kind === 'entity') return open(h.id)
    if (h.kind === 'region') return goRegion(h.id)
    if (h.kind === 'country') {
      setSelection(choose.chooseCountry(index, h.country))
      return map.current?.fit(boxToBbox(h.country.shape.box))
    }
    if (h.kind === 'city') return map.current?.fit([h.at[0] - 3, h.at[1] - 2, h.at[0] + 3, h.at[1] + 2], { maxZoom: 30 })
    const y = Math.round((h.from + h.to) / 2)
    setMode('point')
    setYear(y)
    setSelection(choose.highlightOnly([h.key]))
    void boundaryStore.at(y).then((list) => {
      const b = list.find((x) => x.key === h.key)
      if (b) map.current?.fit(boxToBbox(b.shape.box))
    })
  }

  const startTour = useCallback((t: Tour) => {
    const a = yearOf(t.from), b = yearOf(t.to)
    setTour(t)
    setMenu(null)
    setSelection(choose.highlightOnly(t.highlight))
    setMode('point')
    setStep(t.step)
    setYearRaw(a)
    setDomain(around(a, b))
    map.current?.fit(t.bbox)
    setPlaying(true)
  }, [])
  const endTour = () => {
    setTour(null)
    setPlaying(false)
    setSelection(choose.clearFocus)
  }

  // 首次載入：依網址定位
  const placed = useRef(false)
  useEffect(() => {
    if (!base || placed.current) return
    placed.current = true
    if (initial.tour) startTour(initial.tour)
    else if (initial.entity) open(initial.entity.id)
    else if (initial.region) map.current?.fit(initial.region.bbox)
  }, [base, initial, open, startTour])

  /* ---------- 播放：等該年份的疆界畫好才前進 ---------- */
  const limit = tour ? yearOf(tour.to) : mode === 'range' ? range[1] : THIS_YEAR
  useEffect(() => {
    if (!playing || ready !== year) return
    if (year >= limit) return setPlaying(false)
    // 導覽一定會停在有說明的年份，並多留一點閱讀時間
    const stops = tour?.captions.map((c) => yearOf(c.year)) ?? []
    const next = Math.min(limit, stepYear(year, step, 1), ...stops.filter((y) => y > year))
    const id = setTimeout(() => setYear(next), (stops.includes(year) ? 3200 : 1100) / speed)
    return () => clearTimeout(id)
  }, [playing, ready, year, limit, step, speed, tour, setYear])
  const togglePlay = () => {
    if (!playing && year >= limit) setYear(tour ? yearOf(tour.from) : mode === 'range' ? range[0] : domain[0])
    setPlaying(!playing)
  }

  const eraStarts = useMemo(() => {
    const own = regionId ? index.getHistoryByRegion(regionId).timeline.map((p) => p.startYear) : []
    return [...new Set(own.length ? own : ERAS.map((e) => e.from + 1))].sort((a, b) => a - b)
  }, [index, regionId])
  const move = (kind: 'year' | 'event' | 'era', d: 1 | -1) => {
    setPlaying(false)
    if (kind === 'year') return setYear(stepYear(year, step, d))
    if (kind === 'era') {
      const y = d === 1 ? eraStarts.find((v) => v > year) : eraStarts.findLast((v) => v < year)
      return y !== undefined && setYear(y)
    }
    const e = index.stepEvent(year, d, regionId)
    if (e) open(e.id)
  }

  /* ---------- 地圖內容 ---------- */
  const half = Math.floor(step / 2)
  const window: Domain = mode === 'range' ? range : [year - half, year + half]
  const [w0, w1] = window
  const markers = useMemo(() => {
    const events = index.getEventsInRange(w0, w1).filter((e) => (isConflictEvent(e) ? layers.has('conflicts') : layers.has('events')))
    const places = layers.has('cities') ? index.entities.filter((e) => e.type === 'historical-place' && e.startYear <= w1 && e.endYear >= w0) : []
    const chosen = entityId ? index.byId.get(entityId) : undefined
    const all = [...events, ...places]
    return chosen?.coords && !all.includes(chosen) ? [...all, chosen] : all
  }, [index, w0, w1, layers, entityId])
  const civilizations = useMemo(() => index.getEntitiesAtYear(year, ['civilization']), [index, year])
  const routes = useMemo(() => index.entities.filter((e) => e.type === 'historical-route' && ((e.startYear <= w1 && e.endYear >= w0) || e.id === entityId)), [index, w0, w1, entityId])
  const shownRoutes = routes.filter((e) => layers.has(routeLayer(e)))
  const highlight = useMemo(() => new Set(focusKeys), [focusKeys])
  const countries = useMemo(() => new Set(place?.country ? [place.country.id] : place?.region && place.region.countries.length <= 4 ? place.region.countries : []), [place])
  const timelinePeriods = useMemo(() => (regionId ? index.getHistoryByRegion(regionId).timeline.filter((p) => !index.outgoingOf(p.id).some((x) => x.type === 'part-of')) : []), [index, regionId])

  /** 範圍模式：只畫選取政權在開始與結束年份的外框，不把整段期間的領土疊成一塊 */
  const [outlines, setOutlines] = useState<Outline[]>([])
  useEffect(() => {
    if (mode !== 'range' || !focusKeys.length) return setOutlines([])
    let alive = true
    void Promise.all([boundaryStore.at(range[0]), boundaryStore.at(range[1])]).then(([a, b]) => {
      const keep = (list: Boundary[], dash: 'start' | 'end') => list.filter((x) => focusKeys.includes(x.key)).map((boundary) => ({ boundary, dash }))
      if (alive) setOutlines([...keep(a, 'start'), ...keep(b, 'end')])
    }, () => undefined)
    return () => { alive = false }
  }, [mode, range, focusKeys])

  const focusRow = rows.find((b) => highlight.has(b.key))
  const caption = tour?.captions.findLast((c) => yearOf(c.year) <= year) ?? tour?.captions[0]
  const eventCount = markers.filter((e) => e.type === 'historical-event').length
  const shown = choose.panelOf(selection)
  const [extentFrom, extentTo] = boundaryStore.extent
  const noBoundary = ready === year && !boundaryError && extentTo > 0 && (year < extentFrom || year > extentTo)

  const scene = useMemo<HistoryScene>(() => ({ year, boundaries: rows, civilizations, routes, highlight, outlines }), [year, rows, civilizations, routes, highlight, outlines])
  const back = entity && place?.region && <button type="button" className="text-sm font-medium text-moss-ink hover:underline" onClick={() => setSelection(choose.backToPlace)}>{tr(`回到${regionName(place.region)}`, `Back to ${regionName(place.region)}`)}</button>
  const panel = shown && (
    <MapPanel id="museum-panel" label={tr('歷史面板', 'History panel')} back={back} onClose={() => setSelection(choose.closePanel)}>
      {shown === 'many' && many && <><h2 className="text-xl">{tr(`這個地點的 ${many.length} 個項目`, `${many.length} items here`)}</h2><div className="-mx-2 mt-3">{[...many].sort((a, b) => a.start - b.start).map((e) => <EntityRow key={e.id} e={e} onOpen={show} />)}</div></>}
      {shown === 'entity' && entity && <EntityPanel key={entity.id} index={index} e={entity} year={year} heldBy={entityRows} onYear={(y) => { setPlaying(false); setMode('point'); setYear(y) }} onOpen={open} onRegion={goRegion} onLocate={locate} />}
      {shown === 'place' && place && <RegionPanel index={index} place={{ ...place, boundaries: pointRows }} year={year} periodId={periodId} entityId={entityId} onOpen={open} onPeriod={choosePeriod} onRegion={goRegion} />}
    </MapPanel>
  )

  return (
    <div className="flex flex-col lg:h-dvh">
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界歷史博物館', 'World History Museum') }]}>
        <Link to="/museum/compare" className="btn btn-ghost px-2.5"><Rows3 size={16} aria-hidden /><span className="hidden sm:inline">{tr('平行歷史', 'Parallel history')}</span></Link>
        <Link to="/museum/sources" className="btn btn-ghost px-2.5"><Info size={16} aria-hidden /><span className="hidden sm:inline">{tr('資料來源', 'Sources')}</span></Link>
      </TopBar>
      <h1 className="sr-only">{tr('世界歷史博物館', 'World History Museum')}</h1>
      <div ref={stage} className={`flex min-h-0 flex-1 flex-col bg-paper ${full ? 'h-dvh' : ''}`}>
        <MapFrame
          map={map} source={source} panel={panel} className="h-[56dvh] min-h-[20rem] flex-1 lg:h-auto lg:min-h-0" loading={tr('載入歷史地圖…', 'Loading the historical map…')}
          style={prefs.style} layers={layers} markers={markers} countries={countries} selectedId={entityId} history={scene}
          label={tr(`歷史地圖，${formatYear(year)}。方向鍵移動，加減號縮放；事件標記可用 Tab 選取。`, `Historical map, ${formatYear(year)}. Arrow keys pan, plus and minus zoom; use Tab to reach event markers.`)}
          onPick={pick} onEntity={show} onMany={(list) => setSelection((s) => choose.chooseMany(s, list))}
          buttons={document.fullscreenEnabled && <MapButton label={full ? tr('離開全螢幕', 'Exit full screen') : tr('全螢幕', 'Full screen')} onClick={() => void (full ? document.exitFullscreen() : stage.current!.requestFullscreen()).catch(() => undefined)}>{full ? <Minimize size={18} aria-hidden /> : <Maximize size={18} aria-hidden />}</MapButton>}
        >

          <div className="absolute left-3 top-3 z-20 flex w-[min(20rem,calc(100%-5rem))] flex-col gap-2">
            <MapSearch index={index} base={base} onHit={hit} />
            <div className="flex flex-wrap gap-1.5">
              <LayerSwitcher current="history" />
              <select className="input min-h-9 w-auto max-w-[11rem] py-1 text-sm shadow-soft" aria-label={tr('前往地區', 'Go to region')} value={regionId ?? ''} onChange={(e) => (e.target.value ? goRegion(e.target.value) : (setSelection(choose.leavePlace), map.current?.world()))}>
                <option value="">{tr('全世界', 'Whole world')}</option>
                {index.regions.map((r) => <option key={r.id} value={r.id}>{regionName(r)}</option>)}
              </select>
              <MenuButton active={menu === 'layers'} onClick={() => setMenu(menu === 'layers' ? null : 'layers')} icon={<Layers size={15} aria-hidden />}>{tr('圖層', 'Layers')}</MenuButton>
              {tours.length > 0 && <MenuButton active={menu === 'tours'} onClick={() => setMenu(menu === 'tours' ? null : 'tours')} icon={<Clapperboard size={15} aria-hidden />}>{tr('歷史播放', 'Playback')}</MenuButton>}
            </div>
            {menu === 'layers' && (
              <div className="panel max-h-[44dvh] overflow-auto p-3 shadow-lift">
                <fieldset>
                  <legend className="text-sm font-semibold">{tr('圖層', 'Layers')}</legend>
                  {LAYERS.map((l) => (
                    <label key={l} className="mt-1.5 flex cursor-pointer items-start gap-2.5 text-sm">
                      <input type="checkbox" className="mt-1 accent-[var(--moss)]" checked={layers.has(l)} onChange={() => setPrefs((p) => ({ ...p, layers: LAYERS.filter((x) => (x === l ? !layers.has(l) : layers.has(x))) }))} />
                      <span><span className="block">{LAYER_LABELS[l].name}</span><span className="block text-xs text-ink-3">{LAYER_LABELS[l].hint}</span></span>
                    </label>
                  ))}
                </fieldset>
                {(layers.has('trade') || layers.has('routes')) && (
                  <section className="mt-3 border-t border-line pt-3" aria-labelledby="museum-routes">
                    <h2 id="museum-routes" className="text-sm font-semibold">{mode === 'range' ? tr('這段期間的路線', 'Routes in this period') : tr(`${formatYear(year)}前後的路線`, `Routes around ${formatYear(year)}`)}</h2>
                    {shownRoutes.length
                      ? <ul className="mt-1">{shownRoutes.map((e) => <li key={e.id}><button type="button" className="w-full rounded-md px-2 py-1 text-left text-sm hover:bg-sunken" onClick={() => { setMenu(null); open(e.id) }}>{e.title}<span className="ml-1.5 text-xs text-ink-3">{shortYear(e.startYear)}–{shortYear(e.endYear)}</span></button></li>)}</ul>
                      : <p className="mt-1 text-xs text-ink-3">{tr('沒有已收錄的路線。', 'No routes recorded.')}</p>}
                  </section>
                )}
                <fieldset className="mt-3 border-t border-line pt-3">
                  <legend className="sr-only">{tr('配色', 'Colours')}</legend>
                  <div className="flex gap-2">{(Object.keys(PALETTES) as MapStyle[]).map((s) => <button key={s} type="button" className="btn min-h-9 flex-1" aria-pressed={prefs.style === s} onClick={() => setPrefs((p) => ({ ...p, style: s }))}>{s === 'parchment' ? tr('古典地圖', 'Parchment') : tr('現代地圖', 'Modern')}</button>)}</div>
                </fieldset>
              </div>
            )}
            {menu === 'tours' && (
              <div className="panel max-h-[44dvh] overflow-auto p-2 shadow-lift">
                {tours.map((t) => (
                  <button key={t.id} type="button" onClick={() => startTour(t)} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-sunken">
                    <span className="block text-sm font-semibold">{language === 'en' ? t.englishName : t.name}</span>
                    <span className="block text-xs text-ink-2">{formatYear(yearOf(t.from))} – {formatYear(yearOf(t.to))}{t.evidence === 'events' && tr(' · 疆界資料不足，以事件呈現', ' · Events only; boundary data is insufficient')}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pointer-events-none absolute bottom-2 left-3 z-10 flex max-w-[min(34rem,calc(100%-1.5rem))] flex-col items-start gap-2" >
            {tour && caption && (
              <div className="panel pointer-events-auto p-4 shadow-lift" data-testid="tour-caption">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-brass-ink">{language === 'en' ? tour.englishName : tour.name} · {formatYear(year)}</p>
                    <p className="mt-1 text-[0.95rem] leading-relaxed">{yearOf(caption.year) < year && <span className="text-ink-3">{formatYear(yearOf(caption.year))}{tr('：', ': ')}</span>}{language === 'en' ? caption.en : caption.zh}</p>
                    <p className="mt-1.5 text-xs text-ink-3">
                      {tour.evidence === 'events'
                        ? tr('疆界資料不足以呈現各方領地，這裡只播放事件。', 'Boundary data cannot show each side’s territory, so only events are played.')
                        : focusRow ? tr(`疆界快照適用 ${shortYear(focusRow.from)}–${shortYear(focusRow.to)}，年份之間不做內插。`, `Boundary snapshot valid ${shortYear(focusRow.from)}–${shortYear(focusRow.to)}; nothing is interpolated in between.`) : tr('這一年沒有對應的疆界資料。', 'No matching boundary data for this year.')}
                    </p>
                    {caption.entity && <button type="button" className="mt-1.5 text-sm font-medium text-moss-ink hover:underline" onClick={() => show(caption.entity!)}>{tr('了解更多', 'Learn more')}</button>}
                  </div>
                  <button type="button" className="btn btn-ghost btn-icon size-8" onClick={endTour} aria-label={tr('結束播放', 'End playback')}><X size={16} aria-hidden /></button>
                </div>
              </div>
            )}
            <p className="rounded bg-surface/85 px-2 py-0.5 text-xs text-ink-2" data-testid="map-note">
              {mode === 'range'
                ? tr(`事件：${formatYear(range[0])}至${formatYear(range[1])}，共 ${eventCount} 筆。底色只代表 ${formatYear(year)}的疆界${outlines.length ? '；虛線為開始時、點線為結束時的範圍' : ''}。`, `Events from ${formatYear(range[0])} to ${formatYear(range[1])}: ${eventCount}. Colours show borders in ${formatYear(year)} only${outlines.length ? '; dashed = at the start, dotted = at the end' : ''}.`)
                : tr(`事件：${half ? `${formatYear(w0)}至${formatYear(w1)}` : formatYear(year)}，共 ${eventCount} 筆。`, `Events ${half ? `from ${formatYear(w0)} to ${formatYear(w1)}` : `in ${formatYear(year)}`}: ${eventCount}.`)}
              {noBoundary && tr(' 這個年份沒有疆界資料。', ' No boundary data for this year.')}
              {boundaryError && tr(' 疆界載入失敗，請稍後再試。', ' Boundaries failed to load.')}
            </p>
            <p className="rounded bg-surface/85 px-2 py-0.5 text-[0.7rem] text-ink-3">{tr('疆界：', 'Boundaries: ')}<Link to="/museum/sources" className="pointer-events-auto underline">Cliopatria (CC BY 4.0)</Link>{tr('；底圖：Natural Earth', '; base map: Natural Earth')}</p>
          </div>
        </MapFrame>

        <div className="border-t border-line bg-surface px-3 pb-1.5 pt-2 sm:px-4">
          <TimeControls
            year={year} mode={mode} range={range} step={step} speed={speed} playing={playing} onYear={(y) => { setPlaying(false); setYear(y) }}
            onMode={(m) => { setMode(m); setPlaying(false); if (m === 'range') { const r: Domain = year >= range[0] && year <= range[1] ? range : [clampYear(year - step * 5), clampYear(year + step * 5)]; setRange(r) } }}
            onRange={setRange} onStep={setStep} onSpeed={setSpeed} onPlay={togglePlay} onMove={move}
            onZoom={(f) => setDomain((d) => zoomDomain(d, f, year >= d[0] && year <= d[1] ? year : (d[0] + d[1]) / 2))}
            onReset={() => { setPlaying(false); setDomain(DEFAULT_DOMAIN); setMode('point'); setStep(10); setSpeed(1); setYear(1270); if (tour) endTour() }}
          />
          <div className="mt-1.5">
            <Timeline index={index} year={year} range={mode === 'range' ? range : null} domain={domain} regionId={regionId} step={step} periods={timelinePeriods} onYear={(y) => { setPlaying(false); setYear(y) }} onRange={setRange} onDomain={setDomain} />
          </div>
        </div>
      </div>
      <PanelBelow panel={panel} />
      <PanelBelow panel={shown && !full && <PanelHint title={many ? tr('多個項目', 'Several items') : (entity?.title ?? (place?.region ? regionName(place.region) : place?.country?.name) ?? tr('詳細內容', 'Details'))} />} />
    </div>
  )
}

/** 進入條目時使用的年份：事件取開始年，長時期取中段，疆界資料較可能涵蓋 */
export const anchorYear = (e: HistoryEntity): number => (e.type === 'historical-event' || e.endYear - e.startYear < 4 ? e.startYear : e.startYear < -4000 ? e.endYear - 1 : Math.round((e.startYear + e.endYear) / 2))

function inside(b: Boundary, [lon, lat]: [number, number]) {
  const [x, y] = project(lon, lat)
  return contains(b.shape, x, y)
}

/** 手機上面板排在地圖下方，提供一個捲動過去的入口 */
function PanelHint({ title }: { title: string }) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = document.getElementById('museum-panel')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting && e.boundingClientRect.top < innerHeight * 0.75))
    io.observe(el)
    return () => io.disconnect()
  }, [title])
  if (seen) return null
  return <button type="button" className="btn btn-primary fixed inset-x-4 bottom-[4.75rem] z-20 shadow-lift" onClick={() => document.getElementById('museum-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{tr(`查看「${title}」`, `View ${title}`)}</button>
}
const MenuButton = ({ active, onClick, icon, children }: { active: boolean; onClick(): void; icon: ReactNode; children: ReactNode }) => (
  <button type="button" aria-expanded={active} onClick={onClick} className="btn min-h-9 px-2.5 shadow-soft">{icon}{children}</button>
)
