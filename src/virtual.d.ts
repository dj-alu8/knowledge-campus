/** 建置時決定的路由模式，見 build/site.ts */
declare const __HISTORY_ROUTER__: boolean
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
declare module 'virtual:kc/history' {
  import type { Region, Tour } from '@/core/history'
  export const regions: Region[]
  export const tours: Tour[]
}
declare module 'virtual:kc/traffic' {
  import type { CountryInfo, SignCategory, WorldEntry } from '@/core/traffic'
  export const countries: (CountryInfo & { englishName: string })[]
  export const semantics: Record<string, [SignCategory, string, string, string, string, string[]]>
  export const markingKinds: Record<string, [string, string]>
  export const world: Record<string, WorldEntry>
}
