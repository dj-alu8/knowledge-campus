/** 景觀書籍的類型、位置與形成時間，以及通往景觀地圖的入口。 */
import { ExternalLink, Map as MapIcon } from 'lucide-react'
import { Link } from 'react-router'
import { LandmarkPhoto } from '@/atlas/LandmarkPhoto'
import { formatLonLat } from '@/atlas/landmarks'
import { tr } from '@/core/i18n'
import { isNatural, KIND_INFO, type LandmarkMetadata } from '@/core/landmark'
import type { KnowledgeBook } from '@/core/schema'

export function LandmarkCard({ book }: { book: KnowledgeBook }) {
  const m = book.metadata as LandmarkMetadata
  const rows: [string, React.ReactNode][] = [
    [tr('類型', 'Kind'), m.kind && KIND_INFO[m.kind].name],
    [tr('所在地', 'Location'), m.country],
    [isNatural(m.kind) ? tr('形成', 'Formed') : tr('年代', 'Date'), m.formed],
    ...(m.specs ?? []).map((s): [string, React.ReactNode] => [s.label, s.value]),
    [tr('看點', 'Look for'), m.highlight],
    [tr('座標', 'Coordinates'), m.coordinates && formatLonLat(m.coordinates)],
    [tr('世界遺產', 'World Heritage'), m.unescoId && <a href={`https://whc.unesco.org/en/list/${m.unescoId}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">{tr(`編號 ${m.unescoId}`, `No. ${m.unescoId}`)}<ExternalLink size={12} aria-hidden className="ml-1 inline" /></a>],
  ]
  if (!rows.some(([, v]) => v) && !m.photo) return null
  return (
    <>
    {m.photo && <LandmarkPhoto photo={m.photo} title={book.title} caption={m.photoCaption} className="mt-5" />}
    <section aria-label={tr('景觀資料', 'Landmark facts')} className="panel mt-5 p-4 text-sm" data-testid="landmark-card">
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[7rem_minmax(0,1fr)]">{rows.map(([k, v], i) => v && <div key={i} className="contents"><dt className="text-ink-3">{k}</dt><dd className="-mt-1.5 sm:mt-0">{v}</dd></div>)}</dl>
      {m.coordinates && book.status === 'published' && <Link to={`/atlas/landmarks?id=${encodeURIComponent(book.id)}`} className="btn mt-4"><MapIcon size={16} aria-hidden />{tr('在地圖上看', 'See on the map')}</Link>}
    </section>
    </>
  )
}
