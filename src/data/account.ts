/** 帳號 API，由本機或自架的伺服器提供。公開網站（GitHub Pages）沒有這組 API，此時一律視為訪客。 */
import { tr } from '@/core/i18n'

export interface AccountState {
  /** 目前的伺服器是否提供帳號功能 */
  available: boolean
  /** 是否開放註冊；自架的公開網站由管理者建立帳號 */
  registration: boolean
  user: { username: string } | null
}

const MESSAGES: Record<string, () => string> = {
  taken: () => tr('這個帳號名稱已經有人使用', 'That username is already taken'),
  invalid: () => tr('帳號或密碼不正確', 'Incorrect username or password'),
  'bad-username': () => tr('帳號名稱需為 2 到 32 個字，可使用文字、數字、底線、點與連字號', 'Usernames are 2 to 32 characters: letters, digits, underscores, dots and hyphens'),
  'bad-password': () => tr('密碼至少要 4 個字元', 'Passwords need at least 4 characters'),
  'signed-out': () => tr('登入已失效，請重新登入', 'Your session has expired. Please sign in again'),
  'too-many': () => tr('登入失敗太多次，請 15 分鐘後再試', 'Too many failed attempts. Try again in 15 minutes'),
  closed: () => tr('這個網站不開放註冊', 'This site is not open for registration'),
  'too-large': () => tr('資料太大，無法儲存', 'The data is too large to save'),
}

export class ApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`api/${path}`, body === undefined
      ? { credentials: 'same-origin', cache: 'no-store' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw new ApiError('offline', tr('連不上伺服器，請確認網路連線，以及知識校園的伺服器仍在執行', 'Cannot reach the server. Check your connection and that the Knowledge Campus server is running'))
  }
  const data = (await res.json().catch(() => null)) as { error?: string; message?: string } | null
  if (!res.ok) {
    const code = data?.error ?? 'server'
    throw new ApiError(code, MESSAGES[code]?.() ?? tr(`伺服器發生錯誤（${res.status}）`, `The server returned an error (${res.status})`))
  }
  return data as T
}

/** 查詢登入狀態；沒有帳號 API（靜態網站）或伺服器沒回應時視為訪客 */
export async function loadAccount(): Promise<AccountState> {
  const none: AccountState = { available: false, registration: false, user: null }
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 4000)
    const res = await fetch('api/session', { credentials: 'same-origin', cache: 'no-store', signal: ctrl.signal })
    clearTimeout(timer)
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return none
    const data = (await res.json()) as { accounts?: unknown; registration?: unknown; user?: { username?: unknown } | null }
    if (data.accounts !== true) return none
    return { available: true, registration: data.registration !== false, user: typeof data.user?.username === 'string' ? { username: data.user.username } : null }
  } catch {
    return none
  }
}
