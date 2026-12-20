import { books, collections, loaders } from 'virtual:kc/index'
import type { BookSummary, Collection, KnowledgeBook } from '@/core/schema'

/** 內建（唯讀）知識來源 */
export interface BuiltinSource {
  summaries: BookSummary[]
  collections: Collection[]
  load(id: string): Promise<KnowledgeBook | null>
  fulltext(): Promise<Record<string, string>>
}

export function staticSource(): BuiltinSource {
  return {
    summaries: books,
    collections,
    load: async (id) => (Object.hasOwn(loaders, id) ? structuredClone((await loaders[id]()).default) : null),
    fulltext: async () => (await import('virtual:kc/fulltext')).default,
  }
}
