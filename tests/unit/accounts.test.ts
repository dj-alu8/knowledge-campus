import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountError, AccountStore } from '../../build/account-store'

const progress = (bookId: string, updatedAt: string, extra = {}) => ({ bookId, readChapterIds: ['intro'], lastChapterId: 'intro', startedAt: updatedAt, updatedAt, ...extra })

describe('本機帳號', () => {
  let dir: string
  let store: AccountStore
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'kc-accounts-'))
    store = new AccountStore(dir)
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('註冊、登入、登出；密碼只存雜湊', async () => {
    const { token } = await store.register({ username: '小明', password: 'secret1' })
    expect(await store.whoami(token)).toMatchObject({ username: '小明' })
    const raw = await readFile(join(dir, 'accounts.json'), 'utf8')
    expect(raw).not.toContain('secret1')
    expect(raw).not.toContain(token)

    const again = await store.login({ username: '小明', password: 'secret1' })
    expect(await store.whoami(again.token)).toMatchObject({ username: '小明' })
    await store.logout(again.token)
    expect(await store.whoami(again.token)).toBeNull()
    expect(await store.whoami(token)).not.toBeNull()
  })

  it('拒絕重複帳號、錯誤密碼與不合規的輸入', async () => {
    await store.register({ username: 'Amy', password: 'abcd' })
    await expect(store.register({ username: 'amy', password: 'abcd' })).rejects.toMatchObject({ code: 'taken' })
    await expect(store.login({ username: 'amy', password: 'wrong' })).rejects.toMatchObject({ code: 'invalid' })
    await expect(store.login({ username: 'nobody', password: 'abcd' })).rejects.toMatchObject({ code: 'invalid' })
    await expect(store.register({ username: 'a', password: 'abcd' })).rejects.toMatchObject({ code: 'bad-username' })
    await expect(store.register({ username: 'a b', password: 'abcd' })).rejects.toMatchObject({ code: 'bad-username' })
    await expect(store.register({ username: 'bob', password: '123' })).rejects.toMatchObject({ code: 'bad-password' })
    expect(await store.whoami('forged-token')).toBeNull()
  })

  it('每個帳號的讀書紀錄各自分開', async () => {
    const a = await store.whoami((await store.register({ username: 'alice', password: 'abcd' })).token)
    const b = await store.whoami((await store.register({ username: 'bob', password: 'abcd' })).token)
    await store.apply(a!.id, { op: 'putProgress', progress: progress('binary-search', '2026-01-01T00:00:00.000Z') })
    expect(await store.apply(a!.id, { op: 'toggleFavorite', bookId: 'cat-tongue' })).toMatchObject({ result: true })
    await store.apply(a!.id, { op: 'toggleBookmark', bookId: 'cat-tongue', chapterId: 'intro', label: '導論' })
    await store.apply(a!.id, { op: 'putNote', note: { id: 'n1', bookId: 'cat-tongue', content: '倒刺', createdAt: 'x', updatedAt: 'x' } })

    const mine = await store.getData(a!.id)
    expect(mine.revision).toBe(4)
    expect(mine.data.progress.map((p) => p.bookId)).toEqual(['binary-search'])
    expect(mine.data.favorites).toHaveLength(1)
    expect(mine.data.bookmarks).toHaveLength(1)
    expect(mine.data.notes).toHaveLength(1)
    expect((await store.getData(b!.id)).data).toEqual({ favorites: [], progress: [], bookmarks: [], notes: [], quiz: [] })

    // 再按一次就取消
    await store.apply(a!.id, { op: 'toggleFavorite', bookId: 'cat-tongue' })
    await store.apply(a!.id, { op: 'toggleBookmark', bookId: 'cat-tongue', chapterId: 'intro', label: '導論' })
    await store.apply(a!.id, { op: 'deleteNote', id: 'n1' })
    await store.apply(a!.id, { op: 'resetProgress', bookId: 'binary-search' })
    expect((await store.getData(a!.id)).data).toEqual({ favorites: [], progress: [], bookmarks: [], notes: [], quiz: [] })
  })

  it('並發寫入不會互相覆蓋', async () => {
    const me = await store.whoami((await store.register({ username: 'busy', password: 'abcd' })).token)
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    await Promise.all(ids.map((id) => store.apply(me!.id, { op: 'toggleFavorite', bookId: id })))
    const file = await store.getData(me!.id)
    expect(file.data.favorites.map((f) => f.bookId).sort()).toEqual(ids)
    expect(file.revision).toBe(ids.length)
  })

  it('合併訪客紀錄時以較新的為準，取代時整份換掉', async () => {
    const me = await store.whoami((await store.register({ username: 'merge', password: 'abcd' })).token)
    await store.apply(me!.id, { op: 'putProgress', progress: progress('old-book', '2026-03-01T00:00:00.000Z') })
    await store.apply(me!.id, { op: 'putProgress', progress: progress('shared', '2026-03-01T00:00:00.000Z', { completedAt: '2026-03-01T00:00:00.000Z' }) })
    await store.apply(me!.id, {
      op: 'import', mode: 'merge',
      data: { favorites: [], bookmarks: [], notes: [], quiz: [], progress: [progress('shared', '2026-02-01T00:00:00.000Z'), progress('guest-book', '2026-02-01T00:00:00.000Z')] },
    })
    const merged = (await store.getData(me!.id)).data.progress
    expect(merged.map((p) => p.bookId).sort()).toEqual(['guest-book', 'old-book', 'shared'])
    expect(merged.find((p) => p.bookId === 'shared')?.completedAt).toBeDefined()

    await store.apply(me!.id, { op: 'import', mode: 'replace', data: { favorites: [], bookmarks: [], notes: [], quiz: [], progress: [progress('only', '2026-04-01T00:00:00.000Z')] } })
    expect((await store.getData(me!.id)).data.progress.map((p) => p.bookId)).toEqual(['only'])
  })

  it('拒絕格式不正確的操作', async () => {
    const me = await store.whoami((await store.register({ username: 'strict', password: 'abcd' })).token)
    for (const bad of [{ op: 'nuke' }, { op: 'toggleFavorite', bookId: '../../etc' }, { op: 'putProgress', progress: { bookId: 'x' } }, null]) {
      await expect(store.apply(me!.id, bad)).rejects.toBeInstanceOf(AccountError)
    }
    expect((await store.getData(me!.id)).revision).toBe(0)
  })
})
