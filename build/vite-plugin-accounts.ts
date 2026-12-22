import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'
import { AccountError, AccountStore, SESSION_DAYS } from './account-store.ts'

const COOKIE = 'kc_session'
const MAX_BODY = 8 * 1024 * 1024

function cookieOf(req: IncomingMessage) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === COOKIE) return decodeURIComponent(v.join('='))
  }
  return undefined
}

function send(res: ServerResponse, status: number, body: unknown, cookie?: string) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  if (cookie !== undefined) res.setHeader('Set-Cookie', cookie)
  res.end(JSON.stringify(body))
}

const sessionCookie = (token: string) => `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`
const clearCookie = `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`

async function readJson(req: IncomingMessage): Promise<unknown> {
  // 只接受 JSON：其他網站的表單無法在不經 CORS 預檢的情況下送出這種請求
  if (!req.headers['content-type']?.startsWith('application/json')) throw new AccountError(415, 'json-only', '只接受 JSON')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > MAX_BODY) throw new AccountError(413, 'too-large', '資料太大')
    chunks.push(chunk as Buffer)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new AccountError(400, 'bad-json', '資料格式不正確')
  }
}

/** /api/* 的處理器；開發伺服器與 vite preview 共用 */
export function accountMiddleware(store: AccountStore): Connect.NextHandleFunction {
  return (req, res, next) => {
    const path = (req.url ?? '').split('?')[0]
    if (!path.startsWith('/api/')) return next()
    void (async () => {
      const route = `${req.method} ${path}`
      const token = cookieOf(req)
      switch (route) {
        case 'GET /api/session': {
          const me = await store.whoami(token)
          return send(res, 200, { accounts: true, user: me && { username: me.username } })
        }
        case 'POST /api/register': {
          const r = await store.register(await readJson(req))
          return send(res, 200, { user: r.user }, sessionCookie(r.token))
        }
        case 'POST /api/login': {
          const r = await store.login(await readJson(req))
          return send(res, 200, { user: r.user }, sessionCookie(r.token))
        }
        case 'POST /api/logout':
          await readJson(req)
          await store.logout(token)
          return send(res, 200, { ok: true }, clearCookie)
      }
      const me = await store.whoami(token)
      if (!me) throw new AccountError(401, 'signed-out', '登入已失效，請重新登入')
      switch (route) {
        case 'GET /api/me/data':
          return send(res, 200, await store.getData(me.id))
        case 'GET /api/me/revision':
          return send(res, 200, { revision: (await store.getData(me.id)).revision })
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
