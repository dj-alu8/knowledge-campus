import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { unzipSync, zipSync, strToU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { parseMarkdownBook } from '@/core/markdown-book'
import { parseBook } from '@/core/migrate'
import { DexieBackupService } from '@/data/backup'
import { evaluateReminder, markExported, snooze, EMPTY_MARK, type LocalItem } from '@/data/backup-reminder'
import { CampusDB } from '@/data/db'
import { buildRepoFiles, isGenerated, missingTargets } from '@/data/repo-export'
import type { Backup } from '@/data/repository'
import { countActions, planRestore } from '@/data/restore-plan'
import { applyOp } from '../../build/account-store'
import { loadContent } from '../../build/content-loader'
import { algorithmCollection, makeBook } from './fixtures'

const at = (day: number) => `2026-03-${String(day).padStart(2, '0')}T00:00:00.000Z`
const PNG = 'data:image/png;base64,iVBORw0KGgo='
const JPG = 'data:image/jpeg;base64,/9j/4AAQ'

describe('匯出為 Repo 格式', () => {
  const book = makeBook('u-heap-abc', {
    title: '堆積', collectionIds: ['algorithm'], cover: { image: PNG },
    chapters: [
      { id: 'a', title: '第一章', level: 1, content: `看圖 ![圖][img-1] 與 ![另一張](${JPG})\n\n\`\`\`\n${JPG}\n\`\`\`\n\n[img-1]: ${JPG}` },
      { id: 'b', title: '第二章', content: '# 一般標題\n\n內容' },
    ],
  })
  it('目錄結構符合 CONTENT_GUIDE，圖片拆成檔案且不重複', () => {
    const files = buildRepoFiles([book], [algorithmCollection, { ...algorithmCollection, id: 'unused', shelves: [] }])
    expect(Object.keys(files).sort()).toEqual([
      'content/books/u-heap-abc/assets/cover.png', 'content/books/u-heap-abc/assets/image-1.jpg', 'content/books/u-heap-abc/book.md', 'content/collections/algorithm.json',
    ])
    expect([...(files['content/books/u-heap-abc/assets/cover.png'] as Uint8Array)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const r = parseBook(parseMarkdownBook(files['content/books/u-heap-abc/book.md'] as string))
    if (!r.ok) throw new Error(r.errors.join())
    expect(r.book.id).toBe('u-heap-abc')
    expect(r.book.cover.image).toBe('./assets/cover.png')
    expect(r.book.chapters[0].content).toContain('[img-1]: ./assets/image-1.jpg')
    // 程式碼區塊裡的文字保持原樣
    expect(r.book.chapters[0].content).toContain(`\`\`\`\n${JPG}\n\`\`\``)
    expect(r.book.chapters.map((c) => c.id)).toEqual(['a', 'b'])
    const zip = unzipSync(zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === 'string' ? strToU8(v) : v]))))
    expect(Object.keys(zip)).toHaveLength(4)
  })
  it('放進專案後能通過內容驗證', async () => {
    const root = await mkdtemp(join(tmpdir(), 'kc-repo-'))
    try {
      for (const d of ['content', 'src/viz/plugins', 'public/history/boundaries/index.json', 'public/traffic/assets.json']) await cp(d, join(root, d), { recursive: true })
      const own = { ...book, slug: 'my-heap', categoryIds: ['u-my/one'], collectionIds: ['u-my'], relationships: [{ type: 'related' as const, targetId: 'heap-sort' }] }
      const files = buildRepoFiles([own], [{ ...algorithmCollection, id: 'u-my', name: '我的館藏', shelves: [{ id: 'u-my/one', name: '一', englishName: '', description: '' }] }])
      for (const [path, data] of Object.entries(files)) {
        await mkdir(dirname(join(root, path)), { recursive: true })
        await writeFile(join(root, path), data)
      }
      const loaded = loadContent(root)
      expect(loaded.issues.filter((i) => i.severity === 'error')).toEqual([])
      expect(loaded.assets['u-heap-abc'].sort()).toEqual(['cover.png', 'image-1.jpg'])
      expect(loaded.collections.map((c) => c.id)).toContain('u-my')
    } finally { await rm(root, { recursive: true, force: true }) }
  }, 60_000)
  it('轉成 Markdown 後內容會改變的書不會默默匯出', () => {
    expect(() => buildRepoFiles([makeBook('x', { chapters: [{ id: 'a', title: 'A', content: '# 假章節 {#fake}\n\n內容' }] })], [])).toThrow('無法匯出')
  })
  it('指出由 YAML 產生的內建書，以及沒有一起匯出的自建書', () => {
    expect(isGenerated({ origin: 'override', type: 'landmark' })).toBe(true)
    expect(isGenerated({ origin: 'custom', type: 'landmark' })).toBe(false)
    expect(isGenerated({ origin: 'override', type: 'algorithm' })).toBe(false)
    const a = makeBook('a', { chapters: [{ id: 'c', title: 'c', content: '見 [[b-slug|乙]]' }], relationships: [{ type: 'related', targetId: 'c' }] })
    expect(missingTargets([a, makeBook('c')], [{ id: 'b', slug: 'b-slug', title: '乙' }, { id: 'c', slug: 'c', title: '丙' }, { id: 'd', slug: 'd', title: '丁' }])).toEqual(['乙'])
  })
})

