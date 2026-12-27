/** 比較 2 到 6 個國家：國家、標誌、號誌、標線四種模式，不同的地方會標示出來。 */
import { X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useTitle } from '@/app/ui'
import { useUrlState } from '@/app/url'
import { tr } from '@/core/i18n'
import { BUOYAGE_LABELS, gaugeText, isVerified, PERMISSION_LABELS, RAIL_SIDE_LABELS, ROAD_CLASSES, ROAD_CLASS_LABELS, SIDE_LABELS, SIGNAL_KINDS, SIGNAL_KIND_LABELS, SIGN_COLOR_LABELS, SIGN_SHAPE_LABELS, SIGN_STANDARD_LABELS, TRAITS, type ItemSource, type SignalKind, type Trait } from '@/core/traffic'
import { SignalPlayer } from './blocks'
import { Status, TrafficFrame } from './common'
import type { TrafficCountry, TrafficIndex } from './engine'
import { Flag, MarkingFigure, SignImage } from './figures'
import { useTraffic } from './useTraffic'

const MODES = { country: tr('國家', 'Countries'), sign: tr('標誌', 'Signs'), signal: tr('號誌', 'Signals'), marking: tr('標線', 'Markings') }
type Mode = keyof typeof MODES
const MAX = 6
/** 一列：顯示內容與用來判斷是否相同的文字；沒有資料時 text 為 undefined */
interface Row { label: string; /** 整段說明：措辭不同不等於規定不同，不自動判定 */ prose?: boolean; cells: { text?: string; view?: ReactNode }[] }
const JOIN = tr('、', ', ')

