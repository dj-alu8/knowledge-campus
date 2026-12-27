import { tr } from '@/core/i18n'
import { z } from 'zod'
import { parseBook } from '@/core/migrate'
import { collectionSchema, ID_PATTERN, type KnowledgeBook } from '@/core/schema'
import type { CampusDB } from './db'
import { planRestore } from './restore-plan'
import type { Backup, BackupService } from './repository'

const id = z.string().regex(ID_PATTERN)
const str = z.string().max(500)
const book = z.unknown().transform((raw, ctx): KnowledgeBook => {
  const r = parseBook(raw)
  if (r.ok) return r.book
  ctx.addIssue({ code: 'custom', message: r.errors.slice(0, 3).join(tr('；', '; ')) })
  return z.NEVER
})

/** 備份檔來自外部，所有欄位都重新驗證並剔除未知欄位 */
const backupSchema = z.object({
  format: z.literal('knowledge-campus-backup'),
  version: z.literal(1),
  exportedAt: str,
  customBooks: z.array(book),
  overrides: z.array(z.object({ id, book, baseUpdatedAt: str })),
  collections: z.array(collectionSchema),
  deleted: z.array(z.object({ id, deletedAt: str })),
  // 草稿可能尚未填完（例如標題空白），略過無效者而不是拒絕整份備份
  drafts: z.array(z.object({ id, book: z.unknown(), updatedAt: str })).transform((list) =>
    list.flatMap((d) => {
      const r = parseBook(d.book)
      return r.ok ? [{ ...d, book: r.book }] : []
    }),
  ),
  userData: z.object({
    favorites: z.array(z.object({ bookId: id, createdAt: str })),
    progress: z.array(z.object({
      bookId: id, readChapterIds: z.array(str), lastChapterId: str.optional(), startedAt: str, updatedAt: str, completedAt: str.optional(),
    })),
    bookmarks: z.array(z.object({ id: str, bookId: id, chapterId: str, label: str, createdAt: str })),
    notes: z.array(z.object({ id: str, bookId: id, chapterId: str.optional(), content: z.string().max(500_000), createdAt: str, updatedAt: str })),
    // 較早的備份沒有測驗紀錄
    quiz: z.array(z.object({ key: str, seen: z.number().int().min(0), correct: z.number().int().min(0), wrong: z.boolean(), lastAt: str })).default([]),
  }),
})

export function parseBackup(raw: unknown): Backup {
  const r = backupSchema.safeParse(raw)
  if (!r.success) {
    const detail = r.error.issues.slice(0, 8).map((i) => tr(`${i.path.join('.')}：${i.message}`, `${i.path.join('.')}: ${i.message}`)).join('\n')
    throw new Error(tr(`備份檔驗證失敗：\n${detail}`, `The backup file failed validation:\n${detail}`))
  }
  return r.data
}

export class DexieBackupService implements BackupService {
  constructor(private readonly db: CampusDB) {}

  async exportBackup(): Promise<Backup> {
    const { db } = this
    return db.transaction('r', [...db.knowledgeTables, ...db.userTables], async () => ({
      format: 'knowledge-campus-backup' as const,
      version: 1 as const,
      exportedAt: new Date().toISOString(),
      customBooks: await db.books.toArray(),
      overrides: await db.overrides.toArray(),
      collections: await db.collections.toArray(),
      deleted: await db.deleted.toArray(),
      drafts: await db.drafts.toArray(),
      userData: {
        favorites: await db.favorites.toArray(),
        progress: await db.progress.toArray(),
        bookmarks: await db.bookmarks.toArray(),
        notes: await db.notes.toArray(),
        quiz: await db.quiz.toArray(),
      },
    }))
  }

  async restoreBackup(backup: Backup, mode: 'merge' | 'replace') {
    const { db } = this
    const data = parseBackup(backup)
    const tables = [...db.knowledgeTables, ...db.userTables]
    await db.transaction('rw', tables, async () => {
      const { next } = planRestore(await this.exportBackup(), data, mode)
      await Promise.all(tables.map((t) => t.clear()))
      await Promise.all([
        db.books.bulkPut(next.customBooks), db.overrides.bulkPut(next.overrides), db.collections.bulkPut(next.collections),
        db.deleted.bulkPut(next.deleted), db.drafts.bulkPut(next.drafts),
        db.favorites.bulkPut(next.userData.favorites), db.progress.bulkPut(next.userData.progress),
        db.bookmarks.bulkPut(next.userData.bookmarks), db.notes.bulkPut(next.userData.notes), db.quiz.bulkPut(next.userData.quiz),
      ])
    })
  }
}
