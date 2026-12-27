/** 全站搜尋：標題等欄位用 Fuse 模糊比對，章節全文用關鍵詞子字串比對（中文不需斷詞，大量館藏也夠快）。 */
import Fuse from 'fuse.js'
import { mentionTest } from './mentions'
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

/** metadata 裡也是名稱的欄位：官方編號、原文名稱、別名 */
const NAME_FIELDS = ['officialCode', 'localName', 'nativeName', 'originalName', 'aliases']
/** 所在地；符合時排在名稱之後 */
const PLACE_FIELDS = ['placeName', 'country', 'jurisdiction']
const values = (b: BookSummary, fields: string[]) => fields.flatMap((k) => b.metadata[k]).filter((v): v is string => typeof v === 'string').map(fold)

export class SearchEngine {
  private readonly docs: (SearchDoc & { title: string; folded: string; names: string[]; places: string[] })[]
  private fuse: Fuse<SearchDoc> | null = null
  private readonly mentioned = new Map<string, BookSummary[]>()

  constructor(docs: SearchDoc[]) {
    this.docs = docs.map((d) => ({ ...d, title: fold(`${d.book.title} ${d.book.englishTitle}`), folded: fold(d.text), names: values(d.book, NAME_FIELDS), places: values(d.book, PLACE_FIELDS) }))
  }

  /** 模糊比對的索引第一次搜尋時才建立；只查內文提及時用不到 */
  private fuzzy(): Fuse<SearchDoc> {
    return (this.fuse ??= new Fuse<SearchDoc>(this.docs, {
      includeScore: true,
      threshold: 0.34,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: [
        { name: 'book.title', weight: 4 }, { name: 'book.englishTitle', weight: 4 }, { name: 'book.slug', weight: 2 },
        { name: 'book.tags', weight: 2 }, { name: 'book.coreIdea', weight: 1 }, { name: 'book.summary', weight: 1 },
      ],
    }))
  }

  /** 內文提到這些名稱的書；同樣的查詢只掃描一次 */
  mentions(names: readonly string[], others: readonly string[] = []): BookSummary[] {
    const key = names.join('|')
    let out = this.mentioned.get(key)
    if (!out) {
      const test = mentionTest(names, others)
      out = this.docs.filter((d) => test(`${d.book.title}\n${d.book.englishTitle}\n${d.book.summary}\n${d.text}`)).map((d) => d.book)
      this.mentioned.set(key, out)
    }
    return out
  }

  search(query: string, filters: SearchFilters = {}): SearchHit[] {
    const q = fold(query.trim().normalize('NFKC'))
    if (!q) return this.docs.filter((d) => matchesFilters(d.book, filters)).map((d) => ({ book: d.book, score: 1 }))
    const hits = new Map<string, SearchHit>()
    const terms = q.split(/\s+/)
    // 1. 標題直接命中優先，其次是官方編號、原文名稱與別名，再來是所在地
    for (const d of this.docs) {
      const at = d.title.indexOf(q)
      const score = Math.max(
        at >= 0 ? 100 - Math.min(at, 20) : terms.length > 1 && terms.every((t) => d.title.includes(t)) ? 75 : 0,
        d.names.includes(q) ? 95 : d.names.some((n) => n.includes(q)) ? 65 : 0,
        d.places.some((n) => n.includes(q)) ? 45 : 0,
      )
      if (score) hits.set(d.book.id, { book: d.book, score })
    }
    // 2. 模糊比對
    for (const r of this.fuzzy().search(q)) {
      const { book } = r.item
      if (!hits.has(book.id)) hits.set(book.id, { book, score: 60 * (1 - (r.score ?? 1)) })
    }
    // 3. 全文：所有關鍵詞都要出現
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