const backup = (p: Partial<Omit<Backup, 'userData'>> & { userData?: Partial<Backup['userData']> } = {}): Backup => ({
  format: 'knowledge-campus-backup', version: 1, exportedAt: at(1), customBooks: [], overrides: [], collections: [], deleted: [], drafts: [], ...p,
  userData: { favorites: [], progress: [], bookmarks: [], notes: [], quiz: [], ...p.userData },
})
const note = (id: string, content: string, day: number) => ({ id, bookId: 'a', content, createdAt: at(1), updatedAt: at(day) })
const current = backup({
  customBooks: [makeBook('same'), makeBook('mine-newer', { title: '本機較新', updatedAt: at(9) }), makeBook('mine-older', { updatedAt: at(2) }), makeBook('only-mine')],
  collections: [{ ...algorithmCollection, id: 'c', name: '本機名稱', shelves: [] }],
  userData: { notes: [note('n1', '舊筆記', 2)], bookmarks: [{ id: 'b1', bookId: 'a', chapterId: 'x', label: 'x', createdAt: at(1) }] },
})
const incoming = backup({
  customBooks: [makeBook('same'), makeBook('mine-newer', { title: '備份較舊', updatedAt: at(3) }), makeBook('mine-older', { title: '備份較新', updatedAt: at(5) }), makeBook('only-backup')],
  collections: [{ ...algorithmCollection, id: 'c', name: '備份名稱', shelves: [{ id: 'c/new', name: '新書架', englishName: '', description: '' }] }],
  deleted: [{ id: 'only-mine', deletedAt: at(4) }, { id: 'builtin', deletedAt: at(4) }],
  userData: { notes: [note('n1', '新筆記', 6)], bookmarks: [{ id: 'b2', bookId: 'a', chapterId: 'x', label: 'x', createdAt: at(3) }] },
})
const actions = (mode: 'merge' | 'replace', group: string) => Object.fromEntries(planRestore(current, incoming, mode).changes.filter((c) => c.group === group).map((c) => [c.key, c.action]))

