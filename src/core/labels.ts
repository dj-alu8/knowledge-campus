import { tr } from './i18n.ts'
import { isHistory, isLandmark, isScience, isTraffic, type Difficulty, type EvidenceLevel, type KnowledgeType } from './schema.ts'

export const TYPE_LABELS: Record<KnowledgeType, string> = {
  algorithm: tr('演算法', 'Algorithm'), concept: tr('概念', 'Concept'), 'data-structure': tr('資料結構', 'Data structure'), theory: tr('理論', 'Theory'),
  'system-mechanism': tr('系統機制', 'System mechanism'), 'mathematical-formula': tr('數學公式', 'Mathematical formula'), 'research-paper': tr('研究論文', 'Research paper'), 'technical-note': tr('技術筆記', 'Technical note'),
  'scientific-concept': tr('科學概念', 'Scientific concept'), 'biological-mechanism': tr('生物機制', 'Biological mechanism'), genetics: tr('遺傳學', 'Genetics'), species: tr('物種', 'Species'),
  breed: tr('品種', 'Breed'), behavior: tr('行為', 'Behavior'), anatomy: tr('解剖構造', 'Anatomy'), physiology: tr('生理', 'Physiology'), nutrition: tr('營養', 'Nutrition'),
  'health-condition': tr('健康狀況', 'Health condition'), 'care-guide': tr('照護指南', 'Care guide'), 'scientific-research': tr('科學研究', 'Scientific research'),
  'historical-event': tr('歷史事件', 'Historical event'), 'historical-person': tr('歷史人物', 'Historical person'), 'historical-polity': tr('歷史政權', 'Historical polity'), dynasty: tr('朝代', 'Dynasty'),
  civilization: tr('文明', 'Civilization'), 'historical-period': tr('歷史時期', 'Historical period'), 'historical-place': tr('歷史地點', 'Historical place'), 'historical-route': tr('歷史路線', 'Historical route'), 'historical-boundary': tr('歷史疆界', 'Historical boundary'),
  'traffic-profile': tr('國家交通檔案', 'Country traffic profile'), 'traffic-sign': tr('交通標誌', 'Traffic sign'), 'traffic-signal': tr('交通號誌', 'Traffic signal'), 'road-marking': tr('道路標線', 'Road marking'),
  'traffic-rule': tr('交通規則', 'Traffic rule'), 'traffic-regulation': tr('交通法規版本', 'Traffic regulation version'), 'quiz-question': tr('測驗題', 'Quiz question'),
  landmark: tr('景觀景點', 'Landmark'),
}
export const EVIDENCE_LABELS: Record<EvidenceLevel, { name: string; hint: string }> = {
  established: { name: tr('已有充分證據', 'Well established'), hint: tr('多項獨立研究一致支持', 'Independent studies agree') },
  supported: { name: tr('研究支持，仍有限制', 'Supported, with limits'), hint: tr('有研究支持，但樣本、條件或解釋仍有限制', 'There is evidence, but samples, conditions or interpretation are limited') },
  hypothesis: { name: tr('尚未確認的假說', 'Unconfirmed hypothesis'), hint: tr('合理的推測，還缺乏直接證據', 'A plausible idea without direct evidence yet') },
  myth: { name: tr('常見迷思', 'Common myth'), hint: tr('與現有證據不符，或過度簡化', 'Contradicted by the evidence, or too simple') },
}
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { beginner: tr('入門', 'Beginner'), intermediate: tr('進階', 'Intermediate'), advanced: tr('高階', 'Advanced'), expert: tr('專家', 'Expert') }

export interface Level { level: number; name: string; en: string; hint: string }

export const LEVELS: readonly Level[] = [
  { level: 1, name: tr('快速理解', 'Quick Insight'), en: 'Quick Insight', hint: tr('30 秒掌握重點', 'The essentials in 30 seconds') },
  { level: 2, name: tr('建立直覺', 'Intuition'), en: 'Intuition', hint: tr('它是怎麼被想出來的', 'How someone could come up with it') },
  { level: 3, name: tr('運作原理', 'How It Works'), en: 'How It Works', hint: tr('逐步走過每個決策', 'Every decision, step by step') },
  { level: 4, name: tr('深入分析', 'Deep Dive'), en: 'Deep Dive', hint: tr('證明與複雜度推導', 'Proofs and complexity analysis') },
  { level: 5, name: tr('程式實作', 'Implementation'), en: 'Implementation', hint: tr('C++、Python、JavaScript', 'C++, Python, JavaScript') },
  { level: 6, name: tr('延伸學習', 'Beyond'), en: 'Beyond', hint: tr('應用、比較與變體', 'Applications, comparisons and variants') },
]

