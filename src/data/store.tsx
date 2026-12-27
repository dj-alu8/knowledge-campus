import { tr } from '@/core/i18n'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { BookSummary, KnowledgeBook } from '@/core/schema'
import type { Services } from './index'
import type { CollectionView, Draft, LocalItem, UserData } from './repository'

interface Snapshot { books: BookSummary[]; collections: CollectionView[]; drafts: Draft[]; userData: UserData; localItems: LocalItem[] }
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

  const [failure, setFailure] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const turn = ++latest.current
    try {
      const [books, collections, drafts, userData, localItems] = await Promise.all([
        services.knowledge.list(), services.knowledge.listCollections(), services.knowledge.listDrafts(), services.user.getAll(), services.knowledge.listLocalItems(),
      ])
      // 重疊的更新只採用最後一次，避免舊快照蓋掉新快照
      if (turn === latest.current) setSnap({ books, collections, drafts, userData, localItems })
    } catch (e) {
      // 帳號資料暫時讀不到時保留畫面上的內容；第一次就失敗才顯示錯誤
      if (turn === latest.current) setFailure(e instanceof Error ? e.message : String(e))
    }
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

  if (!store && failure) {
    return (
      <main className="mx-auto max-w-lg px-6 py-24">
        <h1 className="text-2xl">{tr('讀不到個人資料', 'Could not load your personal data')}</h1>
        <p className="mt-3 text-ink-2">{failure}</p>
        <button type="button" className="btn btn-primary mt-5" onClick={() => location.reload()}>{tr('重新整理', 'Reload')}</button>
      </main>
    )
  }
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
  // 離線時打不開的書，恢復連線後自動再試一次
  const [turn, setTurn] = useState(0)
  const failed = state.error !== null
  useEffect(() => {
    if (!failed) return
    // 瀏覽器回報「已連線」時網路往往還沒真正恢復，多試幾次
    let timers: ReturnType<typeof setTimeout>[] = []
    const retry = () => { timers = [0, 2000, 5000, 10_000].map((ms) => setTimeout(() => setTurn((n) => n + 1), ms)) }
    addEventListener('online', retry)
    return () => {
      removeEventListener('online', retry)
      timers.forEach(clearTimeout)
    }
  }, [failed])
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
  }, [knowledge, idOrSlug, books, turn])
  return { book: state.key === idOrSlug ? state.book : null, error: state.error, loading: state.key !== idOrSlug }
}