describe('還原備份的差異', () => {
  it('合併：較新的優先，本機獨有的保留', () => {
    expect(actions('merge', 'books')).toEqual({ same: 'same', 'mine-newer': 'keep', 'mine-older': 'overwrite', 'only-backup': 'add' })
    const { next } = planRestore(current, incoming, 'merge')
    expect(next.customBooks.map((b) => b.id).sort()).toEqual(['mine-newer', 'mine-older', 'only-backup', 'only-mine', 'same'])
    expect(next.customBooks.find((b) => b.id === 'mine-newer')!.title).toBe('本機較新')
    expect(next.collections[0]).toMatchObject({ name: '本機名稱', shelves: [{ id: 'c/new' }] })
    // 備份裡的刪除紀錄不會讓本機仍在使用的書消失
    expect(next.deleted.map((d) => d.id)).toEqual(['builtin'])
  })
  it('完整覆蓋：結果等於備份，並列出會刪除的項目', () => {
    expect(actions('replace', 'books')).toEqual({ same: 'same', 'mine-newer': 'overwrite', 'mine-older': 'overwrite', 'only-backup': 'add', 'only-mine': 'remove' })
    expect(planRestore(current, incoming, 'replace').next).toEqual(incoming)
    expect(countActions(planRestore(current, backup(), 'replace').changes)).toMatchObject({ remove: 7, add: 0 })
  })
  it.each(['merge', 'replace'] as const)('%s：實際寫入的結果與預覽相同', async (mode) => {
    const db = new CampusDB(`plan-${mode}`)
    const service = new DexieBackupService(db)
    await service.restoreBackup(current, 'replace')
    const expected = planRestore(await service.exportBackup(), incoming, mode).next
    await service.restoreBackup(incoming, mode)
    const sort = (b: Backup) => JSON.parse(JSON.stringify({ ...b, exportedAt: '' }, (_k, v: unknown) => (Array.isArray(v) && v[0]?.id ? [...v].sort((a, z) => (a.id < z.id ? -1 : 1)) : v))) as unknown
    expect(sort(await service.exportBackup())).toEqual(sort(expected))
    expect(planRestore(await service.exportBackup(), incoming, mode).changes.filter((c) => c.action === 'add' || c.action === 'overwrite' || c.action === 'remove')).toEqual([])
  })
  it('帳號伺服器合併個人資料的結果與預覽相同', () => {
    const data = structuredClone(current.userData)
    applyOp(data, { op: 'import', mode: 'merge', data: incoming.userData })
    expect(data).toEqual(planRestore(current, incoming, 'merge').next.userData)
  })
})

describe('未備份提醒', () => {
  const day = 86_400_000
  const now = Date.parse(at(20))
  const items = (n: number, stamp = at(19)): LocalItem[] => Array.from({ length: n }, (_, i) => ({ key: `book:b${i}`, stamp, at: stamp }))
  it('沒有修改時不提醒；剛改幾筆也不提醒', () => {
    expect(evaluateReminder([], EMPTY_MARK, now).due).toBe(false)
    expect(evaluateReminder(items(5), EMPTY_MARK, now)).toMatchObject({ changes: 5, days: 1, due: false })
  })
  it('超過 5 筆，或有修改且超過 7 天時提醒', () => {
    expect(evaluateReminder(items(6), EMPTY_MARK, now).due).toBe(true)
    expect(evaluateReminder(items(1, at(10)), EMPTY_MARK, now)).toMatchObject({ days: 10, due: true })
    const mark = markExported(items(3), now)
    expect(evaluateReminder(items(3), mark, now + 30 * day)).toMatchObject({ changes: 0, due: false })
    expect(evaluateReminder(items(4), mark, now + 7 * day).due).toBe(false)
    expect(evaluateReminder(items(4), mark, now + 8 * day)).toMatchObject({ changes: 1, days: 8, due: true })
  })
  it('刪除也算修改，但同一本書只算一筆；關閉後 7 天內不再出現', () => {
    const mark = markExported([...items(2), { key: 'trash:b1', stamp: 'x' }], now)
    expect(evaluateReminder(items(1), mark, now).changes).toBe(1)
    const late = snooze(mark, now + 10 * day)
    expect(evaluateReminder(items(1), late, now + 16 * day).due).toBe(false)
    expect(evaluateReminder(items(1), late, now + 18 * day).due).toBe(true)
  })
})