/** 自然科學類的五層教學結構 */
export const SCIENCE_LEVELS: readonly Level[] = [
  { level: 1, name: tr('30 秒理解', '30-Second Version'), en: '30-Second Version', hint: tr('一句話核心與最值得記住的重點', 'The core in one sentence') },
  { level: 2, name: tr('生活中的觀察', 'What You Can See'), en: 'What You Can See', hint: tr('從日常現象出發', 'Start from everyday life') },
  { level: 3, name: tr('科學原理', 'The Science'), en: 'The Science', hint: tr('背後的生物機制', 'The biology behind it') },
  { level: 4, name: tr('深入研究', 'Going Deeper'), en: 'Going Deeper', hint: tr('研究結果、例外與未解問題', 'Findings, exceptions and open questions') },
  { level: 5, name: tr('延伸閱讀', 'Further Reading'), en: 'Further Reading', hint: tr('常見迷思與延伸問題', 'Common myths and further questions') },
]
/** 歷史類的五層閱讀結構 */
export const HISTORY_LEVELS: readonly Level[] = [
  { level: 1, name: tr('30 秒認識', '30-Second Version'), en: '30-Second Version', hint: tr('何時、何地、為什麼重要', 'When, where and why it matters') },
  { level: 2, name: tr('歷史背景', 'Background'), en: 'Background', hint: tr('當時的局勢與成因', 'The situation that led to it') },
  { level: 3, name: tr('詳細歷程', 'What Happened'), en: 'What Happened', hint: tr('主要階段與關鍵轉折', 'Main stages and turning points') },
  { level: 4, name: tr('深入分析', 'Analysis'), en: 'Analysis', hint: tr('影響、不同觀點與史料限制', 'Effects, competing views and limits of the sources') },
  { level: 5, name: tr('延伸探索', 'Explore Further'), en: 'Explore Further', hint: tr('相關事件、人物與資料', 'Related events, people and sources') },
]
/** 交通類的五層閱讀結構 */
export const TRAFFIC_LEVELS: readonly Level[] = [
  { level: 1, name: tr('快速認識', 'At a Glance'), en: 'At a Glance', hint: tr('這是什麼意思', 'What it means') },
  { level: 2, name: tr('該怎麼做', 'What to Do'), en: 'What to Do', hint: tr('駕駛人的應對', 'What drivers should do') },
  { level: 3, name: tr('規定細節', 'The Rules'), en: 'The Rules', hint: tr('適用範圍與例外', 'Scope and exceptions') },
  { level: 4, name: tr('各地差異', 'Around the World'), en: 'Around the World', hint: tr('其他國家怎麼做', 'How other countries do it') },
  { level: 5, name: tr('來源與查證', 'Sources'), en: 'Sources', hint: tr('官方依據與查證日期', 'Official basis and check date') },
]
/** 景觀景點的五層閱讀結構 */
export const LANDMARK_LEVELS: readonly Level[] = [
  { level: 1, name: tr('30 秒認識', '30-Second Version'), en: '30-Second Version', hint: tr('這是什麼、在哪裡', 'What it is and where') },
  { level: 2, name: tr('成因或歷史', 'How It Came to Be'), en: 'How It Came to Be', hint: tr('自然景觀怎麼形成、建築怎麼建成', 'How nature shaped it, or how people built it') },
  { level: 3, name: tr('值得看什麼', 'What to Look For'), en: 'What to Look For', hint: tr('現場可以留意的細節', 'Details to notice on site') },
  { level: 4, name: tr('補充與爭議', 'Notes and Debates'), en: 'Notes and Debates', hint: tr('不同說法、保存與現況', 'Differing accounts, conservation and present state') },
  { level: 5, name: tr('延伸探索', 'Explore Further'), en: 'Explore Further', hint: tr('相關的景點與歷史', 'Related landmarks and history') },
]
export const levelsFor = (type: KnowledgeType): readonly Level[] => (isScience(type) ? SCIENCE_LEVELS : isHistory(type) ? HISTORY_LEVELS : isTraffic(type) ? TRAFFIC_LEVELS : isLandmark(type) ? LANDMARK_LEVELS : LEVELS)

