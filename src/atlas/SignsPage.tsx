/** 交通標誌圖鑑：依國家、分類、外形與查證狀態瀏覽；選擇一種意義時改為跨國並列。 */
import { ArrowLeft, Scale, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Empty, useDebounced, useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { SIGN_CATEGORIES, SIGN_CATEGORY_LABELS, SIGN_SHAPES, SIGN_SHAPE_LABELS } from '@/core/traffic'
import { liveParams } from '@/history/useHistory'
import { Status, TrafficFrame } from './common'
import { filterSigns, type SignEntry, type TrafficIndex } from './engine'
import { Flag, SignImage } from './figures'
import { useTraffic } from './useTraffic'

const PAGE = 60
export default function SignsPage() {
  useTitle(tr('交通標誌圖鑑', 'Traffic Sign Encyclopedia'))
  const ix = useTraffic()
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => setParams(() => { const n = liveParams(); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  const [text, setText] = useState(get('q'))
  const q = useDebounced(text, 150)
  const [limit, setLimit] = useState(PAGE)
  const country = get('country'), category = get('category'), shape = get('shape'), status = get('status'), same = get('same')
  const signs = useMemo(() => filterSigns(ix, { country, category, shape, status, q }), [ix, country, category, shape, status, q])
  const shared = useMemo(() => ix.semanticsWith(2), [ix])
  if (same) return <SameMeaning ix={ix} id={same} />
  const select = (key: string, label: string, options: [string, string][]) => (
    <label className="text-sm"><span className="label">{label}</span><select className="input" value={get(key)} onChange={(e) => { set(key, e.target.value); setLimit(PAGE) }}><option value="">{tr('全部', 'All')}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  )
  return (
    <TrafficFrame wide crumb={tr('標誌圖鑑', 'Signs')} title={tr('交通標誌圖鑑', 'Traffic Sign Encyclopedia')} intro={tr(`${ix.countries.length} 個國家與地區、${ix.signs.length} 個標誌。每個標誌都連到同一種意義在其他國家的樣子。`, `${ix.signs.length} signs from ${ix.countries.length} countries and areas. Every sign links to what other countries use for the same meaning.`)}>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <label className="col-span-2 text-sm lg:col-span-1"><span className="label">{tr('搜尋', 'Search')}</span><span className="relative block"><Search size={16} aria-hidden className="absolute left-3 top-3 text-ink-3" /><input className="input pl-9" value={text} onChange={(e) => { setText(e.target.value); setLimit(PAGE) }} placeholder={tr('名稱、編號或意義', 'Name, code or meaning')} /></span></label>
        {select('country', tr('國家', 'Country'), ix.countries.map((c) => [c.code, c.name]))}
        {select('category', tr('分類', 'Category'), SIGN_CATEGORIES.map((c) => [c, SIGN_CATEGORY_LABELS[c]]))}
        {select('shape', tr('外形', 'Shape'), SIGN_SHAPES.map((c) => [c, SIGN_SHAPE_LABELS[c]]))}
        {select('status', tr('查證', 'Verification'), [['verified', tr('已對照官方資料', 'Checked')], ['pending', tr('待查證', 'Not verified')]])}
      </div>
      <p className="mt-4 text-sm text-ink-2" role="status">{tr(`${signs.length} 個標誌`, `${signs.length} signs`)}</p>
      {signs.length ? (
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3" data-testid="sign-grid">{signs.slice(0, limit).map((s) => <li key={s.id}><SignTile ix={ix} s={s} /></li>)}</ul>
      ) : <div className="mt-4"><Empty title={tr('沒有符合條件的標誌', 'No signs match')}><button type="button" className="btn mt-2" onClick={() => { setText(''); setParams({}) }}>{tr('清除篩選', 'Clear filters')}</button></Empty></div>}
      {signs.length > limit && <button type="button" className="btn mt-5 w-full" onClick={() => setLimit(limit + PAGE * 2)}>{tr(`再顯示一些（還有 ${signs.length - limit} 個）`, `Show more (${signs.length - limit} left)`)}</button>}
      <h2 className="mt-12 text-2xl">{tr('同一個意思，不同國家的標誌', 'One meaning, many signs')}</h2>
      <div className="mt-3 flex flex-wrap gap-2">{shared.slice(0, 40).map((s) => <Link key={s.id} to={`/atlas/signs?same=${s.id}`} className="btn min-h-9">{s.name}<span className="text-ink-3">{new Set(s.signs.map((x) => x.code)).size}</span></Link>)}</div>
    </TrafficFrame>
  )
}

export function SignTile({ ix, s }: { ix: TrafficIndex; s: SignEntry }) {
  const c = ix.countryByCode.get(s.code)
  return (
    <Link to={`/book/${s.slug}`} className="panel flex h-full flex-col items-center px-3 pb-3 pt-4 text-center hover:border-ink-3">
      <SignImage sign={s} className="size-24" />
      <span className="mt-3 text-sm font-semibold leading-snug">{s.name}</span>
      <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-2"><Flag country={c} className="h-3" />{c?.name ?? s.code}{s.meta.officialCode && <span className="text-ink-3" data-original-name>{s.meta.officialCode}</span>}</span>
      <Status verified={s.verified} className="mt-1.5" />
    </Link>
  )
}

function SameMeaning({ ix, id }: { ix: TrafficIndex; id: string }) {
  const signs = ix.signsBySemantic.get(id) ?? []
  const s = ix.base.semantics.get(id)
  const codes = [...new Set(signs.map((x) => x.code))]
  const missing = ix.countries.filter((c) => !codes.includes(c.code))
  return (
    <TrafficFrame wide crumb={s?.name ?? id} title={s?.name ?? id} intro={s?.meaning}>
      <div className="mt-4 flex flex-wrap gap-2"><Link to="/atlas/signs" className="btn"><ArrowLeft size={15} aria-hidden />{tr('回到圖鑑', 'Back to the encyclopedia')}</Link>{codes.length > 1 && <Link to={`/atlas/compare?mode=sign&same=${id}&c=${codes.slice(0, 6).join(',')}`} className="btn btn-primary"><Scale size={15} aria-hidden />{tr('並排比較', 'Compare side by side')}</Link>}</div>
      {signs.length ? <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3" data-testid="sign-grid">{signs.map((x) => <li key={x.id}><SignTile ix={ix} s={x} /></li>)}</ul> : <div className="mt-6"><Empty title={tr('還沒有這個意義的標誌', 'No signs with this meaning yet')} /></div>}
      {missing.length > 0 && <p className="mt-6 text-sm text-ink-2">{tr('尚未收錄這個意義的國家（不代表當地沒有這種標誌）：', 'Countries without an entry for this meaning (this does not mean they have no such sign): ')}{missing.map((c) => c.name).join(tr('、', ', '))}</p>}
      {(s?.similar.length ?? 0) > 0 && <><h2 className="mt-10 text-xl">{tr('容易混淆的標誌', 'Easily confused with')}</h2><div className="mt-3 flex flex-wrap gap-2">{s!.similar.filter((x) => ix.signsBySemantic.has(x)).map((x) => <Link key={x} to={`/atlas/signs?same=${x}`} className="btn">{ix.semanticName(x)}</Link>)}</div></>}
    </TrafficFrame>
  )
}
