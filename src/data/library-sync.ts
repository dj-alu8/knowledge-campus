/**
 * 登入後把自建書、內建書覆寫、館藏設定與刪除紀錄同步到帳號。
 *
 * IndexedDB 仍是主要儲存：編輯不等待網路，離線照常使用，連線後再補傳。
 * 每筆資料記住「上次同步時的版本與內容指紋」，因此：
 *   內容和指紋不同 → 本機改過；伺服器版本較新 → 別的裝置改過；兩者同時成立 → 衝突。
 * 衝突時以 updatedAt 較新的保留原 ID，另一份存成衝突副本，不丟棄任何一方。
 * 只有登入時才會載入這個模組；靜態網站與訪客模式完全不經過這裡。
 */
import { fingerprint } from '@/core/canonical'
import { uniqueId } from '@/core/ids'
import { itemKey, MAX_ITEM_BYTES, parseItem, splitKey, type LibraryItem, type LibraryKind } from '@/core/library-item'
import type { KnowledgeBook } from '@/core/schema'
import { ApiError, api } from './account'
import { conflictCopy, sameContent } from './conflict'
import { watchTables, type CampusDB, type SyncRecord } from './db'
import { mergeCollection } from './restore-plan'

export interface LibraryApi {
  changes(since: number): Promise<{ revision: number; changes: { key: string; rev: number; deleted: boolean }[] }>
  get(key: string): Promise<{ rev: number; value: unknown }>
  put(key: string, baseRev: number, value: unknown): Promise<{ ok: true; rev: number } | { ok: false; rev: number; value: unknown }>
}

export function remoteLibrary(username: string): LibraryApi {
  const user = `user=${encodeURIComponent(username)}`
  return {
    changes: (since) => api(`me/library?${user}&since=${since}`),
    get: (key) => api(`me/library/item?${user}&key=${encodeURIComponent(key)}`),
    put: (key, baseRev, value) => api(`me/library/item?${user}`, { key, baseRev, value }),
  }
}

export interface SyncIssue { key: string; title: string; reason: 'too-large' | 'full' | 'invalid' | 'unreadable' }
export interface SyncState {
  phase: 'syncing' | 'idle' | 'offline' | 'signed-out' | 'error'
  /** 還沒存進帳號的項目 */
  pending: string[]
  issues: SyncIssue[]
  /** 這次開啟網頁後發生的衝突 */
  conflicts: { id: string; title: string }[]
  syncedAt?: string
}

const CURSOR = '#cursor'
const RETRY_MS = 30_000
const REJECTED: Record<string, SyncIssue['reason']> = { 'item-too-large': 'too-large', 'too-large': 'too-large', 'library-full': 'full', 'bad-item': 'invalid' }

/** 本機的一筆資料；item 為 null 代表不存在，undefined 代表存在但無法讀取（不可當成已刪除） */
type Local = LibraryItem | null | undefined
const hashOf = (item: LibraryItem | null) => (item ? fingerprint(item.value) : '')
const bookOf = (item: LibraryItem): KnowledgeBook | undefined => (item.kind === 'book' ? item.value : item.kind === 'override' ? item.value.book : undefined)
const titleOf = (key: string, item: LibraryItem | null) => (item ? (bookOf(item)?.title ?? (item.kind === 'collection' ? item.value.name : item.id)) : key)

export class LibrarySync {
  private state: SyncState = { phase: 'syncing', pending: [], issues: [], conflicts: [] }
  private readonly listeners = new Set<() => void>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private running: Promise<void> | null = null
  private again = false
  private revision = -1

  constructor(private readonly db: CampusDB, private readonly remote: LibraryApi, private readonly builtinSlugs: ReadonlySet<string>) {}

