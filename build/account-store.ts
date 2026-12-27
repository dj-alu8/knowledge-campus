/**
 * 本機帳號與個人資料：存在執行伺服器的電腦上（預設為專案下的 .campus-accounts/）。
 * 本機由 vite 提供，正式環境由 server/main.ts 提供；GitHub Pages 上沒有這個伺服器，網站會維持訪客模式。
 */
import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'
import { describeDevice, type Device } from '../src/core/device.ts'
import { applyOp, emptyUserData, opSchema, type UserData } from '../src/core/user-ops.ts'

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>

export const credentialsSchema = z.object({
  username: z.string().trim().min(2).max(32).regex(/^[\p{L}\p{N}_.-]+$/u),
  password: z.string().min(4).max(200),
})

interface Account { id: string; username: string; salt: string; hash: string; createdAt: string }
/** id、device 與時間是後來加入的，較早的登入沒有 */
interface Session { tokenHash: string; userId: string; expiresAt: string; id?: string; device?: Device; createdAt?: string; seenAt?: string }
/** 給使用者看的登入裝置；id 只用來指定要登出哪一個，不能拿來登入 */
export interface SessionView { id: string; device: Device | null; createdAt: string; seenAt: string | null; current: boolean }
interface AccountsFile { accounts: Account[]; sessions: Session[] }
interface UserFile {
  revision: number
  data: UserData
  /** 最近套用過的操作代碼；重送的操作不會重複計算 */
  applied?: string[]
}
const KEEP_APPLIED = 1000

export const SESSION_DAYS = 30
/** 最近使用時間只需要大概，不必每個請求都寫檔 */
const SEEN_EVERY = 3_600_000
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const now = () => new Date().toISOString()

export class AccountError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
  }
}

export class AccountStore {
  /** 所有寫入依序執行，避免兩個請求同時讀改寫同一個檔案 */
  private queue: Promise<unknown> = Promise.resolve()

  constructor(readonly dir: string) {}

  private serial<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async read<T>(file: string, fallback: () => T): Promise<T> {
    try {
      return JSON.parse(await readFile(join(this.dir, file), 'utf8')) as T
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback()
      throw e
    }
  }

  /** 先寫暫存檔再改名，中途當機也不會留下寫一半的檔案 */
  private async write(file: string, value: unknown) {
    const path = join(this.dir, file)
    await mkdir(join(path, '..'), { recursive: true })
    const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(tmp, JSON.stringify(value, null, 1))
    await rename(tmp, path)
  }

  private accounts = () => this.read<AccountsFile>('accounts.json', () => ({ accounts: [], sessions: [] }))
  /** 較早建立的帳號檔案沒有新的欄位，以空白補上 */
  private userFile = async (userId: string): Promise<UserFile> => {
    const file = await this.read<UserFile>(`users/${userId}.json`, () => ({ revision: 0, data: emptyUserData() }))
    return { ...file, data: { ...emptyUserData(), ...file.data } }
  }

  private static async hash(password: string, salt: Buffer) {
    return scrypt(password, salt, 64)
  }

  private async openSession(file: AccountsFile, userId: string, userAgent: string) {
    const token = randomBytes(32).toString('base64url')
    const t = Date.now()
    file.sessions = file.sessions.filter((s) => Date.parse(s.expiresAt) > t)
    const at = new Date(t).toISOString()
    file.sessions.push({ id: randomUUID(), tokenHash: sha256(token), userId, device: describeDevice(userAgent), createdAt: at, seenAt: at, expiresAt: new Date(t + SESSION_DAYS * 86_400_000).toISOString() })
    await this.write('accounts.json', file)
    return token
  }

  private async add(file: AccountsFile, { username, password }: { username: string; password: string }) {
    if (find(file, username)) throw new AccountError(409, 'taken', '這個帳號名稱已經有人使用')
    const account: Account = { id: randomUUID(), username, ...(await AccountStore.secret(password)), createdAt: now() }
    file.accounts.push(account)
    return account
  }

  private static async secret(password: string) {
    const salt = randomBytes(16)
    return { salt: salt.toString('hex'), hash: (await AccountStore.hash(password, salt)).toString('hex') }
  }

  /** 建立帳號並登入 */
  async register(input: unknown, userAgent = '') {
    const who = parseCredentials(input)
    return this.serial(async () => {
      const file = await this.accounts()
      const account = await this.add(file, who)
      return { token: await this.openSession(file, account.id, userAgent), user: { username: account.username } }
    })
  }

  /** 管理者建立帳號，不登入 */
  async create(input: unknown) {
    const who = parseCredentials(input)
    return this.serial(async () => {
      const file = await this.accounts()
      await this.add(file, who)
      await this.write('accounts.json', file)
    })
  }

  /** 管理者更換密碼；已登入的裝置全部登出 */
  async setPassword(input: unknown) {
    const { username, password } = parseCredentials(input)
    return this.serial(async () => {
      const file = await this.accounts()
      const account = find(file, username)
      if (!account) throw new AccountError(404, 'unknown', '沒有這個帳號')
      Object.assign(account, await AccountStore.secret(password))
      file.sessions = file.sessions.filter((s) => s.userId !== account.id)
      await this.write('accounts.json', file)
    })
  }

  async list(): Promise<{ username: string; createdAt: string }[]> {
    return (await this.accounts()).accounts.map(({ username, createdAt }) => ({ username, createdAt }))
  }

