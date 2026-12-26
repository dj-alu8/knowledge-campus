/** 跨書籍的館藏驗證：供 Vite build 與 `npm run validate` 共用。 */
import { tr } from './i18n.ts'
import { extractWikiLinks } from './markdown-book.ts'
import { levelsFor } from './families.ts'
import { findPrerequisiteCycle } from './relationships.ts'
import { isScience, type Collection, type KnowledgeBook } from './schema.ts'

export interface Issue { severity: 'error' | 'warning'; code: string; where: string; message: string }

export function validateLibrary(books: KnowledgeBook[], collections: Collection[], pluginIds?: Set<string>): Issue[] {
  const issues: Issue[] = []
  const add = (severity: Issue['severity'], code: string, where: string, message: string) => issues.push({ severity, code, where, message })

  const ids = new Set<string>()
  const slugs = new Set<string>()
  for (const b of books) {
    if (ids.has(b.id)) add('error', 'duplicate-id', b.id, tr(`Knowledge ID 重複：${b.id}`, `Duplicate knowledge ID: ${b.id}`))
    if (slugs.has(b.slug)) add('error', 'duplicate-slug', b.id, tr(`slug 重複：${b.slug}`, `Duplicate slug: ${b.slug}`))
    ids.add(b.id)
    slugs.add(b.slug)
  }
  const collectionIds = new Set<string>()
  const shelfIds = new Set<string>()
  for (const c of collections) {
    if (collectionIds.has(c.id)) add('error', 'duplicate-id', c.id, tr(`館藏 ID 重複：${c.id}`, `Duplicate collection ID: ${c.id}`))
    collectionIds.add(c.id)
    c.shelves.forEach((s) => shelfIds.add(s.id))
  }

  for (const b of books) {
    for (const c of b.collectionIds) if (!collectionIds.has(c)) add('error', 'broken-reference', b.id, tr(`館藏不存在：${c}`, `Collection does not exist: ${c}`))
    for (const s of b.categoryIds) if (!shelfIds.has(s)) add('error', 'broken-reference', b.id, tr(`書架不存在：${s}`, `Shelf does not exist: ${s}`))
    for (const r of b.relationships) {
      if (r.targetId && !ids.has(r.targetId)) add('error', 'broken-reference', b.id, tr(`關聯目標不存在：${r.targetId}（尚未收錄請改用 label）`, `Relationship target does not exist: ${r.targetId} (use a label for knowledge not in the library yet)`))
    }
    for (const c of b.chapters) {
      for (const link of extractWikiLinks(c.content)) {
        if (!ids.has(link) && !slugs.has(link)) add('error', 'broken-reference', `${b.id}#${c.id}`, tr(`內部連結不存在：[[${link}]]`, `Internal link does not exist: [[${link}]]`))
      }
      if (!c.content.trim()) add('warning', 'missing-content', `${b.id}#${c.id}`, tr('章節沒有內容', 'The chapter is empty'))
    }
    if (b.visualization) {
      const { pluginId, chapterId } = b.visualization
      if (pluginIds && !pluginIds.has(pluginId)) add('error', 'broken-reference', b.id, tr(`視覺化 plugin 不存在：${pluginId}`, `Visualization plugin does not exist: ${pluginId}`))
      if (chapterId && !b.chapters.some((c) => c.id === chapterId)) add('error', 'broken-reference', b.id, tr(`視覺化掛載章節不存在：${chapterId}`, `Chapter for the visualization does not exist: ${chapterId}`))
    }
    if (!b.coreIdea.trim()) add('warning', 'missing-content', b.id, tr('缺少核心理念', 'Missing core idea'))
    if (!b.summary.trim()) add('warning', 'missing-content', b.id, tr('缺少簡介', 'Missing summary'))
    if (!b.categoryIds.length) add('warning', 'missing-content', b.id, tr('沒有放入任何書架', 'Not on any shelf'))
    if ((b.type === 'algorithm' || isScience(b.type)) && b.status === 'published') {
      const levels = new Set(b.chapters.map((c) => c.level))
      const missing = levelsFor(b.type).filter((l) => !levels.has(l.level)).map((l) => l.name)
      if (missing.length) add('warning', 'missing-content', b.id, tr(`尚缺層次：${missing.join('、')}`, `Missing levels: ${missing.join(', ')}`))
      if (isScience(b.type)) {
        if (!b.lastReviewed) add('warning', 'missing-content', b.id, tr('缺少最後審閱日期 lastReviewed', 'Missing lastReviewed date'))
        if (!b.evidence?.length) add('warning', 'missing-content', b.id, tr('缺少證據分級 evidence', 'Missing evidence levels'))
        if (!b.references.length) add('warning', 'missing-content', b.id, tr('缺少參考資料', 'Missing references'))
        if (['nutrition', 'health-condition'].includes(b.type) && !(b.metadata.seekVetWhen as unknown[] | undefined)?.length) add('warning', 'missing-content', b.id, tr('健康類內容必須寫明何時該看獸醫 seekVetWhen', 'Health content must say when to see a vet (seekVetWhen)'))
      } else if (!b.metadata.timeComplexity || !b.metadata.spaceComplexity) add('warning', 'missing-content', b.id, tr('缺少時間或空間複雜度', 'Missing time or space complexity'))
    }
  }
  const cycle = findPrerequisiteCycle(books)
  if (cycle) add('error', 'prerequisite-cycle', cycle[0], tr(`先備知識形成循環：${cycle.join(' → ')}`, `Prerequisites form a cycle: ${cycle.join(' → ')}`))
  return issues
}
