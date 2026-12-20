/** Schema Migration：每升一版就在 MIGRATIONS 加上「由該版升到下一版」的純函式。 */
import { tr } from './i18n.ts'
import { SCHEMA_VERSION, bookSchema, formatIssues, type KnowledgeBook } from './schema.ts'

type Raw = Record<string, unknown>

const MIGRATIONS: Record<number, (raw: Raw) => Raw> = {
  // v0 = 沒有 schemaVersion 的手寫資料：允許 chapters 是單一字串、缺少日期或 slug
  0: (raw) => {
    const now = new Date().toISOString()
    return {
      ...raw,
      slug: raw.slug ?? raw.id,
      createdAt: raw.createdAt ?? now,
      updatedAt: raw.updatedAt ?? raw.createdAt ?? now,
      chapters: typeof raw.chapters === 'string' ? [{ id: 'content', title: tr('內容', 'Content'), content: raw.chapters }] : raw.chapters,
    }
  },
}

export function migrateBook(input: unknown): Raw {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw new Error(tr('書籍資料必須是物件', 'Book data must be an object'))
  let raw = { ...(input as Raw) }
  let version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 0
  if (version > SCHEMA_VERSION) throw new Error(tr(`資料版本 v${version} 比目前支援的 v${SCHEMA_VERSION} 新，請先更新網站`, `This data is version v${version}, newer than the supported v${SCHEMA_VERSION}. Please update the site first`))
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version]
    if (!step) throw new Error(tr(`缺少 v${version} 的遷移程式`, `Missing migration from v${version}`))
    raw = { ...step(raw), schemaVersion: ++version }
  }
  return raw
}

/** 由書架補齊館藏，確保 collectionIds 與 categoryIds 永遠一致 */
export function normalizeBook(book: KnowledgeBook): KnowledgeBook {
  const collectionIds = [...new Set([...book.collectionIds, ...book.categoryIds.map((s) => s.split('/')[0])])]
  return { ...book, collectionIds, categoryIds: [...new Set(book.categoryIds)], tags: [...new Set(book.tags)] }
}

export type ParseResult = { ok: true; book: KnowledgeBook } | { ok: false; errors: string[] }

export function parseBook(input: unknown): ParseResult {
  try {
    const result = bookSchema.safeParse(migrateBook(input))
    return result.success ? { ok: true, book: normalizeBook(result.data) } : { ok: false, errors: formatIssues(result.error) }
  } catch (e) {
    return { ok: false, errors: [e instanceof Error ? e.message : String(e)] }
  }
}
