import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountError } from '../../build/account-store'
import { LibraryStore } from '../../build/library-store'
import { ApiError } from '@/data/account'
import { DexieBackupService } from '@/data/backup'
import { CampusDB } from '@/data/db'
import { DexieKnowledgeRepository } from '@/data/knowledge-repo'
import { LibrarySync, type LibraryApi } from '@/data/library-sync'
import { AccountBackupService, type RemoteUserDataRepository } from '@/data/remote-user-repo'
import { algorithmCollection, makeBook, makeSource } from './fixtures'

const builtin = makeBook('quick-sort', { title: '快速排序', updatedAt: '2026-01-01T00:00:00.000Z' })
let dir: string, server: LibraryStore, n = 0
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'kc-lib-')); server = new LibraryStore(dir) })
afterEach(() => rm(dir, { recursive: true, force: true }))

/** 一台裝置：自己的 IndexedDB，連到同一個伺服器帳號 */
function device(user = 'u1', store = () => server) {
  const db = new CampusDB(`sync-${n++}`)
  const flags = { offline: false }
  const call = async <T>(job: () => Promise<T>): Promise<T> => {
    if (flags.offline) throw new ApiError('offline', 'offline')
    try { return structuredClone(await job()) } catch (e) { throw e instanceof AccountError ? new ApiError(e.code, e.message) : e }
  }
  const api: LibraryApi = {
    changes: (since) => call(() => store().changes(user, since)),
    get: (key) => call(() => store().get(user, key)),
    put: (key, baseRev, value) => call(() => store().put(user, { key, baseRev, value })),
  }
  const repo = new DexieKnowledgeRepository(db, makeSource([builtin]))
  const sync = new LibrarySync(db, api, new Set(['quick-sort']))
  const titles = async () => (await repo.list()).filter((b) => b.origin !== 'builtin').map((b) => b.title).sort()
  return { db, repo, sync, flags, titles }
}
type Device = ReturnType<typeof device>
const settle = async (...ds: Device[]) => { for (let i = 0; i < 2; i++) for (const d of ds) await d.sync.run(); for (const d of ds) expect(d.sync.getState()).toMatchObject({ phase: 'idle', pending: [], issues: [] }) }
const tick = () => new Promise((r) => setTimeout(r, 5))

