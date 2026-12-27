/**
 * 帳號同步的單位：一本自建書、一筆內建書覆寫、一個館藏設定或一筆刪除紀錄。
 * 瀏覽器與伺服器共用同一套驗證，兩邊的資料都視為不可信。
 */
import { ID_PATTERN, collectionSchema, formatIssues, type Collection, type KnowledgeBook } from './schema.ts'
import { parseBook } from './migrate.ts'

export interface LibraryValues {
  book: KnowledgeBook
  override: { id: string; book: KnowledgeBook; baseUpdatedAt: string }
  collection: Collection
  trash: { id: string; deletedAt: string }
}
export type LibraryKind = keyof LibraryValues
export type LibraryItem = { [K in LibraryKind]: { kind: K; id: string; value: LibraryValues[K] } }[LibraryKind]

/** 單筆上限要小於伺服器與 Caddy 的 8 MB 請求上限 */
export const MAX_ITEM_BYTES = 7 * 1024 * 1024
export const MAX_LIBRARY_BYTES = 100 * 1024 * 1024
export const MAX_LIBRARY_ITEMS = 5000

const KINDS = ['book', 'override', 'collection', 'trash']
export const itemKey = (kind: LibraryKind, id: string) => `${kind}:${id}`
export function splitKey(key: unknown): { kind: LibraryKind; id: string } | null {
  if (typeof key !== 'string') return null
  const i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1)
  return KINDS.includes(kind) && ID_PATTERN.test(id) ? { kind: kind as LibraryKind, id } : null
}

export type ItemResult = { ok: true; item: LibraryItem } | { ok: false; error: string }
export function parseItem(key: unknown, raw: unknown): ItemResult {
  const k = splitKey(key)
  if (!k) return { ok: false, error: 'bad key' }
  const { kind, id } = k
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const stamp = (v: unknown): v is string => typeof v === 'string' && v.length <= 500
  if (kind === 'trash') return stamp(o.deletedAt) ? { ok: true, item: { kind, id, value: { id, deletedAt: o.deletedAt } } } : { ok: false, error: 'bad deletedAt' }
  if (kind === 'collection') {
    const r = collectionSchema.safeParse(raw)
    return !r.success ? { ok: false, error: formatIssues(r.error)[0] } : r.data.id !== id ? { ok: false, error: 'id mismatch' } : { ok: true, item: { kind, id, value: r.data } }
  }
  const r = parseBook(kind === 'override' ? o.book : raw)
  if (!r.ok) return { ok: false, error: r.errors[0] }
  if (r.book.id !== id) return { ok: false, error: 'id mismatch' }
  if (kind === 'book') return { ok: true, item: { kind, id, value: r.book } }
  return stamp(o.baseUpdatedAt) ? { ok: true, item: { kind, id, value: { id, book: r.book, baseUpdatedAt: o.baseUpdatedAt } } } : { ok: false, error: 'bad baseUpdatedAt' }
}
