import { resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { structuredFamily } from '../src/core/families.ts'
import { plainText } from '../src/core/markdown-book.ts'
import { toSummary, type KnowledgeBook } from '../src/core/schema.ts'
import { loadContent, type LoadedContent } from './content-loader.ts'

const PREFIX = '\0virtual:kc/'
const packed = (b: KnowledgeBook) => !!structuredFamily(b.type)

/**
 * virtual:kc/assets            書籍圖片的網址
 * virtual:kc/<zh|en>/index     書目摘要 + 每本書的 lazy loader
 * virtual:kc/<zh|en>/book/<id> 單一書籍全文（各自成為一個 chunk）
 * virtual:kc/<zh|en>/pack/<type> 同一種歷史、交通或景觀資料的全文；條目短而多，合成一個 chunk
 * virtual:kc/history           歷史地圖的地區與播放設定
 * virtual:kc/traffic           交通圖鑑的國家、標誌語意與全球資料
 * virtual:kc/<zh|en>/fulltext  全文搜尋索引，第一次搜尋時才載入
 */
export function knowledgeContent(): Plugin & { api: { content(): LoadedContent } } {
  let root = process.cwd()
  let content: LoadedContent | null = null

  const load = () => (content = loadContent(root))
  const errorsOf = (c: LoadedContent) =>
    c.issues.filter((i) => i.severity === 'error').map((i) => `  [${i.code}] ${i.where}: ${i.message}`)

  return {
    name: 'knowledge-content',
    /** 供其他建置外掛使用同一份內容 */
    api: { content: () => content ?? load() },
    configResolved(config) {
      root = config.root
    },
    buildStart() {
      const errors = errorsOf(load())
      if (errors.length) this.error(`知識內容驗證失敗：\n${errors.join('\n')}`)
    },
    resolveId(id) {
      return id.startsWith('virtual:kc/') ? `\0${id}` : undefined
    },
    load(id) {
      if (!id.startsWith(PREFIX)) return
      const loaded = content ?? load()
      const [lang, ...rest] = id.slice(PREFIX.length).split('/')
      const key = rest.join('/')
      const { books, collections } = lang === 'en' ? loaded.en : loaded
      const { assets } = loaded
      if (lang === 'assets') {
        const files = books.flatMap((b) => (assets[b.id] ?? []).map((f) => ({ id: b.id, f })))
        return `${files.map(({ id, f }, i) => `import a${i} from '/content/books/${id}/assets/${f}?url'`).join('\n')}
export const assets = [${files.map(({ id, f }, i) => `{ bookId: ${JSON.stringify(id)}, path: ${JSON.stringify(`./assets/${f}`)}, url: a${i} }`).join(', ')}]`
      }
      if (lang === 'history') return `export const regions = ${JSON.stringify(loaded.history.regions)}
export const tours = ${JSON.stringify(loaded.history.tours)}`
      if (lang === 'traffic') return Object.entries(loaded.traffic).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)}`).join('\n')
      if (key === 'index') {
        const types = [...new Set(books.filter(packed).map((b) => b.type))]
        const loaders = books.filter((b) => !packed(b)).map((b) => `${JSON.stringify(b.id)}: () => import('virtual:kc/${lang}/book/${b.id}')`)
        // 合併的條目很多，共用同一段載入程式，不逐本產生 import
        return `export const collections = ${JSON.stringify(collections)}
export const books = ${JSON.stringify(books.map((b) => toSummary(b)))}
const packs = { ${types.map((t) => `${JSON.stringify(t)}: () => import('virtual:kc/${lang}/pack/${t}')`).join(',\n')} }
export const loaders = { ${loaders.join(',\n')} }
for (const b of books) if (packs[b.type]) loaders[b.id] = () => packs[b.type]().then((m) => ({ default: m.default[b.id] }))`
      }
      if (key === 'fulltext') {
        const entries = books.map((b, i) => {
          const text = plainText(b.chapters.map((c) => `${c.title}\n${c.content}`).join('\n'))
          // 英文介面仍可用中文書名與標籤找到書
          const zh = loaded.books[i]
          return [b.id, lang === 'en' && loaded.en.translated.includes(b.id) ? `${text} ${zh.title} ${zh.tags.join(' ')}` : text]
        })
        return `export default ${JSON.stringify(Object.fromEntries(entries))}`
      }
      if (key.startsWith('pack/')) return `export default ${JSON.stringify(Object.fromEntries(books.filter((b) => key === `pack/${b.type}`).map((b) => [b.id, b])))}`
      const book = books.find((b) => `book/${b.id}` === key)
      if (!book) return
      return `export default ${JSON.stringify(book)}`
    },
    configureServer(server) {
      const dir = resolve(root, 'content') + sep
      server.watcher.add(dir)
      const onChange = (file: string) => {
        if (!resolve(file).startsWith(dir)) return
        const errors = errorsOf(load())
        if (errors.length) server.config.logger.error(`知識內容驗證失敗：\n${errors.join('\n')}`)
        for (const env of Object.values(server.environments)) {
          for (const mod of env.moduleGraph.idToModuleMap.values()) {
            if (mod.id?.startsWith(PREFIX)) env.moduleGraph.invalidateModule(mod)
          }
        }
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', onChange).on('change', onChange).on('unlink', onChange)
    },
  }
}
