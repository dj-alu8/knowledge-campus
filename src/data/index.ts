/** Composition root：要更換後端時只需修改這個檔案。 */
import { DexieBackupService } from './backup'
import { staticSource } from './builtin'
import { CampusDB } from './db'
import { DexieKnowledgeRepository } from './knowledge-repo'
import type { BackupService, KnowledgeRepository, UserDataRepository } from './repository'
import { DexieUserDataRepository } from './user-repo'

export interface Services { knowledge: KnowledgeRepository; user: UserDataRepository; backup: BackupService }

export async function createServices(): Promise<Services> {
  const db = new CampusDB()
  await db.open()
  return {
    knowledge: new DexieKnowledgeRepository(db, await staticSource()),
    user: new DexieUserDataRepository(db),
    backup: new DexieBackupService(db),
  }
}
