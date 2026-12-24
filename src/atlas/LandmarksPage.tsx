/** 世界景觀地圖：依類型、洲與世界遺產篩選，點標記看摘要，再進入書籍。 */
import { ArrowRight, Globe2, Landmark as HeritageIcon, List, Map as MapIcon, Minus, Plus, Search, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Loading, useTitle } from '@/app/ui'
import { plural, tr } from '@/core/i18n'
import { isNatural, KIND_INFO, LANDMARK_COLLECTION, LANDMARK_CONTINENTS, LANDMARK_KINDS } from '@/core/landmark'
import { BookCover } from '@/covers/BookCover'
import { useStore } from '@/data/store'
import { MapCanvas, type MapHandle } from '@/history/MapCanvas'
import type { Layer } from '@/history/style'
import { liveParams, stillAt, useBaseMap } from '@/history/useHistory'
import { LayerSwitcher } from './common'
import { LandmarkPhoto } from './LandmarkPhoto'
import { countKinds, filterLandmarks, toLandmarks, type Landmark } from './landmarks'
import { CONTINENT_BOX, CONTINENTS } from './layers'

const MAP_LAYERS: ReadonlySet<Layer> = new Set(['terrain', 'modern'])
const NONE: never[] = []
const EMPTY: ReadonlySet<string> = new Set()

