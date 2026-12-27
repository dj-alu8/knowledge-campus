import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountStore } from '../../build/account-store'
import { LoginLimit, sourceOf } from '../../build/login-limit'
import { accountMiddleware, type AccountOptions } from '../../build/vite-plugin-accounts'

let dir: string, server: Server, base: string, store: AccountStore
const start = async (options: AccountOptions) => {
  const api = accountMiddleware(store, options)
  server = createServer((req, res) => api(req, res, () => { res.statusCode = 404; res.end() }))
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/`
}
const post = (path: string, body: unknown, ip = '203.0.113.5') => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip }, body: JSON.stringify(body) })
const me = { username: 'owner', password: 'long-enough-1' }

beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'kc-server-')); store = new AccountStore(dir) })
afterEach(async () => { await new Promise((r) => server.close(r)); await rm(dir, { recursive: true, force: true }) })

describe('公開環境的帳號 API', () => {
  it('不開放註冊；登入憑證只在 HTTPS 傳送', async () => {
    await start({ registration: false, secure: true, proxied: true })
    expect(await (await fetch(`${base}session`)).json()).toEqual({ accounts: true, registration: false, user: null })
    expect((await post('register', me)).status).toBe(403)
    expect(await store.list()).toEqual([])
    await store.create(me)
    const r = await post('login', me)
    expect(r.status).toBe(200)
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Strict; .*; Secure$/)
  })
  it('同一個來源失敗太多次就不再受理，其他來源不受影響', async () => {
    await store.create(me)
    await start({ registration: false, proxied: true, limit: new LoginLimit(3) })
    const wrong = { ...me, password: 'wrong' }
    const codes = await Promise.all([1, 2, 3, 4, 5].map(async () => (await post('login', wrong)).status))
    expect(codes.sort()).toEqual([401, 401, 401, 429, 429])
    expect((await post('login', me)).status).toBe(429)
    // 用戶端自己加上的來源不算數，只看代理填在最後的那一個
    expect((await post('login', me, '1.1.1.1, 203.0.113.5')).status).toBe(429)
    expect((await post('login', me, '198.51.100.7')).status).toBe(200)
  })
  it('書庫 API：需要登入，且必須指明是目前登入的帳號', async () => {
    await store.create(me)
    await store.create({ ...me, username: 'other' })
    await start({ registration: false, proxied: true })
    const cookie = (await post('login', me)).headers.get('set-cookie')!.split(';')[0]
    const call = (path: string, body?: unknown, headers: Record<string, string> = { Cookie: cookie }) => fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined })
    const item = { key: 'trash:x', baseRev: 0, value: { deletedAt: '2026-01-01' } }
    expect((await call('me/library?user=owner', undefined, {})).status).toBe(401)
    // 另一個分頁改用別的帳號登入後，舊分頁送來的書不可存進新帳號
    expect((await call('me/library/item?user=other', item)).status).toBe(401)
    expect((await call('me/library/item', item)).status).toBe(401)
    expect(await (await call('me/library/item?user=owner', item)).json()).toEqual({ ok: true, rev: 1 })
    expect(await (await call('me/library?user=owner&since=0')).json()).toEqual({ revision: 1, changes: [{ key: 'trash:x', rev: 1, deleted: false }] })
    expect(await (await call('me/revision')).json()).toEqual({ revision: 0, library: 1 })
    expect((await call('me/library/item?user=owner', { ...item, key: 'book:../x' })).status).toBe(400)
  })
  it('更換密碼後舊密碼與已登入的裝置都失效；登入前的請求不能太大', async () => {
    await store.create(me)
    await start({})
    const { token } = await store.login(me)
    await store.setPassword({ ...me, password: 'another-long-1' })
    expect(await store.whoami(token)).toBeNull()
    expect((await post('login', me)).status).toBe(401)
    expect((await post('login', { ...me, password: 'another-long-1' })).status).toBe(200)
    expect((await post('login', { ...me, password: 'x'.repeat(5000) })).status).toBe(413)
    await expect(store.setPassword({ username: 'nobody', password: 'abcdefghij' })).rejects.toMatchObject({ code: 'unknown' })
  })
})

it('登入限制在時間過後解除；IPv6 以 /64 為單位', async () => {
  await start({})
  let t = 0
  const limit = new LoginLimit(2, 1000, () => t)
  expect([limit.attempt('a'), limit.attempt('a'), limit.attempt('a')]).toEqual([true, true, false])
  t = 1000
  expect(limit.attempt('a')).toBe(true)
  expect(sourceOf('::ffff:203.0.113.5')).toBe('203.0.113.5')
  expect(sourceOf('2001:db8:1:2:aaaa::1')).toBe(sourceOf('2001:db8:1:2:bbbb:1:2:3'))
  expect(sourceOf('2001:db8::1')).toBe('2001:db8:0:0')
})
