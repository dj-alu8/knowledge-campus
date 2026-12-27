/** 把自建或修改過的書轉成專案的 content/ 目錄結構，解壓到專案根目錄就能 commit。 */
import { tr } from '@/core/i18n'
import { structuredFamily } from '@/core/families'
import { extractWikiLinks, linesOutsideFences, parseMarkdownBook, serializeMarkdownBook } from '@/core/markdown-book'
import { parseBook } from '@/core/migrate'
import type { BookOrigin, Collection, KnowledgeBook, KnowledgeType } from '@/core/schema'

export type RepoFiles = Record<string, string | Uint8Array>

/** 這些內建書由 content/ 下的 YAML 產生；直接放進 content/books 會變成重複的 ID */
export const isGenerated = (b: { origin: BookOrigin; type: KnowledgeType }) => b.origin === 'override' && !!structuredFamily(b.type)

const DATA_IMAGE = /data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)/g
const EXT: Record<string, string> = { png: 'png', jpeg: 'jpg', webp: 'webp', gif: 'gif' }

/** 內嵌圖片拆成 assets/ 下的檔案；同一張圖只存一份，程式碼區塊裡的文字不動 */
function extractImages(book: KnowledgeBook): { book: KnowledgeBook; assets: Record<string, Uint8Array> } {
  const assets: Record<string, Uint8Array> = {}
  const names = new Map<string, string>()
  const used = new Set([...JSON.stringify(book).matchAll(/assets\/([\w.-]+)/g)].map((m) => m[1]))
  const take = (text: string, base: string) => text.replace(DATA_IMAGE, (url, type: string, data: string) => {
    let name = names.get(url)
    if (!name) {
      for (let n = 1; !name || used.has(name); n++) name = `${base}${n > 1 || base === 'image' ? `-${n}` : ''}.${EXT[type]}`
      used.add(name)
      names.set(url, name)
      assets[name] = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    }
    return `./assets/${name}`
  })
  const cover = book.cover.image ? { ...book.cover, image: take(book.cover.image, 'cover') } : book.cover
  const chapters = book.chapters.map((c) => ({
    ...c, content: c.content.includes('data:image/') ? [...linesOutsideFences(c.content)].map((l) => (l.code ? l.line : take(l.line, 'image'))).join('\n') : c.content,
  }))
  return { book: { ...book, cover, chapters }, assets }
}

/** 寫出的檔案必須能讀回相同內容，否則放進專案後才會發現問題 */
function checked(book: KnowledgeBook): string {
  const text = serializeMarkdownBook(book)
  const r = parseBook(parseMarkdownBook(text))
  if (!r.ok) throw new Error(tr(`《${book.title}》無法匯出：${r.errors[0]}`, `“${book.title}” could not be exported: ${r.errors[0]}`))
  const shape = (b: KnowledgeBook) => JSON.stringify(b.chapters.map((c) => [c.id, c.level, c.title.trim(), c.content.trim()]))
  if (r.book.id !== book.id || shape(r.book) !== shape(book)) throw new Error(tr(`《${book.title}》無法匯出：章節內容轉成 Markdown 後不一致，請檢查是否有像「# 標題 {#id}」的一級標題`, `“${book.title}” could not be exported: its chapters change when written as Markdown. Check for headings that look like “# Title {#id}”`))
  return text
}

/** collections 只傳入使用者自建或改過的館藏；只有被匯出的書用到時才會寫出 */
export function buildRepoFiles(books: KnowledgeBook[], collections: Collection[]): RepoFiles {
  const files: RepoFiles = {}
  for (const raw of books) {
    const { book, assets } = extractImages(raw)
    files[`content/books/${book.id}/book.md`] = checked(book)
    for (const [name, data] of Object.entries(assets)) files[`content/books/${book.id}/assets/${name}`] = data
  }
  const used = new Set(books.flatMap((b) => b.collectionIds))
  for (const c of collections) if (used.has(c.id)) files[`content/collections/${c.id}.json`] = `${JSON.stringify(c, null, 2)}\n`
  return files
}

/** 匯出的書連到哪些「沒有一起匯出的自建書」；放進專案後這些連結會失效 */
export function missingTargets(books: KnowledgeBook[], custom: { id: string; slug: string; title: string }[]): string[] {
  const included = new Set(books.map((b) => b.id))
  const refs = new Set(books.flatMap((b) => [...b.relationships.flatMap((r) => r.targetId ?? []), ...b.chapters.flatMap((c) => extractWikiLinks(c.content))]))
  return custom.filter((c) => !included.has(c.id) && (refs.has(c.id) || refs.has(c.slug))).map((c) => c.title)
}
