import { randomSuffix } from '@/core/ids'
import { tr } from '@/core/i18n'
import { api } from './account'
import { parseBackup } from './backup'
import type { LibrarySync } from './library-sync'
import type { Backup, BackupService, Note, Progress, UserData, UserDataRepository } from './repository'

const now = () => new Date().toISOString()
const newId = () => `${Date.now().toString(36)}-${randomSuffix()}`

type Op =
  | { op: 'toggleFavorite'; bookId: string }
  | { op: 'putProgress'; progress: Progress }
  | { op: 'resetProgress'; bookId: string }
  | { op: 'toggleBookmark'; bookId: string; chapterId: string; label: string }
  | { op: 'putNote'; note: Note }
  | { op: 'deleteNote'; id: string }
  | { op: 'answerQuiz'; key: string; correct: boolean }
  | { op: 'resetQuiz' }
  | { op: 'import'; mode: 'merge' | 'replace'; data: UserData }

/** 已登入時的個人資料：存在本機伺服器上的帳號裡，手機與電腦登入同一帳號會看到同一份 */
export class RemoteUserDataRepository implements UserDataRepository {
  private revision = -1
  /** 輪詢時順便得知書庫的版本，不必另外發請求 */
  onLibrary?: (revision: number) => void
  private readonly listeners = new Set<() => void>()
  /** 同一個瀏覽器的其他分頁 */
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('knowledge-campus-account')

  async getAll(): Promise<UserData> {
    const file = await api<{ revision: number; data: UserData }>('me/data')
    this.revision = file.revision
    return file.data
  }

  private async run<T = null>(op: Op): Promise<T> {
    const r = await api<{ revision: number; result: T }>('me/ops', op)
    this.revision = r.revision
    this.emit()
    this.channel?.postMessage('changed')
    return r.result
  }

  private emit() {
    this.listeners.forEach((l) => l())
  }

  toggleFavorite(bookId: string) {
    return this.run<boolean>({ op: 'toggleFavorite', bookId })
  }

  async updateProgress(bookId: string, change: (current: Progress) => Progress) {
    const at = now()
    const current = (await this.getAll()).progress.find((p) => p.bookId === bookId) ?? { bookId, readChapterIds: [], startedAt: at, updatedAt: at }
    await this.run({ op: 'putProgress', progress: { ...change(current), bookId, updatedAt: at } })
  }

  async resetProgress(bookId: string) {
    await this.run({ op: 'resetProgress', bookId })
  }

  async toggleBookmark(bookId: string, chapterId: string, label: string) {
    await this.run({ op: 'toggleBookmark', bookId, chapterId, label })
  }

  async saveNote(note: Pick<Note, 'bookId' | 'content'> & Partial<Note>) {
    const saved: Note = { ...note, id: note.id ?? newId(), createdAt: note.createdAt ?? now(), updatedAt: now() }
    await this.run({ op: 'putNote', note: saved })
    return saved
  }

  async deleteNote(id: string) {
    await this.run({ op: 'deleteNote', id })
  }

  async answerQuiz(key: string, correct: boolean) {
    await this.run({ op: 'answerQuiz', key, correct })
  }

  async resetQuiz() {
    await this.run({ op: 'resetQuiz' })
  }

  async importData(data: UserData, mode: 'merge' | 'replace') {
    await this.run({ op: 'import', mode, data })
  }

  /** 其他裝置的變動：頁面在前景時定期檢查版本號，切回頁面時立即檢查 */
  subscribe(listener: () => void) {
    this.listeners.add(listener)
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const { revision, library } = await api<{ revision: number; library?: number }>('me/revision')
        if (library !== undefined) this.onLibrary?.(library)
        if (revision !== this.revision) {
          this.revision = revision
          this.emit()
        }
      } catch { /* 伺服器暫時離線時保留畫面上的資料 */ }
    }
    const onVisible = () => void check()
    const onMessage = () => listener()
    const timer = setInterval(onVisible, 8000)
    document.addEventListener('visibilitychange', onVisible)
    this.channel?.addEventListener('message', onMessage)
    return () => {
      this.listeners.delete(listener)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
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
