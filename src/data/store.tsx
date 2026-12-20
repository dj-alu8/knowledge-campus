import { tr } from '@/core/i18n'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { BookSummary, KnowledgeBook } from '@/core/schema'
import type { Services } from './index'
import type { CollectionView, Draft, UserData } from './repository'

interface Snapshot { books: BookSummary[]; collections: CollectionView[]; drafts: Draft[]; userData: UserData }
interface Store extends Services, Snapshot {
  /** 已發布、會出現在圖書館的書 */
  published: BookSummary[]
  bookById: Map<string, BookSummary>
  favoriteIds: Set<string>
  progressOf(bookId: string): number
  isCompleted(bookId: string): boolean
  refresh(): Promise<void>
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ services, children }: { services: Services; children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot | null>(null)

  const latest = useRef(0)

  const refresh = useCallback(async () => {
    const turn = ++latest.current
    const [books, collections, drafts, userData] = await Promise.all([
      services.knowledge.list(), services.knowledge.listCollections(), services.knowledge.listDrafts(), services.user.getAll(),
    ])
    // 重疊的更新只採用最後一次，避免舊快照蓋掉新快照
    if (turn === latest.current) setSnap({ books, collections, drafts, userData })
  }, [services])

  useEffect(() => {
    void refresh()
    const offs = [services.knowledge.subscribe(() => void refresh()), services.user.subscribe(() => void refresh())]
    return () => offs.forEach((off) => off())
  }, [services, refresh])

  const store = useMemo<Store | null>(() => {
    if (!snap) return null
    const bookById = new Map(snap.books.map((b) => [b.id, b]))
    const progress = new Map(snap.userData.progress.map((p) => [p.bookId, p]))
    return {
      ...services, ...snap, refresh, bookById,
      published: snap.books.filter((b) => b.status === 'published'),
      favoriteIds: new Set(snap.userData.favorites.map((f) => f.bookId)),
      isCompleted: (id) => !!progress.get(id)?.completedAt,
      progressOf: (id) => {
        const p = progress.get(id)
        if (!p) return 0
        if (p.completedAt) return 1
        // 章節可能被編輯或刪除，只計算仍存在者
        const outline = bookById.get(id)?.outline ?? []
        const read = new Set(p.readChapterIds)
        return outline.length ? outline.filter((c) => read.has(c.id)).length / outline.length : 0
      },
    }
  }, [snap, services, refresh])

  return store && <StoreContext value={store}>{children}</StoreContext>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error(tr('useStore 必須在 StoreProvider 內使用', 'useStore must be used inside StoreProvider'))
  return store
}

/** 載入單一書籍全文；資料變動時自動重新載入 */
export function useBook(idOrSlug: string | undefined): { book: KnowledgeBook | null; loading: boolean; error: string | null } {
  const { knowledge, books } = useStore()
  const [state, setState] = useState<{ key?: string; book: KnowledgeBook | null; error: string | null }>({ book: null, error: null })
  useEffect(() => {
    let alive = true
    if (!idOrSlug) return
    knowledge.getById(idOrSlug).then(
      (book) => alive && setState({ key: idOrSlug, book, error: null }),
      (e) => alive && setState({ key: idOrSlug, book: null, error: e instanceof Error ? e.message : String(e) }),
    )
    return () => {
      alive = false
    }
  }, [knowledge, idOrSlug, books])
  return { book: state.key === idOrSlug ? state.book : null, error: state.error, loading: state.key !== idOrSlug }
}
