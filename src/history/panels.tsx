/** 地圖旁的面板：地區歷史、單一條目、同地點清單。 */
import { ArrowRight, BookOpen, ChevronDown, GitBranch, MapPin, Plus, Rows3 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { CONFIDENCE_LABELS, EVENT_KIND_LABELS, formatSpan, formatYear, isApproximate, parseHistoryDate, PRECISION_LABELS, ROUTE_KIND_LABELS, shortYear, stageAt, yearToText, type EventKind, type Region } from '@/core/history'
import { language, tr } from '@/core/i18n'
import { TYPE_LABELS } from '@/core/labels'
import { RELATION_LABELS } from '@/core/relationships'
import { CrossLinks } from '@/links/CrossLinks'
import type { Boundary } from './boundaries'
import type { HistoryEntity, HistoryIndex } from './engine'
import { contains, project, type Country } from './geo'

export const regionName = (r: Region) => (language === 'en' ? r.englishName : r.name)
export const spanOf = (e: HistoryEntity) => formatSpan(e.meta, e.ongoing)
export const typeOf = (e: HistoryEntity) => (e.type === 'historical-event' && e.kind ? EVENT_KIND_LABELS[e.kind as EventKind] : TYPE_LABELS[e.type])

export function Section({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <section className="border-t border-line pt-4">
      <h3 className="text-base">{title}</h3>
      {note && <p className="mt-0.5 text-xs text-ink-3">{note}</p>}
      <div className="mt-2">{children}</div>
    </section>
  )
}

export function EntityRow({ e, onOpen, active }: { e: HistoryEntity; onOpen(id: string): void; active?: boolean }) {
  return (
    <button type="button" onClick={() => onOpen(e.id)} className={`flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-sunken ${active ? 'bg-brass-soft' : ''}`}>
      <span className="w-[6.5rem] shrink-0 text-xs tabular-nums text-ink-3">{isApproximate(e.meta.datePrecision) && tr('約 ', 'c. ')}{formatYear(e.startYear)}</span>
      <span className="min-w-0 flex-1 text-ink">{e.title}</span>
    </button>
  )
}
const Rows = ({ list, onOpen, limit = 6, activeId }: { list: HistoryEntity[]; onOpen(id: string): void; limit?: number; activeId?: string }) => {
  const [all, setAll] = useState(false)
  return (
    <>
      <div className="-mx-2">{(all ? list : list.slice(0, limit)).map((e) => <EntityRow key={e.id} e={e} onOpen={onOpen} active={e.id === activeId} />)}</div>
      {list.length > limit && <button type="button" className="mt-1 text-sm font-medium text-moss-ink hover:underline" onClick={() => setAll(!all)}>{all ? tr('收合', 'Show less') : tr(`顯示全部 ${list.length} 筆`, `Show all ${list.length}`)}</button>}
    </>
  )
}
const Chips = ({ list, onOpen }: { list: HistoryEntity[]; onOpen(id: string): void }) => (
  <div className="flex flex-wrap gap-1.5">{list.map((e) => <button key={e.id} type="button" onClick={() => onOpen(e.id)} className="rounded-md border border-line bg-paper px-2.5 py-1 text-sm hover:border-ink-3">{e.title}</button>)}</div>
)

/* ---------- 地區 ---------- */
export interface Place { region?: Region; country?: Country; boundaries: Boundary[]; lonlat?: [number, number] }

export function RegionPanel({ index, place, year, periodId, entityId, onOpen, onPeriod, onRegion }: {
  index: HistoryIndex; place: Place; year: number; periodId?: string; entityId?: string
  onOpen(id: string): void; onPeriod(e: HistoryEntity): void; onRegion(id: string): void
}) {
  const { region, country } = place
  const id = region?.id ?? (country ? `country-${country.id}` : '')
  const history = useMemo(() => index.getHistoryByRegion(id), [index, id])
  // 點選的是某個國家、但資料以更大的地區整理時，另外列出位置在該國境內的條目
  const local = useMemo(() => (country && region && region.countries.length > 3 ? index.entities.filter((e) => e.coords && contains(country.shape, ...project(...e.coords))) : []), [index, country, region])
  const near = useMemo(() => index.getEventsAround(year, id), [index, id, year])
  const now = (list: HistoryEntity[]) => list.filter((e) => e.startYear <= year && e.endYear >= year)
  const current = now(history.timeline)
  const civs = region ? index.getRelatedCivilizations(region.id) : []
  const books = [...history.polities, ...history.people].filter((e) => e.importance === 1)

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-2xl">{region ? regionName(region) : (country?.name ?? tr('海域', 'Open water'))}</h2>
        {region && language === 'zh' && <p className="text-sm text-ink-3">{region.englishName}</p>}
        {region && region.names.length > 0 && <p className="mt-1 text-sm text-ink-2">{tr('歷史名稱：', 'Historical names: ')}{(language === 'en' ? region.namesEn : region.names).join(tr('、', ', '))}</p>}
        {country && <p className="mt-1 text-sm text-ink-2">{tr(`選取位置：今日的${country.name}`, `Selected place: ${country.name} today`)}</p>}
      </header>

      <div className="rounded-lg bg-brass-soft px-3.5 py-3">
        <p className="text-sm font-semibold text-brass-ink">{formatYear(year)}</p>
        {place.boundaries.length > 0
          ? place.boundaries.map((b) => <p key={b.id} className="mt-1 text-sm"><span className="font-semibold">{b.title}</span><span className="text-ink-2">{tr(`（疆界版本 ${shortYear(b.from)}–${shortYear(b.to)}）`, ` (boundary version ${shortYear(b.from)}–${shortYear(b.to)})`)}</span></p>)
          : <p className="mt-1 text-sm text-ink-2">{place.lonlat ? tr('這個位置在該年份沒有疆界資料。可能是沒有國家組織，也可能是資料集未收錄。', 'No boundary data here for this year. There may have been no state, or the dataset may not cover it.') : tr('點地圖上的位置，可以查看當時屬於哪個政權。', 'Click a spot on the map to see which polity held it.')}</p>}
        {current.length > 0 && <p className="mt-1 text-sm text-ink-2">{tr('時期：', 'Period: ')}{current.map((e) => e.title).join(tr('、', ', '))}</p>}
      </div>

      {region && <p className="text-[0.95rem] leading-relaxed text-ink-2">{language === 'en' ? region.summaryEn : region.summary}</p>}

      {near.length > 0 && <Section title={tr('這個時期前後的事件', 'Events around this time')}><Rows list={near} onOpen={onOpen} activeId={entityId} /></Section>}

      {history.timeline.length > 0 && (
        <Section title={tr('地區時間線', 'Region timeline')} note={tr('點選時期會移動地圖並把時間範圍設為該時期。時期可以重疊。', 'Choosing a period moves the map and sets the time range. Periods may overlap.')}>
          <PeriodList index={index} periods={history.timeline} year={year} openId={periodId} onPeriod={onPeriod} onOpen={onOpen} />
        </Section>
      )}
      {local.length > 0 && <Section title={tr(`位於今日${country!.name}境內`, `Within ${country!.name} today`)}><Rows list={local} onOpen={onOpen} activeId={entityId} /></Section>}
      {history.events.length > 0 && <Section title={tr('重要事件', 'Major events')}><Rows list={history.events} onOpen={onOpen} activeId={entityId} /></Section>}
      {history.polities.length > 0 && <Section title={tr('相關政權', 'Polities')}><Chips list={history.polities.filter((e) => e.type !== 'civilization')} onOpen={onOpen} /></Section>}
      {civs.length > 0 && <Section title={tr('相關文明', 'Civilizations')}><Chips list={civs} onOpen={onOpen} /></Section>}
      {history.people.length > 0 && <Section title={tr('重要人物', 'People')}><Chips list={history.people} onOpen={onOpen} /></Section>}
      {region && region.neighbors.length > 0 && (
        <Section title={tr('相鄰地區', 'Neighbouring regions')}>
          <div className="flex flex-wrap gap-1.5">{region.neighbors.map((n) => <button key={n} type="button" onClick={() => onRegion(n)} className="rounded-md border border-line bg-paper px-2.5 py-1 text-sm hover:border-ink-3">{regionName(index.regionById.get(n)!)}</button>)}</div>
        </Section>
      )}
      <CrossLinks own="museum" codes={country ? [country.id] : (region?.countries ?? [])} />
      <Section title={tr('延伸閱讀', 'Further reading')}>
        <div className="flex flex-col gap-1">
          {books.slice(0, 5).map((e) => <Link key={e.id} to={`/book/${e.id}`} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-moss-ink hover:underline"><BookOpen size={15} aria-hidden />{e.title}</Link>)}
          {region && <Link to={`/museum/compare?regions=${[region.id, ...region.neighbors.slice(0, 2)].join(',')}&year=${yearToText(year).replace(' ', '')}`} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-moss-ink hover:underline"><Rows3 size={15} aria-hidden />{tr('與鄰近地區並列比較', 'Compare with neighbouring regions')}</Link>}
          <Link to={`/studio/new?${new URLSearchParams({ collection: 'world-history', type: 'historical-event', year: yearToText(year), ...(place.lonlat ? { at: place.lonlat.map((v) => v.toFixed(3)).join(',') } : {}), ...(region ? { region: region.id } : {}) })}`} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-moss-ink hover:underline"><Plus size={15} aria-hidden />{place.lonlat ? tr('在這個位置新增事件', 'Add an event here') : tr('為這個地區新增事件', 'Add an event for this region')}</Link>
          {!region && !books.length && <p className="text-sm text-ink-3">{tr('館藏目前沒有這個地區的整理。你可以在工作室新增歷史條目。', 'The library has nothing on this region yet. You can add entries in the studio.')}</p>}
        </div>
      </Section>
    </div>
  )
}

/** 時期清單。被包含的時期內縮；右側長條顯示它在整段歷史中的位置 */
function PeriodList({ index, periods, year, openId, onPeriod, onOpen }: { index: HistoryIndex; periods: HistoryEntity[]; year: number; openId?: string; onPeriod(e: HistoryEntity): void; onOpen(id: string): void }) {
  const ids = new Set(periods.map((p) => p.id))
  const from = Math.max(-3500, Math.min(...periods.map((p) => p.start))), to = Math.max(...periods.map((p) => p.end))
  // 史前時代極長，位置以平方根壓縮，近代的時期才看得出差異
  const pos = (y: number) => 1 - Math.sqrt(Math.max(0, to - Math.max(from, y)) / Math.max(1, to - from))
  return (
    <ol className="-mx-2">
      {periods.map((p) => {
        const nested = index.outgoingOf(p.id).some((e) => e.type === 'part-of' && ids.has(e.to))
        const open = p.id === openId
        const live = p.startYear <= year && p.endYear >= year
        const events = open ? index.getEventsInRange(p.startYear, p.endYear, p.regionIds[0]) : []
        return (
          <li key={p.id} className={nested ? 'pl-4' : ''}>
            <button type="button" aria-expanded={open} onClick={() => onPeriod(p)} className={`block w-full rounded-md px-2 py-1.5 text-left hover:bg-sunken ${open ? 'bg-moss-soft' : ''}`}>
              <span className="flex items-baseline gap-2">
                <span className={`min-w-0 flex-1 text-sm ${live ? 'font-semibold text-moss-ink' : 'text-ink'}`}>{p.title}</span>
                <span className="shrink-0 text-xs tabular-nums text-ink-3">{shortYear(p.startYear)}–{p.ongoing ? tr('今', 'now') : shortYear(p.endYear)}</span>
                <ChevronDown size={14} aria-hidden className={`shrink-0 self-center text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} />
              </span>
              <span className="relative mt-1 block h-1 rounded bg-sunken" aria-hidden>
                <span className={`absolute inset-y-0 rounded ${live ? 'bg-moss' : 'bg-moss/45'}`} style={{ left: `${pos(p.start) * 100}%`, right: `${(1 - pos(p.end)) * 100}%`, minWidth: 3 }} />
              </span>
            </button>
            {open && (
              <div className="mx-2 mb-2 mt-1 space-y-2 border-l border-moss pl-3 text-sm">
                <p className="text-ink-2">{p.summary}</p>
                {p.meta.dateUncertainty && <p className="text-xs text-ink-3">{tr('年代：', 'Dates: ')}{p.meta.dateUncertainty}</p>}
                {events.length > 0 && <Rows list={events} onOpen={onOpen} limit={5} />}
                <Link to={`/book/${p.id}`} className="inline-flex items-center gap-1.5 font-medium text-moss-ink hover:underline"><BookOpen size={14} aria-hidden />{tr('閱讀這個時期', 'Read about this period')}</Link>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* ---------- 單一條目 ---------- */
export function EntityPanel({ index, e, year, heldBy, onOpen, onRegion, onLocate, onYear }: { index: HistoryIndex; e: HistoryEntity; year: number; heldBy: Boundary[]; onYear(y: number): void; onOpen(id: string): void; onRegion(id: string): void; onLocate(e: HistoryEntity): void }) {
  const place = e.type === 'historical-place'
  const alive = e.startYear <= year && e.endYear >= year
  // 存續很久的條目，「當時」指目前年份，而不是它最早的年代
  const long = e.type !== 'historical-event' && e.type !== 'historical-person' && e.endYear - e.startYear > 60
  const contemporaries = index.getContemporaryEvents(e.id, undefined, 8, long && alive ? year : undefined)
  const region = e.regionIds[0]
  // 同一地區（例如整個非洲）可能同時有許多政權：只列出疆界涵蓋此地，或資料中明確相關的政權
  const heldKeys = new Set(heldBy.flatMap((b) => [b.key, ...b.parents]))
  const linked = new Set([...(e.meta.polityIds ?? []), ...(e.meta.civilizationIds ?? [])])
  const applies = (p: HistoryEntity) => p.type === 'historical-period' || (heldKeys.size > 0 && p.meta.geometryRefs?.length ? p.meta.geometryRefs.some((k) => heldKeys.has(k)) : linked.has(p.id))
  const periods = place && region ? index.getHistoryByRegion(region).timeline.filter((p) => p.startYear <= year && p.endYear >= year && applies(p)) : []
  const around = place && region ? index.getEventsAround(year, region) : []
  const here = place && e.coords ? index.near(e.coords, 0.6).filter((x) => x.type === 'historical-event').sort((a, b) => a.start - b.start) : []
  const stage = place ? stageAt(e.meta.stages, year) : undefined
  const holders = [...new Set(heldBy.map((b) => b.title))]
  const groups = new Map<string, HistoryEntity[]>()
  for (const x of index.edgesOf(e.id)) {
    const out = x.from === e.id
    const other = index.byId.get(out ? x.to : x.from)
    if (!other) continue
    const label = RELATION_LABELS[x.type][out ? 'out' : 'in']
    const list = groups.get(label) ?? []
    if (!list.includes(other)) groups.set(label, [...list, other])
  }
  const polities = (e.meta.polityIds ?? []).flatMap((x) => index.byId.get(x) ?? [])
  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-ink-3">{typeOf(e)}{e.meta.routeKind && ` · ${ROUTE_KIND_LABELS[e.meta.routeKind]}`}</p>
        <h2 className="mt-0.5 text-2xl">{e.title}</h2>
        {language === 'zh' && e.englishTitle && <p className="text-sm text-ink-3">{e.englishTitle}</p>}
        {place ? <p className="mt-1 text-sm text-ink-2">{tr('存在期間：', 'In existence: ')}{spanOf(e)}</p> : <p className="mt-2 font-semibold text-brass-ink">{spanOf(e)}</p>}
        <p className="text-xs text-ink-3">{PRECISION_LABELS[e.meta.datePrecision ?? 'year']} · {CONFIDENCE_LABELS[e.meta.confidence ?? 'medium']}</p>
        {e.meta.placeName && <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-2"><MapPin size={14} aria-hidden />{e.meta.placeName}</p>}
      </header>
      {place && (
        <div className="rounded-lg bg-brass-soft px-3.5 py-3" data-testid="place-now">
          <p className="font-semibold text-brass-ink">{tr(`${formatYear(year)}的${e.title}`, `${e.title} in ${formatYear(year)}`)}</p>
          {alive
            ? <>
              {stage && <p className="mt-1 leading-relaxed">{stage.text}</p>}
              <p className="mt-1 text-sm">{holders.length ? <>{tr('當時屬於：', 'Held by: ')}<span className="font-semibold">{holders.join(tr('、', ', '))}</span></> : tr('這一年沒有疆界資料。', 'No boundary data for this year.')}</p>
              {periods.length > 0 && <div className="mt-2 text-sm"><p className="mb-1 text-ink-2">{tr('所處時期', 'Period')}</p><Chips list={periods} onOpen={onOpen} /></div>}
            </>
            : <p className="mt-1 text-sm text-ink-2">{tr('這一年不在它的存在期間內。', 'This year is outside the time it existed.')}</p>}
        </div>
      )}
      <div>{place && <p className="mb-1 text-sm text-ink-3">{tr('整體介紹（不限這一年）', 'Overview (all periods)')}</p>}<p className="leading-relaxed">{e.summary}</p></div>
      {e.meta.dateUncertainty && <p className="rounded-lg bg-sunken px-3 py-2 text-sm text-ink-2">{tr('年代說明：', 'About the date: ')}{e.meta.dateUncertainty}</p>}
      {e.meta.disputed && <p className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral-ink">{tr('爭議：', 'Disputed: ')}{e.meta.disputed}</p>}
      <div className="flex flex-wrap gap-2">
        <Link to={`/book/${e.id}`} className="btn btn-primary"><BookOpen size={16} aria-hidden />{tr('閱讀', 'Read')}</Link>
        <Link to={`/museum/graph/${e.id}`} className="btn"><GitBranch size={16} aria-hidden />{tr('因果與關聯', 'Causes and links')}</Link>
        <button type="button" className="btn" onClick={() => onLocate(e)}><MapPin size={16} aria-hidden />{tr('在地圖上定位', 'Show on map')}</button>
      </div>
      {place && e.meta.stages && (
        <Section title={tr('各時期沿革', 'Through the ages')} note={tr('點選可把時間移到那個時期。', 'Choose one to move the map to that time.')}>
          <ol className="-mx-2">{e.meta.stages.map((s) => {
            const a = parseHistoryDate(s.startDate)!.year, b = s.endDate ? parseHistoryDate(s.endDate)!.year : null
            return (
              <li key={a}>
                <button type="button" aria-current={s === stage ? 'time' : undefined} onClick={() => onYear(Math.round((a + (b ?? e.endYear)) / 2))} className={`block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-sunken ${s === stage ? 'bg-brass-soft' : ''}`}>
                  <span className="block text-xs tabular-nums text-ink-3">{shortYear(a)}–{b === null ? tr('今', 'now') : shortYear(b)}</span>{s.text}
                </button>
              </li>
            )
          })}</ol>
        </Section>
      )}
      {around.length > 0 && <Section title={tr(`${formatYear(year)}前後的事件`, `Events around ${formatYear(year)}`)} note={tr('同一地區的事件，不一定發生在這座城市。', 'From the same region, not necessarily in this city.')}><Rows list={around} onOpen={onOpen} /></Section>}
      {here.length > 0 && <Section title={tr('發生在這裡與附近的事件', 'Events here and nearby')}><Rows list={here} onOpen={onOpen} /></Section>}
      {[...groups].map(([label, list]) => <Section key={label} title={label}><Chips list={list} onOpen={onOpen} /></Section>)}
      {polities.length > 0 && <Section title={place ? tr('歷來相關政權', 'Polities over time') : tr('相關政權', 'Polities')}><Chips list={polities} onOpen={onOpen} /></Section>}
      {e.regionIds.length > 0 && (
        <Section title={tr('地區', 'Regions')}>
          <div className="flex flex-wrap gap-1.5">{e.regionIds.flatMap((r) => index.regionById.get(r) ?? []).map((r) => <button key={r.id} type="button" onClick={() => onRegion(r.id)} className="flex items-center gap-1 rounded-md border border-line bg-paper px-2.5 py-1 text-sm hover:border-ink-3">{regionName(r)}<ArrowRight size={13} aria-hidden /></button>)}</div>
        </Section>
      )}
      {contemporaries.length > 0 && <Section title={tr('同一時期，世界其他地方', 'Meanwhile, elsewhere')} note={tr('只表示時間相近，不代表有因果關係。', 'Close in time only; this does not imply cause and effect.')}><Rows list={contemporaries} onOpen={onOpen} limit={5} /></Section>}
      <CrossLinks own="museum" id={e.id} coords={e.coords} names={[e.title]} />
    </div>
  )
}