export default function LandmarksPage() {
  useTitle(tr('世界景觀地圖', 'World Landmarks Map'))
  const { published } = useStore()
  const { base, error, retry } = useBaseMap()
  const [params, setParams] = useSearchParams()
  const map = useRef<MapHandle>(null)
  const [many, setMany] = useState<Landmark[]>([])
  const [wide, setWide] = useState(() => matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    const m = matchMedia('(min-width: 1024px)')
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  const set = useCallback((patch: Record<string, string | undefined>) => {
    if (!stillAt('/atlas/landmarks')) return
    setParams(() => {
      const next = liveParams()
      for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v); else next.delete(k)
      return next
    }, { replace: true })
  }, [setParams])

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
  const arrived = useRef(false)
  useEffect(() => {
    if (!base || arrived.current || listing) return
    const id = setTimeout(() => {
      arrived.current = true
      if (!selected?.coords) return
      const [x, y] = selected.coords
      map.current?.fit([x - 12, Math.max(-85, y - 8), x + 12, Math.min(85, y + 8)], { maxZoom: 6 })
    }, 60)
    return () => clearTimeout(id)
  }, [base, selected, listing])

  const toggle = (k: string) => { const n = new Set(kinds); if (!n.delete(k)) n.add(k); set({ kind: [...n].join(',') }) }
  const goContinent = (id: string) => {
    set({ continent: id })
    const box = CONTINENT_BOX[id]
    if (box) map.current?.fit(box)
    else map.current?.world()
  }
  const open = !listing && (!!selected || many.length > 0)
  const panel = open && (
    <>
      <div className="sticky top-0 z-10 flex h-11 items-center justify-end bg-surface pr-2"><button type="button" className="btn btn-ghost btn-icon size-9" onClick={close} aria-label={tr('關閉面板', 'Close panel')}><X size={17} aria-hidden /></button></div>
      <div className="px-5 pb-6">
        {many.length ? <><h2 className="text-xl">{tr(`這附近有 ${many.length} 個景點`, `${many.length} landmarks here`)}</h2><Rows items={many} onPick={(l) => select(l.id)} /></> : selected && <Detail l={selected} />}
      </div>
    </>
  )
  const nothing = tr('沒有符合篩選的景點', 'No landmarks match these filters')

  return (
    <div className={`flex flex-col ${listing ? '' : 'lg:h-dvh'}`}>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界知識地圖', 'World Atlas'), to: '/atlas' }, { label: tr('景觀', 'Landmarks') }]} />
      <h1 className="sr-only">{tr('世界景觀地圖', 'World Landmarks Map')}</h1>
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2 sm:px-4">
        <LayerSwitcher current="landmarks" />
        <label className="relative min-w-0 flex-1 basis-52 sm:max-w-xs"><Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" /><input type="search" className="input min-h-9 py-1 pl-9" value={q} maxLength={80} onChange={(e) => set({ q: e.target.value })} aria-label={tr('搜尋景點或國家', 'Search landmarks or countries')} placeholder={tr('搜尋景點或國家', 'Search landmarks or countries')} /></label>
        <select className="input min-h-9 w-auto py-1 text-sm" aria-label={tr('洲', 'Continent')} value={continent} onChange={(e) => goContinent(e.target.value)}>
          <option value="">{tr('全世界', 'Whole world')}</option>{LANDMARK_CONTINENTS.map((k) => <option key={k} value={k}>{CONTINENTS[k]}</option>)}
        </select>
        <button type="button" className={`btn min-h-9 ${heritage ? 'border-ink bg-sunken font-semibold' : ''}`} aria-pressed={heritage} onClick={() => set({ heritage: heritage ? undefined : '1' })}><HeritageIcon size={15} aria-hidden />{tr('世界遺產', 'World Heritage')}</button>
        <button type="button" className="btn min-h-9" onClick={() => set({ view: listing ? undefined : 'list' })}>{listing ? <MapIcon size={15} aria-hidden /> : <List size={15} aria-hidden />}{listing ? tr('看地圖', 'Show map') : tr('看清單', 'Show list')}</button>
        <span className="text-sm text-ink-2" role="status" data-testid="landmark-count">{tr(`${shown.length} 個景點`, plural(shown.length, 'landmark'))}</span>
        {filtered && <button type="button" className="btn btn-ghost min-h-9" onClick={() => set({ q: undefined, continent: undefined, heritage: undefined, kind: undefined })}><X size={15} aria-hidden />{tr('清除篩選', 'Clear filters')}</button>}
      </div>

      {!listing && (
        <div className="relative h-[56dvh] min-h-[20rem] overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1">
          {error ? <div className="p-10 text-center"><p>{tr('地圖資料載入失敗。', 'The map data could not be loaded.')}</p><button type="button" className="btn mt-3" onClick={retry}>{tr('重試', 'Try again')}</button></div>
            : base ? (
              <MapCanvas<Landmark>
                ref={map} base={base} boundaries={NONE} year={2000} style="modern" layers={MAP_LAYERS} markers={markers} civilizations={NONE} routes={NONE} highlight={EMPTY} countries={outlined} outlines={NONE}
                selectedId={selected?.id} inset={{ right: wide && open ? 384 : 0, bottom: 0 }}
                label={tr('世界景觀地圖。方向鍵移動，加減號縮放；每個標記都是按鈕，也可以改看清單。', 'World landmarks map. Arrow keys pan, plus and minus zoom; every marker is a button, and a list view is available.')}
                onPick={close} onEntity={select} onMany={(items) => { set({ id: undefined }); setMany(items) }}
              />
            ) : <Loading label={tr('載入世界地圖…', 'Loading the world map…')} />}
          <div className="absolute top-3 z-10 flex flex-col gap-1.5" style={{ right: wide && open ? 'calc(24rem + 0.75rem)' : '0.75rem' }}>
            {([[tr('放大', 'Zoom in'), Plus, () => map.current?.zoomBy(1.7)], [tr('縮小', 'Zoom out'), Minus, () => map.current?.zoomBy(1 / 1.7)], [tr('顯示全世界', 'Show the whole world'), Globe2, () => map.current?.world()]] as const).map(([label, Icon, run]) => (
              <button key={label} type="button" className="btn btn-icon shadow-soft" aria-label={label} title={label} onClick={run}><Icon size={18} aria-hidden /></button>
            ))}
          </div>
          {!shown.length && base && <p className="panel absolute left-1/2 top-4 z-10 -translate-x-1/2 px-4 py-2 text-sm shadow-lift">{nothing}</p>}
          {wide && panel && <aside aria-label={tr('景點面板', 'Landmark panel')} data-testid="landmark-panel" className="absolute inset-y-0 right-0 z-10 w-[24rem] overflow-y-auto border-l border-line bg-surface shadow-lift">{panel}</aside>}
        </div>
      )}
      {!wide && panel && <aside aria-label={tr('景點面板', 'Landmark panel')} data-testid="landmark-panel" className="border-t border-line bg-surface">{panel}</aside>}

      <section aria-label={tr('圖例', 'Legend')} className={`border-line bg-surface px-3 py-2.5 text-sm sm:px-4 ${listing ? 'border-b' : 'border-t'}`} data-testid="legend">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {LANDMARK_KINDS.map((k) => {
            const on = kinds.has(k)
            return <button key={k} type="button" aria-pressed={on} onClick={() => toggle(k)} className={`inline-flex min-h-8 items-center gap-2 rounded-md border px-2 text-left ${on ? 'border-ink bg-sunken font-semibold' : 'border-transparent hover:bg-sunken'}`}><span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: KIND_INFO[k].color }} />{KIND_INFO[k].name}<span className="tabular-nums text-ink-3">{counts.get(k)}</span></button>
          })}
        </div>
        <p className="mt-1.5 text-xs text-ink-3">{tr('座標來自 Wikidata，世界遺產編號與 UNESCO 名錄核對過。', 'Coordinates come from Wikidata; World Heritage numbers are checked against the UNESCO list. ')}<Link className="underline underline-offset-4" to={`/library/${LANDMARK_COLLECTION}`}>{tr('到圖書館看整個館藏', 'Browse the whole collection in the library')}</Link></p>
      </section>

      {listing && <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6"><Rows items={shown} columns onPick={(l) => { arrived.current = false; set({ view: undefined, id: l.id }) }} />{!shown.length && <p className="py-10 text-center text-ink-2">{nothing}</p>}</div>}
    </div>
  )
}

