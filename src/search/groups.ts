/** 搜尋結果依館分組。組別依各組最相關的一筆排序，因此第一列永遠是整體最相關的結果。 */
import { hallOf, type HallId } from '@/links/halls'
import type { SearchHit } from './engine'

/** 有多個館符合時，每館先列出的筆數；展開後的上限避免一次畫出上千列 */
export const PER_HALL = 5
export const MAX_ROWS = 60
export type ResultRow = { kind: 'hit'; id: string; hit: SearchHit } | { kind: 'more'; id: string; hall: HallId; rest: number }
/** 沒有 hall 的組不顯示標題 */
export interface ResultGroup { hall?: HallId; total: number; rows: ResultRow[] }

export const toRow = (hit: SearchHit): ResultRow => ({ kind: 'hit', id: `hit-${hit.book.id}`, hit })

export function groupHits(hits: readonly SearchHit[], expanded: ReadonlySet<HallId> = new Set()): ResultGroup[] {
  const by = new Map<HallId, SearchHit[]>()
  for (const h of hits) {
    const hall = hallOf(h.book.type)
    const list = by.get(hall)
    if (list) list.push(h)
    else by.set(hall, [h])
  }
  return [...by].map(([hall, list]) => {
    const limit = by.size === 1 || expanded.has(hall) ? MAX_ROWS : PER_HALL
    const rows = list.slice(0, limit).map(toRow)
    if (limit === PER_HALL && list.length > limit) rows.push({ kind: 'more', id: `more-${hall}`, hall, rest: list.length - limit })
    return { hall, total: list.length, rows }
  })
}
