/** 交通書籍的結構化資料：標誌、號誌、標線的圖形，查證狀態，以及其他國家的對應做法。 */
import { Globe2, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { MarkingCard, SignalPlayer } from '@/atlas/blocks'
import { Disclaimer, Source, Status } from '@/atlas/common'
import { Flag, MarkingFigure, SignImage } from '@/atlas/figures'
import { useTraffic } from '@/atlas/useTraffic'
import { tr } from '@/core/i18n'
import type { KnowledgeBook } from '@/core/schema'
import { BUOYAGE_LABELS, gaugeText, isVerified, MARKING_GROUP_LABELS, PERMISSION_LABELS, RAIL_SIDE_LABELS, RULE_TOPIC_LABELS, SIDE_LABELS, SIGN_CATEGORY_LABELS, SIGN_COLOR_LABELS, SIGN_SHAPE_LABELS, type ItemSource, type ProfileMetadata, type SignMetadata } from '@/core/traffic'

export default function TrafficCard({ book }: { book: KnowledgeBook }) {
  const ix = useTraffic()
  const m = book.metadata as SignMetadata
  const country = ix.countryByCode.get(m.countryCode ?? '')
  // 草稿不在索引中，仍以書本自己的資料顯示圖形
  const sign = book.type === 'traffic-sign' ? { meta: m, name: book.title } : undefined
  const signal = ix.signals.find((s) => s.id === book.id)
  const marking = ix.markings.find((s) => s.id === book.id)
  const others = sign && m.semanticId ? (ix.signsBySemantic.get(m.semanticId) ?? []).filter((s) => s.code !== m.countryCode) : []
  const similar = (m.similarSigns ?? []).flatMap((id) => ix.signs.find((s) => s.id === id) ?? []).slice(0, 8)
  const kin = marking?.meta.semanticId ? ix.markingsByKind.get(marking.meta.semanticId)!.filter((x) => x.code !== marking.code) : []
  const verified = m.verification === 'verified' && !!m.officialSource
  const topic = (book.metadata as { topic?: keyof typeof RULE_TOPIC_LABELS }).topic
  const profile = book.type === 'traffic-profile' ? ix.sideAt(m.countryCode ?? '') : undefined
  const { rail, maritime } = (book.type === 'traffic-profile' ? book.metadata : {}) as ProfileMetadata
  const item = (text: string, source?: ItemSource) => <>{text}{!isVerified(source) && <Status verified={false} className="ml-2" />}</>
  const rows: [string, ReactNode][] = [
    [tr('國家', 'Country'), country && <Link to={`/atlas/country/${country.code}`} className="inline-flex items-center gap-2 underline underline-offset-4"><Flag country={country} className="h-3.5" />{country.name}</Link>],
    [tr('適用區域', 'Applies in'), m.jurisdiction ?? (book.type === 'traffic-profile' || book.type === 'quiz-question' || !verified ? undefined : tr('全國；地方可能另有規定', 'Nationwide; local rules may add to this'))],
    [tr('行駛方向', 'Driving side'), profile && SIDE_LABELS[profile.side]],
    [tr('火車方向', 'Trains'), rail?.side && item(RAIL_SIDE_LABELS[rail.side], rail.sideSource)],
    [tr('軌距', 'Track gauge'), rail?.gauges && item(gaugeText(rail.gauges), rail.gaugeSource)],
    [tr('海上浮標', 'Sea marks'), maritime?.buoyage && (maritime.buoyage === 'none' ? BUOYAGE_LABELS.none : item(BUOYAGE_LABELS[maritime.buoyage], maritime.source))],
    [tr('主題', 'Topic'), topic && RULE_TOPIC_LABELS[topic]],
    [tr('官方編號', 'Official code'), m.officialCode && <span data-original-name>{m.officialCode as string}</span>],
    [tr('當地名稱', 'Local name'), m.localName && <span data-original-name>{m.localName}</span>],
    [tr('分類', 'Category'), sign && m.category && SIGN_CATEGORY_LABELS[m.category]],
    [tr('外形與顏色', 'Shape and colours'), sign && m.shape && <>{SIGN_SHAPE_LABELS[m.shape]}{m.colors && ` · ${m.colors.map((c) => SIGN_COLOR_LABELS[c]).join(tr('、', ', '))}`}</>],
    [tr('適用車輛', 'Vehicles'), m.applicableVehicles?.join(tr('、', ', '))],
    [tr('標線分類', 'Group'), marking?.meta.group && MARKING_GROUP_LABELS[marking.meta.group]],
    [tr('跨越', 'Crossing it'), marking?.meta.crossing && PERMISSION_LABELS[marking.meta.crossing]],
    [tr('停車', 'Parking'), marking?.meta.parking && PERMISSION_LABELS[marking.meta.parking]],
    [tr('生效日期', 'In force'), (m.validFrom ?? m.validTo) && `${m.validFrom ?? ''} – ${m.validTo ?? ''}`],
    [tr('官方來源', 'Official source'), <Source source={m.officialSource} />],
    [tr('最近查證', 'Last checked'), verified && m.lastVerified],
  ]
  return (
    <section aria-label={tr('交通資料', 'Traffic data')} className="mt-5" data-testid="traffic-card">
      <div className="panel p-5 text-sm">
        <div className="flex flex-col gap-6 sm:flex-row">
          {sign && <div className="shrink-0 text-center"><SignImage sign={sign} className="size-40" /></div>}
          {marking && <div className="w-full shrink-0 sm:w-56"><MarkingFigure marking={marking.meta} side={ix.sideAt(marking.code)?.side} label={marking.name} /><p className="mt-1 text-xs text-ink-3">{tr('依法規描述繪製的示意圖', 'Diagram drawn from the regulation')}</p></div>}
          <div className="min-w-0 flex-1"><Status verified={verified} className="mb-3" /><dl className="grid gap-x-5 gap-y-2 sm:grid-cols-[6.5rem_minmax(0,1fr)]">{rows.map(([k, v]) => v && <div key={k} className="contents"><dt className="text-ink-3">{k}</dt><dd className="-mt-1.5 sm:mt-0">{v}</dd></div>)}</dl></div>
        </div>
        {signal && <div className="mt-5 border-t border-line pt-5"><SignalPlayer signal={signal} /></div>}
        <Disclaimer className="mt-4 border-t border-line pt-3 text-xs" />
      </div>
      {sign && (
        <div className="mt-8" data-testid="other-countries">
          <h2 className="text-xl">{tr('看看其他國家怎麼表示', 'How other countries show it')}</h2>
          {others.length ? (
            <>
              <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">{others.slice(0, 10).map((s) => <li key={s.id}><Link to={`/book/${s.slug}`} className="block rounded-lg p-2 text-center text-sm hover:bg-sunken"><SignImage sign={s} className="size-20" /><span className="mt-2 block">{ix.countryByCode.get(s.code)?.name ?? s.code}</span></Link></li>)}</ul>
              <div className="mt-3 flex flex-wrap gap-2"><Link to={`/atlas/signs?same=${m.semanticId}`} className="btn"><Globe2 size={15} aria-hidden />{tr(`全部 ${others.length} 個`, `All ${others.length}`)}</Link><Link to={`/atlas/compare?mode=sign&same=${m.semanticId}&c=${[m.countryCode, ...new Set(others.map((s) => s.code))].slice(0, 4).join(',')}`} className="btn"><Scale size={15} aria-hidden />{tr('並排比較', 'Compare side by side')}</Link></div>
            </>
          ) : <p className="mt-2 text-sm text-ink-2">{tr('圖鑑裡還沒有其他國家的對應標誌，不代表其他國家沒有。', 'The atlas has no equivalent from another country yet. That does not mean none exists.')}</p>}
          {similar.length > 0 && <><h2 className="mt-8 text-xl">{tr('同一國家裡容易混淆的標誌', 'Easily confused with')}</h2><ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">{similar.map((s) => <li key={s.id}><Link to={`/book/${s.slug}`} className="block rounded-lg p-2 text-center text-sm hover:bg-sunken"><SignImage sign={s} className="size-20" /><span className="mt-2 block">{s.name}</span></Link></li>)}</ul></>}
        </div>
      )}
      {kin.length > 0 && <div className="mt-8"><h2 className="text-xl">{tr('其他國家的同類標線', 'The same marking elsewhere')}</h2><div className="mt-3 grid gap-4 sm:grid-cols-2">{kin.slice(0, 4).map((x) => <MarkingCard key={x.id} ix={ix} m={x} />)}</div></div>}
    </section>
  )
}
