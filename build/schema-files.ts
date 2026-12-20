import { z } from 'zod'
import { serializeMarkdownBook } from '../src/core/markdown-book.ts'
import { bookStructureSchema, KNOWLEDGE_TYPES, METADATA_SCHEMAS, SCHEMA_VERSION, type KnowledgeBook } from '../src/core/schema.ts'
import { chaptersFor } from '../src/core/templates.ts'

const template: KnowledgeBook = {
  id: 'my-algorithm', slug: 'my-algorithm', title: '演算法中文名稱', englishTitle: 'Algorithm Name', type: 'algorithm',
  collectionIds: ['algorithm'], categoryIds: ['algorithm/fundamentals'], tags: ['標籤'], difficulty: 'beginner',
  summary: '兩三句話的簡介。', coreIdea: '一句話核心理念。', cover: { motif: 'concept' },
  metadata: {
    timeComplexity: { best: 'O(1)', average: 'O(n)', worst: 'O(n)' }, spaceComplexity: 'O(1)',
    complexityAssumptions: '複雜度成立的前提', input: '輸入說明', output: '輸出說明', constraints: ['限制條件'],
    designParadigm: ['設計典範'], implementations: ['cpp', 'python', 'javascript'], applications: ['應用場景'],
  },
  relationships: [
    { type: 'prerequisite', targetId: 'big-o-notation', note: '已收錄的知識使用 targetId' },
    { type: 'related', label: '尚未收錄的知識', note: '尚未收錄時使用 label 佔位' },
  ],
  references: [{ title: '參考資料標題', authors: '作者', year: 2000, source: '出處', verified: false }],
  status: 'draft', createdAt: '2026-01-01', updatedAt: '2026-01-01', schemaVersion: SCHEMA_VERSION,
  chapters: chaptersFor('algorithm'),
}

export function buildSchemaFiles(): Record<string, string> {
  const schema = z.toJSONSchema(bookStructureSchema, { io: 'input' }) as Record<string, unknown>
  schema.title = 'Knowledge Campus Book'
  schema.allOf = KNOWLEDGE_TYPES.map((type) => {
    const metadata: Record<string, unknown> = { ...z.toJSONSchema(METADATA_SCHEMAS[type], { io: 'input' }) }
    delete metadata.$schema
    return { if: { properties: { type: { const: type } } }, then: { properties: { metadata } } }
  })
  return {
    'content/schema/book.schema.json': `${JSON.stringify(schema, null, 2)}\n`,
    'content/schema/book-template.json': `${JSON.stringify(template, null, 2)}\n`,
    'content/schema/book-template.md': serializeMarkdownBook(template),
  }
}
