import { tr } from './i18n.ts'
import type { Difficulty, KnowledgeType } from './schema.ts'

export const TYPE_LABELS: Record<KnowledgeType, string> = {
  algorithm: tr('演算法', 'Algorithm'), concept: tr('概念', 'Concept'), 'data-structure': tr('資料結構', 'Data structure'), theory: tr('理論', 'Theory'),
  'system-mechanism': tr('系統機制', 'System mechanism'), 'mathematical-formula': tr('數學公式', 'Mathematical formula'), 'research-paper': tr('研究論文', 'Research paper'), 'technical-note': tr('技術筆記', 'Technical note'),
}
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { beginner: tr('入門', 'Beginner'), intermediate: tr('進階', 'Intermediate'), advanced: tr('高階', 'Advanced'), expert: tr('專家', 'Expert') }

export const LEVELS = [
  { level: 1, name: tr('快速理解', 'Quick Insight'), en: 'Quick Insight', hint: tr('30 秒掌握重點', 'The essentials in 30 seconds') },
  { level: 2, name: tr('建立直覺', 'Intuition'), en: 'Intuition', hint: tr('它是怎麼被想出來的', 'How someone could come up with it') },
  { level: 3, name: tr('運作原理', 'How It Works'), en: 'How It Works', hint: tr('逐步走過每個決策', 'Every decision, step by step') },
  { level: 4, name: tr('深入分析', 'Deep Dive'), en: 'Deep Dive', hint: tr('證明與複雜度推導', 'Proofs and complexity analysis') },
  { level: 5, name: tr('程式實作', 'Implementation'), en: 'Implementation', hint: tr('C++、Python、JavaScript', 'C++, Python, JavaScript') },
  { level: 6, name: tr('延伸學習', 'Beyond'), en: 'Beyond', hint: tr('應用、比較與變體', 'Applications, comparisons and variants') },
] as const

/** 複雜度分級：用於篩選與排序，無法歸類者為「其他」 */
export const COMPLEXITY_CLASSES = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(n³)', '圖論 V/E', '其他'] as const
export type ComplexityClass = (typeof COMPLEXITY_CLASSES)[number]
/** 分級的值會出現在網址與篩選條件，固定不變；顯示時才翻譯 */
export const complexityLabel = (c: ComplexityClass): string => (c === '圖論 V/E' ? tr(c, 'Graph V/E') : c === '其他' ? tr(c, 'Other') : c)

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
