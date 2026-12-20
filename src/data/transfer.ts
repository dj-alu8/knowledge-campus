/** 匯入檔案的解析與下載工具。只在 Content Studio 使用，會被切成獨立 chunk。 */
import { tr } from '@/core/i18n'
import { strToU8, zipSync } from 'fflate'
import { z } from 'zod'
import { slugify } from '@/core/ids'
import { parseMarkdownBook, serializeMarkdownBook } from '@/core/markdown-book'
import { parseBook } from '@/core/migrate'
import { collectionSchema, formatIssues, type Collection, type KnowledgeBook } from '@/core/schema'
import { parseBackup } from './backup'
import type { Backup } from './repository'

const MAX_FILE_BYTES = 50 * 1024 * 1024

export interface Candidate { source: string; book?: KnowledgeBook; errors: string[] }
export interface ParsedImport { candidates: Candidate[]; collections: Collection[]; backup?: Backup }

function candidate(source: string, raw: unknown): Candidate {
  const r = parseBook(raw)
  return r.ok ? { source, book: r.book, errors: [] } : { source, errors: r.errors }
}

/** 匯入的 Markdown 允許省略 id / type，其餘交給 schema 驗證 */
function withDefaults(raw: Record<string, unknown>, name: string): Record<string, unknown> {
  const base = slugify(String(raw.englishTitle ?? '')) || slugify(name.replace(/\.[^.]+$/, '')) || 'imported'
  return { type: 'technical-note', ...raw, id: raw.id ?? `u-${base}` }
}

export function parseImportText(name: string, text: string): ParsedImport {
  const out: ParsedImport = { candidates: [], collections: [] }
  try {
    if (/\.(md|markdown)$/i.test(name) || /^\uFEFF?---\r?\n/.test(text)) {
      out.candidates.push(candidate(name, withDefaults(parseMarkdownBook(text), name)))
      return out
    }
    const json = JSON.parse(text.replace(/^\uFEFF/, '')) as unknown
    const object = (typeof json === 'object' && json !== null ? json : {}) as Record<string, unknown>
    if (object.format === 'knowledge-campus-backup') {
      out.backup = parseBackup(json)
      return out
    }
    const books = Array.isArray(json) ? json : Array.isArray(object.books) ? object.books : [json]
    if (Array.isArray(object.collections)) {
      const r = z.array(collectionSchema).safeParse(object.collections)
      if (r.success) out.collections = r.data
      else out.candidates.push({ source: tr(`${name}（館藏）`, `${name} (collection)`), errors: formatIssues(r.error) })
    }
    books.forEach((b, i) => out.candidates.push(candidate(books.length > 1 ? `${name} #${i + 1}` : name, b)))
  } catch (e) {
    out.candidates.push({ source: name, errors: [e instanceof Error ? e.message : String(e)] })
  }
  return out
}

export async function parseImportFiles(files: File[]): Promise<ParsedImport> {
  const out: ParsedImport = { candidates: [], collections: [] }
  for (const f of files) {
    if (f.size > MAX_FILE_BYTES) {
      out.candidates.push({ source: f.name, errors: [tr('檔案超過 50 MB 上限', 'The file exceeds the 50 MB limit')] })
      continue
    }
    const r = parseImportText(f.name, await f.text())
    out.candidates.push(...r.candidates)
    out.collections.push(...r.collections)
    out.backup ??= r.backup
  }
  return out
}

function download(name: string, data: string | Uint8Array, type: string) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const downloadJson = (name: string, value: unknown) => download(name, JSON.stringify(value, null, 2), 'application/json')
export const downloadMarkdown = (book: KnowledgeBook) => download(`${book.slug}.md`, serializeMarkdownBook(book), 'text/markdown')

/** 目錄結構與 content/books 相同，解壓後可直接放進專案成為內建館藏 */
export function downloadMarkdownZip(books: KnowledgeBook[]) {
  const files = Object.fromEntries(books.map((b) => [`books/${b.id}/book.md`, strToU8(serializeMarkdownBook(b))]))
  download('knowledge-campus-markdown.zip', zipSync(files), 'application/zip')
}
