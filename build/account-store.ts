/**
 * 本機帳號與個人資料：存在執行伺服器的電腦上（預設為專案下的 .campus-accounts/）。
 * 本機由 vite 提供，正式環境由 server/main.ts 提供；GitHub Pages 上沒有這個伺服器，網站會維持訪客模式。
 */
import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'
import { recordAnswer } from '../src/core/quiz-record.ts'

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>

const ID = /^[a-z0-9][a-z0-9-]{0,79}$/
const id = z.string().regex(ID)
const str = z.string().max(500)

export const favoriteSchema = z.object({ bookId: id, createdAt: str })
export const progressSchema = z.object({
  bookId: id, readChapterIds: z.array(str).max(2000), lastChapterId: str.optional(), startedAt: str, updatedAt: str, completedAt: str.optional(),
})
export const bookmarkSchema = z.object({ id: str, bookId: id, chapterId: str, label: str, createdAt: str })
export const noteSchema = z.object({ id: str, bookId: id, chapterId: str.optional(), content: z.string().max(500_000), createdAt: str, updatedAt: str })
export const quizSchema = z.object({ key: str, seen: z.number().int().min(0), correct: z.number().int().min(0), wrong: z.boolean(), lastAt: str })
export const userDataSchema = z.object({
  favorites: z.array(favoriteSchema), progress: z.array(progressSchema), bookmarks: z.array(bookmarkSchema), notes: z.array(noteSchema),
  quiz: z.array(quizSchema).default([]),
})
export type UserData = z.infer<typeof userDataSchema>

/** 客戶端送來的每一個操作都重新驗證 */
export const opSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('toggleFavorite'), bookId: id }),
  z.object({ op: z.literal('putProgress'), progress: progressSchema }),
  z.object({ op: z.literal('resetProgress'), bookId: id }),
  z.object({ op: z.literal('toggleBookmark'), bookId: id, chapterId: str, label: str }),
  z.object({ op: z.literal('putNote'), note: noteSchema }),
  z.object({ op: z.literal('deleteNote'), id: str }),
  z.object({ op: z.literal('answerQuiz'), key: str, correct: z.boolean() }),
  z.object({ op: z.literal('resetQuiz') }),
  /** merge：同一筆以較新的為準並保留其餘；replace：整份取代 */
  z.object({ op: z.literal('import'), mode: z.enum(['merge', 'replace']), data: userDataSchema }),
])
export type Op = z.infer<typeof opSchema>

export const credentialsSchema = z.object({
  username: z.string().trim().min(2).max(32).regex(/^[\p{L}\p{N}_.-]+$/u),
  password: z.string().min(4).max(200),
})

interface Account { id: string; username: string; salt: string; hash: string; createdAt: string }
interface Session { tokenHash: string; userId: string; expiresAt: string }
interface AccountsFile { accounts: Account[]; sessions: Session[] }
interface UserFile { revision: number; data: UserData }

