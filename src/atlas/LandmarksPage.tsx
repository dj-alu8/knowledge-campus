/** 世界景觀地圖：依類型、洲與世界遺產篩選，點標記看摘要，再進入書籍。 */
import { ArrowRight, Landmark as HeritageIcon, List, Map as MapIcon, Search, X } from 'lucide-react'
import { Fragment, useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { TopBar } from '@/app/Shell'
import { useTitle } from '@/app/ui'
import { useLocate, useUrlState } from '@/app/url'
import { UrlInput } from '@/app/UrlInput'
import { plural, tr } from '@/core/i18n'
import { isNatural, KIND_INFO, LANDMARK_COLLECTION, LANDMARK_CONTINENTS, LANDMARK_KINDS } from '@/core/landmark'
import { BookCover } from '@/covers/BookCover'
import { useStore } from '@/data/store'
import type { MapHandle } from '@/history/MapCanvas'
import { MapFrame, MapPanel, PanelBelow } from '@/history/MapFrame'
import type { Layer } from '@/history/style'
import { useBaseMap } from '@/history/useHistory'
import { CrossLinks } from '@/links/CrossLinks'
import { LayerSwitcher } from './common'
import { KindMark } from './KindMark'
import { LandmarkPhoto } from './LandmarkPhoto'
import { countKinds, filterLandmarks, toLandmarks, type Landmark } from './landmarks'
import { CONTINENT_BOX, CONTINENTS } from './layers'

const MAP_LAYERS: ReadonlySet<Layer> = new Set(['terrain', 'modern'])

export default function LandmarksPage() {
  useTitle(tr('世界景觀地圖', 'World Landmarks Map'))
  const { published } = useStore()
  const source = useBaseMap()
  const { base } = source
  const { params, set } = useUrlState()
  const map = useRef<MapHandle>(null)
  const [many, setMany] = useState<Landmark[]>([])

  const all = useMemo(() => toLandmarks(published), [published])
  const q = params.get('q') ?? '', continent = params.get('continent') ?? '', heritage = params.get('heritage') === '1', listing = params.get('view') === 'list'
  const kindParam = params.get('kind') ?? ''
  const kinds = useMemo(() => new Set(kindParam.split(',').filter(Boolean)), [kindParam])
  /** 圖例的數量不受類型篩選影響，才看得出每一類還有多少 */
  const scope = useMemo(() => filterLandmarks(all, { q, continent, heritage }), [all, q, continent, heritage])
  const shown = useMemo(() => filterLandmarks(scope, { kinds }), [scope, kinds])
  const counts = useMemo(() => countKinds(scope), [scope])
  const selected = all.find((l) => l.id === params.get('id'))
  // 從書籍或清單進來時，選到的景點即使不符合篩選也要看得到
  const markers = useMemo(() => (selected && !shown.includes(selected) ? [...shown, selected] : shown).filter((l) => l.coords), [shown, selected])
  const outlined = useMemo(() => new Set(selected?.codes), [selected])
  const filtered = !!(q || continent || heritage || kinds.size)

  const select = useCallback((id: string) => { setMany([]); set({ id }) }, [set])
  const close = () => { setMany([]); set({ id: undefined }) }
  // 從網址帶著景點進來，或由清單切回地圖時，移到該景點
  const locateAgain = useLocate(!!base && !listing, () => {
    setMany([])
    if (!selected?.coords) return
    const [x, y] = selected.coords
    map.current?.fit([x - 12, Math.max(-85, y - 8), x + 12, Math.min(85, y + 8)], { maxZoom: 6 })
  })

  const toggle = (k: string) => { const n = new Set(kinds); if (!n.delete(k)) n.add(k); set({ kind: [...n].join(',') }) }
  const goContinent = (id: string) => {
    set({ continent: id })
    const box = CONTINENT_BOX[id]
    if (box) map.current?.fit(box)
    else map.current?.world()
  }
  const open = !listing && (!!selected || many.length > 0)
  const panel = open && (
    <MapPanel label={tr('景點面板', 'Landmark panel')} testId="landmark-panel" onClose={close}>
      {many.length ? <><h2 className="text-xl">{tr(`這附近有 ${many.length} 個景點`, `${many.length} landmarks here`)}</h2><Rows items={many} onPick={(l) => select(l.id)} /></> : selected && <Detail l={selected} />}
    </MapPanel>
  )
  const nothing = tr('沒有符合篩選的景點', 'No landmarks match these filters')

  return (
    <div className={`flex flex-col ${listing ? '' : 'lg:h-dvh'}`}>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界知識地圖', 'World Atlas'), to: '/atlas' }, { label: tr('景觀', 'Landmarks') }]} />
      <h1 className="sr-only">{tr('世界景觀地圖', 'World Landmarks Map')}</h1>
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2 sm:px-4">
        <LayerSwitcher current="landmarks" />
        <label className="relative min-w-0 flex-1 basis-52 sm:max-w-xs"><Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" /><UrlInput type="search" className="input min-h-9 py-1 pl-9" value={q} maxLength={80} onValue={(v) => set({ q: v })} aria-label={tr('搜尋景點或國家', 'Search landmarks or countries')} placeholder={tr('搜尋景點或國家', 'Search landmarks or countries')} /></label>
        <select className="input min-h-9 w-auto py-1 text-sm" aria-label={tr('洲', 'Continent')} value={continent} onChange={(e) => goContinent(e.target.value)}>
          <option value="">{tr('全世界', 'Whole world')}</option>{LANDMARK_CONTINENTS.map((k) => <option key={k} value={k}>{CONTINENTS[k]}</option>)}
        </select>
        <button type="button" className={`btn min-h-9 ${heritage ? 'border-ink bg-sunken font-semibold' : ''}`} aria-pressed={heritage} onClick={() => set({ heritage: heritage ? undefined : '1' })}><HeritageIcon size={15} aria-hidden />{tr('世界遺產', 'World Heritage')}</button>
        <button type="button" className="btn min-h-9" onClick={() => set({ view: listing ? undefined : 'list' })}>{listing ? <MapIcon size={15} aria-hidden /> : <List size={15} aria-hidden />}{listing ? tr('看地圖', 'Show map') : tr('看清單', 'Show list')}</button>
        <span className="text-sm text-ink-2" role="status" data-testid="landmark-count">{tr(`${shown.length} 個景點`, plural(shown.length, 'landmark'))}</span>
        {filtered && <button type="button" className="btn btn-ghost min-h-9" onClick={() => set({ q: undefined, continent: undefined, heritage: undefined, kind: undefined })}><X size={15} aria-hidden />{tr('清除篩選', 'Clear filters')}</button>}
      </div>

      {!listing && (
        <MapFrame<Landmark>
          map={map} source={source} panel={panel} className="h-[56dvh] min-h-[20rem] lg:h-auto lg:min-h-0 lg:flex-1"
          layers={MAP_LAYERS} markers={markers} countries={outlined} selectedId={selected?.id}
          label={tr('世界景觀地圖。方向鍵移動，加減號縮放；每個標記都是按鈕，也可以改看清單。', 'World landmarks map. Arrow keys pan, plus and minus zoom; every marker is a button, and a list view is available.')}
          onPick={close} onEntity={select} onMany={(items) => { set({ id: undefined }); setMany(items) }}
        >
          {!shown.length && base && <p className="panel absolute left-1/2 top-4 z-10 -translate-x-1/2 px-4 py-2 text-sm shadow-lift">{nothing}</p>}
        </MapFrame>
      )}
      <PanelBelow panel={panel} />

      <section aria-label={tr('圖例', 'Legend')} className={`border-line bg-surface px-3 py-2.5 text-sm sm:px-4 ${listing ? 'border-b' : 'border-t'}`} data-testid="legend">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {LANDMARK_KINDS.map((k) => {
            const on = kinds.has(k)
            return <button key={k} type="button" aria-pressed={on} onClick={() => toggle(k)} className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2 text-left ${on ? 'border-ink bg-sunken font-semibold' : 'border-transparent hover:bg-sunken'}`}><KindMark pin={KIND_INFO[k]} />{KIND_INFO[k].name}<span className="tabular-nums text-ink-3">{counts.get(k)}</span></button>
          })}
        </div>
        <p className="mt-1.5 text-xs text-ink-3">{tr('座標來自 Wikidata，世界遺產編號與 UNESCO 名錄核對過。', 'Coordinates come from Wikidata; World Heritage numbers are checked against the UNESCO list. ')}<Link className="underline underline-offset-4" to={`/library/${LANDMARK_COLLECTION}`}>{tr('到圖書館看整個館藏', 'Browse the whole collection in the library')}</Link></p>
      </section>

      {listing && <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6"><Rows items={shown} columns onPick={(l) => { locateAgain(); set({ view: undefined, id: l.id }) }} />{!shown.length && <p className="py-10 text-center text-ink-2">{nothing}</p>}</div>}
    </div>
  )
}

function Rows({ items, onPick, columns = false }: { items: Landmark[]; onPick(l: Landmark): void; columns?: boolean }) {
  return (
    <ul className={columns ? 'grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3' : 'mt-3'} data-testid="landmark-list">
      {items.map((l) => (
        <li key={l.id} className="flex items-start gap-3 border-b border-line py-3">
          <KindMark pin={l.pin} className="mt-0.5" />
          <div className="min-w-0 flex-1"><Link to={`/book/${l.slug}`} className="font-semibold underline-offset-4 hover:underline">{l.title}</Link><p className="text-sm text-ink-2">{l.pin.note}</p></div>
          {l.coords && <button type="button" className="btn btn-ghost btn-icon size-9" aria-label={tr(`在地圖上看${l.title}`, `See ${l.title} on the map`)} onClick={() => onPick(l)}><MapIcon size={16} aria-hidden /></button>}
        </li>
      ))}
    </ul>
  )
}

function Detail({ l }: { l: Landmark }) {
  return (
    <div>
      <div className="flex gap-4">
        <div className="w-20 shrink-0"><BookCover book={l.book} /></div>
        <div className="min-w-0"><h2 className="text-2xl leading-tight">{l.title}</h2>{l.englishTitle !== l.title && <p className="mt-0.5 text-sm text-ink-2">{l.englishTitle}</p>}<p className="mt-1.5 text-sm text-ink-2"><KindMark pin={l.pin} className="mr-1.5 align-middle" />{l.pin.note}</p></div>
      </div>
      {l.photo && <LandmarkPhoto key={l.id} photo={l.photo} title={l.title} caption={l.photoCaption} className="mt-4" />}
      <p className="mt-4">{l.summary}</p>
      {l.highlight && <p className="mt-3 text-sm"><span className="font-semibold">{tr('看點', 'Look for')}</span>{tr('：', ': ')}{l.highlight}</p>}
      <dl className="mt-4 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm" data-testid="landmark-facts">
        {l.specs.map((s, i) => <Fragment key={i}><dt className="text-ink-3">{s.label}</dt><dd className="font-semibold">{s.value}</dd></Fragment>)}
        {l.formed && <><dt className="text-ink-3">{isNatural(l.kind) ? tr('形成', 'Formed') : tr('年代', 'Date')}</dt><dd>{l.formed}</dd></>}
        {l.unescoId && <><dt className="text-ink-3">{tr('世界遺產', 'World Heritage')}</dt><dd><a href={`https://whc.unesco.org/en/list/${l.unescoId}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">{tr(`編號 ${l.unescoId}`, `No. ${l.unescoId}`)}</a></dd></>}
      </dl>
      <Link to={`/book/${l.slug}`} className="btn btn-primary mt-5">{isNatural(l.kind) ? tr('讀它的成因', 'Read how it formed') : tr('讀它的歷史', 'Read its history')}<ArrowRight size={16} aria-hidden /></Link>
      <CrossLinks own="landmarks" id={l.id} codes={l.codes} coords={l.coords} names={[l.title]} />
    </div>
  )
}
