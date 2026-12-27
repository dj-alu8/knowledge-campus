/** KnowledgeRepository 的 IndexedDB 實作：內建館藏 + Local Override + 自建內容。 */
import { tr, plural } from '@/core/i18n'
import { fingerprint } from '@/core/canonical'
import { itemKey } from '@/core/library-item'
import { createUserId, slugify, uniqueId } from '@/core/ids'
import { plainText } from '@/core/markdown-book'
import { parseBook } from '@/core/migrate'
import { collectRelated, findPrerequisiteCycle } from '@/core/relationships'
import { collectionSchema, formatIssues, SCHEMA_VERSION, toSummary, type BookSummary, type Collection, type KnowledgeBook } from '@/core/schema'
import { SearchEngine, type SearchFilters } from '@/search/engine'
import type { BuiltinSource } from './builtin'
import { conflictCopy, sameContent } from './conflict'
import { watchTables, type CampusDB } from './db'
import type { CollectionView, ImportItem, ImportReport, KnowledgeBundle, KnowledgeRepository, NewBook, UpdateOptions } from './repository'

const now = () => new Date().toISOString()

function validated(input: unknown): KnowledgeBook {
  const r = parseBook(input)
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.book
}

export class DexieKnowledgeRepository implements KnowledgeRepository {
  private engine: Promise<SearchEngine> | null = null
  private readonly builtinById: Map<string, BookSummary>

  constructor(private readonly db: CampusDB, private readonly builtin: BuiltinSource) {
    this.builtinById = new Map(builtin.summaries.map((b) => [b.id, b]))
  }

  /** 舊版本地資料在讀取時遷移；無法遷移者略過，而不是讓整個網站壞掉 */
  private read(raw: KnowledgeBook): KnowledgeBook | null {
    const r = parseBook(raw)
    if (!r.ok) console.warn(tr(`略過無法讀取的書籍 ${raw?.id}`, `Skipped an unreadable book ${raw?.id}`), r.errors)
    return r.ok ? r.book : null
  }

  private async listAll(includeDeleted = false): Promise<BookSummary[]> {
    const [custom, overrides, deleted] = await Promise.all([
      this.db.books.toArray(), this.db.overrides.toArray(), this.db.deleted.toCollection().primaryKeys(),
    ])
    const overrideById = new Map(overrides.map((o) => [o.id, o]))
    const hidden = new Set(includeDeleted ? [] : deleted)
    const out: BookSummary[] = []
    for (const b of this.builtin.summaries) {
      const o = overrideById.get(b.id)
      const book = o && this.read(o.book)
      out.push(book ? { ...toSummary(book, 'override'), upstreamChanged: o.baseUpdatedAt !== b.updatedAt } : b)
    }
    for (const raw of custom) {
      const book = this.read(raw)
      if (book) out.push(toSummary(book, 'custom'))
    }
    return out.filter((b) => !hidden.has(b.id))
  }

  list() {
    return this.listAll()
  }

  private async load(id: string): Promise<KnowledgeBook | null> {
    const custom = await this.db.books.get(id)
    if (custom) return this.read(custom)
    const override = await this.db.overrides.get(id)
    return (override && this.read(override.book)) ?? this.builtin.load(id)
  }

  async getById(idOrSlug: string): Promise<KnowledgeBook | null> {
    const all = await this.list()
    const hit = all.find((b) => b.id === idOrSlug) ?? all.find((b) => b.slug === idOrSlug)
    return hit ? this.load(hit.id) : null
  }

  /** 跨書籍檢查：slug 唯一、先備知識無循環 */
  private async checkConsistency(book: KnowledgeBook): Promise<void> {
    const others = (await this.listAll(true)).filter((b) => b.id !== book.id)
    if (others.some((b) => b.slug === book.slug)) throw new Error(tr(`網址代稱「${book.slug}」已被其他書籍使用`, `The URL slug “${book.slug}” is already used by another book`))
    const cycle = findPrerequisiteCycle([...others, book])
    if (cycle) {
      const title = new Map([...others, book].map((b) => [b.id, b.title]))
      throw new Error(tr(`先備知識不可形成循環：${cycle.map((id) => title.get(id) ?? id).join(' → ')}`, `Prerequisites cannot form a cycle: ${cycle.map((id) => title.get(id) ?? id).join(' → ')}`))
    }
  }

  private async persist(book: KnowledgeBook): Promise<void> {
    const base = this.builtinById.get(book.id)
    if (!base) {
      await this.db.books.put(book)
      return
    }
    const existing = await this.db.overrides.get(book.id)
    await this.db.overrides.put({ id: book.id, book, baseUpdatedAt: existing?.baseUpdatedAt ?? base.updatedAt })
  }