export const SESSION_DAYS = 30
const empty = (): UserData => ({ favorites: [], progress: [], bookmarks: [], notes: [], quiz: [] })
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const now = () => new Date().toISOString()
const newId = () => `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`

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
    const file = await this.read<UserFile>(`users/${userId}.json`, () => ({ revision: 0, data: empty() }))
    return { ...file, data: { ...empty(), ...file.data } }
  }

  private static async hash(password: string, salt: Buffer) {
    return scrypt(password, salt, 64)
  }

  private async openSession(file: AccountsFile, userId: string) {
    const token = randomBytes(32).toString('base64url')
    const t = Date.now()
    file.sessions = file.sessions.filter((s) => Date.parse(s.expiresAt) > t)
    file.sessions.push({ tokenHash: sha256(token), userId, expiresAt: new Date(t + SESSION_DAYS * 86_400_000).toISOString() })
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
  async register(input: unknown) {
    const who = parseCredentials(input)
    return this.serial(async () => {
      const file = await this.accounts()
      const account = await this.add(file, who)
      return { token: await this.openSession(file, account.id), user: { username: account.username } }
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

  async login(input: unknown) {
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
      return { token: await this.openSession(file, account.id), user: { username: account.username } }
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
    return account ? { id: account.id, username: account.username } : null
  }

  async getData(userId: string) {
    return this.userFile(userId)
  }

  async apply(userId: string, input: unknown) {
    const parsed = opSchema.safeParse(input)
    if (!parsed.success) throw new AccountError(400, 'bad-request', '資料格式不正確')
    const op = parsed.data
    return this.serial(async () => {
      const file = await this.userFile(userId)
      const result = applyOp(file.data, op)
      file.revision++
      await this.write(`users/${userId}.json`, file)
      return { revision: file.revision, result }
    })
  }
}

const find = (file: AccountsFile, username: string) => file.accounts.find((a) => a.username.toLowerCase() === username.toLowerCase())

function parseCredentials(input: unknown) {
  const r = credentialsSchema.safeParse(input)
  if (r.success) return r.data
  const field = r.error.issues[0]?.path[0]
  throw new AccountError(400, field === 'password' ? 'bad-password' : 'bad-username',
    field === 'password' ? '密碼至少要 4 個字元' : '帳號名稱需為 2 到 32 個字，可使用文字、數字、底線、點與連字號')
}

const upsert = <T>(list: T[], item: T, same: (x: T) => boolean) => [...list.filter((x) => !same(x)), item]

/** 純函式：套用一個操作，回傳操作結果（例如收藏後的狀態） */
export function applyOp(data: UserData, op: Op): unknown {
  switch (op.op) {
    case 'toggleFavorite': {
      const had = data.favorites.some((f) => f.bookId === op.bookId)
      data.favorites = had ? data.favorites.filter((f) => f.bookId !== op.bookId) : [...data.favorites, { bookId: op.bookId, createdAt: now() }]
      return !had
    }
    case 'putProgress':
      data.progress = upsert(data.progress, op.progress, (p) => p.bookId === op.progress.bookId)
      return null
    case 'resetProgress':
      data.progress = data.progress.filter((p) => p.bookId !== op.bookId)
      return null
    case 'toggleBookmark': {
      const found = data.bookmarks.find((b) => b.bookId === op.bookId && b.chapterId === op.chapterId)
      data.bookmarks = found ? data.bookmarks.filter((b) => b !== found) : [...data.bookmarks, { id: newId(), bookId: op.bookId, chapterId: op.chapterId, label: op.label, createdAt: now() }]
      return null
    }
    case 'putNote':
      data.notes = upsert(data.notes, op.note, (n) => n.id === op.note.id)
      return null
    case 'deleteNote':
      data.notes = data.notes.filter((n) => n.id !== op.id)
      return null
    case 'answerQuiz': {
      const old = data.quiz.find((q) => q.key === op.key)
      data.quiz = upsert(data.quiz, recordAnswer(old, op.key, op.correct, now()), (q) => q.key === op.key)
      return null
    }
    case 'resetQuiz':
      data.quiz = []
      return null
    case 'import': {
      if (op.mode === 'replace') {
        Object.assign(data, structuredClone(op.data))
        return null
      }
      const merge = <T>(mine: T[], theirs: T[], key: (x: T) => string, stamp: (x: T) => string) => {
        const map = new Map(mine.map((x) => [key(x), x]))
        for (const x of theirs) {
          const cur = map.get(key(x))
          if (!cur || stamp(x) > stamp(cur)) map.set(key(x), x)
        }
        return [...map.values()]
      }
      data.favorites = merge(data.favorites, op.data.favorites, (f) => f.bookId, (f) => f.createdAt)
      data.progress = merge(data.progress, op.data.progress, (p) => p.bookId, (p) => p.updatedAt)
      // 書籤以「書＋章節」判斷是否重複
      data.bookmarks = merge(data.bookmarks, op.data.bookmarks, (b) => `${b.bookId}#${b.chapterId}`, (b) => b.createdAt)
      data.notes = merge(data.notes, op.data.notes, (n) => n.id, (n) => n.updatedAt)
      data.quiz = merge(data.quiz, op.data.quiz, (q) => q.key, (q) => q.lastAt)
      return null
    }
  }
}
