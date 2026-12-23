import { tr } from '@/core/i18n'
import Dexie, { liveQuery, type Table } from 'dexie'
import type { QuizRecord } from '@/core/quiz-record'
import type { Collection, KnowledgeBook } from '@/core/schema'
import type { Bookmark, Draft, Favorite, Note, Progress } from './repository'

export interface OverrideRecord { id: string; book: KnowledgeBook; baseUpdatedAt: string }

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

  constructor(name = 'knowledge-campus') {
    super(name)
    // 變更資料表結構時新增 this.version(2)…，不可修改既有版本
    this.version(1).stores({
      books: 'id', overrides: 'id', collections: 'id', deleted: 'id', drafts: 'id',
      favorites: 'bookId', progress: 'bookId', bookmarks: 'id, bookId', notes: 'id, bookId',
    })
    this.version(2).stores({ quiz: 'key' })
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
