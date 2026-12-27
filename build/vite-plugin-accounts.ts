import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import type { TLSSocket } from 'node:tls'
import type { Connect, Plugin } from 'vite'
import { LoginLimit, sourceOf } from './login-limit.ts'
import { LibraryStore } from './library-store.ts'
import { AccountError, AccountStore, SESSION_DAYS } from './account-store.ts'

const COOKIE = 'kc_session'
const MAX_BODY = 8 * 1024 * 1024
/** 登入前的請求只需要帳號與密碼 */
const SMALL_BODY = 4096

function cookieOf(req: IncomingMessage) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === COOKIE) return decodeURIComponent(v.join('='))
  }
  return undefined
}

const agentOf = (req: IncomingMessage) => (req.headers['user-agent'] ?? '').slice(0, 512)

function send(res: ServerResponse, status: number, body: unknown, cookie?: string) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  if (cookie !== undefined) res.setHeader('Set-Cookie', cookie)
  res.end(JSON.stringify(body))
}

const cookie = (token: string, seconds: number, secure: boolean) => `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? '; Secure' : ''}`

async function readJson(req: IncomingMessage, max = MAX_BODY): Promise<unknown> {
  // 只接受 JSON：其他網站的表單無法在不經 CORS 預檢的情況下送出這種請求
  if (!req.headers['content-type']?.startsWith('application/json')) throw new AccountError(415, 'json-only', '只接受 JSON')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > max) throw new AccountError(413, 'too-large', '資料太大')
    chunks.push(chunk as Buffer)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new AccountError(400, 'bad-json', '資料格式不正確')
  }
}

export interface AccountOptions {
  /** 是否開放任何人註冊 */
  registration?: boolean
  /** 只在 HTTPS 傳送登入憑證 */
  secure?: boolean
  /** 前面有自己的反向代理：以它填寫的 X-Forwarded-For 判斷來源。直接對外時不可開啟，否則來源可以偽造 */
  proxied?: boolean
  limit?: LoginLimit
}

/** /api/* 的處理器；開發伺服器、vite preview 與正式環境（server/main.ts）共用 */
export function accountMiddleware(store: AccountStore, { registration = true, secure = false, proxied = false, limit = new LoginLimit() }: AccountOptions = {}): Connect.NextHandleFunction {
  const library = new LibraryStore(store.dir)
  /** 正式環境在 Caddy 後面，連線本身沒有加密，由選項指定；本機直接看連線是不是 HTTPS */
  const isSecure = (req: IncomingMessage) => secure || !!(req.socket as Partial<TLSSocket>).encrypted
  const sessionCookie = (token: string, req: IncomingMessage) => cookie(token, SESSION_DAYS * 86400, isSecure(req))
  const sourceIp = (req: IncomingMessage) => (proxied && String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim()) || req.socket.remoteAddress || ''
  return (req, res, next) => {
    const [path, search] = (req.url ?? '').split('?')
    if (!path.startsWith('/api/')) return next()
    void (async () => {
      const route = `${req.method} ${path}`
      const token = cookieOf(req)
      switch (route) {
        case 'GET /api/session': {
          const me = await store.whoami(token)
          return send(res, 200, { accounts: true, registration, user: me && { username: me.username } })
        }
        case 'POST /api/register': {
          if (!registration) throw new AccountError(403, 'closed', '這個網站不開放註冊')
          const r = await store.register(await readJson(req, SMALL_BODY), agentOf(req))
          return send(res, 200, { user: r.user }, sessionCookie(r.token, req))
        }
        case 'POST /api/login': {
          const body = await readJson(req, SMALL_BODY)
          const source = sourceOf(sourceIp(req))
          if (!limit.attempt(source)) throw new AccountError(429, 'too-many', '登入失敗太多次，請 15 分鐘後再試')
          const r = await store.login(body, agentOf(req))
          limit.clear(source)
          return send(res, 200, { user: r.user }, sessionCookie(r.token, req))
        }
        case 'POST /api/logout':
          await readJson(req, SMALL_BODY)
          await store.logout(token)
          return send(res, 200, { ok: true }, cookie('', 0, isSecure(req)))
      }
      const me = await store.whoami(token)
      if (!me) throw new AccountError(401, 'signed-out', '登入已失效，請重新登入')
      const query = new URLSearchParams(search)
      // 另一個分頁可能已換成別的帳號登入；書庫請求必須指明是誰的，才不會把書存進別人的帳號。離線佇列補傳的個人資料也會指明
      const user = query.get('user')
      if (user !== me.username && (user !== null || path.startsWith('/api/me/library'))) throw new AccountError(401, 'signed-out', '登入已失效，請重新登入')
      if (path.startsWith('/api/me/library')) {
        switch (route) {
          case 'GET /api/me/library':
            return send(res, 200, await library.changes(me.id, Number(query.get('since')) || 0))
          case 'GET /api/me/library/item':
            return send(res, 200, await library.get(me.id, query.get('key') ?? ''))
          case 'POST /api/me/library/item':
            return send(res, 200, await library.put(me.id, await readJson(req)))
        }
      }
      switch (route) {
        case 'GET /api/me/data':
          return send(res, 200, await store.getData(me.id))
        case 'GET /api/me/revision':
          return send(res, 200, { revision: (await store.getData(me.id)).revision, library: await library.revision(me.id) })
        case 'GET /api/me/sessions':
          return send(res, 200, { sessions: await store.sessions(me.id, token) })
        case 'POST /api/me/sessions/revoke':
          return send(res, 200, await store.revoke(me.id, token, await readJson(req, SMALL_BODY)))
        case 'POST /api/me/ops':
          return send(res, 200, await store.apply(me.id, await readJson(req)))
      }
      throw new AccountError(404, 'not-found', '找不到這個 API')
    })().catch((e: unknown) => {
      if (e instanceof AccountError) return send(res, e.status, { error: e.code, message: e.message })
      console.error('[accounts]', e)
      send(res, 500, { error: 'server', message: '伺服器發生錯誤' })
    })
  }
}

/** 讓本機的 vite / vite preview 提供帳號功能；資料目錄可用 CAMPUS_ACCOUNTS_DIR 指定 */
export function accountApi(): Plugin {
  let store: AccountStore
  return {
    name: 'knowledge-campus-accounts',
    configResolved(config) {
      store = new AccountStore(resolve(config.root, process.env.CAMPUS_ACCOUNTS_DIR ?? '.campus-accounts'))
    },
    configureServer(server) {
      server.middlewares.use(accountMiddleware(store))
    },
    configurePreviewServer(server) {
      server.middlewares.use(accountMiddleware(store))
    },
  }
}
