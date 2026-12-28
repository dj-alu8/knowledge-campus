import { tr } from '@/core/i18n'
import 'katex/dist/katex.min.css'
import type { Element } from 'hast'
import { lazy, memo, Suspense, useMemo, type ReactNode } from 'react'
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown'
import { Link } from 'react-router'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { escapeTableLinks } from '@/core/markdown-book'
import { resolveAsset } from '@/data/assets'
import { useStore } from '@/data/store'
import { CatFigures } from './CatFigures'
import { CodeBlock } from './CodeBlock'
import { LineChart } from './LineChart'
import { ArrayDiagram, Mermaid } from './diagrams'
import { remarkCodeTabs, remarkWikiLinks } from './remark'

const MapFigures = lazy(() => import('./MapFigures'))

/** 不啟用 raw HTML；sanitize 在 KaTeX 之前執行，只信任 KaTeX 自己產生的標記 */
const schema = {
  ...defaultSchema,
  protocols: { ...defaultSchema.protocols, src: ['http', 'https', 'data'] },
  attributes: { ...defaultSchema.attributes, code: [['className', /^language-[\w+-]+$/, 'math-inline', 'math-display']] },
} as typeof defaultSchema

/** 圖片允許點陣 data URL（Studio 插入的圖片），其餘交給預設規則 */
const urlTransform = (url: string, key: string) => (key === 'src' && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) ? url : defaultUrlTransform(url))

function KnowledgeLink({ slug, children }: { slug: string; children?: ReactNode }) {
  const { books } = useStore()
  const book = books.find((b) => b.slug === slug || b.id === slug)
  const hasLabel = Array.isArray(children) ? children.length > 0 : !!children
  if (!book) return <span className="rounded border border-dashed border-line px-1 text-ink-2" title={tr('這個知識尚未收錄', 'This topic is not in the library yet')}>{hasLabel ? children : slug}</span>
  return <Link to={`/book/${book.slug}`} title={book.coreIdea}>{hasLabel ? children : book.title}</Link>
}

const textOf = (node: Element): string => node.children.map((c) => (c.type === 'text' ? c.value : c.type === 'element' ? textOf(c) : '')).join('')

const components = (bookId?: string): Components => ({
  h1: ({ children }) => <h2>{children}</h2>,
  a: ({ href = '', children }) => {
    if (href.startsWith('#kc:')) return <KnowledgeLink slug={href.slice(4)}>{children}</KnowledgeLink>
    return /^https?:/.test(href) ? <a href={href} target="_blank" rel="noreferrer noopener">{children}</a> : <a href={href}>{children}</a>
  },
  img: ({ src, alt }) => <img src={resolveAsset(typeof src === 'string' ? src : undefined, bookId)} alt={alt ?? ''} loading="lazy" />,
  table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
  pre: ({ node }) => {
    const code = node?.children[0]
    if (code?.type !== 'element') return null
    const cls = (code.properties.className as string[] | undefined)?.find((c) => c.startsWith('language-'))
    const lang = cls?.slice(9) ?? ''
    const text = textOf(code).replace(/\n$/, '')
    if (lang === 'mermaid') return <Mermaid code={text} />
    if (lang === 'diagram-array') return <ArrayDiagram code={text} />
    if (lang === 'cat-figure') return <CatFigures code={text} />
    if (lang === 'line-chart') return <LineChart code={text} />
    if (lang === 'map-figure') return <Suspense fallback={<div className="panel h-60" />}><MapFigures code={text} /></Suspense>
    if (lang === 'code-tabs') {
      try {
        return <CodeBlock items={JSON.parse(text) as { lang: string; code: string }[]} />
      } catch { /* 使用者自己寫了 code-tabs，當作一般文字 */ }
    }
    return <CodeBlock items={[{ lang, code: text }]} />
  },
})

export const Markdown = memo(function Markdown({ children, bookId }: { children: string; bookId?: string }) {
  const map = useMemo(() => components(bookId), [bookId])
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkWikiLinks, remarkCodeTabs]}
        rehypePlugins={[[rehypeSanitize, schema], [rehypeKatex, { throwOnError: false, errorColor: 'var(--coral-ink)' }]]}
        urlTransform={urlTransform}
        components={map}
      >
        {escapeTableLinks(children)}
      </ReactMarkdown>
    </div>
  )
})
