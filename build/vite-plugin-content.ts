import { resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { plainText } from '../src/core/markdown-book.ts'
import { toSummary } from '../src/core/schema.ts'
import { loadContent, type LoadedContent } from './content-loader.ts'

const PREFIX = '\0virtual:kc/'

/**
 * virtual:kc/index      書目摘要 + 每本書的 lazy loader
 * virtual:kc/book/<id>  單一書籍全文（各自成為一個 chunk）
 * virtual:kc/fulltext   全文搜尋索引，第一次搜尋時才載入
 */
export function knowledgeContent(): Plugin {
  let root = process.cwd()
  let content: LoadedContent | null = null

  const load = () => (content = loadContent(root))
  const errorsOf = (c: LoadedContent) =>
    c.issues.filter((i) => i.severity === 'error').map((i) => `  [${i.code}] ${i.where}: ${i.message}`)

  return {
    name: 'knowledge-content',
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
      const { books, collections, assets } = content ?? load()
      const key = id.slice(PREFIX.length)
      if (key === 'index') {
        const loaders = books.map((b) => `${JSON.stringify(b.id)}: () => import('virtual:kc/book/${b.id}')`)
        const files = books.flatMap((b) => (assets[b.id] ?? []).map((f) => ({ id: b.id, f })))
        return `${files.map(({ id, f }, i) => `import a${i} from '/content/books/${id}/assets/${f}?url'`).join('\n')}
export const assets = [${files.map(({ id, f }, i) => `{ bookId: ${JSON.stringify(id)}, path: ${JSON.stringify(`./assets/${f}`)}, url: a${i} }`).join(', ')}]
export const collections = ${JSON.stringify(collections)}
export const books = ${JSON.stringify(books.map((b) => toSummary(b)))}
export const loaders = { ${loaders.join(',\n')} }`
      }
      if (key === 'fulltext') {
        const entries = books.map((b) => [b.id, plainText(b.chapters.map((c) => `${c.title}\n${c.content}`).join('\n'))])
        return `export default ${JSON.stringify(Object.fromEntries(entries))}`
      }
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
