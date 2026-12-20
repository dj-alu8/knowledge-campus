import { language } from '@/core/i18n'
import type { BookSummary, Collection, KnowledgeBook } from '@/core/schema'

/** 內建（唯讀）知識來源 */
export interface BuiltinSource {
  summaries: BookSummary[]
  collections: Collection[]
  load(id: string): Promise<KnowledgeBook | null>
  fulltext(): Promise<Record<string, string>>
}

/** 只載入目前語言的書目 */
export async function staticSource(): Promise<BuiltinSource> {
  const en = language === 'en'
  const { books, collections, loaders } = await (en ? import('virtual:kc/en/index') : import('virtual:kc/zh/index'))
  return {
    summaries: books,
    collections,
    load: async (id) => (Object.hasOwn(loaders, id) ? structuredClone((await loaders[id]()).default) : null),
    fulltext: async () => (await (en ? import('virtual:kc/en/fulltext') : import('virtual:kc/zh/fulltext'))).default,
  }
}