describe('書庫同步', () => {
  it('自建書、覆寫、館藏與刪除都會出現在另一台裝置', async () => {
    const [a, b] = [device(), device()]
    const own = await a.repo.create({ title: '我的書', type: 'concept' })
    await a.repo.update('quick-sort', { title: '改過的快速排序' })
    await a.repo.saveCollection({ ...algorithmCollection, id: 'mine', name: '我的館藏', shelves: [] })
    await settle(a, b)
    expect(await b.titles()).toEqual(['我的書', '改過的快速排序'].sort())
    expect(await b.db.overrides.get('quick-sort')).toEqual(await a.db.overrides.get('quick-sort'))
    expect((await b.repo.listCollections()).map((c) => c.id)).toContain('mine')

    await b.repo.delete(own.id)
    await b.repo.resetToBuiltin('quick-sort')
    await settle(b, a)
    expect(await a.titles()).toEqual([])
    expect((await a.repo.listDeleted()).map((d) => d.id)).toEqual([own.id])
    await a.repo.restore(own.id)
    await settle(a, b)
    expect(await b.titles()).toEqual(['我的書'])
    await b.repo.purge(own.id)
    await settle(b, a)
    expect(await a.db.books.count()).toBe(0)
  })

  it('兩邊都改過：較新的保留原 ID，另一份成為未發布的衝突副本，兩台裝置結果相同', async () => {
    const [a, b] = [device(), device()]
    const { id } = await a.repo.create({ title: '原本', type: 'concept' })
    await settle(a, b)
    await a.repo.update(id, { title: 'A 較舊' })
    await tick()
    await b.repo.update(id, { title: 'B 較新' })
    // 較舊的先到伺服器
    await settle(a, b)
    await settle(a, b)
    for (const d of [a, b]) {
      expect(await d.titles()).toEqual(['A 較舊（衝突副本）', 'B 較新'])
      expect((await d.repo.getById(id))!.title).toBe('B 較新')
      expect((await d.repo.list()).find((x) => x.title.startsWith('A'))!.status).toBe('draft')
    }
    expect(b.sync.getState().conflicts).toHaveLength(1)
    // 較新的先到伺服器
    await a.repo.update(id, { title: 'A 第二次' })
    await tick()
    await b.repo.update(id, { title: 'B 第二次' })
    await settle(b, a)
    expect((await a.repo.getById(id))!.title).toBe('B 第二次')
    expect(await b.titles()).toContain('A 第二次（衝突副本）')
  })

  it('兩邊改成相同內容不算衝突；覆寫衝突的副本是自建書', async () => {
    const [a, b] = [device(), device()]
    await a.repo.update('quick-sort', { title: '相同' })
    await tick()
    await b.repo.update('quick-sort', { title: '相同' })
    await settle(a, b)
    expect(await a.titles()).toEqual(['相同'])
    await a.repo.update('quick-sort', { title: '甲' })
    await tick()
    await b.repo.update('quick-sort', { title: '乙' })
    await settle(a, b)
    expect((await a.repo.list()).map((x) => [x.title, x.origin])).toEqual(expect.arrayContaining([['乙', 'override'], ['甲（衝突副本）', 'custom']]))
  })

  it('一邊刪除、一邊修改：保留修改', async () => {
    const [a, b] = [device(), device()]
    const { id } = await a.repo.create({ title: '書', type: 'concept' })
    const two = await a.repo.create({ title: '第二本', type: 'concept' })
    await settle(a, b)
    await a.repo.purge(id)
    await a.repo.delete(two.id)
    await tick()
    await b.repo.update(id, { title: '仍在寫' })
    await b.repo.update(two.id, { title: '第二本也在寫' })
    await settle(a, b)
    expect(await a.titles()).toEqual(['仍在寫', '第二本也在寫'])
    expect(await b.titles()).toEqual(['仍在寫', '第二本也在寫'])
  })

  it('館藏兩邊都改過時，書架合併', async () => {
    const [a, b] = [device(), device()]
    const shelf = (k: string) => ({ id: `mine/${k}`, name: k, englishName: '', description: '' })
    const c = { ...algorithmCollection, id: 'mine', shelves: [shelf('x')] }
    await a.repo.saveCollection(c)
    await settle(a, b)
    await a.repo.saveCollection({ ...c, shelves: [shelf('x'), shelf('a')] })
    await b.repo.saveCollection({ ...c, shelves: [shelf('x'), shelf('b')] })
    await settle(a, b)
    for (const d of [a, b]) expect((await d.db.collections.get('mine'))!.shelves.map((s) => s.name)).toEqual(['x', 'a', 'b'])
  })

  it('離線時照常編輯並列出待上傳，恢復後補傳', async () => {
    const [a, b] = [device(), device()]
    a.flags.offline = true
    const { id } = await a.repo.create({ title: '離線寫的', type: 'concept' })
    await a.sync.run()
    expect(a.sync.getState()).toMatchObject({ phase: 'offline', pending: [`book:${id}`] })
    a.flags.offline = false
    await settle(a, b)
    expect(await b.titles()).toEqual(['離線寫的'])
  })

  it('兩台裝置離線建立相同網址代稱的書，合併後不重複', async () => {
    const [a, b] = [device(), device()]
    await a.repo.create({ title: 'Heap', type: 'concept' })
    await tick()
    await b.repo.create({ title: 'Heap', type: 'concept' })
    await settle(a, b)
    const slugs = async (d: Device) => (await d.db.books.toArray()).map((x) => x.slug).sort()
    expect(await slugs(a)).toEqual(['heap', 'heap-2'])
    expect(await slugs(b)).toEqual(['heap', 'heap-2'])
  })

  it('不同帳號互相看不到', async () => {
    const [a, other] = [device('u1'), device('u2')]
    await a.repo.create({ title: '私人', type: 'concept' })
    await settle(a, other)
    expect(await other.titles()).toEqual([])
  })

  it('超過上限的書留在本機並說明原因，其他書照常同步', async () => {
    server = new LibraryStore(dir, { item: 2000, total: 3000, count: 10 })
    const [a, b] = [device(), device()]
    const text = (k: number) => [{ id: 'c', title: 'c', content: 'x'.repeat(k) }]
    await a.repo.create({ title: '小', type: 'concept' })
    const big = await a.repo.create({ title: '大', type: 'concept', chapters: text(2500) })
    await a.sync.run()
    expect(a.sync.getState()).toMatchObject({ phase: 'idle', issues: [{ key: `book:${big.id}`, reason: 'too-large' }], pending: [`book:${big.id}`] })
    await a.repo.update(big.id, { title: '中', chapters: text(1200) })
    await a.repo.create({ title: '塞不下', type: 'concept', chapters: text(1200) })
    await a.sync.run()
    expect(a.sync.getState().issues.map((i) => i.reason)).toEqual(['full'])
    await b.sync.run()
    expect((await b.titles()).length).toBe(2)
    expect(await a.db.books.count()).toBe(3)
  })

  it('伺服器還原成較舊的備份後，本機的書會重新上傳，不會消失', async () => {
    const a = device()
    await a.repo.create({ title: '第一本', type: 'concept' })
    await a.repo.create({ title: '第二本', type: 'concept' })
    await settle(a)
    await rm(join(dir, 'library'), { recursive: true })
    await settle(a)
    const b = device()
    await settle(b)
    expect(await b.titles()).toEqual(['第一本', '第二本'])
  })

  it('上傳途中又修改的內容不會被當成已同步', async () => {
    const [a, b] = [device(), device()]
    const { id } = await a.repo.create({ title: '一', type: 'concept' })
    const put = server.put.bind(server)
    server.put = async (user, input) => {
      server.put = put
      const r = await put(user, input)
      await a.repo.update(id, { title: '二' })
      return r
    }
    await a.sync.run()
    await settle(a, b)
    expect(await b.titles()).toEqual(['二'])
  })

  it('完整覆蓋帳號時，其他裝置的內容也一併被取代；離線時拒絕執行', async () => {
    const [a, b] = [device(), device()]
    await a.repo.create({ title: '要保留的', type: 'concept' })
    await settle(a)
    const saved = await new DexieBackupService(a.db).exportBackup()
    await b.repo.create({ title: '別台裝置的書', type: 'concept' })
    await b.sync.run()
    const imported: string[] = []
    const service = new AccountBackupService(new DexieBackupService(a.db), { importData: async (_d: unknown, mode: string) => void imported.push(mode) } as unknown as RemoteUserDataRepository, a.sync)
    a.flags.offline = true
    await expect(service.restoreBackup(saved, 'replace')).rejects.toThrow('無法和帳號同步')
    expect(imported).toEqual([])
    a.flags.offline = false
    await service.restoreBackup(saved, 'replace')
    await settle(a, b)
    expect(await b.titles()).toEqual(['要保留的'])
  })

  it('讀不懂的本機資料不會被當成刪除', async () => {
    const [a, b] = [device(), device()]
    const { id } = await a.repo.create({ title: '書', type: 'concept' })
    await settle(a, b)
    await a.db.books.put({ ...(await a.db.books.get(id))!, schemaVersion: 99 as 1 })
    await a.sync.run()
    await b.sync.run()
    expect(await b.titles()).toEqual(['書'])
  })
})

