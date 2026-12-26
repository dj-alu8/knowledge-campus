import type { BookSummary, Collection } from '@/core/schema'

export interface ExperimentShelf<P> { id: string; name: string; experiments: P[] }
export interface ExperimentGroup<P, C> { id: string; collection?: C; shelves: ExperimentShelf<P>[]; count: number }

type Book = Pick<BookSummary, 'categoryIds' | 'visualization'>
type Shelved = Pick<Collection, 'id' | 'shelves'>

/** 實驗的書架：使用它的書最常列在第一個的分類；同票時取先出現的 */
function shelfOf(pluginId: string, books: Book[], known: Set<string>): string | undefined {
  const votes = new Map<string, number>()
  for (const b of books) {
    if (b.visualization?.pluginId !== pluginId) continue
    const first = b.categoryIds.find((c) => known.has(c))
    if (first) votes.set(first, (votes.get(first) ?? 0) + 1)
  }
  return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/**
 * 依書籍所在的館藏與書架把實驗分類，順序與圖書館相同，每個實驗只出現一次。
 * 沒有書使用、或書不在任何館藏的實驗，收在最後一組（沒有 collection）。
 */
export function groupExperiments<P extends { id: string }, C extends Shelved>(experiments: P[], books: Book[], collections: C[]): ExperimentGroup<P, C>[] {
  const known = new Set(collections.flatMap((c) => [c.id, ...c.shelves.map((s) => s.id)]))
  const at = new Map<string, P[]>()
  for (const e of experiments) {
    const shelf = shelfOf(e.id, books, known) ?? ''
    at.set(shelf, [...(at.get(shelf) ?? []), e])
  }
  const group = (id: string, collection: C | undefined, shelves: { id: string; name: string }[]): ExperimentGroup<P, C> => {
    const filled = shelves.flatMap(({ id, name }) => (at.has(id) ? [{ id, name, experiments: at.get(id)! }] : []))
    return { id, collection, shelves: filled, count: filled.reduce((n, s) => n + s.experiments.length, 0) }
  }
  return [
    // 直接放在館藏、沒有指定書架的書排在該館藏最後
    ...collections.map((c) => group(c.id, c, [...c.shelves, { id: c.id, name: '' }])),
    group('other', undefined, [{ id: '', name: '' }]),
  ].filter((g) => g.count > 0)
}
