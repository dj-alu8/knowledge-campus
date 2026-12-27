import { tr } from '@/core/i18n'
import Dexie, { liveQuery, type Table } from 'dexie'
import type { QuizRecord } from '@/core/quiz-record'
import type { Collection, KnowledgeBook } from '@/core/schema'
import type { Op, UserData } from '@/core/user-ops'
import type { Bookmark, Draft, Favorite, Note, Progress } from './repository'

export interface OverrideRecord { id: string; book: KnowledgeBook; baseUpdatedAt: string }

/** 上次同步時的伺服器版本與內容指紋；hash 為空字串代表當時不存在 */
export interface SyncRecord { key: string; rev: number; hash: string }

export const GUEST_DB = 'knowledge-campus'
/** 每個帳號在瀏覽器裡有自己的資料庫，不同帳號與訪客的書不會混在一起 */
export const accountDb = (username: string) => `${GUEST_DB}@${username.toLowerCase()}`

export class CampusDB extends Dexie {
  books!: Table<KnowledgeBook, string>
  overrides!: Table<OverrideRecord, string>
  collections!: Table<Collection, string>
  deleted!: Table<{ id: string; deletedAt: string }, string>
  drafts!: Table<Draft, string>
  favorites!: Table<Favorite, string>
  progress!: Table<Progress, string>
  bookmarks!: Table<Bookmark, string>
  notes!: Table<Note, string>
  quiz!: Table<QuizRecord, string>
  /** 只有帳號的資料庫會用到 */
  sync!: Table<SyncRecord, string>
  /** 只有帳號的資料庫會用到：尚未送達伺服器的操作，依序補傳 */
  outbox!: Table<{ seq?: number; op: Op }, number>
  /** 只有帳號的資料庫會用到：最近一次從伺服器取得的個人資料，離線時使用 */
  account!: Table<{ key: 'data'; data: UserData }, string>

  constructor(name = GUEST_DB) {
    super(name)
    // 變更資料表結構時新增 this.version(2)…，不可修改既有版本
    this.version(1).stores({
      books: 'id', overrides: 'id', collections: 'id', deleted: 'id', drafts: 'id',
      favorites: 'bookId', progress: 'bookId', bookmarks: 'id, bookId', notes: 'id, bookId',
    })
    this.version(2).stores({ quiz: 'key' })
    this.version(3).stores({ sync: 'key' })
    this.version(4).stores({ outbox: '++seq', account: 'key' })
  }

  get knowledgeTables() {
    return [this.books, this.overrides, this.collections, this.deleted, this.drafts]
  }
  get userTables() {
    return [this.favorites, this.progress, this.bookmarks, this.notes, this.quiz]
  }
}

/** 監看整組資料表；Dexie liveQuery 會跨分頁傳遞變動 */
export function watchTables(tables: Table[], listener: () => void): () => void {
  let first = true
  const sub = liveQuery(() => Promise.all(tables.map((t) => t.toArray()))).subscribe({
    next: () => {
      if (first) first = false
      else listener()
    },
    error: (e) => console.error(tr('資料監看失敗', 'Failed to watch the data'), e),
  })
  return () => sub.unsubscribe()
}
