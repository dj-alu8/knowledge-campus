/** 依知識家族顯示書籍開頭的資料卡；沒有結構化欄位的家族不顯示。 */
import { lazy, Suspense, type ComponentType } from 'react'
import { structuredFamily, type StructuredFamily } from '@/core/families'
import type { KnowledgeBook } from '@/core/schema'
import { HistoryCard } from './HistoryCard'
import { LandmarkCard } from './LandmarkCard'

const CARDS: Record<StructuredFamily, ComponentType<{ book: KnowledgeBook }>> = { history: HistoryCard, traffic: lazy(() => import('./TrafficCard')), landmark: LandmarkCard }

export function FamilyCard({ book }: { book: KnowledgeBook }) {
  const family = structuredFamily(book.type)
  if (!family) return null
  const Card = CARDS[family]
  return <Suspense fallback={null}><Card book={book} /></Suspense>
}
