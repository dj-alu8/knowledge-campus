/** 歷史書籍的年代、地點、可信度，以及通往地圖、因果圖與同時期事件的入口。 */
import { regions } from 'virtual:kc/history'
import { GitBranch, Map as MapIcon, Rows3 } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { ACCURACY_LABELS, BOUNDARY_TYPE_LABELS, CONFIDENCE_LABELS, EVENT_KIND_LABELS, formatSpan, PRECISION_LABELS, ROUTE_KIND_LABELS, type HistoryMetadata } from '@/core/history'
import { language, tr } from '@/core/i18n'
import { isHistory, type KnowledgeBook } from '@/core/schema'
import { useStore } from '@/data/store'
import { HistoryIndex } from '@/history/engine'

export function HistoryCard({ book }: { book: KnowledgeBook }) {
  const { published, bookById } = useStore()
  const history = isHistory(book.type)
  const index = useMemo(() => (history ? new HistoryIndex(published, regions) : null), [history, published])
  if (!index) return null
  const m = book.metadata as HistoryMetadata
  const dated = !!m.startDate
  const same = index.getContemporaryEvents(book.id, undefined, 6)
  const mine = (m.regionIds ?? []).flatMap((id) => index.regionById.get(id) ?? [])
  const names = (ids: string[] | undefined) => (ids ?? []).flatMap((id) => { const b = bookById.get(id); return b ? [<Link key={id} className="underline underline-offset-4" to={`/book/${b.slug}`}>{b.title}</Link>] : [] })
  const rows: [string, React.ReactNode][] = [
    [tr('年代', 'Dates'), <><span className="font-semibold">{formatSpan(m, !m.endDate && book.type !== 'historical-event')}</span>{dated && <span className="text-ink-3">{tr('（', ' (')}{PRECISION_LABELS[m.datePrecision ?? 'year']}{tr('）', ')')}</span>}{m.dateUncertainty && <span className="block text-ink-2">{m.dateUncertainty}</span>}</>],
    [tr('地區', 'Regions'), mine.length > 0 && <span className="flex flex-wrap gap-x-3">{mine.map((r) => <Link key={r.id} className="underline underline-offset-4" to={`/museum?region=${r.id}`}>{language === 'en' ? r.englishName : r.name}</Link>)}</span>],
    [tr('地點', 'Place'), m.placeName],
    [tr('原文名稱', 'Original name'), m.originalName && <span data-original-name>{m.originalName}</span>],
    [tr('其他名稱', 'Also known as'), m.aliases?.join(tr('、', ', '))],
    [tr('性質', 'Kind'), (m.kind && EVENT_KIND_LABELS[m.kind]) || (m.routeKind && ROUTE_KIND_LABELS[m.routeKind]) || (m.boundaryType && BOUNDARY_TYPE_LABELS[m.boundaryType])],
    [tr('政權', 'Polities'), list(names([...(m.polityIds ?? []), ...(m.polityId ? [m.polityId] : [])]))],
    [tr('文明', 'Civilizations'), list(names(m.civilizationIds))],
    [tr('可信度', 'Confidence'), m.confidence && CONFIDENCE_LABELS[m.confidence]],
    [tr('疆界精確程度', 'Boundary accuracy'), m.accuracy && ACCURACY_LABELS[m.accuracy]],
    [tr('疆界來源', 'Boundary source'), m.source && `${m.source}${m.license ? ` (${m.license})` : ''}`],
  ]
  return (
    <section aria-label={tr('時間與地點', 'Time and place')} className="panel mt-5 p-4 text-sm" data-testid="history-card">
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[7rem_minmax(0,1fr)]">{rows.map(([k, v]) => v && <div key={k} className="contents"><dt className="text-ink-3">{k}</dt><dd className="-mt-1.5 sm:mt-0">{v}</dd></div>)}</dl>
      {m.disputed && <p className="mt-3 rounded-lg bg-coral-soft px-3 py-2 text-coral-ink">{tr('爭議：', 'Disputed: ')}{m.disputed}</p>}
      {dated && book.status === 'published' && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link className="btn" to={`/museum?e=${book.id}`}><MapIcon size={16} aria-hidden />{tr('在歷史地圖上看', 'See it on the map')}</Link>
          <Link className="btn" to={`/museum/graph/${book.id}`}><GitBranch size={16} aria-hidden />{tr('因果與關聯', 'Causes and links')}</Link>
          {mine.length > 0 && <Link className="btn" to={`/museum/compare?regions=${[mine[0].id, ...mine[0].neighbors].slice(0, 3).join(',')}`}><Rows3 size={16} aria-hidden />{tr('平行歷史', 'Parallel history')}</Link>}
        </div>
      )}
      {same.length > 0 && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="font-medium">{tr('同一時期的其他地區', 'Elsewhere at the same time')}</summary>
          <p className="mt-1 text-xs text-ink-3">{tr('只表示時間相近，不代表彼此有因果關係。', 'Close in time only. This does not mean one caused another.')}</p>
          <ul className="mt-2 space-y-1">{same.map((e) => <li key={e.id} className="flex gap-3"><span className="w-28 shrink-0 tabular-nums text-ink-3">{formatSpan({ startDate: e.meta.startDate, datePrecision: e.meta.datePrecision })}</span><Link className="underline underline-offset-4" to={`/book/${e.book.slug}`}>{e.title}</Link></li>)}</ul>
        </details>
      )}
    </section>
  )
}
const list = (items: React.ReactNode[]) => items.length > 0 && <span className="flex flex-wrap gap-x-3">{items}</span>
