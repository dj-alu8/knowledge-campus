/** Build-time Discovery：掃描 content/，解析並驗證所有內建知識。新增檔案即可，不需註冊。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadHistory } from './history-content.ts'
import { loadLandmarks } from './landmark-content.ts'
import { loadTraffic, type TrafficContent } from './traffic-content.ts'
import type { Region, Tour } from '../src/core/history.ts'
import { parseMarkdownBook } from '../src/core/markdown-book.ts'
import { parseBook } from '../src/core/migrate.ts'
import { collectionSchema, formatIssues, type Collection, type KnowledgeBook } from '../src/core/schema.ts'
import { checkTranslation, collectionTranslationSchema, localizeBook, localizeCollection, type BookTranslation, type CollectionTranslation } from '../src/core/translation.ts'
import { validateLibrary, type Issue } from '../src/core/validate.ts'

export interface LoadedContent {
  books: KnowledgeBook[]
  collections: Collection[]
  /** 英文版；沒有 book.en.md 的書保留中文內容，只換成英文書名 */
  en: { books: KnowledgeBook[]; collections: Collection[]; translated: string[] }
  /** 歷史地圖專用的地區與播放設定；歷史實體本身已經在 books 裡 */
  history: { regions: Region[]; tours: Tour[] }
  /** 交通圖鑑共用的國家、語意與全球資料；交通實體本身已經在 books 裡 */
  traffic: Omit<TrafficContent, 'entries' | 'errors'>
  issues: Issue[]
  /** bookId → assets 目錄內的檔名 */
  assets: Record<string, string[]>
}

