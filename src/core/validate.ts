/** 跨書籍的館藏驗證：供 Vite build 與 `npm run validate` 共用。 */
import { extractWikiLinks } from './markdown-book.ts'
import { LEVELS } from './labels.ts'
import { findPrerequisiteCycle } from './relationships.ts'
import type { Collection, KnowledgeBook } from './schema.ts'

export interface Issue { severity: 'error' | 'warning'; code: string; where: string; message: string }

export function validateLibrary(books: KnowledgeBook[], collections: Collection[], pluginIds?: Set<string>): Issue[] {
  const issues: Issue[] = []
  const add = (severity: Issue['severity'], code: string, where: string, message: string) => issues.push({ severity, code, where, message })

  const ids = new Set<string>()
  const slugs = new Set<string>()
  for (const b of books) {
    if (ids.has(b.id)) add('error', 'duplicate-id', b.id, `Knowledge ID 重複：${b.id}`)
    if (slugs.has(b.slug)) add('error', 'duplicate-slug', b.id, `slug 重複：${b.slug}`)
    ids.add(b.id)
    slugs.add(b.slug)
  }
  const collectionIds = new Set<string>()
  const shelfIds = new Set<string>()
  for (const c of collections) {
    if (collectionIds.has(c.id)) add('error', 'duplicate-id', c.id, `館藏 ID 重複：${c.id}`)
    collectionIds.add(c.id)
    c.shelves.forEach((s) => shelfIds.add(s.id))
  }

  for (const b of books) {
    for (const c of b.collectionIds) if (!collectionIds.has(c)) add('error', 'broken-reference', b.id, `館藏不存在：${c}`)
    for (const s of b.categoryIds) if (!shelfIds.has(s)) add('error', 'broken-reference', b.id, `書架不存在：${s}`)
    for (const r of b.relationships) {
      if (r.targetId && !ids.has(r.targetId)) add('error', 'broken-reference', b.id, `關聯目標不存在：${r.targetId}（尚未收錄請改用 label）`)
    }
    for (const c of b.chapters) {
      for (const link of extractWikiLinks(c.content)) {
        if (!ids.has(link) && !slugs.has(link)) add('error', 'broken-reference', `${b.id}#${c.id}`, `內部連結不存在：[[${link}]]`)
      }
      if (!c.content.trim()) add('warning', 'missing-content', `${b.id}#${c.id}`, '章節沒有內容')
    }
    if (b.visualization) {
      const { pluginId, chapterId } = b.visualization
      if (pluginIds && !pluginIds.has(pluginId)) add('error', 'broken-reference', b.id, `視覺化 plugin 不存在：${pluginId}`)
      if (chapterId && !b.chapters.some((c) => c.id === chapterId)) add('error', 'broken-reference', b.id, `視覺化掛載章節不存在：${chapterId}`)
    }
    if (!b.coreIdea.trim()) add('warning', 'missing-content', b.id, '缺少核心理念')
    if (!b.summary.trim()) add('warning', 'missing-content', b.id, '缺少簡介')
    if (!b.categoryIds.length) add('warning', 'missing-content', b.id, '沒有放入任何書架')
    if (b.type === 'algorithm' && b.status === 'published') {
      const levels = new Set(b.chapters.map((c) => c.level))
      const missing = LEVELS.filter((l) => !levels.has(l.level)).map((l) => l.name)
      if (missing.length) add('warning', 'missing-content', b.id, `尚缺層次：${missing.join('、')}`)
      if (!b.metadata.timeComplexity || !b.metadata.spaceComplexity) add('warning', 'missing-content', b.id, '缺少時間或空間複雜度')
    }
  }
  const cycle = findPrerequisiteCycle(books)
  if (cycle) add('error', 'prerequisite-cycle', cycle[0], `先備知識形成循環：${cycle.join(' → ')}`)
  return issues
}