  async create(input: NewBook): Promise<KnowledgeBook> {
    const name = input.englishTitle || input.title
    const id = createUserId(name)
    const taken = (await this.listAll(true)).map((b) => b.slug)
    const slug = uniqueId(input.slug || slugify(name) || id, taken)
    const at = now()
    const book = validated({ ...input, id, slug, createdAt: at, updatedAt: at, schemaVersion: SCHEMA_VERSION })
    await this.checkConsistency(book)
    await this.db.books.add(book)
    this.engine = null
    return book
  }

  async update(id: string, patch: Partial<KnowledgeBook>, { baseUpdatedAt, onConflict }: UpdateOptions = {}): Promise<KnowledgeBook> {
    const current = await this.load(id)
    if (!current) throw new Error(tr('找不到這本書', 'Book not found'))
    const book = validated({ ...current, ...patch, id, createdAt: current.createdAt, updatedAt: now() })
    await this.checkConsistency(book)
    // 內建內容更新不算衝突，只看使用者資料庫裡的版本
    const local = !!(await this.db.books.get(id)) || !!(await this.db.overrides.get(id))
    if (local && baseUpdatedAt && current.updatedAt !== baseUpdatedAt && !sameContent(current, { ...book, status: current.status })) {
      const copy = conflictCopy(current, (await this.listAll(true)).map((b) => b.slug))
      await this.db.books.put(copy)
      onConflict?.(copy)
    }
    await this.persist(book)
    this.engine = null
    return book
  }

  async duplicate(id: string): Promise<KnowledgeBook> {
    const book = await this.getById(id)
    if (!book) throw new Error(tr('找不到這本書', 'Book not found'))
    return this.create({ ...book, slug: `${book.slug}-copy`, title: tr(`${book.title}（副本）`, `${book.title} (copy)`) })
  }

  async delete(id: string) {
    if (!(await this.load(id))) throw new Error(tr('找不到這本書', 'Book not found'))
    await this.db.deleted.put({ id, deletedAt: now() })
    this.engine = null
  }

  async restore(id: string) {
    await this.db.deleted.delete(id)
    this.engine = null
  }

  async purge(id: string) {
    if (this.builtinById.has(id)) throw new Error(tr('內建書籍無法永久刪除，只能隱藏', 'Built-in books cannot be deleted permanently, only hidden'))
    const { db } = this
    await db.transaction('rw', db.tables, async () => {
      await Promise.all([db.books, db.deleted, db.drafts, db.favorites, db.progress].map((t) => t.delete(id)))
      await db.bookmarks.where('bookId').equals(id).delete()
      await db.notes.where('bookId').equals(id).delete()
    })
    this.engine = null
  }

  async listDeleted() {
    const [records, all] = await Promise.all([this.db.deleted.toArray(), this.listAll(true)])
    const byId = new Map(all.map((b) => [b.id, b]))
    return records
      .filter((r) => byId.has(r.id))
      .map((r) => ({ ...r, title: byId.get(r.id)!.title, origin: this.builtinById.has(r.id) ? ('builtin' as const) : ('custom' as const) }))
      .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
  }

  async resetToBuiltin(id: string) {
    await this.db.transaction('rw', this.db.overrides, this.db.drafts, () =>
      Promise.all([this.db.overrides.delete(id), this.db.drafts.delete(id)]),
    )
    this.engine = null
  }

  private async buildEngine(): Promise<SearchEngine> {
    const [books, texts, custom, overrides] = await Promise.all([
      this.list(), this.builtin.fulltext(), this.db.books.toArray(), this.db.overrides.toArray(),
    ])
    const local = new Map([...custom, ...overrides.map((o) => o.book)].map((b) => [b.id, b]))
    return new SearchEngine(
      books.filter((b) => b.status === 'published').map((book) => {
        const own = local.get(book.id)
        return { book, text: own ? plainText(own.chapters.map((c) => `${c.title}\n${c.content}`).join('\n')) : (texts[book.id] ?? '') }
      }),
    )
  }

  async search(query: string, filters?: SearchFilters) {
    this.engine ??= this.buildEngine()
    return (await this.engine).search(query, filters)
  }

  async mentions(names: readonly string[], others?: readonly string[]) {
    this.engine ??= this.buildEngine()
    return (await this.engine).mentions(names, others)
  }

