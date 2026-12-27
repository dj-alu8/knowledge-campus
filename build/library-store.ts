/**
 * 帳號的書庫：自建書、內建書覆寫、館藏設定與刪除紀錄。
 * 每個帳號一個資料夾，每筆一個檔案，index.json 記錄版本；與閱讀紀錄分開，翻一頁書不會重寫整個書庫。
 *
 * 寫入必須帶著「我是根據哪一版修改的」（baseRev）。伺服器上已有更新的版本時拒絕寫入並交回目前內容，
 * 由瀏覽器決定怎麼合併；伺服器不自行覆蓋任何一方。
 */
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { canonical, fingerprint } from '../src/core/canonical.ts'
import { MAX_ITEM_BYTES, MAX_LIBRARY_BYTES, MAX_LIBRARY_ITEMS, parseItem, splitKey } from '../src/core/library-item.ts'
import { AccountError } from './account-store.ts'

interface Entry { rev: number; size: number; hash: string; deleted?: true; /** 前一版的檔案，保留到下一次寫入 */ previous?: number }
interface Index { revision: number; items: Record<string, Entry> }
export interface LibraryChange { key: string; rev: number; deleted: boolean }
export type PutResult = { ok: true; rev: number } | { ok: false; rev: number; value: unknown }

export interface LibraryLimits { item: number; total: number; count: number }
const LIMITS: LibraryLimits = { item: MAX_ITEM_BYTES, total: MAX_LIBRARY_BYTES, count: MAX_LIBRARY_ITEMS }

export class LibraryStore {
  private readonly queues = new Map<string, Promise<unknown>>()

  constructor(private readonly dir: string, private readonly limits = LIMITS) {}

  /** 同一個帳號的讀寫依序執行；不同帳號互不等待 */
  private serial<T>(userId: string, job: () => Promise<T>): Promise<T> {
    const run = (this.queues.get(userId) ?? Promise.resolve()).then(job, job)
    this.queues.set(userId, run.catch(() => undefined))
    return run
  }

  private path = (userId: string, file: string) => join(this.dir, 'library', userId, file)
  private file = (key: string, rev: number) => { const { kind, id } = splitKey(key)!; return `${kind}.${id}.${rev}.json` }

  private async index(userId: string): Promise<Index> {
    try {
      return JSON.parse(await readFile(this.path(userId, 'index.json'), 'utf8')) as Index
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { revision: 0, items: {} }
      throw e
    }
  }
  private async write(userId: string, file: string, text: string) {
    const path = this.path(userId, file)
    await mkdir(join(path, '..'), { recursive: true })
    const tmp = `${path}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(tmp, text)
    await rename(tmp, path)
  }
  private valueOf = async (userId: string, key: string, e: Entry): Promise<unknown> => (e.deleted ? null : (JSON.parse(await readFile(this.path(userId, this.file(key, e.rev)), 'utf8')) as unknown))

  async revision(userId: string) {
    return (await this.index(userId)).revision
  }

  /** since 之後變動的項目；內容另外以 get 取得 */
  async changes(userId: string, since: number): Promise<{ revision: number; changes: LibraryChange[] }> {
    const { revision, items } = await this.index(userId)
    return { revision, changes: Object.entries(items).filter(([, e]) => e.rev > since).map(([key, e]) => ({ key, rev: e.rev, deleted: !!e.deleted })).sort((a, b) => a.rev - b.rev) }
  }

  get(userId: string, key: string): Promise<{ rev: number; value: unknown }> {
    if (!splitKey(key)) throw new AccountError(400, 'bad-request', '資料格式不正確')
    return this.serial(userId, async () => {
      const e = Object.entries((await this.index(userId)).items).find(([k]) => k === key)?.[1]
      return e ? { rev: e.rev, value: await this.valueOf(userId, key, e) } : { rev: 0, value: null }
    })
  }

  /** value 為 null 代表刪除；刪除也會留下紀錄，其他裝置才知道要刪 */
  async put(userId: string, input: unknown): Promise<PutResult> {
    const { key, baseRev, value } = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
    if (!splitKey(key) || !Number.isInteger(baseRev) || value === undefined) throw new AccountError(400, 'bad-request', '資料格式不正確')
    const k = key as string
    let text: string | null = null
    if (value !== null) {
      const r = parseItem(k, value)
      if (!r.ok) throw new AccountError(400, 'bad-item', `內容格式不正確：${r.error}`)
      text = canonical(r.item.value)
    }
    const size = text === null ? 0 : Buffer.byteLength(text)
    if (size > this.limits.item) throw new AccountError(413, 'item-too-large', '這一筆內容太大')
    const hash = text === null ? '' : fingerprint(JSON.parse(text))
    return this.serial(userId, async () => {
      const index = await this.index(userId)
      const old = Object.hasOwn(index.items, k) ? index.items[k] : undefined
      // 內容已經相同（例如上次寫入成功但回應遺失）：不算衝突，也不產生新版本
      if (old ? old.hash === hash : text === null) return { ok: true, rev: old?.rev ?? 0 }
      if ((old?.rev ?? 0) !== baseRev) return { ok: false, rev: old?.rev ?? 0, value: old ? await this.valueOf(userId, k, old) : null }
      const live = Object.entries(index.items).filter(([key, e]) => key !== k && !e.deleted)
      if (text !== null && (live.length >= this.limits.count || live.reduce((n, [, e]) => n + e.size, size) > this.limits.total)) throw new AccountError(413, 'library-full', '帳號的書庫空間已滿')
      const rev = index.revision + 1
      // 先寫內容再更新索引；中途當機時索引仍指向完整的舊版
      if (text !== null) await this.write(userId, this.file(k, rev), text)
      index.revision = rev
      index.items[k] = { rev, size, hash, ...(text === null ? { deleted: true as const } : {}), ...(old ? { previous: old.rev } : {}) }
      await this.write(userId, 'index.json', JSON.stringify(index))
      if (old?.previous) await rm(this.path(userId, this.file(k, old.previous)), { force: true })
      return { ok: true, rev }
    })
  }
}
