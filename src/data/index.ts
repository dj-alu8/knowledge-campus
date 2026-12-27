/** Composition root：要更換後端時只需修改這個檔案。 */
import { loadAccount, type AccountState } from './account'
import { DexieBackupService } from './backup'
import { staticSource } from './builtin'
import { accountDb, CampusDB } from './db'
import { DexieKnowledgeRepository } from './knowledge-repo'
import type { LibrarySync } from './library-sync'
import type { Outbox } from './remote-user-repo'
import type { BackupService, KnowledgeRepository, UserDataRepository } from './repository'
import { DexieUserDataRepository } from './user-repo'

export interface GuestSummary { books: number; progress: number; notes: number; records: number }

export interface Services {
  /** 這個瀏覽器裡的書；登入時每個帳號有自己的一份 */
  knowledge: KnowledgeRepository
  /** 登入時是帳號裡的個人資料，否則是這個瀏覽器裡的訪客資料 */
  user: UserDataRepository
  backup: BackupService
  account: AccountState
  /** 目前使用的瀏覽器資料庫名稱；訪客與各帳號不同 */
  scope: string
  /** 已登入時：把書同步到帳號 */
  sync?: LibrarySync
  /** 已登入時：還沒送達伺服器的個人資料操作 */
  outbox?: Outbox
  /** 已登入時：這個瀏覽器裡登入前留下的訪客資料，可併入帳號 */
  guestData?: { summary(): Promise<GuestSummary>; adopt(): Promise<void> }
}

export async function createServices(): Promise<Services> {
  const guestDb = new CampusDB()
  const [account, source] = await Promise.all([loadAccount(), staticSource(), guestDb.open()])
  const guestBackup = new DexieBackupService(guestDb)
  if (!account.user) return { knowledge: new DexieKnowledgeRepository(guestDb, source), user: new DexieUserDataRepository(guestDb), backup: guestBackup, account, scope: guestDb.name }

  // 靜態網站與訪客不會載入以下程式
  const { username } = account.user
  const db = new CampusDB(accountDb(username))
  const [{ LibrarySync, remoteLibrary }, { AccountBackupService, RemoteUserDataRepository }] = await Promise.all([import('./library-sync'), import('./remote-user-repo'), db.open()])
  const user = new RemoteUserDataRepository(db, username)
  const sync = new LibrarySync(db, remoteLibrary(username), new Set(source.summaries.map((b) => b.slug)))
  user.onLibrary = (revision) => sync.notice(revision)
  sync.start()
  const backup = new AccountBackupService(new DexieBackupService(db), user, sync)
  return {
    knowledge: new DexieKnowledgeRepository(db, source), user, backup, account, sync, outbox: user.outbox, scope: db.name,
    guestData: {
      summary: async () => {
        const { customBooks, overrides, userData: u } = await guestBackup.exportBackup()
        return { books: customBooks.length + overrides.length, progress: u.progress.length, notes: u.notes.length, records: u.progress.length + u.favorites.length + u.bookmarks.length + u.notes.length }
      },
      adopt: async () => backup.restoreBackup(await guestBackup.exportBackup(), 'merge'),
    },
  }
}
