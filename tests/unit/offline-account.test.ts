import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyOp, emptyUserData } from '@/core/user-ops'
import { CampusDB } from '@/data/db'
import { RemoteUserDataRepository } from '@/data/remote-user-repo'
import { AccountError, AccountStore } from '../../build/account-store'

let n = 0
const T = (day: number) => `2026-01-0${day}T00:00:00.000Z`

describe('登入者離線時的個人資料', () => {
  let dir: string, store: AccountStore, me: string
  let net: 'up' | 'down' | 'lose-reply'
  const device = () => new RemoteUserDataRepository(new CampusDB(`offline-${n++}`), 'amy')
  const server = async () => (await store.getData(me)).data

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'kc-offline-'))
    store = new AccountStore(dir)
    me = (await store.whoami((await store.register({ username: 'amy', password: 'abcd' })).token))!.id
    net = 'up'
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (net === 'down') throw new TypeError('Failed to fetch')
      try {
        const body = url.includes('api/me/ops') ? await store.apply(me, JSON.parse(String(init!.body))) : await store.getData(me)
        if (net === 'lose-reply' && init?.body) throw new TypeError('Failed to fetch')
        return Response.json(body)
      } catch (e) {
        if (e instanceof AccountError) return Response.json({ error: e.code }, { status: e.status })
        throw e
      }
    })
  })
  afterEach(async () => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    await rm(dir, { recursive: true, force: true })
  })

  it('離線時可以讀取上次的資料並繼續記錄，連線後補傳', async () => {
    const a = device()
    await a.toggleFavorite('binary-search')
    await a.getAll()
    net = 'down'
    await a.answerQuiz('driving-side:JPN', false)
    await a.answerQuiz('driving-side:JPN', true)
    await a.updateProgress('cat-tongue', (p) => ({ ...p, readChapterIds: ['intro'] }))
    expect(await a.toggleFavorite('binary-search')).toBe(false)
    expect(a.outbox.getState()).toEqual({ reachable: false, pending: 4 })
    const seen = await a.getAll()
    expect(seen.favorites).toEqual([])
    expect(seen.quiz).toMatchObject([{ key: 'driving-side:JPN', seen: 2, correct: 1, wrong: false }])
    expect((await server()).quiz).toEqual([])

    net = 'up'
    expect((await a.getAll()).quiz).toMatchObject([{ seen: 2, correct: 1 }])
    expect(a.outbox.getState()).toEqual({ reachable: true, pending: 0 })
    expect(await server()).toMatchObject({ favorites: [], quiz: [{ seen: 2, correct: 1 }], progress: [{ bookId: 'cat-tongue', readChapterIds: ['intro'] }] })
  })

  it('伺服器已收到但回應遺失時，重送不會重複計算', async () => {
    const a = device()
    await a.getAll()
    net = 'lose-reply'
    await a.answerQuiz('q', true)
    await a.toggleFavorite('binary-search')
    net = 'up'
    await a.getAll()
    expect(await server()).toMatchObject({ quiz: [{ key: 'q', seen: 1 }], favorites: [{ bookId: 'binary-search' }] })
  })

  it('伺服器不接受的操作會回報錯誤，不擋住後面的操作', async () => {
    const a = device()
    await a.getAll()
    await expect(a.toggleFavorite('不合規的 ID')).rejects.toMatchObject({ code: 'bad-request' })
    await a.toggleFavorite('binary-search')
    expect((await a.getAll()).favorites.map((f) => f.bookId)).toEqual(['binary-search'])
  })

  it('連續操作依序套用；登出時移除副本，但保留未送出的操作', async () => {
    const a = device()
    await a.getAll()
    expect(await Promise.all([a.toggleFavorite('b'), a.toggleFavorite('b'), a.toggleFavorite('b')])).toEqual([true, false, true])
    net = 'down'
    await a.answerQuiz('q', true)
    await a.outbox.forget()
    expect((await a.getAll()).favorites).toHaveLength(1)
    net = 'up'
    await a.getAll()
    await a.outbox.forget()
    net = 'down'
    await expect(a.getAll()).rejects.toMatchObject({ code: 'offline' })
  })

  it('從來沒有連線過就沒有資料可用', async () => {
    net = 'down'
    await expect(device().getAll()).rejects.toMatchObject({ code: 'offline' })
  })
})

it('補傳的舊操作不會蓋掉或刪掉之後的修改', () => {
  const data = emptyUserData()
  const progress = (updatedAt: string, id: string) => ({ bookId: 'b', readChapterIds: [id], startedAt: T(1), updatedAt })
  applyOp(data, { op: 'putProgress', progress: progress(T(5), 'new') })
  applyOp(data, { op: 'putProgress', progress: progress(T(2), 'old'), at: T(2) })
  applyOp(data, { op: 'resetProgress', bookId: 'b', at: T(3) })
  expect(data.progress).toMatchObject([{ readChapterIds: ['new'] }])
  // 沒有附時間的是即時操作，以送達順序為準
  applyOp(data, { op: 'putProgress', progress: progress(T(2), 'live') })
  expect(data.progress).toMatchObject([{ readChapterIds: ['live'] }])

  applyOp(data, { op: 'answerQuiz', key: 'q', correct: false }, T(5))
  applyOp(data, { op: 'answerQuiz', key: 'q', correct: true, at: T(2) })
  expect(data.quiz).toEqual([{ key: 'q', seen: 2, correct: 1, wrong: true, lastAt: T(5) }])
  applyOp(data, { op: 'resetQuiz', at: T(3) })
  expect(data.quiz).toHaveLength(1)
  applyOp(data, { op: 'resetQuiz' })
  expect(data.quiz).toEqual([])
})
