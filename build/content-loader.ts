/** Build-time Discovery：掃描 content/，解析並驗證所有內建知識。新增檔案即可，不需註冊。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseMarkdownBook } from '../src/core/markdown-book.ts'
import { parseBook } from '../src/core/migrate.ts'
import { collectionSchema, formatIssues, type Collection, type KnowledgeBook } from '../src/core/schema.ts'
import { validateLibrary, type Issue } from '../src/core/validate.ts'

export interface LoadedContent {
  books: KnowledgeBook[]
  collections: Collection[]
  issues: Issue[]
  /** bookId → assets 目錄內的檔名 */
  assets: Record<string, string[]>
}

export function loadContent(root: string): LoadedContent {
  const issues: Issue[] = []
  const error = (code: string, where: string, message: string) => issues.push({ severity: 'error', code, where, message })

  const collections: Collection[] = []
  const collectionDir = join(root, 'content/collections')
  for (const file of readdirSync(collectionDir).filter((f) => f.endsWith('.json')).sort()) {
    try {
      const r = collectionSchema.safeParse(JSON.parse(readFileSync(join(collectionDir, file), 'utf8')))
      if (r.success) collections.push(r.data)
      else formatIssues(r.error).forEach((m) => error('schema', `collections/${file}`, m))
    } catch (e) {
      error('schema', `collections/${file}`, String(e))
    }
  }
  collections.sort((a, b) => a.order - b.order)

  const books: KnowledgeBook[] = []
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
  }

  const pluginIds = new Set(
    readdirSync(join(root, 'src/viz/plugins')).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3)),
  )
  issues.push(...validateLibrary(books, collections, pluginIds))
  return { books, collections, issues, assets }
}
