/** 儲存層介面。UI 只依賴這裡；未來改接 SQLite / PostgreSQL / Supabase 時只需替換實作。 */
import type { QuizRecord } from '@/core/quiz-record'
import type { RelatedLink } from '@/core/relationships'
import type { BookSummary, Collection, KnowledgeBook } from '@/core/schema'
import type { SearchFilters, SearchHit } from '@/search/engine'

export type NewBook = Partial<KnowledgeBook> & Pick<KnowledgeBook, 'title' | 'type'>
export type CollectionView = Collection & { origin: 'builtin' | 'override' | 'custom' }

export interface DeletedBook { id: string; title: string; deletedAt: string; origin: 'builtin' | 'custom' }
export interface Draft { id: string; book: KnowledgeBook; updatedAt: string }

/** 只存在使用者資料庫裡的一筆內容；stamp 改變代表內容改過 */
export interface LocalItem { key: string; stamp: string; at?: string }

export interface UpdateOptions {
  /** 開始編輯時的 updatedAt。期間若有其他裝置或分頁存入不同內容，會先把那一份另存成衝突副本 */
  baseUpdatedAt?: string
  onConflict?(copy: KnowledgeBook): void
}

export type ImportResolution = 'create' | 'overwrite' | 'copy' | 'skip'
export interface ImportItem { book: KnowledgeBook; resolution: ImportResolution }
export interface ImportReport { created: number; overwritten: number; skipped: number; ids: string[] }

export interface KnowledgeBundle {
  format: 'knowledge-campus-bundle'
  version: 1
  exportedAt: string
  collections: Collection[]
  books: KnowledgeBook[]
}

export interface KnowledgeRepository {
  list(): Promise<BookSummary[]>
  /** 接受永久 ID 或 slug */
  getById(idOrSlug: string): Promise<KnowledgeBook | null>
  create(input: NewBook): Promise<KnowledgeBook>
  update(id: string, patch: Partial<KnowledgeBook>, options?: UpdateOptions): Promise<KnowledgeBook>
  duplicate(id: string): Promise<KnowledgeBook>
  /** 移到回收桶（內建書籍則為隱藏），可用 restore 復原 */
  delete(id: string): Promise<void>
  restore(id: string): Promise<void>
  /** 永久刪除使用者自建書籍 */
  purge(id: string): Promise<void>
  listDeleted(): Promise<DeletedBook[]>
  /** 捨棄 Local Override，恢復內建原始內容 */
  resetToBuiltin(id: string): Promise<void>
  search(query: string, filters?: SearchFilters): Promise<SearchHit[]>
  /** 內文提到這些地名的書；others 是其他地名，用來排除「較長地名的一部分」 */
  mentions(names: readonly string[], others?: readonly string[]): Promise<BookSummary[]>
  import(items: ImportItem[], collections?: Collection[]): Promise<ImportReport>
  export(ids?: string[]): Promise<KnowledgeBundle>
  getRelated(id: string): Promise<RelatedLink<BookSummary>[]>

  listCollections(): Promise<CollectionView[]>
  saveCollection(collection: Collection): Promise<void>
  /** 自建館藏會刪除；內建館藏則還原為預設 */
  removeCollection(id: string): Promise<void>

  getDraft(id: string): Promise<Draft | null>
  saveDraft(book: KnowledgeBook): Promise<void>
  discardDraft(id: string): Promise<void>
  listDrafts(): Promise<Draft[]>
  /** 自建書、覆寫、館藏設定與刪除紀錄，用來判斷哪些還沒備份 */
  listLocalItems(): Promise<LocalItem[]>

  /** 資料變動（含其他分頁）時通知 */
  subscribe(listener: () => void): () => void
}

export interface Favorite { bookId: string; createdAt: string }
export interface Progress {
  bookId: string
  readChapterIds: string[]
  lastChapterId?: string
  startedAt: string
  updatedAt: string
  completedAt?: string
}
export interface Bookmark { id: string; bookId: string; chapterId: string; label: string; createdAt: string }
export interface Note { id: string; bookId: string; chapterId?: string; content: string; createdAt: string; updatedAt: string }
export interface UserData { favorites: Favorite[]; progress: Progress[]; bookmarks: Bookmark[]; notes: Note[]; quiz: QuizRecord[] }

/** 使用者資料與知識內容分開儲存，僅以 bookId 參照 */
export interface UserDataRepository {
  getAll(): Promise<UserData>
  toggleFavorite(bookId: string): Promise<boolean>
  /** 以交易方式更新，避免並發寫入互相覆蓋 */
  updateProgress(bookId: string, change: (current: Progress) => Progress): Promise<void>
  resetProgress(bookId: string): Promise<void>
  toggleBookmark(bookId: string, chapterId: string, label: string): Promise<void>
  saveNote(note: Pick<Note, 'bookId' | 'content'> & Partial<Note>): Promise<Note>
  deleteNote(id: string): Promise<void>
  /** 記錄一次作答；key 是題目的固定代碼 */
  answerQuiz(key: string, correct: boolean): Promise<void>
  /** 清除所有測驗紀錄 */
  resetQuiz(): Promise<void>
  subscribe(listener: () => void): () => void
}

export interface Backup {
  format: 'knowledge-campus-backup'
  version: 1
  exportedAt: string
  customBooks: KnowledgeBook[]
  overrides: { id: string; book: KnowledgeBook; baseUpdatedAt: string }[]
  collections: Collection[]
  deleted: { id: string; deletedAt: string }[]
  drafts: Draft[]
  userData: UserData
}

export interface BackupService {
  exportBackup(): Promise<Backup>
  /** merge：同一筆以較新的為準並保留其餘；replace：結果等於備份。內容由 planRestore 決定，與預覽一致。單一交易，失敗不會留下半套資料。 */
  restoreBackup(backup: Backup, mode: 'merge' | 'replace'): Promise<void>
}
