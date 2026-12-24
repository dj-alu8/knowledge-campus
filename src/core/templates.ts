/** 各 Knowledge Type 的預設章節模板；可自由增刪，未填寫的章節不會阻擋發布。 */
import { tr } from './i18n.ts'
import { HISTORY_LEVELS, LANDMARK_LEVELS, SCIENCE_LEVELS, TRAFFIC_LEVELS } from './labels.ts'
import type { Chapter, KnowledgeType } from './schema.ts'

const c = (id: string, title: string, level: number, headings: string[]): Chapter => ({
  id, title, level, content: headings.map((h) => `## ${h}\n`).join('\n'),
})

const generic = (middle: Chapter[]): Chapter[] => [
  c('quick-insight', tr('快速理解', 'Quick Insight'), 1, [tr('這是什麼？', 'What is it?'), tr('為什麼需要它？', 'Why do we need it?'), tr('簡單範例', 'A simple example')]),
  ...middle,
  c('beyond', tr('延伸學習', 'Beyond'), 6, [tr('實務應用', 'Practical applications'), tr('常見誤解', 'Common misconceptions'), tr('延伸閱讀', 'Further reading')]),
]

const SCIENCE_IDS = ['thirty-seconds', 'everyday', 'science', 'research', 'further-reading']
/** 自然科學類共用五層結構，各類型只需指定第 2–4 層的小節 */
const science = (everyday: string[], principle: string[], research: string[]): Chapter[] => {
  const headings = [
    [tr('一句話核心', 'In one sentence'), tr('最值得記住的重點', 'The point to remember')], everyday, principle, research,
    [tr('常見迷思', 'Common myths'), tr('延伸問題', 'Further questions')],
  ]
  return SCIENCE_LEVELS.map((l, i) => c(SCIENCE_IDS[i], l.name, l.level, headings[i]))
}
/** 歷史類共用五層結構；章節 ID 與內建史料產生器一致 */
export const HISTORY_CHAPTER_IDS = ['thirty-seconds', 'background', 'course', 'analysis', 'explore'] as const
const history = (course: string[]): Chapter[] => {
  const headings = [
    [tr('一句話摘要', 'In one sentence'), tr('歷史重要性', 'Why it matters')],
    [tr('當時的局勢', 'The wider situation'), tr('政治與經濟背景', 'Political and economic background'), tr('社會與文化背景', 'Social and cultural background')],
    course,
    [tr('直接與間接原因', 'Direct and indirect causes'), tr('短期與長期影響', 'Short- and long-term effects'), tr('不同歷史觀點', 'Competing interpretations'), tr('史料限制', 'Limits of the sources')],
    [tr('同時期其他地區', 'Elsewhere at the same time'), tr('原始史料', 'Primary sources')],
  ]
  return HISTORY_LEVELS.map((l, i) => c(HISTORY_CHAPTER_IDS[i], l.name, l.level, headings[i]))
}
/** 交通類的結構化資料在 metadata，章節只放補充說明；章節 ID 與內建資料產生器一致 */
export const TRAFFIC_CHAPTER_IDS = ['at-a-glance', 'what-to-do', 'rules', 'around-the-world', 'sources'] as const
const traffic = (glance: string[], action: string[], rules: string[]): Chapter[] => {
  const headings = [glance, action, rules, [tr('與其他國家的差異', 'How other countries differ')], [tr('官方依據', 'Official basis'), tr('尚未確認之處', 'What is still unconfirmed')]]
  return TRAFFIC_LEVELS.map((l, i) => c(TRAFFIC_CHAPTER_IDS[i], l.name, l.level, headings[i]))
}
const exceptions = tr('例外', 'Exceptions'), scope = tr('適用範圍', 'Scope')
const observe = tr('你可能看過', 'You may have seen'), why = tr('為什麼會這樣', 'Why it happens')
const evidence = tr('研究發現', 'What studies found'), open = tr('例外與未解問題', 'Exceptions and open questions')

