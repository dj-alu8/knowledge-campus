/**
 * 分享預覽：為每本內建書產生 book/<slug>.html，標題、說明與圖片寫在 Open Graph 標籤裡。
 * 通訊軟體與社群網站不執行程式，也看不到網址中 # 後面的內容，因此必須是真正的檔案。
 *   history 模式：檔案就是完整的 index.html，直接開啟那本書。
 *   hash 模式：檔案只有預覽資訊，開啟後轉到 /#/book/<slug>。
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HtmlTagDescriptor, Plugin } from 'vite'
import { plainText } from '../src/core/markdown-book.ts'
import type { KnowledgeBook } from '../src/core/schema.ts'
import type { Site } from './site.ts'
import type { knowledgeContent } from './vite-plugin-content.ts'

const NAME = 'Knowledge Campus 知識校園'
const DESCRIPTION = '一座隨知識累積而成長的虛擬校園：演算法、世界歷史、交通、景觀與貓咪，都是可以打開來讀的書。'
const DEFAULT_IMAGE = { src: 'icons/share.png', width: 1200, height: 630, alt: NAME }
const MAX = 160

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const shorten = (s: string) => { const c = [...s.replace(/\s+/g, ' ').replace(/ ?([，。：；、！？」』）]) ?/g, '$1').trim()]; return c.length > MAX ? `${c.slice(0, MAX - 1).join('')}…` : c.join('') }

type Book = Pick<KnowledgeBook, 'title' | 'summary' | 'slug' | 'metadata'>
interface Card { title: string; description: string; path: string; type: 'website' | 'article'; image: typeof DEFAULT_IMAGE }
const siteCard: Card = { title: NAME, description: DESCRIPTION, path: '', type: 'website', image: DEFAULT_IMAGE }
function cardOf(book: Book): Card {
  const photo = book.metadata?.photo as { src?: string; width?: number; height?: number } | undefined
  return {
    title: book.title, description: shorten(plainText(book.summary)) || DESCRIPTION, path: `book/${book.slug}`, type: 'article',
    image: photo?.src && photo.width && photo.height ? { src: photo.src, width: photo.width, height: photo.height, alt: book.title } : DEFAULT_IMAGE,
  }
}

/** 圖片與網址必須是完整網址；沒有設定 CAMPUS_SITE_URL 時省略，標題與說明仍然有效 */
function tagsOf(c: Card, url: string | null): [attr: 'name' | 'property', key: string, value: string][] {
  return [
    ['name', 'description', c.description],
    ['property', 'og:site_name', NAME],
    ['property', 'og:locale', 'zh_TW'],
    ['property', 'og:type', c.type],
    ['property', 'og:title', c.title],
    ['property', 'og:description', c.description],
    ...(url ? [
      ['property', 'og:url', url + c.path],
      ['property', 'og:image', url + c.image.src],
      ['property', 'og:image:width', String(c.image.width)],
      ['property', 'og:image:height', String(c.image.height)],
      ['property', 'og:image:alt', c.image.alt],
    ] satisfies [string, string, string][] as ['property', string, string][] : []),
    ['name', 'twitter:card', url ? 'summary_large_image' : 'summary'],
  ]
}
const render = (c: Card, url: string | null) => tagsOf(c, url).map(([a, k, v]) => `<meta ${a}="${k}" content="${escapeHtml(v)}" />`)

/** index 是建置完成的 index.html */
export function bookPage(book: Book, index: string, site: Site): string {
  const c = cardOf(book)
  const title = `<title>${escapeHtml(`${book.title} — ${NAME}`)}</title>`
  const head = [...render(c, site.url), ...(site.url ? [`<link rel="canonical" href="${escapeHtml(site.url + c.path)}" />`] : [])]
  if (site.history) {
    return index
      .replace(/^[ \t]*<(meta (name="(description|twitter:[^"]*)"|property="og:[^"]*")|link rel="canonical")[^>]*>\r?\n?/gm, '')
      .replace(/<title>[^<]*<\/title>/, () => [title, ...head].join('\n    '))
  }
  // slug 只含小寫英數與連字號（schema 保證），可以直接放進程式與網址
  const to = `../#/book/${book.slug}`
  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${[title, ...head].join('\n    ')}
    <link rel="icon" type="image/svg+xml" href="../favicon.svg" />
    <script>location.replace('${to}' + location.search)</script>
    <noscript><meta http-equiv="refresh" content="0; url=${to}" /></noscript>
  </head>
  <body><p><a href="${to}">${escapeHtml(book.title)}</a></p></body>
</html>
`
}

export function sharePages(site: Site, content: ReturnType<typeof knowledgeContent>): Plugin {
  return {
    name: 'knowledge-campus-share',
    apply: 'build',
    transformIndexHtml: () => tagsOf(siteCard, site.url).filter(([, k]) => k !== 'description').map(([a, k, v]): HtmlTagDescriptor => ({ tag: 'meta', attrs: { [a]: k, content: v }, injectTo: 'head' })),
    // 直接寫檔：一千多頁不必列在建置報告，也不屬於離線清單
    writeBundle(options, bundle) {
      const index = bundle['index.html']
      if (index?.type !== 'asset' || !options.dir) return
      const dir = join(options.dir, 'book')
      mkdirSync(dir, { recursive: true })
      for (const b of content.api.content().books) writeFileSync(join(dir, `${b.slug}.html`), bookPage(b, String(index.source), site))
    },
  }
}