function Rows({ items, onPick, columns = false }: { items: Landmark[]; onPick(l: Landmark): void; columns?: boolean }) {
  return (
    <ul className={columns ? 'grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3' : 'mt-3'} data-testid="landmark-list">
      {items.map((l) => (
        <li key={l.id} className="flex items-start gap-3 border-b border-line py-3">
          <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: l.pin.color }} />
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
        <div className="min-w-0"><h2 className="text-2xl leading-tight">{l.title}</h2>{l.englishTitle !== l.title && <p className="mt-0.5 text-sm text-ink-2">{l.englishTitle}</p>}<p className="mt-1.5 text-sm text-ink-2"><span aria-hidden className="mr-2 inline-block size-3 rounded-full align-[-1px]" style={{ background: l.pin.color }} />{l.pin.note}</p></div>
      </div>
      {l.photo && <LandmarkPhoto key={l.id} photo={l.photo} title={l.title} caption={l.photoCaption} className="mt-4" />}
      <p className="mt-4">{l.summary}</p>
      <dl className="mt-4 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
        {l.formed && <><dt className="text-ink-3">{isNatural(l.kind) ? tr('形成', 'Formed') : tr('年代', 'Date')}</dt><dd>{l.formed}</dd></>}
        {l.unescoId && <><dt className="text-ink-3">{tr('世界遺產', 'World Heritage')}</dt><dd><a href={`https://whc.unesco.org/en/list/${l.unescoId}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">{tr(`編號 ${l.unescoId}`, `No. ${l.unescoId}`)}</a></dd></>}
      </dl>
      <Link to={`/book/${l.slug}`} className="btn btn-primary mt-5">{isNatural(l.kind) ? tr('讀它的成因', 'Read how it formed') : tr('讀它的歷史', 'Read its history')}<ArrowRight size={16} aria-hidden /></Link>
    </div>
  )
}
