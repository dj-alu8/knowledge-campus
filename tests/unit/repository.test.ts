import { beforeEach, describe, expect, it } from 'vitest'
import { DexieBackupService } from '@/data/backup'
import { CampusDB } from '@/data/db'
import { DexieKnowledgeRepository } from '@/data/knowledge-repo'
import { parseImportText } from '@/data/transfer'
import { DexieUserDataRepository } from '@/data/user-repo'
import { serializeMarkdownBook } from '@/core/markdown-book'
import { algorithmCollection, makeBook, makeSource } from './fixtures'

const quick = makeBook('quick-sort', {
  title: '快速排序', englishTitle: 'Quick Sort', categoryIds: ['algorithm/sorting'], collectionIds: ['algorithm'],
  metadata: { timeComplexity: { average: 'O(n log n)' } },
  chapters: [{ id: 'q', title: '快速理解', level: 1, content: '選擇基準值 pivot 並分割' }],
})
const heap = makeBook('heap-sort', { title: '堆積排序', englishTitle: 'Heap Sort', relationships: [{ type: 'prerequisite', targetId: 'quick-sort' }] })

let n = 0
let db: CampusDB
let repo: DexieKnowledgeRepository
const open = (source = makeSource([quick, heap])) => new DexieKnowledgeRepository(db, source)
beforeEach(() => {
  db = new CampusDB(`test-${n++}`)
  repo = open()
})

describe('KnowledgeRepository', () => {
  it('新增後會出現在列表、書架與搜尋，且重新開啟後仍存在', async () => {
    const b = await repo.create({ title: '計數排序', englishTitle: 'Counting Sort', type: 'algorithm', categoryIds: ['algorithm/sorting'] })
    expect(b.collectionIds).toEqual(['algorithm'])
    const again = open()
    expect((await again.getById('counting-sort'))?.id).toBe(b.id)
    expect((await again.search('計數'))[0].book.id).toBe(b.id)
    expect((await again.search('', { shelfId: 'algorithm/sorting' })).map((h) => h.book.id)).toEqual(['quick-sort', b.id])
  })
  it('編輯內建書籍使用 Local Override，可還原，並能偵測內建更新', async () => {
    await repo.update('quick-sort', { title: '我的快排' })
    expect((await repo.list())[0]).toMatchObject({ title: '我的快排', origin: 'override', upstreamChanged: false })
    const updated = open(makeSource([{ ...quick, title: '新版', updatedAt: '2027-01-01' }, heap]))
    expect((await updated.list())[0]).toMatchObject({ title: '我的快排', upstreamChanged: true })
    await updated.resetToBuiltin('quick-sort')
    expect((await updated.getById('quick-sort'))?.title).toBe('新版')
  })
  it('刪除、還原與永久刪除', async () => {
    const b = await repo.create({ title: 'X', type: 'concept' })
    await repo.delete(b.id)
    await repo.delete('heap-sort')
    expect((await repo.list()).map((x) => x.id)).toEqual(['quick-sort'])
    expect((await repo.listDeleted()).map((d) => d.origin).sort()).toEqual(['builtin', 'custom'])
    await repo.restore('heap-sort')
    expect(await repo.getById('heap-sort')).not.toBeNull()
    await repo.purge(b.id)
    expect(await repo.listDeleted()).toEqual([])
    await expect(repo.purge('heap-sort')).rejects.toThrow()
  })
  it('拒絕先備知識循環與重複 slug', async () => {
    await expect(repo.update('quick-sort', { relationships: [{ type: 'prerequisite', targetId: 'heap-sort' }] })).rejects.toThrow('循環')
    await expect(repo.update('quick-sort', { slug: 'heap-sort' })).rejects.toThrow('代稱')
  })
  it('搜尋：英文、模糊、全文與篩選', async () => {
    expect((await repo.search('quick'))[0].book.id).toBe('quick-sort')
    expect((await repo.search('quikc sort')).map((h) => h.book.id)).toContain('quick-sort')
    expect((await repo.search('pivot'))[0].snippet?.match).toBe('pivot')
    expect((await repo.search('', { complexities: ['O(n log n)'] })).map((h) => h.book.id)).toEqual(['quick-sort'])
  })
  it('編輯期間有別的裝置存入新版本時，兩份都保留', async () => {
    const { id, updatedAt } = await repo.create({ title: '原本', type: 'concept' })
    await new Promise((r) => setTimeout(r, 3))
    await repo.update(id, { title: '別的裝置' })
    const copies: string[] = []
    const options = { baseUpdatedAt: updatedAt, onConflict: (c: { title: string }) => void copies.push(c.title) }
    await repo.update(id, { title: '我的版本' }, options)
    expect(copies).toEqual(['別的裝置（衝突副本）'])
    expect((await repo.getById(id))!.title).toBe('我的版本')
    // 內容相同或沒有過時就不留副本
    const now = (await repo.getById(id))!
    await repo.update(id, { title: '我的版本' }, options)
    await repo.update(id, { title: '下一版' }, { ...options, baseUpdatedAt: (await repo.getById(id))!.updatedAt })
    expect(now.title).toBe('我的版本')
    expect(copies).toHaveLength(1)
    // 內建內容更新不算衝突
    await repo.update('quick-sort', { title: '改' }, { ...options, baseUpdatedAt: '2020-01-01' })
    expect(copies).toHaveLength(1)
    expect((await repo.listLocalItems()).map((i) => i.key).filter((k) => !k.startsWith('book:'))).toEqual(['override:quick-sort'])
  })
  it('匯入衝突處理', async () => {
    const r = await repo.import([
      { book: { ...quick, title: '覆蓋' }, resolution: 'overwrite' },
      { book: heap, resolution: 'copy' },
      { book: heap, resolution: 'skip' },
      { book: makeBook('brand-new'), resolution: 'create' },
    ])
    expect(r).toMatchObject({ created: 2, overwritten: 1, skipped: 1 })
    expect((await repo.getById('quick-sort'))?.title).toBe('覆蓋')
    expect(new Set((await repo.list()).map((b) => b.slug)).size).toBe(4)
  })
  it('館藏：自訂、覆寫後仍會收到新的內建書架', async () => {
    await repo.saveCollection({ ...algorithmCollection, id: 'cooking', name: '料理', shelves: [] })
    await repo.saveCollection({ ...algorithmCollection, name: '我的演算法' })
    const next = { ...algorithmCollection, shelves: [...algorithmCollection.shelves, { id: 'algorithm/new', name: '新書架', englishName: '', description: '' }] }
    const cs = await open(makeSource([quick], [next])).listCollections()
    expect(cs.find((c) => c.id === 'algorithm')).toMatchObject({ name: '我的演算法', shelves: [{ id: 'algorithm/sorting' }, { id: 'algorithm/new' }] })
    expect(cs.find((c) => c.id === 'cooking')?.origin).toBe('custom')
  })
})

