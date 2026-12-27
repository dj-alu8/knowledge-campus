import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountStore } from '../../build/account-store'
import { describeDevice } from '../../src/core/device'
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
  it('列出登入的裝置，並可登出單一或其他所有裝置', async () => {
    await store.create(me)
    await store.create({ ...me, username: 'other' })
    await start({ registration: false, proxied: true })
    const UA = { phone: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', pc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0' }
    const login = async (ua: string, username = 'owner') => (await fetch(`${base}login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': ua }, body: JSON.stringify({ ...me, username }) })).headers.get('set-cookie')!.split(';')[0]
    const call = async (cookie: string, path: string, body?: unknown) => { const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json() } }
    const pc = await login(UA.pc), phone = await login(UA.phone), third = await login(''), other = await login(UA.pc, 'other')
    const { sessions } = (await call(pc, 'me/sessions')).body as { sessions: { id: string; current: boolean; device: unknown }[] }
    expect(sessions).toHaveLength(3)
    expect(sessions[0]).toMatchObject({ current: true, device: { browser: 'Firefox', system: 'Windows', kind: 'computer' } })
    expect(sessions.slice(1).every((s) => !s.current)).toBe(true)
    // 登入憑證與它的雜湊都不會傳給瀏覽器
    const file = JSON.parse(await readFile(join(dir, 'accounts.json'), 'utf8')) as { sessions: { tokenHash: string }[] }
    for (const s of file.sessions) expect(JSON.stringify(sessions)).not.toContain(s.tokenHash)

    const target = sessions.find((s) => (s.device as { kind: string }).kind === 'phone')!
    // 別人的帳號不能登出我的裝置，沒有登入也不行
    expect((await call(other, 'me/sessions/revoke', { id: target.id })).body).toEqual({ removed: 0 })
    expect((await call('', 'me/sessions/revoke', { id: target.id })).status).toBe(401)
    expect((await call(pc, 'me/sessions/revoke', { id: target.id, others: true })).status).toBe(400)
    expect((await call(pc, 'me/sessions/revoke', {})).status).toBe(400)
    expect((await call(phone, 'me/sessions')).status).toBe(200)
    expect((await call(pc, 'me/sessions/revoke', { id: target.id })).body).toEqual({ removed: 1 })
    expect((await call(phone, 'me/sessions')).status).toBe(401)
    expect((await call(third, 'me/sessions')).status).toBe(200)
    expect((await call(pc, 'me/sessions/revoke', { others: true })).body).toEqual({ removed: 1 })
    expect((await call(third, 'me/sessions')).status).toBe(401)
    expect((await call(pc, 'me/sessions')).status).toBe(200)
    expect((await call(other, 'me/sessions')).status).toBe(200)
  })
  it('加入裝置資訊之前的登入仍然有效，也能列出與登出', async () => {
    await store.create(me)
    await start({})
    const a = await store.login(me), b = await store.login(me)
    const path = join(dir, 'accounts.json')
    const file = JSON.parse(await readFile(path, 'utf8'))
    file.sessions = file.sessions.map((s: Record<string, string>) => ({ tokenHash: s.tokenHash, userId: s.userId, expiresAt: s.expiresAt }))
    await writeFile(path, JSON.stringify(file))
    const who = (await store.whoami(a.token))!
    expect(who.username).toBe('owner')
    const list = await store.sessions(who.id, a.token)
    expect(list.map((s) => [s.current, s.device, s.seenAt === null])).toEqual([[true, null, false], [false, null, true]])
    expect(await store.revoke(who.id, a.token, { id: list[1].id })).toEqual({ removed: 1 })
    expect(await store.whoami(b.token)).toBeNull()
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

it('由 User-Agent 判斷裝置，無法辨識時不猜測', () => {
  const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0'
  const of = (ua: string) => { const d = describeDevice(ua); return [d.browser, d.system, d.kind].join('|') }
  expect(of(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Safari/537.36 Edg/140.0.0.0`)).toBe('Edge|Windows|computer')
  expect(of(`Mozilla/5.0 (Linux; Android 15; SM-X910) ${chrome} Safari/537.36`)).toBe('Chrome|Android|tablet')
  expect(of('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')).toBe('Safari|iPhone|phone')
  expect(of('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15')).toBe('Safari|macOS|computer')
  expect(describeDevice('curl/8')).toEqual({ kind: 'computer' })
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
