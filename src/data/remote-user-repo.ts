import { randomSuffix } from '@/core/ids'
import { tr } from '@/core/i18n'
import { applyOp, type Op } from '@/core/user-ops'
import { ApiError, api } from './account'
import { parseBackup } from './backup'
import type { CampusDB } from './db'
import type { LibrarySync } from './library-sync'
import type { Backup, BackupService, Note, Progress, UserData, UserDataRepository } from './repository'

const now = () => new Date().toISOString()
const newId = () => `${Date.now().toString(36)}-${randomSuffix()}`

type Action = Op extends infer O ? O extends Op ? Omit<O, 'opId' | 'at'> : never : never
type View = { data: UserData | undefined }

/** 還沒送達伺服器的個人資料操作；畫面用來顯示離線狀態 */
export interface Outbox {
  getState(): { reachable: boolean; pending: number }
  subscribe(listener: () => void): () => void
  /** 登出時移除留在瀏覽器裡的個人資料副本；仍有未送出的操作時保留 */
  forget(): Promise<void>
}

const TIMEOUT = 10_000
/** 超過這麼久才送達的操作視為補傳，附上當初操作的時間 */
const LATE = 10_000
/** 伺服器連不上或暫時故障（例如正在重新啟動）：操作留著，稍後再送 */
const unreachable = (e: unknown) => e instanceof ApiError && (e.code === 'offline' || e.code === 'server')

/**
 * 已登入時的個人資料：存在伺服器上的帳號裡，手機與電腦登入同一帳號會看到同一份。
 *
 * 每個操作先寫進瀏覽器的佇列再送出，離線時留在佇列裡，連線後依序補傳。
 * 讀取時優先向伺服器取得，連不上時使用上次的副本加上佇列中的操作。
 */
export class RemoteUserDataRepository implements UserDataRepository {
  private revision = -1
  /** 輪詢時順便得知書庫的版本，不必另外發請求 */
  onLibrary?: (revision: number) => void
  private readonly listeners = new Set<() => void>()
  /** 同一個瀏覽器的其他分頁 */
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('knowledge-campus-account')
  private turn: Promise<unknown> = Promise.resolve()
  private readonly rejected = new Map<string, unknown>()
  private readonly watchers = new Set<() => void>()
  private state = { reachable: true, pending: 0 }
  private readonly who: string

  constructor(private readonly db: CampusDB, username: string) {
    this.who = `user=${encodeURIComponent(username)}`
  }

  readonly outbox: Outbox = {
    getState: () => this.state,
    subscribe: (l) => {
      this.watchers.add(l)
      return () => void this.watchers.delete(l)
    },
    forget: async () => {
      if (!(await this.db.outbox.count())) await this.db.account.clear()
    },
  }
  private async report(reachable: boolean) {
    const pending = await this.db.outbox.count()
    if (pending === this.state.pending && reachable === this.state.reachable) return
    this.state = { reachable, pending }
    this.watchers.forEach((l) => l())
  }

  /** 上次的副本加上還沒送出的操作 */
  private async view(): Promise<View> {
    const data = (await this.db.account.get('data'))?.data
    if (data) for (const { op } of await this.db.outbox.orderBy('seq').toArray()) applyOp(data, op)
    return { data }
  }
  private get tables() {
    return [this.db.outbox, this.db.account]
  }

  async getAll(): Promise<UserData> {
    try {
      await this.flush()
      const file = await api<{ revision: number; data: UserData }>(`me/data?${this.who}`, undefined, TIMEOUT)
      this.revision = file.revision
      await this.db.account.put({ key: 'data', data: file.data })
      await this.report(true)
      return (await this.db.transaction('r', this.tables, () => this.view())).data ?? file.data
    } catch (e) {
      if (!unreachable(e)) throw e
      await this.report(false)
      const { data } = await this.db.transaction('r', this.tables, () => this.view())
      if (!data) throw e
      return data
    }
  }

  /** 依序送出佇列中的操作；連不上時丟出錯誤，操作留在佇列裡 */
  private flush(): Promise<void> {
    const job = async () => {
      // 多個分頁共用同一個佇列，一次只由一個分頁送出；沒有 locks 時由伺服器以 opId 去除重複
      const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
      await (locks ? locks.request(`kc-outbox:${this.db.name}`, () => this.deliver()) : this.deliver())
    }
    const run = this.turn.then(job, job)
    this.turn = run.catch(() => undefined)
    return run
  }
  private async deliver() {
    for (;;) {
      const next = await this.db.outbox.orderBy('seq').first()
      if (!next) return
      const { op } = next
      try {
        const late = Date.now() - Date.parse(op.at!) > LATE
        const r = await api<{ revision: number }>(`me/ops?${this.who}`, late ? op : { ...op, at: undefined }, TIMEOUT)
        this.revision = r.revision
      } catch (e) {
        if (unreachable(e) || (e instanceof ApiError && e.code === 'signed-out')) throw e
        // 伺服器不接受的操作不能擋住後面的；錯誤交給發出操作的地方顯示
        this.rejected.set(op.opId!, e)
        await this.db.outbox.delete(next.seq!)
        continue
      }
      await this.db.transaction('rw', this.tables, async () => {
        const row = await this.db.account.get('data')
        if (row) {
          applyOp(row.data, op)
          await this.db.account.put(row)
        }
        await this.db.outbox.delete(next.seq!)
      })
    }
  }

