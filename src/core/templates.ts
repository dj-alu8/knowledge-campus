/** 各 Knowledge Type 的預設章節模板；可自由增刪，未填寫的章節不會阻擋發布。 */
import type { Chapter, KnowledgeType } from './schema.ts'

const c = (id: string, title: string, level: number, headings: string[]): Chapter => ({
  id, title, level, content: headings.map((h) => `## ${h}\n`).join('\n'),
})

const generic = (middle: Chapter[]): Chapter[] => [
  c('quick-insight', '快速理解', 1, ['這是什麼？', '為什麼需要它？', '簡單範例']),
  ...middle,
  c('beyond', '延伸學習', 6, ['實務應用', '常見誤解', '延伸閱讀']),
]

export const CHAPTER_TEMPLATES: Record<KnowledgeType, Chapter[]> = {
  algorithm: [
    c('quick-insight', '快速理解', 1, ['這是什麼？', '為什麼需要它？', '解決什麼問題？', '簡單範例', '複雜度摘要']),
    c('intuition', '建立直覺', 2, ['生活化比喻', '最直觀的解法與缺點', '如何逐步想到它', '核心設計思想']),
    c('how-it-works', '運作原理', 3, ['演算法步驟', '逐步範例', '虛擬碼']),
    c('deep-dive', '深入分析', 4, ['正確性證明', '時間複雜度', '空間複雜度', '成立條件與 Edge Cases', '優點與缺點']),
    c('implementation', '程式實作', 5, ['程式碼', '輸入與輸出', '常見錯誤']),
    c('beyond', '延伸學習', 6, ['實務應用', '何時適合／不適合使用', '相似演算法比較', '變體與改良']),
  ],
  concept: generic([c('intuition', '建立直覺', 2, ['生活化比喻', '核心想法']), c('details', '詳細說明', 3, ['定義', '範例與反例'])]),
  'data-structure': generic([
    c('structure', '結構與不變量', 3, ['記憶體配置', '結構不變量']),
    c('operations', '操作與複雜度', 4, ['支援的操作', '複雜度分析']),
    c('implementation', '程式實作', 5, ['程式碼', '常見錯誤']),
  ]),
  theory: generic([c('statement', '定理敘述', 3, ['敘述', '前提假設']), c('proof', '證明', 4, ['證明概念', '完整證明'])]),
  'system-mechanism': generic([c('mechanism', '運作機制', 3, ['元件與流程', '狀態轉換']), c('tradeoffs', '設計取捨', 4, ['效能', '限制'])]),
  'mathematical-formula': generic([c('formula', '公式', 3, ['公式', '符號說明']), c('derivation', '推導', 4, ['推導過程', '適用條件'])]),
  'research-paper': [
    c('abstract', '一分鐘摘要', 1, ['研究問題', '主要貢獻']),
    c('method', '方法', 3, ['方法概述', '關鍵設計']),
    c('results', '實驗與結果', 4, ['實驗設定', '主要結果', '限制']),
    c('notes', '個人評析', 6, ['優點與疑問', '可延伸的方向']),
  ],
  'technical-note': [c('context', '背景', 1, ['情境', '目標']), c('steps', '步驟', 3, ['操作步驟', '驗證方式']), c('pitfalls', '注意事項', 6, ['踩過的坑'])],
}

export function chaptersFor(type: KnowledgeType): Chapter[] {
  return structuredClone(CHAPTER_TEMPLATES[type])
}
