import type { BuiltinSource } from '@/data/builtin'
import { toSummary, type Collection, type KnowledgeBook } from '@/core/schema'

export function makeBook(id: string, patch: Partial<KnowledgeBook> = {}): KnowledgeBook {
  return {
    id, slug: id, title: id, englishTitle: '', type: 'algorithm', collectionIds: [], categoryIds: [], tags: [],
    difficulty: 'beginner', summary: '', coreIdea: '', cover: {}, chapters: [], metadata: {}, relationships: [], references: [],
    status: 'published', createdAt: '2026-01-01', updatedAt: '2026-01-01', schemaVersion: 1, ...patch,
  }
}

export const algorithmCollection: Collection = {
  id: 'algorithm', name: '演算法', englishName: 'Algorithm', icon: '🧭', description: '', color: '#3f7058', domain: '', order: 10,
  shelves: [{ id: 'algorithm/sorting', name: '排序', englishName: 'Sorting', description: '' }],
}

export function makeSource(books: KnowledgeBook[], collections = [algorithmCollection]): BuiltinSource {
  return {
    summaries: books.map((b) => toSummary(b)),
    collections,
    load: async (id) => structuredClone(books.find((b) => b.id === id) ?? null),
    fulltext: async () => Object.fromEntries(books.map((b) => [b.id, b.chapters.map((c) => c.content).join('\n')])),
  }
}
