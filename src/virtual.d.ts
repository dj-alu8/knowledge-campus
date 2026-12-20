declare module 'virtual:kc/assets' {
  export const assets: { bookId: string; path: string; url: string }[]
}
declare module 'virtual:kc/*/index' {
  import type { BookSummary, Collection, KnowledgeBook } from '@/core/schema'
  export const collections: Collection[]
  export const books: BookSummary[]
  export const loaders: Record<string, () => Promise<{ default: KnowledgeBook }>>
}
declare module 'virtual:kc/*/fulltext' {
  const fulltext: Record<string, string>
  export default fulltext
}
