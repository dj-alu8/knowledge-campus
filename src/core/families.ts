/**
 * 知識家族登記處：每種知識類型屬於一個家族，家族決定閱讀層次、預設書架、哪些欄位不翻譯，以及是否有結構化欄位。
 * 新增家族時在這裡加一筆；structured 為 true 的家族，編輯表單（src/studio/FamilyFields.tsx）
 * 與閱讀卡片（src/reader/FamilyCard.tsx）沒有補上就無法通過型別檢查。
 * 注意：館藏的「大類」（src/library/domains.ts）是書架的分組，與家族無關。
 */
import { historyShelf } from './history.ts'
import { tr } from './i18n.ts'
import { LANDMARK_VERBATIM, landmarkShelf } from './landmark.ts'
import { isHistory, isLandmark, isScience, isTraffic, type KnowledgeType } from './schema.ts'
import { TRAFFIC_VERBATIM, trafficShelf } from './traffic.ts'

/** 閱讀層次；id 是模板與內建資料產生器共用的章節 ID，zh／en 是章節標題（產生器同時需要兩種語言） */
export interface Level { level: number; id: string; zh: string; en: string; name: string; hint: string }
const levels = (...rows: [id: string, zh: string, en: string, hint: string][]): readonly Level[] => rows.map(([id, zh, en, hint], i) => ({ level: i + 1, id, zh, en, name: tr(zh, en), hint }))

interface Family {
  levels: readonly Level[]
  /** metadata 有專用的編輯表單與閱讀卡片；條目短而多，建置時同一類型合成一個 chunk */
  structured: boolean
  /** 兩種語言下都保留原文的 metadata 欄位 */
  verbatim: readonly string[]
  /** 沒有指定書架時的預設位置 */
  shelf(type: KnowledgeType): string | undefined
}
const plain = { structured: false, verbatim: [], shelf: () => undefined } as const

export const FAMILIES = {
  general: {
    ...plain,
    levels: levels(
      ['quick-insight', '快速理解', 'Quick Insight', tr('30 秒掌握重點', 'The essentials in 30 seconds')],
      ['intuition', '建立直覺', 'Intuition', tr('它是怎麼被想出來的', 'How someone could come up with it')],
      ['how-it-works', '運作原理', 'How It Works', tr('逐步走過每個決策', 'Every decision, step by step')],
      ['deep-dive', '深入分析', 'Deep Dive', tr('證明與複雜度推導', 'Proofs and complexity analysis')],
      ['implementation', '程式實作', 'Implementation', tr('C++、Python、JavaScript', 'C++, Python, JavaScript')],
      ['beyond', '延伸學習', 'Beyond', tr('應用、比較與變體', 'Applications, comparisons and variants')],
    ),
  },
  science: {
    ...plain,
    levels: levels(
      ['thirty-seconds', '30 秒理解', '30-Second Version', tr('一句話核心與最值得記住的重點', 'The core in one sentence')],
      ['everyday', '生活中的觀察', 'What You Can See', tr('從日常現象出發', 'Start from everyday life')],
      ['science', '科學原理', 'The Science', tr('背後的生物機制', 'The biology behind it')],
      ['research', '深入研究', 'Going Deeper', tr('研究結果、例外與未解問題', 'Findings, exceptions and open questions')],
      ['further-reading', '延伸閱讀', 'Further Reading', tr('常見迷思與延伸問題', 'Common myths and further questions')],
    ),
  },
  history: {
    structured: true, verbatim: [], shelf: historyShelf,
    levels: levels(
      ['thirty-seconds', '30 秒認識', '30-Second Overview', tr('何時、何地、為什麼重要', 'When, where and why it matters')],
      ['background', '歷史背景', 'Background', tr('當時的局勢與成因', 'The situation that led to it')],
      ['course', '詳細歷程', 'What Happened', tr('主要階段與關鍵轉折', 'Main stages and turning points')],
      ['analysis', '深入分析', 'Analysis', tr('影響、不同觀點與史料限制', 'Effects, competing views and limits of the sources')],
      ['explore', '延伸探索', 'Explore Further', tr('相關事件、人物與資料', 'Related events, people and sources')],
    ),
  },
  traffic: {
    structured: true, verbatim: TRAFFIC_VERBATIM, shelf: trafficShelf,
    levels: levels(
      ['at-a-glance', '快速認識', 'At a Glance', tr('這是什麼意思', 'What it means')],
      ['what-to-do', '該怎麼做', 'What to Do', tr('駕駛人的應對', 'What drivers should do')],
      ['rules', '規定細節', 'The Rules', tr('適用範圍與例外', 'Scope and exceptions')],
      ['around-the-world', '各地差異', 'Around the World', tr('其他國家怎麼做', 'How other countries do it')],
      ['sources', '來源與查證', 'Sources', tr('官方依據與查證日期', 'Official basis and check date')],
    ),
  },
  landmark: {
    structured: true, verbatim: LANDMARK_VERBATIM, shelf: landmarkShelf,
    levels: levels(
      ['overview', '30 秒認識', '30-Second Overview', tr('這是什麼、在哪裡', 'What it is and where')],
      ['origin', '成因或歷史', 'How It Came to Be', tr('自然景觀怎麼形成、建築怎麼建成', 'How nature shaped it, or how people built it')],
      ['highlights', '值得看什麼', 'What to Look For', tr('現場可以留意的細節', 'Details to notice on site')],
      ['notes', '補充與爭議', 'Notes and Debates', tr('不同說法、保存與現況', 'Differing accounts, conservation and present state')],
      ['explore', '延伸探索', 'Explore Further', tr('相關的景點與歷史', 'Related landmarks and history')],
    ),
  },
} as const satisfies Record<string, Family>

export type FamilyId = keyof typeof FAMILIES
/** 有結構化欄位的家族 */
export type StructuredFamily = { [K in FamilyId]: (typeof FAMILIES)[K]['structured'] extends true ? K : never }[FamilyId]

export const familyOf = (type: KnowledgeType): FamilyId => (isScience(type) ? 'science' : isHistory(type) ? 'history' : isTraffic(type) ? 'traffic' : isLandmark(type) ? 'landmark' : 'general')
const rules = (type: KnowledgeType): Family => FAMILIES[familyOf(type)]
export const structuredFamily = (type: KnowledgeType): StructuredFamily | undefined => (rules(type).structured ? (familyOf(type) as StructuredFamily) : undefined)
export const levelsFor = (type: KnowledgeType): readonly Level[] => rules(type).levels
export const verbatimKeys = (type: KnowledgeType): readonly string[] => rules(type).verbatim
export function shelfForType(type: KnowledgeType): { collectionIds: string[]; categoryIds: string[] } | undefined {
  const shelf = rules(type).shelf(type)
  return shelf ? { collectionIds: [shelf.split('/')[0]], categoryIds: [shelf] } : undefined
}