  async import(items: ImportItem[], collections: Collection[] = []): Promise<ImportReport> {
    const report: ImportReport = { created: 0, overwritten: 0, skipped: 0, ids: [] }
    const existing = new Map((await this.listAll(true)).map((b) => [b.id, b]))
    const slugs = new Set([...existing.values()].map((b) => b.slug))
    const resolved: KnowledgeBook[] = []
    for (const { book: input, resolution } of items) {
      if (resolution === 'skip') {
        report.skipped++
        continue
      }
      let book = validated(input)
      const taken = existing.has(book.id) || resolved.some((b) => b.id === book.id)
      const isNew = !taken || resolution !== 'overwrite'
      if (taken && isNew) book = { ...book, id: createUserId(book.englishTitle || book.title) }
      // 覆蓋時保留原 slug，除非新 slug 與其他書衝突
      if (isNew || book.slug !== existing.get(book.id)?.slug) book = { ...book, slug: uniqueId(book.slug, slugs) }
      slugs.add(book.slug)
      if (isNew) report.created++
      else report.overwritten++
      resolved.push(book)
      report.ids.push(book.id)
    }
    const merged = new Map<string, Pick<KnowledgeBook, 'id' | 'relationships'>>(existing)
    for (const b of resolved) merged.set(b.id, b)
    const cycle = findPrerequisiteCycle(merged.values())
    if (cycle) throw new Error(tr(`匯入內容的先備知識形成循環：${cycle.join(' → ')}`, `Prerequisites in the import form a cycle: ${cycle.join(' → ')}`))

    await this.db.transaction('rw', this.db.knowledgeTables, async () => {
      const known = new Set([...this.builtin.collections.map((c) => c.id), ...(await this.db.collections.toCollection().primaryKeys())])
      for (const c of collections) if (!known.has(c.id)) await this.db.collections.put(collectionSchema.parse(c))
      for (const b of resolved) {
        await this.persist(b)
        await this.db.deleted.delete(b.id)
      }
    })
    this.engine = null
    return report
  }

  async export(ids?: string[]): Promise<KnowledgeBundle> {
    const wanted = ids ?? (await this.list()).map((b) => b.id)
    const books = (await Promise.all(wanted.map((id) => this.getById(id)))).filter((b) => b !== null)
    const used = new Set(books.flatMap((b) => b.collectionIds))
    const collections = (await this.listCollections()).filter((c) => used.has(c.id)).map((c) => collectionSchema.parse(c))
    return { format: 'knowledge-campus-bundle', version: 1, exportedAt: now(), collections, books }
  }

  async getRelated(id: string) {
    return collectRelated(id, (await this.list()).filter((b) => b.status === 'published' || b.id === id))
  }

  async listCollections(): Promise<CollectionView[]> {
    const records = new Map((await this.db.collections.toArray()).map((c) => [c.id, c]))
    const out = this.builtin.collections.map((base): CollectionView => {
      const local = records.get(base.id)
      if (!local) return { ...base, origin: 'builtin' }
      records.delete(base.id)
      // 網站更新後新增的內建書架，仍會出現在使用者改過的館藏中
      const own = new Set(local.shelves.map((s) => s.id))
      return { ...local, shelves: [...local.shelves, ...base.shelves.filter((s) => !own.has(s.id))], origin: 'override' }
    })
    for (const c of records.values()) out.push({ ...c, origin: 'custom' })
    return out.sort((a, b) => a.order - b.order)
  }

  async saveCollection(collection: Collection) {
    const r = collectionSchema.safeParse(collection)
    if (!r.success) throw new Error(formatIssues(r.error).join('\n'))
    await this.db.collections.put(r.data)
  }

  async removeCollection(id: string) {
    if (!this.builtin.collections.some((c) => c.id === id)) {
      const used = (await this.listAll(true)).filter((b) => b.collectionIds.includes(id)).length
      if (used) throw new Error(tr(`仍有 ${used} 本書（含回收桶）在此館藏中，請先移動或永久刪除`, `This collection still holds ${plural(used, 'book')}, including the trash. Move or permanently delete them first`))
    }
    await this.db.collections.delete(id)
  }

  async getDraft(id: string) {
    return (await this.db.drafts.get(id)) ?? null
  }
  async saveDraft(book: KnowledgeBook) {
    await this.db.drafts.put({ id: book.id, book, updatedAt: now() })
  }
  async discardDraft(id: string) {
    await this.db.drafts.delete(id)
  }
  listDrafts() {
    return this.db.drafts.toArray()
  }

  async listLocalItems() {
    const [books, overrides, collections, deleted] = await Promise.all([this.db.books.toArray(), this.db.overrides.toArray(), this.db.collections.toArray(), this.db.deleted.toArray()])
    return [
      ...books.map((b) => ({ key: itemKey('book', b.id), stamp: b.updatedAt, at: b.updatedAt })),
      ...overrides.map((o) => ({ key: itemKey('override', o.id), stamp: o.book.updatedAt, at: o.book.updatedAt })),
      ...collections.map((c) => ({ key: itemKey('collection', c.id), stamp: fingerprint(c) })),
      ...deleted.map((d) => ({ key: itemKey('trash', d.id), stamp: d.deletedAt, at: d.deletedAt })),
    ]
  }

  subscribe(listener: () => void) {
    return watchTables(this.db.knowledgeTables, () => {
      this.engine = null
      listener()
    })
  }
}