  async login(input: unknown, userAgent = '') {
    const { username, password } = parseCredentials(input)
    return this.serial(async () => {
      const file = await this.accounts()
      const account = find(file, username)
      // 帳號不存在時也計算一次雜湊，回應時間不洩漏帳號是否存在
      const salt = account ? Buffer.from(account.salt, 'hex') : randomBytes(16)
      const hash = await AccountStore.hash(password, salt)
      if (!account || !timingSafeEqual(hash, Buffer.from(account.hash, 'hex'))) {
        throw new AccountError(401, 'invalid', '帳號或密碼不正確')
      }
      return { token: await this.openSession(file, account.id, userAgent), user: { username: account.username } }
    })
  }

  logout(token: string | undefined) {
    if (!token) return Promise.resolve()
    return this.serial(async () => {
      const file = await this.accounts()
      const tokenHash = sha256(token)
      file.sessions = file.sessions.filter((s) => s.tokenHash !== tokenHash)
      await this.write('accounts.json', file)
    })
  }

  /** 由登入憑證找出帳號；憑證無效或過期時回傳 null */
  async whoami(token: string | undefined): Promise<{ id: string; username: string } | null> {
    if (!token) return null
    const file = await this.accounts()
    const tokenHash = sha256(token)
    const session = file.sessions.find((s) => s.tokenHash === tokenHash && Date.parse(s.expiresAt) > Date.now())
    const account = session && file.accounts.find((a) => a.id === session.userId)
    if (account && Date.now() - Date.parse(session.seenAt ?? '1970-01-01') > SEEN_EVERY) await this.touch(tokenHash).catch((e: unknown) => console.error('[accounts]', e))
    return account ? { id: account.id, username: account.username } : null
  }

  private touch(tokenHash: string) {
    return this.serial(async () => {
      const file = await this.accounts()
      const session = file.sessions.find((s) => s.tokenHash === tokenHash)
      // 等待寫入的期間可能已經登出，或由另一個請求更新過
      if (!session || Date.now() - Date.parse(session.seenAt ?? '1970-01-01') <= SEEN_EVERY) return
      session.seenAt = now()
      await this.write('accounts.json', file)
    })
  }

  /** 這個帳號仍有效的登入，目前這一台在最前面，其餘依最近使用時間 */
  async sessions(userId: string, token: string | undefined): Promise<SessionView[]> {
    const file = await this.accounts(), mine = token && sha256(token)
    return file.sessions.filter((s) => s.userId === userId && Date.parse(s.expiresAt) > Date.now())
      .map((s): SessionView => ({ id: idOf(s), device: s.device ?? null, createdAt: s.createdAt ?? new Date(Date.parse(s.expiresAt) - SESSION_DAYS * 86_400_000).toISOString(), seenAt: s.seenAt ?? null, current: s.tokenHash === mine }))
      .sort((a, b) => Number(b.current) - Number(a.current) || (b.seenAt ?? '').localeCompare(a.seenAt ?? ''))
  }

  /** 登出指定的裝置，或目前這一台以外的所有裝置；只能處理自己帳號的登入。目前這一台請用 logout */
  async revoke(userId: string, token: string | undefined, input: unknown): Promise<{ removed: number }> {
    const parsed = revokeSchema.safeParse(input)
    if (!parsed.success) throw new AccountError(400, 'bad-request', '資料格式不正確')
    const target = parsed.data, mine = token && sha256(token)
    return this.serial(async () => {
      const file = await this.accounts(), before = file.sessions.length
      file.sessions = file.sessions.filter((s) => s.userId !== userId || s.tokenHash === mine || !('others' in target || idOf(s) === target.id))
      const removed = before - file.sessions.length
      if (removed) await this.write('accounts.json', file)
      return { removed }
    })
  }

  async getData(userId: string): Promise<{ revision: number; data: UserData }> {
    const { revision, data } = await this.userFile(userId)
    return { revision, data }
  }

  async apply(userId: string, input: unknown) {
    const parsed = opSchema.safeParse(input)
    if (!parsed.success) throw new AccountError(400, 'bad-request', '資料格式不正確')
    const op = parsed.data
    return this.serial(async () => {
      const file = await this.userFile(userId)
      if (op.opId && file.applied?.includes(op.opId)) return { revision: file.revision, result: null }
      const result = applyOp(file.data, op)
      if (op.opId) file.applied = [...(file.applied ?? []), op.opId].slice(-KEEP_APPLIED)
      file.revision++
      await this.write(`users/${userId}.json`, file)
      return { revision: file.revision, result }
    })
  }
}

const revokeSchema = z.union([z.strictObject({ id: z.string().min(1).max(64) }), z.strictObject({ others: z.literal(true) })])
/** 較早的登入沒有 id，由雜湊再推得一個；雜湊本身不離開伺服器 */
const idOf = (s: Session) => s.id ?? sha256(`session:${s.tokenHash}`).slice(0, 32)

const find = (file: AccountsFile, username: string) => file.accounts.find((a) => a.username.toLowerCase() === username.toLowerCase())

function parseCredentials(input: unknown) {
  const r = credentialsSchema.safeParse(input)
  if (r.success) return r.data
  const field = r.error.issues[0]?.path[0]
  throw new AccountError(400, field === 'password' ? 'bad-password' : 'bad-username',
    field === 'password' ? '密碼至少要 4 個字元' : '帳號名稱需為 2 到 32 個字，可使用文字、數字、底線、點與連字號')
}
