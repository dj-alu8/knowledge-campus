/** 世界知識地圖：依圖層登記處顯示主題地圖。圖層決定主題、圖例、時間能力與詳情面板，這裡只負責共用的地圖操作。 */
import { regions } from 'virtual:kc/history'
import { Clock, Globe2, Minus, Plus, Scale, Search, X } from 'lucide-react'
import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Loading, useTitle } from '@/app/ui'
import { language, tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import { boxToBbox, type Country } from '@/history/geo'
import { MapCanvas, UNKNOWN_COLOR, type CountryFill, type MapHandle, type Pick } from '@/history/MapCanvas'
import { liveParams, stillAt, useBaseMap } from '@/history/useHistory'
import type { Layer } from '@/history/style'
import { LayerSwitcher, TrafficTabs } from './common'
import { ATLAS_LAYERS, CONTINENTS, type ThematicLayer } from './layers'

const NOW = new Date().getFullYear()
const MAP_LAYERS: ReadonlySet<Layer> = new Set(['modern'])
const NONE: never[] = []
const EMPTY: ReadonlySet<string> = new Set()
const regionName = (r: { name: string; englishName: string }) => (language === 'en' ? r.englishName : r.name)
type AnyLayer = ThematicLayer<any>
const thematic = ATLAS_LAYERS.filter((l): l is AnyLayer => l.kind === 'thematic')

export default function AtlasPage() {
  const [params] = useSearchParams()
  const layer = thematic.find((l) => l.id === params.get('layer')) ?? thematic[0]
  return <Atlas key={layer.id} layer={layer} />
}

function Atlas({ layer }: { layer: AnyLayer }) {
  useTitle(tr('世界知識地圖', 'World Knowledge Atlas'))
  const data: unknown = layer.useData()
  const { base, error, retry } = useBaseMap()
  const { published } = useStore()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const map = useRef<MapHandle>(null)

  const themeId = params.get('theme')
  const theme = layer.themes.find((t) => t.id === themeId) ?? layer.themes[0]
  const code = params.get('c') ?? undefined
  const regionId = params.get('region') ?? ''
  const comparing = useMemo(() => (params.get('compare') ?? '').split(',').filter(Boolean).slice(0, layer.compare.max), [params, layer])
  const yearParam = Number(params.get('y'))
  const year = theme.timeline && params.get('y') && yearParam >= theme.timeline.from && yearParam <= NOW ? yearParam : undefined
  const [solo, setSolo] = useState<ReadonlySet<string>>(EMPTY)
  const [wide, setWide] = useState(() => matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    const m = matchMedia('(min-width: 1024px)')
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  const set = useCallback((patch: Record<string, string | undefined>) => {
    if (!stillAt('/atlas')) return
    setParams(() => {
      const next = liveParams()
      for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v); else next.delete(k)
      return next
    }, { replace: true })
  }, [setParams])

  const known = useMemo(() => layer.countries(data), [layer, data])
  const knownCodes = useMemo(() => new Set(known.map((c) => c.code)), [known])
  const nameOf = useCallback((id: string) => known.find((c) => c.code === id)?.name ?? base?.countryById.get(id)?.name ?? id, [known, base])
  const region = regions.find((r) => r.id === regionId)
  const group = CONTINENTS[regionId] ? regionId : undefined
  /** 地區篩選：範圍外的國家變淡 */
  const inScope = useCallback((id: string) => (region ? region.countries.includes(id) : group ? known.some((c) => c.code === id && c.group === group) : true), [region, group, known])

  const { fills, counts } = useMemo(() => {
    const fills = new Map<string, CountryFill>()
    const counts = new Map<string, number>()
    const colors = new Map(theme.buckets.map((b) => [b.id, b.color]))
    for (const c of base?.countries ?? []) {
      const v = theme.value(data, c.id, year)
      if (!v) continue
      if (v.certain !== false) counts.set(v.bucket, (counts.get(v.bucket) ?? 0) + 1)
      if (solo.size && !solo.has(v.bucket)) continue
      fills.set(c.id, { color: colors.get(v.bucket) ?? UNKNOWN_COLOR, faded: v.certain === false || !inScope(c.id), dot: knownCodes.has(c.id) })
    }
    return { fills, counts }
  }, [base, theme, data, year, solo, inScope, knownCodes])
  const outlined = useMemo(() => new Set([...(code ? [code] : []), ...comparing, ...(region && region.countries.length <= 12 ? region.countries : [])]), [code, comparing, region])
  const uncertain = year !== undefined && year < NOW

  const describe = useCallback((p: Pick) => {
    if (!p.country) return ''
    const v = theme.value(data, p.country.id, year)
    const label = v && theme.buckets.find((b) => b.id === v.bucket)?.label
    return [nameOf(p.country.id), label ?? tr('沒有資料', 'No data'), v?.note].filter(Boolean).join(' · ')
  }, [theme, data, year, nameOf])

  const goCountry = useCallback((c: Country) => {
    set({ c: c.id })
    const box = boxToBbox(c.shape.box)
    // 跨越換日線的國家外框會涵蓋整個世界，改以標籤位置為中心
    map.current?.fit(box[2] - box[0] > 180 ? [c.id === 'USA' ? -128 : 20, c.id === 'USA' ? 22 : 40, c.id === 'USA' ? -64 : 180, c.id === 'USA' ? 52 : 76] : box, { maxZoom: 12 })
  }, [set])
  const goRegion = (id: string) => {
    set({ region: id })
    const r = regions.find((x) => x.id === id)
    const box = r?.bbox ?? CONTINENT_BOX[id]
    if (box) map.current?.fit(box)
    else map.current?.world()
  }
  const compare = (id: string) => {
    const now = (liveParams().get('compare') ?? '').split(',').filter(Boolean)
    set({ compare: (now.includes(id) ? now.filter((x) => x !== id) : [...now, id].slice(-layer.compare.max)).join(',') })
  }

  const events = useMemo(() => theme.timeline?.events(data).sort((a, b) => a.date.localeCompare(b.date)) ?? [], [theme, data])
  const nearby = year === undefined ? [] : events.filter((e) => Number(e.date.slice(0, 4)) === year)
  const Panel = layer.Panel
  const panelOpen = !!code

  return (
    <div className="flex flex-col lg:h-dvh">
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界知識地圖', 'World Atlas') }]} />
      {layer.id === 'traffic' && <TrafficTabs />}
      <h1 className="sr-only">{tr(`世界知識地圖：${layer.name}`, `World Knowledge Atlas: ${layer.name}`)}</h1>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative h-[60dvh] min-h-[22rem] flex-1 overflow-hidden lg:h-auto lg:min-h-0">
          {error ? <div className="p-10 text-center"><p>{tr('地圖資料載入失敗。', 'The map data could not be loaded.')}</p><button type="button" className="btn mt-3" onClick={retry}>{tr('重試', 'Try again')}</button></div>
            : base ? (
              <MapCanvas
                ref={map} base={base} boundaries={NONE} year={year ?? NOW} style="modern" layers={MAP_LAYERS} markers={NONE} civilizations={NONE} routes={NONE} highlight={EMPTY} countries={outlined} outlines={NONE}
                inset={{ right: wide && panelOpen ? 384 : 0, bottom: 0 }} fills={fills} describe={describe}
                label={tr(`${layer.name}地圖：${theme.name}。方向鍵移動，加減號縮放；也可以用搜尋框選擇國家。`, `${layer.name} map: ${theme.name}. Arrow keys pan, plus and minus zoom; you can also pick a country with the search box.`)}
                onPick={(p) => set({ c: p.country?.id })} onEntity={() => undefined} onMany={() => undefined}
              />
            ) : <Loading label={tr('載入世界地圖…', 'Loading the world map…')} />}

          <div className="absolute left-3 top-3 z-20 flex w-[min(21rem,calc(100%-4.5rem))] flex-col gap-2">
            <CountrySearch countries={base?.countries ?? NONE} nameOf={nameOf} books={published} types={layer.types} onCountry={goCountry} onRegion={goRegion} onBook={(slug) => void navigate(`/book/${slug}`)} />
            <div className="flex flex-wrap gap-1.5">
              <LayerSwitcher current={layer.id} />
              <select className="input min-h-9 w-auto max-w-[10rem] py-1 text-sm shadow-soft" aria-label={tr('地區', 'Region')} value={regionId} onChange={(e) => goRegion(e.target.value)}>
                <option value="">{tr('全世界', 'Whole world')}</option>
                <optgroup label={tr('洲', 'Continents')}>{Object.keys(CONTINENT_BOX).filter((k) => known.some((c) => c.group === k)).map((k) => <option key={k} value={k}>{CONTINENTS[k]}</option>)}</optgroup>
                <optgroup label={tr('歷史文化地區', 'Historical regions')}>{regions.map((r) => <option key={r.id} value={r.id}>{regionName(r)}</option>)}</optgroup>
              </select>
            </div>
            <select className="input min-h-10 py-1 text-sm font-semibold shadow-soft" aria-label={tr('地圖主題', 'Map theme')} value={theme.id} onChange={(e) => { setSolo(EMPTY); set({ theme: e.target.value, y: undefined }) }}>
              {layer.themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          <div className="absolute top-3 z-10 flex flex-col gap-1.5" style={{ right: wide && panelOpen ? 'calc(24rem + 0.75rem)' : '0.75rem' }}>
            {([[tr('放大', 'Zoom in'), Plus, () => map.current?.zoomBy(1.7)], [tr('縮小', 'Zoom out'), Minus, () => map.current?.zoomBy(1 / 1.7)], [tr('顯示全世界', 'Show the whole world'), Globe2, () => map.current?.world()]] as const).map(([label, Icon, run]) => (
              <button key={label} type="button" className="btn btn-icon shadow-soft" aria-label={label} title={label} onClick={run}><Icon size={18} aria-hidden /></button>
            ))}
          </div>

          {comparing.length > 0 && (
            <div className="panel absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 p-2 text-sm shadow-lift" data-testid="compare-tray">
              {comparing.map((id) => <button key={id} type="button" className="chip min-h-8" onClick={() => compare(id)} aria-label={tr(`移除${nameOf(id)}`, `Remove ${nameOf(id)}`)}>{nameOf(id)}<X size={13} aria-hidden /></button>)}
              {comparing.length > 1 ? <Link to={layer.compare.to(comparing)} className="btn btn-primary min-h-9"><Scale size={15} aria-hidden />{tr('比較', 'Compare')}</Link> : <span className="px-1 text-ink-2">{tr('再選一個國家就能比較', 'Pick one more country to compare')}</span>}
            </div>
          )}
          {wide && panelOpen && <PanelBox onClose={() => set({ c: undefined })} className="absolute inset-y-0 right-0 z-10 w-[24rem] overflow-y-auto border-l border-line bg-surface shadow-lift"><Suspense fallback={<Loading />}><Panel data={data} code={code!} name={nameOf(code!)} theme={theme} year={year} comparing={comparing} onCompare={compare} /></Suspense></PanelBox>}
        </div>

        <section aria-label={tr('圖例', 'Legend')} className="border-t border-line bg-surface px-4 py-3 text-sm" data-testid="legend">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="mr-2 font-semibold">{theme.name}</span>
            {theme.buckets.map((b) => {
              const on = solo.has(b.id)
              return <button key={b.id} type="button" aria-pressed={on} onClick={() => setSolo((s) => { const n = new Set(s); if (on) n.delete(b.id); else n.add(b.id); return n })} className={`inline-flex min-h-8 items-center gap-2 rounded-md border px-2 ${on ? 'border-ink bg-sunken font-semibold' : 'border-transparent hover:bg-sunken'}`}><span aria-hidden className="size-3.5 rounded-sm" style={{ background: b.color }} />{b.label}<span className="tabular-nums text-ink-3">{counts.get(b.id) ?? 0}</span></button>
            })}
            <span className="inline-flex items-center gap-2 px-2 text-ink-2"><span aria-hidden className="size-3.5 rounded-sm" style={{ background: UNKNOWN_COLOR }} />{tr('沒有資料', 'No data')}</span>
            {uncertain && <span className="inline-flex items-center gap-2 px-2 text-ink-2"><span aria-hidden className="size-3.5 rounded-sm bg-ink/20" />{tr('淡色：現行資料，沒有這一年的紀錄', 'Pale: current data, no record for this year')}</span>}
            {theme.timeline && <button type="button" className="btn ml-auto min-h-9" aria-pressed={year !== undefined} onClick={() => set({ y: year === undefined ? String(NOW) : undefined })}><Clock size={15} aria-hidden />{year === undefined ? tr('查看過去年份', 'See past years') : tr('回到現行資料', 'Back to current data')}</button>}
          </div>
          {theme.timeline && year !== undefined && (
            <div className="mt-2">
              <label className="flex items-center gap-3"><span className="w-12 font-display text-lg font-bold tabular-nums">{year}</span><input type="range" className="flex-1 accent-[var(--moss)]" min={theme.timeline.from} max={NOW} value={year} aria-label={tr('年份', 'Year')} onChange={(e) => set({ y: e.target.value })} /></label>
              <p className="mt-1 text-ink-2" aria-live="polite">{nearby.length ? nearby.map((e) => `${e.date} ${nameOf(e.code)}${language === 'en' ? ' ' : ''}${e.label}`).join(tr('；', '; ')) : tr('這一年沒有查證到變更。', 'No checked change in this year.')}</p>
              {events.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{(events.length > 12 ? [] : events).map((e) => <button key={e.code} type="button" className="chip min-h-7" onClick={() => set({ y: e.date.slice(0, 4), c: e.code })}>{e.date.slice(0, 4)} {nameOf(e.code)}</button>)}</div>}
            </div>
          )}
          <p className="mt-1.5 text-xs text-ink-3">{theme.hint}{tr('。來源：', '. Source: ')}{theme.source}</p>
        </section>
      </div>
      {!wide && panelOpen && <PanelBox onClose={() => set({ c: undefined })} className="border-t border-line bg-surface"><Suspense fallback={<Loading />}><Panel data={data} code={code!} name={nameOf(code!)} theme={theme} year={year} comparing={comparing} onCompare={compare} /></Suspense></PanelBox>}
    </div>
  )
}
const CONTINENT_BOX: Record<string, [number, number, number, number]> = { asia: [60, -10, 150, 52], europe: [-11, 36, 40, 64], americas: [-130, -45, -35, 60], oceania: [110, -48, 180, 0], africa: [-20, -35, 52, 37] }

function PanelBox({ onClose, className, children }: { onClose(): void; className: string; children: React.ReactNode }) {
  return (
    <aside aria-label={tr('國家面板', 'Country panel')} className={className} data-testid="country-panel">
      <div className="sticky top-0 z-10 flex h-11 items-center justify-end bg-surface pr-2"><button type="button" className="btn btn-ghost btn-icon size-9" onClick={onClose} aria-label={tr('關閉面板', 'Close panel')}><X size={17} aria-hidden /></button></div>
      <div className="px-5 pb-6">{children}</div>
    </aside>
  )
}

function CountrySearch({ countries, nameOf, books, types, onCountry, onRegion, onBook }: { countries: readonly Country[]; nameOf(id: string): string; books: readonly { title: string; englishTitle: string; slug: string; type: string; metadata: Record<string, unknown> }[]; types: readonly string[]; onCountry(c: Country): void; onRegion(id: string): void; onBook(slug: string): void }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const id = useId()
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    const at = (...names: (string | undefined)[]) => Math.min(...names.map((n) => { const i = n?.toLowerCase().indexOf(s) ?? -1; return i < 0 ? 99 : i ? 2 : n!.length === s.length ? 0 : 1 }))
    const out: { rank: number; key: string; title: string; note: string; run(): void }[] = []
    for (const c of countries) { const rank = at(c.name, nameOf(c.id), c.id); if (rank < 99) out.push({ rank, key: c.id, title: nameOf(c.id), note: tr('國家或地區', 'Country or area'), run: () => onCountry(c) }) }
    for (const r of regions) { const rank = at(r.name, r.englishName); if (rank < 99) out.push({ rank: rank + 0.5, key: `r-${r.id}`, title: regionName(r), note: tr('地區', 'Region'), run: () => onRegion(r.id) }) }
    for (const b of books) if (types.includes(b.type)) { const rank = at(b.title, b.englishTitle, b.metadata.officialCode as string | undefined); if (rank < 99) out.push({ rank: rank + 3, key: b.slug, title: b.title, note: tr('書籍', 'Book'), run: () => onBook(b.slug) }) }
    return out.sort((a, b) => a.rank - b.rank).slice(0, 10)
  }, [q, countries, nameOf, books, types, onCountry, onRegion, onBook])
  const choose = (i: number) => { const h = hits[i]; if (h) { setQ(''); setActive(0); h.run() } }
  return (
    <div className="relative">
      <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-3 text-ink-3" />
      <input
        className="input pl-9 shadow-soft" role="combobox" aria-expanded={hits.length > 0} aria-controls={id} aria-activedescendant={hits.length ? `${id}-${active}` : undefined} aria-label={tr('搜尋國家、地區或標誌', 'Search countries, regions or signs')} placeholder={tr('搜尋國家、地區或標誌', 'Search countries, regions or signs')}
        value={q} onChange={(e) => { setQ(e.target.value); setActive(0) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') choose(active)
          else if (e.key === 'Escape') setQ('')
          else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (hits.length ? (i + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length : 0)) }
        }}
      />
      {q.trim() && (
        <ul id={id} role="listbox" aria-label={tr('搜尋結果', 'Search results')} className="panel absolute inset-x-0 top-11 z-30 max-h-72 overflow-auto p-1 shadow-lift">
          {hits.map((h, i) => <li key={h.key} id={`${id}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => { e.preventDefault(); choose(i) }} className={`flex cursor-pointer items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-sm ${i === active ? 'bg-sunken' : 'hover:bg-sunken'}`}><span>{h.title}</span><span className="shrink-0 text-xs text-ink-3">{h.note}</span></li>)}
          {!hits.length && <li className="px-3 py-2 text-sm text-ink-2">{tr('找不到符合的國家、地區或標誌', 'No matching country, region or sign')}</li>}
        </ul>
      )}
    </div>
  )
}