/** 介面通用的 metadata 欄位名稱；沒有列在這裡的欄位（例如複雜度）有自己的顯示方式 */
export const METADATA_LABELS: Record<string, string> = {
  definition: tr('定義', 'Definition'), keyTerms: tr('關鍵術語', 'Key terms'), examples: tr('例子', 'Examples'), limitations: tr('限制', 'Limitations'),
  components: tr('組成', 'Components'), process: tr('過程', 'Process'), outcome: tr('結果', 'Outcome'), exceptions: tr('例外', 'Exceptions'),
  gene: tr('基因', 'Gene'), locus: tr('基因座', 'Locus'), chromosome: tr('染色體', 'Chromosome'), alleles: tr('等位基因', 'Alleles'),
  inheritancePattern: tr('遺傳方式', 'Inheritance'), genotype: tr('基因型', 'Genotypes'), phenotype: tr('表現型', 'Phenotypes'), dominance: tr('顯隱性', 'Dominance'), relatedGenes: tr('相關基因', 'Related genes'),
  scientificName: tr('學名', 'Scientific name'), classification: tr('分類', 'Classification'), distribution: tr('分布', 'Distribution'), timeline: tr('時間軸', 'Timeline'), conservationStatus: tr('保育狀態', 'Conservation status'),
  origin: tr('起源', 'Origin'), characteristics: tr('特徵', 'Characteristics'), coatTypes: tr('被毛類型', 'Coat types'), size: tr('體型', 'Size'), temperament: tr('性情', 'Temperament'), geneticTraits: tr('遺傳特徵', 'Genetic traits'), healthConsiderations: tr('健康注意', 'Health considerations'),
  observableSigns: tr('可觀察的訊號', 'What you can observe'), possibleCauses: tr('可能原因', 'Possible causes'), biologicalMechanism: tr('生物機制', 'Biological mechanism'), environmentalFactors: tr('環境因素', 'Environmental factors'),
  commonMisconceptions: tr('常見誤解', 'Common misconceptions'), recommendedResponse: tr('建議做法', 'What to do'), seekVetWhen: tr('何時該看獸醫', 'When to see a vet'),
  structure: tr('構造', 'Structure'), location: tr('位置', 'Location'), functions: tr('功能', 'Functions'), measurements: tr('測量值', 'Measurements'), system: tr('系統', 'System'), function: tr('功能', 'Function'), normalRange: tr('正常範圍', 'Normal range'),
  nutrients: tr('營養素', 'Nutrients'), recommendation: tr('建議', 'Recommendation'), risks: tr('風險', 'Risks'), signs: tr('徵兆', 'Signs'), causes: tr('成因', 'Causes'), diagnosis: tr('診斷', 'Diagnosis'), prevention: tr('預防', 'Prevention'),
  goal: tr('目標', 'Goal'), steps: tr('步驟', 'Steps'), materials: tr('用品', 'Materials'), cautions: tr('注意事項', 'Cautions'),
  question: tr('研究問題', 'Research question'), method: tr('方法', 'Method'), findings: tr('發現', 'Findings'), venue: tr('發表處', 'Published in'), doi: tr('DOI', 'DOI'),
}
/** 依登記順序列出可直接顯示的欄位 */
export interface Fact { key: string; label: string; value: string | string[] }
export function metadataFacts(b: HasMeta): Fact[] {
  return Object.entries(METADATA_LABELS).flatMap(([key, label]): Fact[] => {
    const v = b.metadata[key]
    if (typeof v === 'string' && v.trim()) return [{ key, label, value: v }]
    if (Array.isArray(v) && v.length && v.every((x) => typeof x === 'string')) return [{ key, label, value: v as string[] }]
    return []
  })
}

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