describe('備份與匯入', () => {
  it('JSON 備份可完整還原到空白瀏覽器', async () => {
    const user = new DexieUserDataRepository(db)
    const b = await repo.create({ title: '自建', type: 'concept' })
    await repo.update('quick-sort', { title: '改過' })
    await repo.saveCollection({ ...algorithmCollection, id: 'cooking', shelves: [] })
    await repo.delete('heap-sort')
    await user.toggleFavorite(b.id)
    await user.saveNote({ bookId: b.id, content: '筆記' })
    await user.toggleBookmark(b.id, 'c1', '章')
    await user.updateProgress(b.id, (p) => ({ ...p, readChapterIds: ['c1'] }))
    const json = JSON.stringify(await new DexieBackupService(db).exportBackup())

    const parsed = parseImportText('backup.json', json)
    const before = { books: await repo.list(), user: await user.getAll(), collections: await repo.listCollections() }
    db = new CampusDB(`test-${n++}`)
    await new DexieBackupService(db).restoreBackup(parsed.backup!, 'replace')
    expect({ books: await open().list(), user: await new DexieUserDataRepository(db).getAll(), collections: await open().listCollections() }).toEqual(before)
  })
  it('解析 Markdown、陣列、bundle 與錯誤檔案', async () => {
    expect(parseImportText('a.md', serializeMarkdownBook(quick)).candidates[0].book).toEqual(quick)
    expect(parseImportText('note.md', '---\ntitle: 筆記\n---\n內文').candidates[0].book).toMatchObject({ id: 'u-note', type: 'technical-note' })
    expect(parseImportText('a.json', JSON.stringify([quick, { id: 'BAD' }])).candidates.map((c) => !!c.book)).toEqual([true, false])
    expect(parseImportText('b.json', JSON.stringify(await repo.export())).candidates).toHaveLength(2)
    expect(parseImportText('c.json', '{oops').candidates[0].errors).toHaveLength(1)
  })
})
