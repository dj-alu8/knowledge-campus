/** Composition root：要更換後端時只需修改這個檔案。 */
import { loadAccount, type AccountState } from './account'
import { DexieBackupService } from './backup'
import { staticSource } from './builtin'
import { CampusDB } from './db'
import { DexieKnowledgeRepository } from './knowledge-repo'
import { AccountBackupService, RemoteUserDataRepository } from './remote-user-repo'
import type { BackupService, KnowledgeRepository, UserDataRepository } from './repository'
import { DexieUserDataRepository } from './user-repo'

export interface Services {
  knowledge: KnowledgeRepository
  /** 登入時是帳號裡的個人資料，否則是這個瀏覽器裡的訪客資料 */
  user: UserDataRepository
  backup: BackupService
  account: AccountState
  /** 這個瀏覽器裡的訪客資料，登入後可併入帳號 */
  guest: DexieUserDataRepository
  /** 已登入時把資料寫進帳號 */
  importToAccount?: RemoteUserDataRepository['importData']
}

export async function createServices(): Promise<Services> {
  const db = new CampusDB()
  const [account] = await Promise.all([loadAccount(), db.open()])
  const guest = new DexieUserDataRepository(db)
  const localBackup = new DexieBackupService(db)
  const knowledge = new DexieKnowledgeRepository(db, await staticSource())
  if (!account.user) return { knowledge, user: guest, backup: localBackup, account, guest }
  const remote = new RemoteUserDataRepository()
  return {
    knowledge, user: remote, account, guest,
    backup: new AccountBackupService(localBackup, guest, remote),
    importToAccount: (data, mode) => remote.importData(data, mode),
  }
}