describe('伺服器書庫', () => {
  const put = (key: string, baseRev: number, value: unknown) => server.put('u1', { key, baseRev, value })
  it('拒絕過時的寫入並交回目前內容；重送相同內容不算衝突', async () => {
    const v = (title: string) => makeBook('x', { title })
    expect(await put('book:x', 0, v('一'))).toEqual({ ok: true, rev: 1 })
    expect(await put('book:x', 0, v('一'))).toEqual({ ok: true, rev: 1 })
    expect(await put('book:x', 0, v('二'))).toMatchObject({ ok: false, rev: 1, value: { title: '一' } })
    for (const [i, t] of ['二', '三', '四'].entries()) expect(await put('book:x', i + 1, v(t))).toEqual({ ok: true, rev: i + 2 })
    // 只保留目前與前一版
    expect((await readdir(join(dir, 'library/u1'))).sort()).toEqual(['book.x.3.json', 'book.x.4.json', 'index.json'])
    expect(await put('book:x', 4, null)).toEqual({ ok: true, rev: 5 })
    expect(await server.changes('u1', 4)).toEqual({ revision: 5, changes: [{ key: 'book:x', rev: 5, deleted: true }] })
  })
  it('並發寫入同一筆時只有一個成功', async () => {
    const r = await Promise.all(['a', 'b', 'c'].map((title) => put('book:x', 0, makeBook('x', { title }))))
    expect(r.filter((x) => x.ok)).toHaveLength(1)
  })
  it('拒絕不合法的鍵與內容', async () => {
    for (const key of ['book:../../accounts', 'user:x', 'book:', '__proto__', 'book:x/y']) await expect(put(key, 0, makeBook('x'))).rejects.toMatchObject({ status: 400 })
    await expect(put('book:y', 0, makeBook('x'))).rejects.toMatchObject({ code: 'bad-item' })
    await expect(put('book:x', 0, { id: 'x' })).rejects.toMatchObject({ code: 'bad-item' })
    expect(await readdir(dir)).toEqual([])
  })
})