export const CHAPTER_TEMPLATES: Record<KnowledgeType, Chapter[]> = {
  algorithm: [
    c('quick-insight', tr('快速理解', 'Quick Insight'), 1, [tr('這是什麼？', 'What is it?'), tr('為什麼需要它？', 'Why do we need it?'), tr('解決什麼問題？', 'What problem does it solve?'), tr('簡單範例', 'A simple example'), tr('複雜度摘要', 'Complexity at a glance')]),
    c('intuition', tr('建立直覺', 'Intuition'), 2, [tr('生活化比喻', 'An everyday analogy'), tr('最直觀的解法與缺點', 'The obvious approach and its flaw'), tr('如何逐步想到它', 'How you could arrive at it'), tr('核心設計思想', 'The core design idea')]),
    c('how-it-works', tr('運作原理', 'How It Works'), 3, [tr('演算法步驟', 'The steps'), tr('逐步範例', 'A worked example'), tr('虛擬碼', 'Pseudocode')]),
    c('deep-dive', tr('深入分析', 'Deep Dive'), 4, [tr('正確性證明', 'Proof of correctness'), tr('時間複雜度', 'Time complexity'), tr('空間複雜度', 'Space complexity'), tr('成立條件與 Edge Cases', 'Preconditions and edge cases'), tr('優點與缺點', 'Strengths and weaknesses')]),
    c('implementation', tr('程式實作', 'Implementation'), 5, [tr('程式碼', 'Code'), tr('輸入與輸出', 'Input and output'), tr('常見錯誤', 'Common mistakes')]),
    c('beyond', tr('延伸學習', 'Beyond'), 6, [tr('實務應用', 'Practical applications'), tr('何時適合／不適合使用', 'When to use it, and when not to'), tr('相似演算法比較', 'Compared with similar algorithms'), tr('變體與改良', 'Variants and improvements')]),
  ],
  concept: generic([c('intuition', tr('建立直覺', 'Intuition'), 2, [tr('生活化比喻', 'An everyday analogy'), tr('核心想法', 'The core idea')]), c('details', tr('詳細說明', 'Details'), 3, [tr('定義', 'Definition'), tr('範例與反例', 'Examples and counterexamples')])]),
  'data-structure': generic([
    c('structure', tr('結構與不變量', 'Structure and invariants'), 3, [tr('記憶體配置', 'Memory layout'), tr('結構不變量', 'Structural invariants')]),
    c('operations', tr('操作與複雜度', 'Operations and complexity'), 4, [tr('支援的操作', 'Supported operations'), tr('複雜度分析', 'Complexity analysis')]),
    c('implementation', tr('程式實作', 'Implementation'), 5, [tr('程式碼', 'Code'), tr('常見錯誤', 'Common mistakes')]),
  ]),
  theory: generic([c('statement', tr('定理敘述', 'Statement'), 3, [tr('敘述', 'Statement'), tr('前提假設', 'Assumptions')]), c('proof', tr('證明', 'Proof'), 4, [tr('證明概念', 'Proof idea'), tr('完整證明', 'Full proof')])]),
  'system-mechanism': generic([c('mechanism', tr('運作機制', 'How It Works'), 3, [tr('元件與流程', 'Components and flow'), tr('狀態轉換', 'State transitions')]), c('tradeoffs', tr('設計取捨', 'Design trade-offs'), 4, [tr('效能', 'Performance'), tr('限制', 'Limitations')])]),
  'mathematical-formula': generic([c('formula', tr('公式', 'Formula'), 3, [tr('公式', 'Formula'), tr('符號說明', 'Symbols')]), c('derivation', tr('推導', 'Derivation'), 4, [tr('推導過程', 'Derivation steps'), tr('適用條件', 'Conditions')])]),
  'research-paper': [
    c('abstract', tr('一分鐘摘要', 'One-minute summary'), 1, [tr('研究問題', 'Research question'), tr('主要貢獻', 'Main contributions')]),
    c('method', tr('方法', 'Method'), 3, [tr('方法概述', 'Overview'), tr('關鍵設計', 'Key design choices')]),
    c('results', tr('實驗與結果', 'Experiments and results'), 4, [tr('實驗設定', 'Experimental setup'), tr('主要結果', 'Main results'), tr('限制', 'Limitations')]),
    c('notes', tr('個人評析', 'My assessment'), 6, [tr('優點與疑問', 'Strengths and questions'), tr('可延伸的方向', 'Directions to extend')]),
  ],
  'technical-note': [c('context', tr('背景', 'Background'), 1, [tr('情境', 'Situation'), tr('目標', 'Goal')]), c('steps', tr('步驟', 'Steps'), 3, [tr('操作步驟', 'Procedure'), tr('驗證方式', 'How to verify')]), c('pitfalls', tr('注意事項', 'Caveats'), 6, [tr('踩過的坑', 'Pitfalls met along the way')])],
  'scientific-concept': science([observe, why], [tr('定義', 'Definition'), tr('核心原理', 'The principle')], [evidence, open]),
  'biological-mechanism': science([observe, why], [tr('參與的構造與分子', 'The parts involved'), tr('步驟', 'Step by step')], [evidence, open]),
  genetics: science([observe, why], [tr('基因與等位基因', 'Gene and alleles'), tr('遺傳方式', 'Inheritance'), tr('基因型與表現型', 'Genotype and phenotype')], [evidence, tr('基因交互作用', 'Gene interactions'), open]),
  species: science([tr('外觀與習性', 'Looks and habits'), tr('與人類的關係', 'Life with people')], [tr('分類位置', 'Classification'), tr('演化歷程', 'Evolution')], [tr('化石與 DNA 證據', 'Fossil and DNA evidence'), open]),
  breed: science([tr('外觀與性情', 'Looks and temperament'), tr('日常照顧', 'Everyday care')], [tr('起源', 'Origin'), tr('遺傳特徵', 'Genetic traits')], [tr('健康注意事項', 'Health considerations'), open]),
  behavior: science([tr('可觀察的訊號', 'What you can observe'), tr('常見情境', 'Common situations'), tr('可以怎麼回應', 'How to respond')], [tr('可能原因', 'Possible causes'), tr('生物機制', 'Biological mechanism')], [evidence, open]),
  anatomy: science([observe, why], [tr('構造', 'Structure'), tr('功能', 'Function')], [evidence, open]),
  physiology: science([observe, why], [tr('運作過程', 'How it works'), tr('正常範圍', 'Normal range')], [evidence, open]),
  nutrition: science([tr('日常飲食情境', 'At mealtimes'), tr('何時該看獸醫', 'When to see a vet')], [tr('營養需求', 'Requirements'), tr('代謝機制', 'Metabolism')], [evidence, open]),
  'health-condition': science([tr('可觀察的徵兆', 'Signs you can observe'), tr('何時該看獸醫', 'When to see a vet')], [tr('成因', 'Causes'), tr('身體發生了什麼', 'What happens in the body')], [evidence, open]),
  'care-guide': science([tr('步驟', 'Steps'), tr('何時該看獸醫', 'When to see a vet')], [tr('為什麼這樣做', 'Why it works')], [evidence, open]),
  'historical-event': history([tr('主要發展階段', 'Main stages'), tr('關鍵轉折', 'Turning points'), tr('重要人物', 'Key people')]),
  'historical-person': history([tr('生平', 'Life'), tr('主要作為', 'Main actions')]),
  'historical-polity': history([tr('興起', 'Rise'), tr('疆域變化', 'Territorial change'), tr('衰落', 'Decline')]),
  dynasty: history([tr('建立', 'Founding'), tr('疆域變化', 'Territorial change'), tr('結束', 'End')]),
  civilization: history([tr('發展階段', 'Stages of development'), tr('生活與文化', 'Life and culture')]),
  'historical-period': history([tr('主要變化', 'Main changes'), tr('重要事件', 'Key events')]),
  'historical-place': history([tr('歷史沿革', 'Through the ages')]),
  'historical-route': history([tr('路線與站點', 'Route and stops'), tr('時代變化', 'Change over time')]),
  'historical-boundary': [c('notes', tr('疆界說明', 'About this boundary'), 1, [tr('繪製依據', 'Basis'), tr('不確定之處', 'Uncertainties')])],
  'traffic-profile': traffic([tr('重點差異', 'Key differences')], [tr('上路前要知道的事', 'Before you drive')], [tr('速限', 'Speed limits'), tr('優先權', 'Priority'), scope]),
  'traffic-sign': traffic([tr('標誌含義', 'Meaning')], [tr('駕駛該做什麼', 'What drivers should do')], [scope, exceptions]),
  'traffic-signal': traffic([tr('燈號含義', 'Meaning')], [tr('駕駛該做什麼', 'What drivers should do')], [tr('燈號順序', 'Sequence'), exceptions]),
  'road-marking': traffic([tr('標線含義', 'Meaning')], [tr('可以跨越嗎？', 'May you cross it?'), tr('可以停車嗎？', 'May you park?')], [scope, exceptions]),
  'traffic-rule': traffic([tr('規定內容', 'The rule')], [tr('駕駛該做什麼', 'What drivers should do')], [scope, exceptions]),
  'traffic-regulation': traffic([tr('這個版本是什麼', 'About this version')], [tr('主要變更', 'Main changes')], [scope]),
  landmark: [
    c('overview', LANDMARK_LEVELS[0].name, 1, [tr('在哪裡、是什麼', 'Where and what it is')]),
    c('origin', LANDMARK_LEVELS[1].name, 2, [tr('形成過程或建造經過', 'How it formed or was built'), tr('後來的變化', 'What changed later')]),
    c('highlights', LANDMARK_LEVELS[2].name, 3, [tr('特色', 'Highlights')]),
    c('notes', LANDMARK_LEVELS[3].name, 4, [tr('爭議與未解問題', 'Debates and open questions')]),
    c('explore', LANDMARK_LEVELS[4].name, 5, [tr('相關景點與歷史', 'Related places and history')]),
  ],
  'quiz-question': [c('explanation', tr('解說', 'Explanation'), 1, [tr('為什麼是這個答案', 'Why this is the answer')])],
  'scientific-research': science([tr('研究問題', 'Research question'), tr('為什麼重要', 'Why it matters')], [tr('方法', 'Method'), tr('結果', 'Results')], [tr('限制', 'Limitations'), open]),
}

export function chaptersFor(type: KnowledgeType): Chapter[] {
  return structuredClone(CHAPTER_TEMPLATES[type])
}