  /** 由目前看到的資料決定操作內容，寫進佇列後立即嘗試送出。離線時也算成功 */
  private async run<A extends Action>(make: (view: View) => A): Promise<A> {
    const opId = newId()
    const action = await this.db.transaction('rw', this.tables, async () => {
      const made = make(await this.view())
      await this.db.outbox.add({ op: { ...made, opId, at: now() } as Op })
      return made
    })
    try {
      await this.flush()
      await this.report(true)
    } catch (e) {
      if (!unreachable(e)) throw e
      await this.report(false)
    } finally {
      this.emit()
      this.channel?.postMessage('changed')
    }
    const error = this.rejected.get(opId)
    if (error) {
      this.rejected.delete(opId)
      throw error
    }
    return action
  }

  private emit() {
    this.listeners.forEach((l) => l())
  }

  async toggleFavorite(bookId: string) {
    return (await this.run(({ data }) => ({ op: 'toggleFavorite', bookId, on: !data?.favorites.some((f) => f.bookId === bookId) }))).on
  }

  async updateProgress(bookId: string, change: (current: Progress) => Progress) {
    // 先取得其他裝置最新的進度，再加上這次的變化
    await this.getAll()
    await this.run(({ data }) => {
      const at = now()
      const current = data?.progress.find((p) => p.bookId === bookId) ?? { bookId, readChapterIds: [], startedAt: at, updatedAt: at }
      return { op: 'putProgress', progress: { ...change(current), bookId, updatedAt: at } }
    })
  }

  async resetProgress(bookId: string) {
    await this.run(() => ({ op: 'resetProgress', bookId }))
  }

  async toggleBookmark(bookId: string, chapterId: string, label: string) {
    await this.run(({ data }) => ({ op: 'toggleBookmark', bookId, chapterId, label, on: !data?.bookmarks.some((b) => b.bookId === bookId && b.chapterId === chapterId) }))
  }

  async saveNote(note: Pick<Note, 'bookId' | 'content'> & Partial<Note>) {
    const saved: Note = { ...note, id: note.id ?? newId(), createdAt: note.createdAt ?? now(), updatedAt: now() }
    await this.run(() => ({ op: 'putNote', note: saved }))
    return saved
  }

  async deleteNote(id: string) {
    await this.run(() => ({ op: 'deleteNote', id }))
  }

  async answerQuiz(key: string, correct: boolean) {
    await this.run(() => ({ op: 'answerQuiz', key, correct }))
  }

  async resetQuiz() {
    await this.run(() => ({ op: 'resetQuiz' }))
  }

  /** 整份匯入需要連線：不放進佇列，失敗時直接告訴使用者 */
  async importData(data: UserData, mode: 'merge' | 'replace') {
    await this.flush()
    await api(`me/ops?${this.who}`, { op: 'import', mode, data })
    this.emit()
    this.channel?.postMessage('changed')
  }

  /** 其他裝置的變動：頁面在前景時定期檢查版本號，切回頁面或恢復連線時立即檢查 */
  subscribe(listener: () => void) {
    this.listeners.add(listener)
    const check = async () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return
      try {
        const { revision, library } = await api<{ revision: number; library?: number }>(`me/revision?${this.who}`, undefined, TIMEOUT)
        if (library !== undefined) this.onLibrary?.(library)
        // 重新讀取時會先送出佇列中的操作
        if (revision !== this.revision || this.state.pending || !this.state.reachable) {
          this.revision = revision
          this.emit()
        }
      } catch { /* 伺服器暫時離線時保留畫面上的資料 */ }
    }
    const onVisible = () => void check()
    const onMessage = () => listener()
    const timer = setInterval(onVisible, 8000)
    document.addEventListener('visibilitychange', onVisible)
    addEventListener('online', onVisible)
    this.channel?.addEventListener('message', onMessage)
    return () => {
      this.listeners.delete(listener)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      removeEventListener('online', onVisible)
      this.channel?.removeEventListener('message', onMessage)
    }
  }
}

/** 已登入時的備份：書籍在這個帳號的瀏覽器資料庫（並由同步送往伺服器），個人資料從帳號讀寫 */
export class AccountBackupService implements BackupService {
  constructor(private readonly local: BackupService, private readonly account: RemoteUserDataRepository, private readonly sync: Pick<LibrarySync, 'run' | 'getState'>) {}

  async exportBackup(): Promise<Backup> {
    return { ...(await this.local.exportBackup()), userData: await this.account.getAll() }
  }

  async restoreBackup(backup: Backup, mode: 'merge' | 'replace') {
    const data = parseBackup(backup)
    if (mode === 'replace') {
      // 先取得其他裝置的內容，才知道要覆蓋掉哪些；否則它們會在下次同步時又出現
      await this.sync.run()
      if (this.sync.getState().phase !== 'idle') throw new Error(tr('目前無法和帳號同步，不能完整覆蓋。請恢復連線後再試，或改用合併。', 'The account cannot be reached, so it cannot be overwritten. Try again when you are online, or merge instead.'))
    }
    await this.account.importData(data.userData, mode)
    await this.local.restoreBackup({ ...data, userData: { favorites: [], progress: [], bookmarks: [], notes: [], quiz: [] } }, mode)
  }
}
