/**
 * 一書一檔的 Markdown 格式：YAML Front Matter + 章節。
 * 章節以 `# 標題 {#chapter-id level=3}` 切分；完全沒有標記時退回一般 H1 切分，方便匯入現成筆記。
 */
import { tr } from './i18n.ts'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'
import { slugify, uniqueId } from './ids.ts'
import type { Chapter, KnowledgeBook } from './schema.ts'

const MARKED = /^# (.+?)\s*\{#([a-z0-9][a-z0-9-]*)(?:\s+level=([1-6]))?\}\s*$/
const PLAIN = /^# (.+?)\s*$/

/** 逐行走訪並標示是否位於 code fence 內（Python 註解的 # 不可誤判為標題） */
export function* linesOutsideFences(text: string): Generator<{ line: string; code: boolean }> {
  let fence: string | null = null
  for (const line of text.split('\n')) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      yield { line, code: true }
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim()) fence = null
    } else {
      if (m) fence = m[1]
      yield { line, code: !!m }
    }
  }
}

export function parseChapters(body: string): Chapter[] {
  const lines = [...linesOutsideFences(body.replace(/\r\n?/g, '\n'))]
  const pattern = lines.some((l) => !l.code && MARKED.test(l.line)) ? MARKED : PLAIN
  const sections: { id: string; title: string; level?: number; lines: string[] }[] = []
  const preamble: string[] = []
  for (const { line, code } of lines) {
    const m = code ? null : pattern.exec(line)
    if (m) {
      const id = m[2] ?? uniqueId(slugify(m[1]) || 'chapter', sections.map((c) => c.id))
      sections.push({ id, title: m[1], ...(m[3] ? { level: Number(m[3]) } : {}), lines: [] })
    } else (sections.at(-1)?.lines ?? preamble).push(line)
  }
  const chapters: Chapter[] = sections.map(({ lines: l, ...rest }) => ({ ...rest, content: l.join('\n').trim() }))
  const intro = preamble.join('\n').trim()
  if (intro) chapters.unshift({ id: uniqueId('intro', chapters.map((c) => c.id)), title: tr('內容', 'Content'), content: intro })
  return chapters
}

export function parseMarkdownBook(source: string): Record<string, unknown> {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const m = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)
  if (!m) throw new Error(tr('找不到 Front Matter（檔案需以 --- 開頭）', 'No front matter found (the file must start with ---)'))
  const meta = parseYaml(m[1], { maxAliasCount: 50 }) as unknown
  if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) throw new Error(tr('Front Matter 必須是 YAML 物件', 'Front matter must be a YAML object'))
  return { ...(meta as Record<string, unknown>), chapters: parseChapters(text.slice(m[0].length)) }
}

export function serializeMarkdownBook(book: KnowledgeBook): string {
  const { chapters, ...meta } = book
  const body = chapters
    .map((c) => `# ${c.title.replace(/\n/g, ' ')} {#${c.id}${c.level ? ` level=${c.level}` : ''}}\n\n${c.content.trim()}\n`)
    .join('\n')
  return `---\n${stringifyYaml(meta, { lineWidth: 0 })}---\n\n${body}`
}

/** 全文搜尋用的純文字 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/^\[[^\]]+\]:\s*data:\S+$/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_#>|~$\\]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export const WIKI_LINK = /\[\[([a-z0-9][a-z0-9-]*)(?:\\?\|([^\]]+))?\]\]/g

/** 表格以 | 分欄，會把 [[id|文字]] 切成兩格。渲染前替表格列中的連結加上跳脫字元，作者不必自己處理 */
export function escapeTableLinks(markdown: string): string {
  if (!/^\s*\|.*\[\[/m.test(markdown)) return markdown
  return [...linesOutsideFences(markdown)]
    .map(({ line, code }) => (code || !/^\s*\|/.test(line) ? line : line.replace(WIKI_LINK, (all, id: string, label?: string) => (label ? `[[${id}\\|${label}]]` : all))))
    .join('\n')
}

export function extractWikiLinks(markdown: string): string[] {
  const out = new Set<string>()
  for (const { line, code } of linesOutsideFences(markdown)) {
    if (code) continue
    for (const m of line.replace(/`[^`]*`/g, '').matchAll(WIKI_LINK)) out.add(m[1])
  }
  return [...out]
}