  getState = () => this.state
  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => void this.listeners.delete(l)
  }
  private set(patch: Partial<SyncState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((l) => l())
  }

  start() {
    const stop = watchTables(this.synced, () => this.schedule(1200))
    const wake = () => { if (this.state.phase === 'offline' || this.state.phase === 'error') this.schedule(0) }
    addEventListener('online', wake)
    this.schedule(0)
    return () => { stop(); removeEventListener('online', wake); clearTimeout(this.timer) }
  }
  schedule(ms: number) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.run(), ms)
  }
  /** 帳號資料輪詢時順便得知的書庫版本；和上次不同才需要同步 */
  notice(revision: number) {
    if (revision !== this.revision && this.state.phase !== 'signed-out') this.schedule(0)
  }

  /** 立即同步；已在進行時會在結束後再跑一次，並等到完成 */
  run(): Promise<void> {
    if (this.running) {
      this.again = true
      return this.running
    }
    this.running = this.loop().finally(() => { this.running = null })
    return this.running
  }

  private async loop() {
    do {
      this.again = false
      this.set({ phase: 'syncing' })
      try {
        // 多個分頁共用同一個資料庫，一次只由一個分頁同步；http 區域網路沒有 locks，此時靠版本檢查避免重複處理
        const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
        const issues = await (locks ? locks.request(`kc-sync:${this.db.name}`, () => this.exchange()) : this.exchange())
        this.set({ phase: 'idle', issues, pending: await this.pending(), syncedAt: new Date().toISOString() })
      } catch (e) {
        const code = e instanceof ApiError ? e.code : 'error'
        if (!(e instanceof ApiError)) console.error('[sync]', e)
        this.set({ phase: code === 'offline' ? 'offline' : code === 'signed-out' ? 'signed-out' : 'error', pending: await this.pending().catch(() => this.state.pending) })
        if (code !== 'signed-out') this.schedule(RETRY_MS)
        return
      }
    } while (this.again)
  }

  /* ---------- 本機讀寫 ---------- */

  private get synced() {
    return [this.db.books, this.db.overrides, this.db.collections, this.db.deleted]
  }
  private table(kind: LibraryKind) {
    return { book: this.db.books, override: this.db.overrides, collection: this.db.collections, trash: this.db.deleted }[kind] as unknown as import('dexie').Table<unknown, string>
  }
  private async read(key: string): Promise<Local> {
    const { kind, id } = splitKey(key)!
    const raw = await this.table(kind).get(id)
    if (raw === undefined) return null
    const r = parseItem(key, raw)
    return r.ok ? r.item : undefined
  }
  private async write(key: string, item: LibraryItem | null) {
    const { kind, id } = splitKey(key)!
    if (item) await this.table(kind).put(item.value)
    else await this.table(kind).delete(id)
  }
  private async readAll(): Promise<Map<string, Local>> {
    const out = new Map<string, Local>()
    for (const kind of ['collection', 'book', 'override', 'trash'] as const) {
      for (const id of await this.table(kind).toCollection().primaryKeys()) out.set(itemKey(kind, id), await this.read(itemKey(kind, id)))
    }
    return out
  }
  /** 內容和上次同步時不同的項目 */
  private async dirty(): Promise<{ key: string; item: LibraryItem | null; base: SyncRecord | undefined }[]> {
    const [locals, records] = await Promise.all([this.readAll(), this.db.sync.toArray()])
    const base = new Map(records.filter((r) => r.key !== CURSOR).map((r) => [r.key, r]))
    return [...new Set([...locals.keys(), ...base.keys()])].flatMap((key) => {
      const item = locals.has(key) ? locals.get(key) : null
      return item === undefined || hashOf(item) === (base.get(key)?.hash ?? '') ? [] : [{ key, item, base: base.get(key) }]
    })
  }
  private pending = async () => (await this.dirty()).map((d) => d.key)

  /* ---------- 同步 ---------- */

  private async exchange(): Promise<SyncIssue[]> {
    // 衝突處理後的結果要再送一次；正常情況兩輪內結束
    for (let round = 0; ; round++) {
      const issues = await this.pull()
      const conflicted = await this.push(issues)
      if (!conflicted || round >= 4) return issues
    }
  }

  private async pull(): Promise<SyncIssue[]> {
    const issues: SyncIssue[] = []
    let cursor = (await this.db.sync.get(CURSOR))?.rev ?? 0
    let r = await this.remote.changes(cursor)
    if (r.revision < cursor) {
      // 伺服器還原過較舊的備份：原本記住的版本都不再有意義，重新比對所有內容
      await this.db.sync.clear()
      cursor = 0
      r = await this.remote.changes(0)
    }
    this.revision = r.revision
    let safe = r.revision
    let received = false
    for (const c of r.changes) {
      if (((await this.db.sync.get(c.key))?.rev ?? 0) >= c.rev) continue
      const { rev, value } = c.deleted ? { rev: c.rev, value: null } : await this.remote.get(c.key)
      if (await this.receive(c.key, rev, value)) received = true
      else {
        // 例如較新版本的網站寫入的格式：先略過，之後每次同步都會再試
        issues.push({ key: c.key, title: c.key, reason: 'unreadable' })
        safe = Math.min(safe, c.rev - 1)
      }
    }
    if (received) await this.tidy()
    await this.db.sync.put({ key: CURSOR, rev: safe, hash: '' })
    return issues
  }

  private async push(issues: SyncIssue[]): Promise<boolean> {
    const skip = new Set(issues.map((i) => i.key))
    let conflicted = false
    for (const { key, item, base } of await this.dirty()) {
      if (skip.has(key)) continue
      const reject = (reason: SyncIssue['reason']) => issues.push({ key, title: titleOf(key, item), reason })
      if (item && new TextEncoder().encode(JSON.stringify(item.value)).length > MAX_ITEM_BYTES) {
        reject('too-large')
        continue
      }
      try {
        const r = await this.remote.put(key, base?.rev ?? 0, item?.value ?? null)
        if (r.ok) await this.record(key, r.rev, hashOf(item))
        else if (await this.receive(key, r.rev, r.value)) conflicted = true
        else reject('unreadable')
      } catch (e) {
        const reason = e instanceof ApiError ? REJECTED[e.code] : undefined
        if (!reason) throw e
        reject(reason)
      }
    }
    if (conflicted) await this.tidy()
    return conflicted
  }

  private async record(key: string, rev: number, hash: string) {
    await this.db.transaction('rw', this.db.sync, async () => {
      if (((await this.db.sync.get(key))?.rev ?? 0) <= rev) await this.db.sync.put({ key, rev, hash })
    })
  }

  /** 收到伺服器上的版本。整段在同一個交易裡重新讀取本機內容，使用者此時存檔也不會被蓋掉 */
  private async receive(key: string, rev: number, raw: unknown): Promise<boolean> {
    if (!splitKey(key)) return false
    const parsed = raw === null ? null : parseItem(key, raw)
    if (parsed && !parsed.ok) return false
    const theirs = parsed?.item ?? null
    let conflict: { id: string; title: string } | undefined
    const done = await this.db.transaction('rw', [...this.synced, this.db.sync], async () => {
      const base = await this.db.sync.get(key)
      if ((base?.rev ?? 0) >= rev) return true
      const mine = await this.read(key)
      if (mine === undefined) return false
      const adopt = async () => { await this.write(key, theirs) }
      const changedHere = hashOf(mine) !== (base?.hash ?? '')
      if (hashOf(mine) !== hashOf(theirs)) {
        if (!changedHere) await adopt()
        else if (!mine || !theirs) {
          // 一邊刪除、一邊修改：保留修改。刪除紀錄則相反，保留「沒有刪除」
          const isTrash = splitKey(key)!.kind === 'trash'
          if (isTrash ? !theirs : !!theirs) await adopt()
        } else if (mine.kind === 'collection' && theirs.kind === 'collection') {
          await this.db.collections.put(mergeCollection(theirs.value, mine.value))
        } else if (mine.kind === 'trash' && theirs.kind === 'trash') {
          if (theirs.value.deletedAt > mine.value.deletedAt) await adopt()
        } else {
          const a = bookOf(mine)!, b = bookOf(theirs)!
          const theirsWins = Date.parse(b.updatedAt) >= Date.parse(a.updatedAt)
          if (!sameContent(a, b)) {
            const copy = conflictCopy(theirsWins ? a : b, await this.slugs())
            await this.db.books.put(copy)
            conflict = { id: copy.id, title: a.title }
          }
          if (theirsWins) await adopt()
        }
      }
      // 以伺服器版本為新的基準；本機若保留了不同的內容，下一輪就會被視為修改而送出
      await this.db.sync.put({ key, rev, hash: hashOf(theirs) })
      return true
    })
    if (conflict) this.set({ conflicts: [...this.state.conflicts, conflict] })
    return done
  }

  private async slugs() {
    const books = [...(await this.db.books.toArray()), ...(await this.db.overrides.toArray()).map((o) => o.book)]
    return new Set([...this.builtinSlugs, ...books.map((b) => b.slug)])
  }

  /** 兩台裝置各自合法、合在一起才會出現的問題 */
  private async tidy() {
    await this.db.transaction('rw', this.synced, async () => {
      const [books, overrides, trash] = await Promise.all([this.db.books.toArray(), this.db.overrides.toArray(), this.db.deleted.toArray()])
      // 刪除之後又在另一台裝置修改過：保留修改，從回收桶取回
      const edited = new Map([...books, ...overrides.map((o) => o.book)].map((b) => [b.id, b.updatedAt]))
      for (const t of trash) if (Date.parse(edited.get(t.id) ?? '') > Date.parse(t.deletedAt)) await this.db.deleted.delete(t.id)
      // 網址代稱重複：較早建立的保留。規則固定，兩台裝置會得到相同結果
      const taken = new Set([...this.builtinSlugs, ...overrides.map((o) => o.book.slug)])
      for (const b of books.sort((x, y) => x.createdAt.localeCompare(y.createdAt) || x.id.localeCompare(y.id))) {
        if (taken.has(b.slug)) {
          const slug = uniqueId(b.slug.slice(0, 90), taken)
          taken.add(slug)
          await this.db.books.put({ ...b, slug })
        } else taken.add(b.slug)
      }
    })
  }
}