export default function ComparePage() {
  useTitle(tr('比較各國交通', 'Compare traffic'))
  const ix = useTraffic()
  const { params, set } = useUrlState()
  const [onlyDiff, setOnlyDiff] = useState(false)
  const mode: Mode = (params.get('mode') ?? '') in MODES ? (params.get('mode') as Mode) : 'country'
  const asked = (params.get('c') ?? 'TWN,JPN,GBR').split(',')
  const chosen = [...new Set(asked)].flatMap((c) => ix.countryByCode.get(c) ?? []).slice(0, MAX)
  const setCodes = (codes: string[]) => set({ c: codes.join(',') })

  const semantics = useMemo(() => ix.semanticsWith(2), [ix])
  const same = params.get('same') ?? 'stop'
  const kind = (params.get('kind') ?? 'vehicle') as SignalKind
  const line = params.get('line') ?? 'centre-solid'

  const rows = mode === 'country' ? countryRows(ix, chosen) : mode === 'sign' ? signRows(ix, chosen, same) : mode === 'signal' ? signalRows(ix, chosen, kind) : markingRows(ix, chosen, line)
  const differs = (r: Row) => !r.prose && new Set(r.cells.flatMap((c) => c.text ?? [])).size > 1
  const visible = onlyDiff ? rows.filter((r) => differs(r) || (r.prose && r.cells.filter((c) => c.text).length > 1)) : rows
  const diffs = rows.filter(differs)
  return (
    <TrafficFrame wide crumb={tr('比較', 'Compare')} title={tr('比較各國交通', 'Compare traffic')} intro={tr('選 2 到 6 個國家。標上色塊的列表示各國不同；灰色代表還沒有資料，不列入比較。', 'Pick 2 to 6 countries. Shaded rows differ between countries. Grey means there is no data yet, and it is not compared.')}>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={tr('比較模式', 'Mode')}>{(Object.keys(MODES) as Mode[]).map((m) => <button key={m} type="button" className="btn" aria-pressed={mode === m} onClick={() => set({ mode: m })}>{MODES[m]}</button>)}</div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {chosen.map((c) => <button key={c.code} type="button" className="chip min-h-9 px-3 text-sm" disabled={chosen.length <= 1} onClick={() => setCodes(chosen.filter((x) => x !== c).map((x) => x.code))} aria-label={tr(`移除${c.name}`, `Remove ${c.name}`)}><Flag country={c} className="h-3.5" />{c.name}<X size={14} aria-hidden /></button>)}
        {chosen.length < MAX && <select className="input min-h-9 w-auto py-1 text-sm" aria-label={tr('加入國家', 'Add a country')} value="" onChange={(e) => e.target.value && setCodes([...chosen.map((x) => x.code), e.target.value])}><option value="">{tr('＋ 加入國家', '+ Add a country')}</option>{ix.countries.filter((c) => !chosen.includes(c)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select>}
        {mode === 'sign' && <select className="input min-h-9 w-auto max-w-full py-1 text-sm" aria-label={tr('標誌', 'Sign')} value={same} onChange={(e) => set({ same: e.target.value })}>{semantics.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
        {mode === 'signal' && <select className="input min-h-9 w-auto py-1 text-sm" aria-label={tr('號誌種類', 'Signal type')} value={kind} onChange={(e) => set({ kind: e.target.value })}>{SIGNAL_KINDS.filter((k) => ix.signals.some((s) => s.meta.kind === k)).map((k) => <option key={k} value={k}>{SIGNAL_KIND_LABELS[k]}</option>)}</select>}
        {mode === 'marking' && <select className="input min-h-9 w-auto py-1 text-sm" aria-label={tr('標線種類', 'Marking')} value={line} onChange={(e) => set({ line: e.target.value })}>{[...ix.markingsByKind.keys()].map((k) => <option key={k} value={k}>{ix.base.markingKinds.get(k) ?? k}</option>)}</select>}
        <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[var(--moss)]" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />{tr('只看不同的地方', 'Differences only')}</label>
      </div>
      {chosen.length < 2 && <p className="mt-4 rounded-lg bg-brass-soft px-4 py-2 text-sm text-brass-ink">{tr('請再加入至少一個國家。', 'Add at least one more country.')}</p>}
      <p className="mt-4 text-sm" data-testid="difference-summary">{diffs.length ? <>{tr('主要差異：', 'Main differences: ')}<b>{diffs.slice(0, 6).map((d) => d.label).join(JOIN)}</b>{diffs.length > 6 && tr(`，另有 ${diffs.length - 6} 項`, `, and ${diffs.length - 6} more`)}</> : tr('目前的資料沒有顯示出差異。', 'The current data shows no differences.')}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-left text-sm" style={{ minWidth: `${8 + chosen.length * 12}rem` }} data-testid="compare-table">
          <thead><tr><th className="sticky left-0 z-10 w-28 bg-paper" />{chosen.map((c) => <th key={c.code} scope="col" className="px-3 pb-3 align-bottom"><Link to={`/atlas/country/${c.code}`} className="flex items-center gap-2 text-base font-bold hover:underline"><Flag country={c} className="h-4" />{c.name}</Link></th>)}</tr></thead>
          <tbody>{visible.map((r) => { const d = differs(r); return <tr key={r.label} className={`border-t border-line align-top ${d ? 'bg-brass-soft/50' : ''}`} data-differs={d || undefined}><th scope="row" className={`sticky left-0 z-10 py-3 pl-2 pr-3 font-medium ${d ? 'bg-brass-soft' : 'bg-paper text-ink-2'}`}>{r.label}{d && <span className="block text-xs font-normal text-brass-ink">{tr('不同', 'Differs')}</span>}</th>{r.cells.map((c, i) => <td key={chosen[i].code} className="px-3 py-3">{c.view ?? c.text ?? <span className="text-ink-3">{tr('沒有資料', 'No data')}</span>}</td>)}</tr> })}</tbody>
        </table>
      </div>
    </TrafficFrame>
  )
}

function countryRows(ix: TrafficIndex, list: TrafficCountry[]): Row[] {
  const row = (label: string, of: (c: TrafficCountry) => Row['cells'][number]): Row => ({ label, cells: list.map(of) })
  const checked = (text: string | undefined, source?: ItemSource): Row['cells'][number] => ({ text, view: text && !isVerified(source) ? <>{text}<span className="block"><Status verified={false} /></span></> : undefined })
  const sign = (id: string) => row(ix.semanticName(id), (c) => { const s = ix.signFor(c.code, id); return s ? { text: `${s.meta.shape} ${s.meta.colors?.join()}`, view: <Link to={`/book/${s.slug}`}><SignImage sign={s} className="size-20" /></Link> } : {} })
  const topics = [...new Set(ix.rules.filter((r) => list.some((c) => c.code === r.code)).map((r) => r.meta.topic))]
  return [
    row(tr('行駛方向', 'Driving side'), (c) => { const s = ix.sideAt(c.code); return s ? { text: SIDE_LABELS[s.side] } : {} }),
    row(tr('速度單位', 'Speed unit'), (c) => ({ text: c.profile?.meta.speedUnit })),
    row(tr('標誌體系', 'Sign system'), (c) => { const s = c.profile?.meta.signStandard; return { text: s && SIGN_STANDARD_LABELS[s] } }),
    ...ROAD_CLASSES.filter((r) => list.some((c) => c.profile?.meta.speedLimits?.some((l) => l.road === r))).map((r) => row(ROAD_CLASS_LABELS[r], (c) => {
      const all = c.profile?.meta.speedLimits?.filter((l) => l.road === r) ?? []
      return all.length ? { text: all.map((l) => (l.value ? `${l.value} ${l.unit}` : tr('依地區', 'Varies'))).join(' / '), view: all.map((l, i) => <p key={i} className={i ? 'mt-2' : ''}><b className="tabular-nums">{l.value ? `${l.value} ${l.unit}` : tr('依地區', 'Varies')}</b>{l.jurisdiction && <span className="ml-1.5 text-xs text-ink-2">{l.jurisdiction}</span>}<span className="block text-xs text-ink-2">{l.note}</span>{l.verification !== 'verified' && <Status verified={false} />}</p>) } : {}
    })),
    ...(Object.keys(TRAITS) as Trait[]).map((t) => row(TRAITS[t].label, (c) => { const v = c.profile?.meta.traits?.[t]; return { text: v && (TRAITS[t].values as Record<string, string>)[v] } })),
    row(tr('火車行駛方向', 'Trains run on'), (c) => { const r = c.profile?.meta.rail; return checked(r?.side && RAIL_SIDE_LABELS[r.side], r?.sideSource) }),
    row(tr('火車與汽車', 'Trains and cars'), (c) => { const o = ix.railOpposite(c.code); return checked(o === undefined ? undefined : o ? tr('方向相反', 'Opposite sides') : tr('方向相同', 'Same side'), c.profile?.meta.rail?.sideSource) }),
    row(tr('軌距', 'Track gauge'), (c) => { const r = c.profile?.meta.rail; return checked(r?.gauges && gaugeText(r.gauges), r?.gaugeSource) }),
    row(tr('海上浮標', 'Sea marks'), (c) => { const s = c.profile?.meta.maritime; return s?.buoyage === 'none' ? { text: BUOYAGE_LABELS.none } : checked(s?.buoyage && BUOYAGE_LABELS[s.buoyage], s?.source) }),
    sign('stop'), sign('give-way'),
    row(tr('警告標誌樣式', 'Warning sign style'), (c) => { const w = ix.signsOf.get(c.code)?.find((s) => s.meta.category === 'warning'); const style = ix.warningStyle(c.code); return w && style ? { text: style, view: <Link to={`/book/${w.slug}`}><SignImage sign={w} className="size-20" /></Link> } : {} }),
    ...topics.flatMap((t) => (t ? [{ prose: true, ...row(ix.rules.find((r) => r.meta.topic === t)!.name, (c) => { const r = ix.rules.find((x) => x.code === c.code && x.meta.topic === t); return r ? { text: r.summary, view: <><Link to={`/book/${r.slug}`} className="hover:underline">{r.summary}</Link><span className="mt-1 block"><Status verified={r.verified} /></span></> } : {} }) }] : [])),
  ]
}
function signRows(ix: TrafficIndex, list: TrafficCountry[], id: string): Row[] {
  const of = list.map((c) => ix.signFor(c.code, id))
  const row = (label: string, f: (s: NonNullable<(typeof of)[number]>) => Row['cells'][number]): Row => ({ label, cells: of.map((s) => (s ? f(s) : {})) })
  return [
    row(tr('標誌', 'Sign'), (s) => ({ view: <Link to={`/book/${s.slug}`}><SignImage sign={s} className="size-28" /></Link> })),
    row(tr('外形', 'Shape'), (s) => ({ text: s.meta.shape && SIGN_SHAPE_LABELS[s.meta.shape] })),
    row(tr('顏色', 'Colours'), (s) => ({ text: s.meta.colors && [...s.meta.colors].sort().map((c) => SIGN_COLOR_LABELS[c]).join(JOIN) })),
    { label: tr('當地名稱', 'Local name'), cells: of.map((s) => ({ view: s?.meta.localName && <span data-original-name>{s.meta.localName}</span> })) },
    { label: tr('官方編號', 'Official code'), cells: of.map((s) => ({ view: s?.meta.officialCode && <span data-original-name>{s.meta.officialCode}</span> })) },
    row(tr('意義', 'Meaning'), (s) => ({ text: s.summary })),
    row(tr('該怎麼做', 'What to do'), (s) => ({ text: s.action })),
    { label: tr('查證', 'Status'), cells: of.map((s) => ({ view: s && <Status verified={s.verified} /> })) },
  ]
}
function signalRows(ix: TrafficIndex, list: TrafficCountry[], kind: SignalKind): Row[] {
  const of = list.map((c) => ix.signals.find((s) => s.code === c.code && s.meta.kind === kind))
  const layout = { vertical: tr('直立', 'Vertical'), horizontal: tr('橫式', 'Horizontal') }
  return [
    { label: tr('模擬', 'Simulator'), cells: of.map((s) => ({ view: s && <SignalPlayer signal={s} compact /> })) },
    { label: tr('示範排列', 'Layout shown'), cells: of.map((s) => ({ text: s?.meta.layout && layout[s.meta.layout] })) },
    { label: tr('燈號順序', 'Order'), cells: of.map((s) => ({ text: s?.meta.phases?.map((p) => p.lit.map((x) => { const l = s.meta.lamps?.find((y) => y.id === x); return l ? SIGN_COLOR_LABELS[l.color] : x }).join('+') || tr('熄滅', 'Off')).join(' → ') })) },
    { label: tr('時制說明', 'Timing'), prose: true, cells: of.map((s) => ({ text: s?.meta.timingNote })) },
    { label: tr('查證', 'Status'), cells: of.map((s) => ({ view: s && <Status verified={s.verified} /> })) },
  ]
}
function markingRows(ix: TrafficIndex, list: TrafficCountry[], kind: string): Row[] {
  const of = list.map((c) => ix.markings.find((m) => m.code === c.code && m.meta.semanticId === kind))
  const ask = (v?: keyof typeof PERMISSION_LABELS, note?: string) => (v ? { text: v === 'n/a' ? undefined : PERMISSION_LABELS[v], view: <><b>{PERMISSION_LABELS[v]}</b>{note && <span className="block text-ink-2">{note}</span>}</> } : {})
  return [
    { label: tr('俯瞰圖', 'Diagram'), cells: of.map((m) => ({ view: m && <Link to={`/book/${m.slug}`}><MarkingFigure marking={m.meta} side={ix.sideAt(m.code)?.side} label={m.name} /></Link> })) },
    { label: tr('線條', 'Lines'), cells: of.map((m) => ({ text: m?.meta.lines?.map((l) => `${SIGN_COLOR_LABELS[l.color]}${tr('', ' ')}${l.style === 'solid' ? tr('實線', 'solid') : tr('虛線', 'dashed')}`).join(' + ') })) },
    { label: tr('意義', 'Meaning'), prose: true, cells: of.map((m) => ({ text: m?.summary })) },
    { label: tr('可以跨越嗎', 'May you cross?'), cells: of.map((m) => ask(m?.meta.crossing, m?.meta.crossingNote)) },
    { label: tr('可以停車嗎', 'May you park?'), cells: of.map((m) => ask(m?.meta.parking, m?.meta.parkingNote)) },
    { label: tr('查證', 'Status'), cells: of.map((m) => ({ view: m && <Status verified={m.verified} /> })) },
  ]
}
