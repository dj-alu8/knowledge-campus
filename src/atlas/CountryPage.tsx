/** 國家交通檔案：把同一國家的速限、標誌、號誌、標線、規則與法規版本集中在一頁。 */
import { ArrowDownUp, BookOpen, Map as MapIcon, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Empty, useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { BUOYAGE_LABELS, COMPLETENESS_LABELS, GAUGE_CLASS_LABELS, gaugeClass, isVerified, RAIL_SIDE_LABELS, ROAD_CLASS_LABELS, SIDE_LABELS, SIGN_CATEGORIES, SIGN_CATEGORY_LABELS, SIGN_STANDARD_LABELS, TRAITS, type Trait } from '@/core/traffic'
import { MarkingCard, RuleItem, SignalCard } from './blocks'
import { ItemProvenance, Source, Status, TrafficFrame } from './common'
import { BuoyFigure, Flag } from './figures'
import { SignTile } from './SignsPage'
import { useTraffic } from './useTraffic'

export default function CountryPage() {
  const code = useParams().code?.toUpperCase() ?? ''
  const ix = useTraffic()
  const c = ix.countryByCode.get(code)
  useTitle(c ? tr(`${c.name}交通檔案`, `Traffic in ${c.name}`) : tr('國家交通檔案', 'Country traffic profile'))
  if (!c) return <TrafficFrame crumb={code} title={tr('還沒有這個國家的交通檔案', 'No traffic profile for this country yet')}><div className="mt-6"><Empty title={code}><Link className="underline" to={`/studio/new?type=traffic-profile&country=${code}`}>{tr('在工作室新增', 'Add one in the studio')}</Link></Empty></div></TrafficFrame>
  const p = c.profile, m = p?.meta
  const cover = ix.coverage(code)
  const side = ix.sideAt(code)
  const local = cover.signs.filter((s) => s.meta.category === 'local' || (ix.signsBySemantic.get(s.meta.semanticId ?? '')?.every((x) => x.code === code) ?? true))
  const facts: [string, ReactNode][] = [
    [tr('主要語言', 'Languages'), m?.languages?.join(tr('、', ', '))],
    [tr('行駛方向', 'Driving side'), side && <>{SIDE_LABELS[side.side]}{side.changed && tr(`（${side.changed} 起）`, ` (since ${side.changed})`)}</>],
    [tr('速度單位', 'Speed unit'), m?.speedUnit],
    [tr('標誌體系', 'Sign system'), m?.signStandard && <>{SIGN_STANDARD_LABELS[m.signStandard]}{m.signStandardNote && <span className="block text-sm text-ink-2">{m.signStandardNote}</span>}</>],
    ...(Object.keys(TRAITS) as Trait[]).map((t): [string, ReactNode] => [TRAITS[t].label, m?.traits?.[t] && (TRAITS[t].values as Record<string, string>)[m.traits[t]]]),
    [tr('資料完整度', 'Completeness'), m?.completeness && COMPLETENESS_LABELS[m.completeness]],
    [tr('主要來源', 'Main source'), m?.officialSource && <Source source={m.officialSource} />],
    [tr('最近查證', 'Last checked'), p?.verified && m?.lastVerified],
  ]
  const rail = m?.rail, sea = m?.maritime
  const item = (label: string, body: ReactNode, source: ReactNode) => <div className="py-3 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6"><dt className="text-sm text-ink-3">{label}</dt><dd>{body}{source}</dd></div>
  const section = (id: string, title: string, body: ReactNode) => <section aria-labelledby={id} className="mt-12"><h2 id={id} className="text-2xl">{title}</h2>{body}</section>
  const none = (what: string) => <p className="mt-2 text-ink-2">{tr(`還沒有${what}資料。`, `No ${what} yet.`)}</p>
  return (
    <TrafficFrame crumb={c.name} title={<span className="flex items-center gap-4"><Flag country={c} className="h-9" />{c.name}</span>} intro={<>{m?.nativeName && m.nativeName !== c.name && <p data-original-name>{m.nativeName}</p>}{p?.summary}</>}>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {p && <Status verified={p.verified} className="mr-2" />}
        <Link to={`/atlas?c=${code}`} className="btn"><MapIcon size={15} aria-hidden />{tr('在地圖上看', 'See on the map')}</Link>
        <Link to={`/atlas/compare?c=${code}`} className="btn"><Scale size={15} aria-hidden />{tr('和其他國家比較', 'Compare with others')}</Link>
        {p && <Link to={`/book/${p.slug}`} className="btn"><BookOpen size={15} aria-hidden />{tr('閱讀這本書', 'Open the book')}</Link>}
      </div>
      <dl className="mt-6 grid gap-x-6 gap-y-3 border-y border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)]">{facts.map(([k, v]) => v && <div key={k} className="contents"><dt className="text-sm text-ink-3">{k}</dt><dd className="-mt-2 sm:mt-0">{v}</dd></div>)}</dl>
      {section('limits', tr('速限', 'Speed limits'), m?.speedLimits?.length ? (
        <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[34rem] text-left text-sm"><thead><tr className="border-b border-line text-ink-3"><th className="py-2 pr-4 font-medium">{tr('道路', 'Road')}</th><th className="pr-4 font-medium">{tr('速限', 'Limit')}</th><th className="pr-4 font-medium">{tr('說明', 'Notes')}</th><th className="font-medium">{tr('查證', 'Status')}</th></tr></thead>
          <tbody>{m.speedLimits.map((l, i) => <tr key={i} className="border-b border-line align-top"><td className="py-2.5 pr-4">{ROAD_CLASS_LABELS[l.road]}{l.jurisdiction && <span className="block text-xs text-ink-2">{l.jurisdiction}</span>}</td><td className="whitespace-nowrap pr-4 pt-2.5 font-semibold tabular-nums">{l.value ? `${l.value} ${l.unit}` : tr('依地區', 'Varies')}</td><td className="pr-4 pt-2.5 text-ink-2">{l.note}</td><td className="pt-2.5"><Status verified={l.verification === 'verified'} /></td></tr>)}</tbody></table></div>
      ) : none(tr('速限', 'speed limits')))}
      {section('rules', tr('交通規則', 'Traffic rules'), cover.rules.length ? <div className="mt-3">{cover.rules.map((r) => <RuleItem key={r.id} r={r} />)}</div> : none(tr('交通規則', 'traffic rules')))}
      {m?.notes && section('notes', tr('特別提醒', 'Special notes'), <p className="mt-2">{m.notes}</p>)}
      {section('signals', tr('交通號誌', 'Signals'), cover.signals.length ? <div className="mt-3 grid gap-4 lg:grid-cols-2">{cover.signals.map((s) => <SignalCard key={s.id} ix={ix} s={s} />)}</div> : none(tr('號誌', 'signals')))}
      {section('markings', tr('道路標線', 'Road markings'), cover.markings.length ? <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cover.markings.map((x) => <MarkingCard key={x.id} ix={ix} m={x} showCountry={false} />)}</div> : none(tr('標線', 'markings')))}
      {section('rail', tr('鐵道', 'Railways'), rail ? (
        <>
          {ix.railOpposite(code) && side && rail.side && <p className="mt-3 flex items-start gap-2 rounded-lg bg-brass-soft px-4 py-3 text-brass-ink" data-testid="rail-opposite"><ArrowDownUp size={18} aria-hidden className="mt-0.5 shrink-0" /><span><b>{tr('火車與汽車方向相反', 'Trains and cars keep to opposite sides')}</b><span className="block text-sm">{tr(`汽車${SIDE_LABELS[side.side]}，火車${RAIL_SIDE_LABELS[rail.side]}。`, `Cars drive on the ${side.side}, trains run on the ${rail.side}.`)}{!isVerified(rail.sideSource) && tr('火車的行駛方向待查證。', ' The running side of trains is not yet verified.')}</span></span></p>}
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {rail.side && item(tr('行駛方向', 'Running side'), <span className="font-semibold">{RAIL_SIDE_LABELS[rail.side]}</span>, <ItemProvenance source={rail.sideSource} />)}
            {rail.gauges && item(tr('軌距', 'Track gauge'), <ul className="flex flex-wrap gap-x-5 gap-y-1">{rail.gauges.map((g, i) => <li key={g}><span className="font-semibold tabular-nums">{g} mm</span><span className="ml-1.5 text-sm text-ink-2">{GAUGE_CLASS_LABELS[gaugeClass(g)].replace(/\s*[（(].*$/, '')}{i === 0 && rail.gauges!.length > 1 && tr('，主要', ', main')}</span></li>)}</ul>, <ItemProvenance source={rail.gaugeSource} />)}
            {rail.note && item(tr('備註', 'Notes'), rail.note, null)}
          </dl>
          <p className="mt-2 text-sm text-ink-2">{tr('行駛方向指傳統鐵路的雙線區間；捷運與高速鐵路可能不同。', 'The running side is for conventional double track. Metros and high-speed lines may differ.')}</p>
        </>
      ) : none(tr('鐵道', 'railway data')))}
      {section('maritime', tr('海上浮標', 'Sea marks'), sea?.buoyage ? (sea.buoyage === 'none' ? <p className="mt-2 text-ink-2">{tr('內陸國，沒有海岸，不屬於 IALA 的任何一區。', 'A landlocked country with no coast, so it is in neither IALA region.')}</p> : (
        <div className="mt-3 grid items-start gap-6 sm:grid-cols-[15rem_minmax(0,1fr)]">
          <figure><BuoyFigure region={sea.buoyage} /><figcaption className="mt-1 text-xs text-ink-3">{tr('進港方向的示意圖，不是官方圖樣，不可用於航行', 'A diagram of entering harbour. Not official artwork and not for navigation')}</figcaption></figure>
          <div>
            <p className="font-semibold">{tr(`IALA ${BUOYAGE_LABELS[sea.buoyage]}`, `IALA ${BUOYAGE_LABELS[sea.buoyage]}`)}</p>
            <p className="mt-1 text-ink-2">{sea.buoyage === 'A' ? tr('由海上進港時，左舷是紅色浮標，右舷是綠色浮標。', 'Coming in from the sea, red marks are to port (left) and green marks to starboard (right).') : tr('由海上進港時，左舷是綠色浮標，右舷是紅色浮標。', 'Coming in from the sea, green marks are to port (left) and red marks to starboard (right).')}</p>
            {sea.note && <p className="mt-2">{sea.note}</p>}
            <ItemProvenance source={sea.source} />
          </div>
        </div>
      )) : none(tr('海上浮標', 'sea-mark data')))}
      {local.length > 0 && section('local', tr('當地特有的標誌', 'Signs particular to this country'), <><p className="mt-1 text-sm text-ink-2">{tr('圖鑑中只有這裡收錄，或官方規範特別設置的標誌。', 'Signs only this country has in the atlas, or that its rules define separately.')}</p><ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">{local.slice(0, 12).map((s) => <li key={s.id}><SignTile ix={ix} s={s} /></li>)}</ul></>)}
      {section('signs', tr(`標誌（${cover.signs.length}）`, `Signs (${cover.signs.length})`), cover.signs.length ? (
        <><p className="mt-1 text-sm text-ink-2">{tr(`其中 ${cover.verifiedSigns} 個已逐一對照官方條文。`, `${cover.verifiedSigns} have been checked one by one against the official text.`)}</p>
          {SIGN_CATEGORIES.map((cat) => { const list = cover.signs.filter((s) => s.meta.category === cat); return list.length > 0 && <details key={cat} className="border-b border-line py-3" open={cat === 'priority'}><summary className="cursor-pointer font-semibold">{SIGN_CATEGORY_LABELS[cat]}<span className="ml-2 font-normal text-ink-3">{list.length}</span></summary><ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">{list.map((s) => <li key={s.id}><SignTile ix={ix} s={s} /></li>)}</ul></details> })}</>
      ) : none(tr('標誌', 'signs')))}
      {cover.regulations.length > 0 && section('regulations', tr('法規版本', 'Regulation versions'), <ul className="mt-3 divide-y divide-line border-y border-line">{cover.regulations.map((r) => <li key={r.id} className="py-3"><Link to={`/book/${r.slug}`} className="font-semibold hover:underline">{r.name}</Link>{r.meta.validFrom && <span className="ml-3 text-sm text-ink-2">{tr(`${r.meta.validFrom} 起施行`, `In force from ${r.meta.validFrom}`)}</span>}<p className="text-sm text-ink-2">{r.summary}</p>{r.meta.changes?.map((x) => <p key={x} className="mt-1 text-sm">{x}</p>)}</li>)}</ul>)}
    </TrafficFrame>
  )
}
