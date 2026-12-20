/** 全站搜尋：標題等欄位用 Fuse 模糊比對，章節全文用關鍵詞子字串比對（中文不需斷詞，大量館藏也夠快）。 */
import Fuse from 'fuse.js'
import { classifyComplexity, headlineTime, type ComplexityClass } from '@/core/labels'
import type { BookSummary, Difficulty, KnowledgeType } from '@/core/schema'

export interface SearchDoc { book: BookSummary; text: string }
export interface SearchFilters {
  collectionId?: string
  shelfId?: string
  tags?: string[]
  difficulties?: Difficulty[]
  types?: KnowledgeType[]
  complexities?: ComplexityClass[]
  /** 限定在指定書籍內（收藏、最近閱讀等） */
  ids?: Set<string>
}
export interface SearchHit { book: BookSummary; score: number; snippet?: { before: string; match: string; after: string } }

export function matchesFilters(b: BookSummary, f: SearchFilters): boolean {
  if (f.collectionId && !b.collectionIds.includes(f.collectionId)) return false
  if (f.shelfId && !b.categoryIds.includes(f.shelfId)) return false
  if (f.tags?.length && !f.tags.every((t) => b.tags.includes(t))) return false
  if (f.difficulties?.length && !f.difficulties.includes(b.difficulty)) return false
  if (f.types?.length && !f.types.includes(b.type)) return false
  if (f.complexities?.length) {
    const c = classifyComplexity(headlineTime(b))
    if (!c || !f.complexities.includes(c)) return false
  }
  return !f.ids || f.ids.has(b.id)
}

const fold = (s: string) => s.toLowerCase()

export class SearchEngine {
  private readonly docs: (SearchDoc & { title: string; folded: string })[]
  private readonly fuse: Fuse<SearchDoc>

  constructor(docs: SearchDoc[]) {
    this.docs = docs.map((d) => ({ ...d, title: fold(`${d.book.title} ${d.book.englishTitle}`), folded: fold(d.text) }))
    this.fuse = new Fuse(docs, {
      includeScore: true,
      threshold: 0.34,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: [
        { name: 'book.title', weight: 4 }, { name: 'book.englishTitle', weight: 4 }, { name: 'book.slug', weight: 2 },
        { name: 'book.tags', weight: 2 }, { name: 'book.coreIdea', weight: 1 }, { name: 'book.summary', weight: 1 },
      ],
    })
  }

  search(query: string, filters: SearchFilters = {}): SearchHit[] {
    const q = fold(query.trim().normalize('NFKC'))
    if (!q) return this.docs.filter((d) => matchesFilters(d.book, filters)).map((d) => ({ book: d.book, score: 1 }))
    const hits = new Map<string, SearchHit>()
    // 1. 標題直接命中永遠優先
    for (const d of this.docs) {
      const at = d.title.indexOf(q)
      if (at >= 0) hits.set(d.book.id, { book: d.book, score: 100 - Math.min(at, 20) })
    }
    // 2. 模糊比對
    for (const r of this.fuse.search(q)) {
      const { book } = r.item
      if (!hits.has(book.id)) hits.set(book.id, { book, score: 60 * (1 - (r.score ?? 1)) })
    }
    // 3. 全文：所有關鍵詞都要出現
    const terms = q.split(/\s+/)
    for (const d of this.docs) {
      if (!terms.every((t) => d.folded.includes(t))) continue
      const at = d.folded.indexOf(terms[0])
      const end = at + terms[0].length
      const snippet = {
        before: (at > 18 ? '…' : '') + d.text.slice(Math.max(0, at - 18), at),
        match: d.text.slice(at, end),
        after: `${d.text.slice(end, end + 48)}…`,
      }
      const hit = hits.get(d.book.id)
      if (hit) hit.snippet = snippet
      else hits.set(d.book.id, { book: d.book, score: 20, snippet })
    }
    return [...hits.values()].filter((h) => matchesFilters(h.book, filters)).sort((a, b) => b.score - a.score)
  }
}
