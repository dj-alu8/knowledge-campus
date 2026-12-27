import { canonical } from '@/core/canonical'
import { tr } from '@/core/i18n'
import { createUserId, uniqueId } from '@/core/ids'
import type { KnowledgeBook } from '@/core/schema'

/** 忽略修改時間，只比較內容 */
export const sameContent = (a: KnowledgeBook, b: KnowledgeBook) => canonical({ ...a, updatedAt: '' }) === canonical({ ...b, updatedAt: '' })

/** 沒有被採用的版本另存成未發布的自建書，只會出現在工作室 */
export function conflictCopy(book: KnowledgeBook, takenSlugs: Iterable<string>): KnowledgeBook {
  const suffix = tr('（衝突副本）', ' (conflict copy)')
  return {
    ...book, id: createUserId(book.englishTitle || book.title), slug: uniqueId(`${book.slug.slice(0, 80)}-conflict`, takenSlugs),
    title: `${book.title.slice(0, 180)}${suffix}`, status: 'draft',
  }
}