export function loadContent(root: string): LoadedContent {
  const issues: Issue[] = []
  const error = (code: string, where: string, message: string) => issues.push({ severity: 'error', code, where, message })

  const warn = (where: string, message: string) => issues.push({ severity: 'warning', code: 'translation', where, message })

  const collections: Collection[] = []
  const collectionText = new Map<string, CollectionTranslation>()
  const collectionDir = join(root, 'content/collections')
  for (const file of readdirSync(collectionDir).filter((f) => f.endsWith('.json') && !f.endsWith('.en.json')).sort()) {
    try {
      const r = collectionSchema.safeParse(JSON.parse(readFileSync(join(collectionDir, file), 'utf8')))
      if (r.success) {
        collections.push(r.data)
        const en = file.replace(/\.json$/, '.en.json')
        if (existsSync(join(collectionDir, en))) {
          const t = collectionTranslationSchema.safeParse(JSON.parse(readFileSync(join(collectionDir, en), 'utf8')))
          if (!t.success) formatIssues(t.error).forEach((m) => error('translation', `collections/${en}`, m))
          else {
            collectionText.set(r.data.id, t.data)
            for (const k of Object.keys(t.data.shelves)) if (!r.data.shelves.some((s) => s.id === k)) error('translation', `collections/${en}`, `書架不存在：${k}`)
          }
        } else warn(`collections/${file}`, '沒有英文版（.en.json）')
      } else formatIssues(r.error).forEach((m) => error('schema', `collections/${file}`, m))
    } catch (e) {
      error('schema', `collections/${file}`, String(e))
    }
  }
  collections.sort((a, b) => a.order - b.order)

  const books: KnowledgeBook[] = []
  const bookText = new Map<string, BookTranslation>()
  const assets: Record<string, string[]> = {}
  const booksDir = join(root, 'content/books')
  for (const entry of readdirSync(booksDir, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    const dir = join(booksDir, entry.name)
    const where = `books/${entry.name}`
    const md = join(dir, 'book.md')
    const json = join(dir, 'book.json')
    if (!existsSync(md) && !existsSync(json)) {
      error('missing-content', where, '資料夾內沒有 book.md 或 book.json')
      continue
    }
    let raw: unknown
    try {
      raw = existsSync(md) ? parseMarkdownBook(readFileSync(md, 'utf8')) : JSON.parse(readFileSync(json, 'utf8'))
    } catch (e) {
      error('schema', where, e instanceof Error ? e.message : String(e))
      continue
    }
    const r = parseBook(raw)
    if (!r.ok) {
      r.errors.forEach((m) => error(m.startsWith('metadata') ? 'invalid-metadata' : 'schema', where, m))
      continue
    }
    if (r.book.id !== entry.name) error('schema', where, `資料夾名稱必須等於 id（${r.book.id}）`)
    const assetDir = join(dir, 'assets')
    const files = existsSync(assetDir) ? readdirSync(assetDir) : []
    assets[r.book.id] = files
    const text = r.book.chapters.map((c) => c.content).join('\n') + (r.book.cover.image ?? '')
    for (const m of text.matchAll(/\.\/assets\/([\w.-]+)/g)) {
      if (!files.includes(m[1])) error('broken-reference', where, `找不到 assets/${m[1]}`)
    }
    books.push(r.book)

    const enFile = join(dir, 'book.en.md')
    if (existsSync(enFile)) {
      try {
        const t = checkTranslation(r.book, parseMarkdownBook(readFileSync(enFile, 'utf8')))
        t.errors.forEach((m) => error('translation', `${where}/book.en.md`, m))
        t.warnings.forEach((m) => warn(`${where}/book.en.md`, m))
        if (t.translation && !t.errors.length) bookText.set(r.book.id, t.translation)
      } catch (e) {
        error('translation', `${where}/book.en.md`, e instanceof Error ? e.message : String(e))
      }
    }
  }

  const history = loadHistory(root)
  const traffic = loadTraffic(root)
  const landmarks = loadLandmarks(root)
  for (const [area, generated] of [['history', history], ['traffic', traffic], ['landmarks', landmarks]] as const) {
    generated.errors.forEach((e) => error(area, e.where, e.message))
    for (const { book, en } of generated.entries) {
      const r = parseBook(book)
      if (!r.ok) {
        r.errors.forEach((m) => error('invalid-metadata', `${area}#${book.id}`, m))
        continue
      }
      assets[book.id] = []
      books.push(r.book)
      const t = checkTranslation(r.book, en)
      t.errors.forEach((m) => error('translation', `${area}#${book.id}`, m))
      t.warnings.forEach((m) => warn(`${area}#${book.id}`, m))
      if (t.translation && !t.errors.length) bookText.set(book.id, t.translation)
    }
  }

  const pluginIds = new Set(
    readdirSync(join(root, 'src/viz/plugins')).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3)),
  )
  issues.push(...validateLibrary(books, collections, pluginIds))
  const en = {
    books: books.map((b) => localizeBook(b, bookText.get(b.id))),
    collections: collections.map((c) => localizeCollection(c, collectionText.get(c.id))),
    translated: [...bookText.keys()],
  }
  // 英文版另外檢查 schema、內部連結與圖片；與中文版相同的訊息不重複列出
  const known = new Set(issues.map((i) => `${i.where}|${i.message}`))
  for (const b of en.books.filter((x) => bookText.has(x.id))) {
    const r = parseBook(b)
    if (!r.ok) r.errors.forEach((m) => error('translation', `books/${b.id}/book.en.md`, m))
    for (const m of b.chapters.map((c) => c.content).join('\n').matchAll(/\.\/assets\/([\w.-]+)/g)) if (!assets[b.id].includes(m[1])) error('broken-reference', `books/${b.id}/book.en.md`, `找不到 assets/${m[1]}`)
  }
  for (const i of validateLibrary(en.books, en.collections, pluginIds)) if (!known.has(`${i.where}|${i.message}`)) issues.push({ ...i, where: `${i.where}（英文版）` })
  return { books, collections, en, history: { regions: history.regions, tours: history.tours }, traffic: { countries: traffic.countries, semantics: traffic.semantics, markingKinds: traffic.markingKinds, world: traffic.world }, issues, assets }
}
