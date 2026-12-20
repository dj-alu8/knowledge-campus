import type { Difficulty, KnowledgeType } from './schema.ts'

export const TYPE_LABELS: Record<KnowledgeType, string> = {
  algorithm: '演算法', concept: '概念', 'data-structure': '資料結構', theory: '理論',
  'system-mechanism': '系統機制', 'mathematical-formula': '數學公式', 'research-paper': '研究論文', 'technical-note': '技術筆記',
}
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { beginner: '入門', intermediate: '進階', advanced: '高階', expert: '專家' }

export const LEVELS = [
  { level: 1, name: '快速理解', en: 'Quick Insight', hint: '30 秒掌握重點' },
  { level: 2, name: '建立直覺', en: 'Intuition', hint: '它是怎麼被想出來的' },
  { level: 3, name: '運作原理', en: 'How It Works', hint: '逐步走過每個決策' },
  { level: 4, name: '深入分析', en: 'Deep Dive', hint: '證明與複雜度推導' },
  { level: 5, name: '程式實作', en: 'Implementation', hint: 'C++、Python、JavaScript' },
  { level: 6, name: '延伸學習', en: 'Beyond', hint: '應用、比較與變體' },
] as const

/** 複雜度分級：用於篩選與排序，無法歸類者為「其他」 */
export const COMPLEXITY_CLASSES = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(n³)', '圖論 V/E', '其他'] as const
export type ComplexityClass = (typeof COMPLEXITY_CLASSES)[number]

export function classifyComplexity(value: string | undefined): ComplexityClass | null {
  if (!value) return null
  const v = value.toLowerCase().replace(/[\s\\*·]/g, '').replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/^[θω]/, 'o')
  const table: [RegExp, ComplexityClass][] = [
    [/^o\(1\)$/, 'O(1)'], [/^o\(logn\)$/, 'O(log n)'], [/^o\((n|n\+m|m\+n)\)$/, 'O(n)'],
    [/^o\(nlogn\)$/, 'O(n log n)'], [/^o\((n²|nm|mn)\)$/, 'O(n²)'], [/^o\((n³|v³)\)$/, 'O(n³)'], [/^o\(.*[ve]/, '圖論 V/E'],
  ]
  return table.find(([re]) => re.test(v))?.[1] ?? '其他'
}

interface HasMeta { metadata: Record<string, unknown> }
export function timeComplexity(b: HasMeta): { best?: string; average?: string; worst?: string } {
  return (b.metadata.timeComplexity as object | undefined) ?? {}
}
export function headlineTime(b: HasMeta): string {
  const t = timeComplexity(b)
  return t.average ?? t.worst ?? t.best ?? ''
}
export function spaceComplexity(b: HasMeta): string {
  return typeof b.metadata.spaceComplexity === 'string' ? b.metadata.spaceComplexity : ''
}
