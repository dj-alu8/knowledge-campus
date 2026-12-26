/**
 * Knowledge Schema — 全站唯一的資料模型定義。
 * App、Vite plugin、CLI 驗證器與 JSON Schema 都由這個檔案推導。
 */
import { historyMetadata } from './history.ts'
import { tr } from './i18n.ts'
import { landmarkMetadata } from './landmark.ts'
import { markingMetadata, profileMetadata, quizMetadata, regulationMetadata, ruleMetadata, signalMetadata, signMetadata } from './traffic.ts'
import { z } from 'zod'

export const SCHEMA_VERSION = 1

export const KNOWLEDGE_TYPES = [
  'algorithm', 'concept', 'data-structure', 'theory', 'system-mechanism',
  'mathematical-formula', 'research-paper', 'technical-note',
  'scientific-concept', 'biological-mechanism', 'genetics', 'species', 'breed', 'behavior',
  'anatomy', 'physiology', 'nutrition', 'health-condition', 'care-guide', 'scientific-research',
  'historical-event', 'historical-person', 'historical-polity', 'dynasty', 'civilization', 'historical-period',
  'historical-place', 'historical-route', 'historical-boundary',
  'traffic-profile', 'traffic-sign', 'traffic-signal', 'road-marking', 'traffic-rule', 'traffic-regulation', 'quiz-question',
  'landmark',
] as const
export type KnowledgeType = (typeof KNOWLEDGE_TYPES)[number]

/** 自然科學類知識：使用五層教學結構、證據分級與審閱日期 */
export const SCIENCE_TYPES = [
  'scientific-concept', 'biological-mechanism', 'genetics', 'species', 'breed', 'behavior',
  'anatomy', 'physiology', 'nutrition', 'health-condition', 'care-guide', 'scientific-research',
] as const satisfies readonly KnowledgeType[]
export const isScience = (type: KnowledgeType): boolean => (SCIENCE_TYPES as readonly KnowledgeType[]).includes(type)

/** 歷史類知識：metadata 帶有時間與空間，會自動出現在歷史地圖、時間軸與關聯圖 */
export const HISTORY_TYPES = [
  'historical-event', 'historical-person', 'historical-polity', 'dynasty', 'civilization', 'historical-period',
  'historical-place', 'historical-route', 'historical-boundary',
] as const satisfies readonly KnowledgeType[]
export type HistoryType = (typeof HISTORY_TYPES)[number]
export const isHistory = (type: KnowledgeType): type is HistoryType => (HISTORY_TYPES as readonly KnowledgeType[]).includes(type)

/** 交通類知識：metadata 帶有國家與查證狀態，會自動出現在世界交通圖鑑、比較與測驗 */
export const TRAFFIC_TYPES = [
  'traffic-profile', 'traffic-sign', 'traffic-signal', 'road-marking', 'traffic-rule', 'traffic-regulation', 'quiz-question',
] as const satisfies readonly KnowledgeType[]
export type TrafficType = (typeof TRAFFIC_TYPES)[number]
export const isTraffic = (type: KnowledgeType): type is TrafficType => (TRAFFIC_TYPES as readonly KnowledgeType[]).includes(type)

/** 景觀景點：metadata 帶有座標與類型，會自動出現在世界景觀地圖 */
export const isLandmark = (type: KnowledgeType): boolean => type === 'landmark'

/** 說法的可信程度，由強到弱；迷思是已知不正確或過度簡化的說法 */
export const EVIDENCE_LEVELS = ['established', 'supported', 'hypothesis', 'myth'] as const
export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number]

export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced', 'expert'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const RELATION_TYPES = [
  'prerequisite', 'related', 'alternative', 'variant',
  'improvement', 'application', 'derived-from', 'used-by',
  'precedes', 'succeeds', 'contributes-to', 'causes', 'influences', 'part-of', 'participates-in', 'founded-by', 'ruled-by',
  'located-in', 'contemporary-with', 'allied-with', 'conflicts-with',
] as const
export type RelationType = (typeof RELATION_TYPES)[number]

export const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,95}$/
/** 書架 ID 一律為 `<collectionId>/<shelfKey>`，因此可由書架反推館藏 */
export const SHELF_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,95}\/[a-z0-9][a-z0-9-]{0,95}$/

const id = z.string().regex(ID_PATTERN, tr('ID 只能使用小寫英數與連字號，且不可超過 96 字元', 'IDs may only contain lowercase letters, digits and hyphens, up to 96 characters'))
const shelfId = z.string().regex(SHELF_ID_PATTERN, tr('書架 ID 格式為 <collection>/<shelf>', 'Shelf IDs must look like <collection>/<shelf>'))
const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), tr('需為 ISO 8601 日期', 'Must be an ISO 8601 date'))
const httpUrl = z.string().max(2048).regex(/^https?:\/\//i, tr('網址必須以 http(s):// 開頭', 'URLs must start with http(s)://'))

export const chapterSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  /** 對應 Progressive Disclosure 層次（各類型的層次名稱見 families.ts 的 levelsFor）；省略代表附加章節 */
  level: z.number().int().min(1).max(6).optional(),
  content: z.string().max(500_000).default(''),
})
export type Chapter = z.infer<typeof chapterSchema>

export const relationshipSchema = z
  .object({
    type: z.enum(RELATION_TYPES),
    /** 已收錄的知識請用 targetId */
    targetId: id.optional(),
    /** 尚未收錄的知識用 label 佔位，未來建立後再補 targetId */
    label: z.string().min(1).max(120).optional(),
    note: z.string().max(500).optional(),
    /** 這個說法屬於哪一種觀點或學派；歷史因果可能有多種解釋 */
    perspective: z.string().max(300).optional(),
    /** 支持這個關聯的來源 */
    source: z.string().max(500).optional(),
  })
  .refine((r) => r.targetId || r.label, tr('關聯必須有 targetId 或 label', 'A relationship needs a targetId or a label'))
export type Relationship = z.infer<typeof relationshipSchema>

export const referenceSchema = z.object({
  title: z.string().min(1).max(400),
  authors: z.string().max(400).optional(),
  year: z.number().int().min(1000).max(2200).optional(),
  source: z.string().max(400).optional(),
  url: httpUrl.optional(),
  /** 只有實際查證過書目資料才可設為 true；否則介面會顯示「待確認」 */
  verified: z.boolean().default(false),
})
export type Reference = z.infer<typeof referenceSchema>

export const evidenceSchema = z.object({
  level: z.enum(EVIDENCE_LEVELS),
  claim: z.string().min(1).max(600),
  note: z.string().max(1000).optional(),
})
export type Evidence = z.infer<typeof evidenceSchema>

export const coverSchema = z.object({
  motif: z.string().max(60).optional(),
  palette: z.string().max(40).optional(),
  /** 使用者上傳的封面：僅接受點陣圖 data URL、https 圖片，或內建書籍的 ./assets 路徑 */
  image: z
    .string()
    .max(3_000_000)
    .regex(/^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+|https:\/\/\S+|\.\/assets\/[\w.-]+)$/, tr('封面格式不支援', 'Unsupported cover format'))
    .optional(),
})

export const visualizationSchema = z.object({
  pluginId: id,
  chapterId: id.optional(),
  /** 開啟示範時的初始輸入，鍵為外掛的欄位 key；省略時用外掛的範例 */
  input: z.record(z.string().max(60), z.string().max(500)).optional(),
})

const complexitySchema = z.object({
  best: z.string().max(120).optional(),
  average: z.string().max(120).optional(),
  worst: z.string().max(120).optional(),
})
const text = z.string().max(4000).optional()
const list = z.array(z.string().max(600)).max(100).optional()

const label = z.string().max(400).optional()

/** 每種 Knowledge Type 的 metadata；looseObject 保留未知欄位供未來擴充 */
export const METADATA_SCHEMAS = {
  algorithm: z.looseObject({
    timeComplexity: complexitySchema.optional(),
    spaceComplexity: z.string().max(120).optional(),
    complexityAssumptions: text,
    input: text,
    output: text,
    constraints: list,
    designParadigm: list,
    pseudocode: z.string().max(20_000).optional(),
    implementations: z.array(z.string().max(40)).max(20).optional(),
    applications: list,
  }),
  concept: z.looseObject({ definition: text, applications: list }),
  'data-structure': z.looseObject({
    operations: z.array(z.object({ name: z.string(), time: z.string() })).optional(),
    spaceComplexity: z.string().max(120).optional(),
    invariants: list,
    applications: list,
  }),
  theory: z.looseObject({ statement: text, assumptions: list }),
  'system-mechanism': z.looseObject({ platform: text, components: list }),
  'mathematical-formula': z.looseObject({ formula: text, variables: list, conditions: list }),
  'research-paper': z.looseObject({ authors: list, year: z.number().int().optional(), venue: text, doi: text }),
  'technical-note': z.looseObject({ environment: text }),
  'scientific-concept': z.looseObject({ definition: text, keyTerms: list, examples: list, limitations: list }),
  'biological-mechanism': z.looseObject({ definition: text, components: list, process: list, outcome: text, exceptions: list }),
  genetics: z.looseObject({
    gene: label, locus: label, chromosome: label, alleles: list, inheritancePattern: label,
    genotype: list, phenotype: list, dominance: text, relatedGenes: list, exceptions: list,
  }),
  species: z.looseObject({ scientificName: label, classification: label, distribution: text, timeline: list, characteristics: list, conservationStatus: label }),
  breed: z.looseObject({
    origin: label, characteristics: list, coatTypes: list, size: label,
    temperament: text, geneticTraits: list, healthConsiderations: list,
  }),
  behavior: z.looseObject({
    observableSigns: list, possibleCauses: list, biologicalMechanism: text, environmentalFactors: list,
    commonMisconceptions: list, recommendedResponse: list, seekVetWhen: list,
  }),
  anatomy: z.looseObject({ structure: text, location: label, functions: list, measurements: list, seekVetWhen: list }),
  physiology: z.looseObject({ system: label, function: text, process: list, normalRange: list, seekVetWhen: list }),
  nutrition: z.looseObject({ nutrients: list, recommendation: text, risks: list, seekVetWhen: list }),
  'health-condition': z.looseObject({ signs: list, causes: list, diagnosis: text, prevention: list, seekVetWhen: list }),
  'care-guide': z.looseObject({ goal: text, steps: list, materials: list, cautions: list, seekVetWhen: list }),
  'scientific-research': z.looseObject({ authors: list, year: z.number().int().optional(), venue: text, doi: text, question: text, method: text, findings: list, limitations: list }),
  'historical-event': historyMetadata, 'historical-person': historyMetadata, 'historical-polity': historyMetadata, dynasty: historyMetadata, civilization: historyMetadata,
  'historical-period': historyMetadata, 'historical-place': historyMetadata, 'historical-route': historyMetadata, 'historical-boundary': historyMetadata,
  'traffic-profile': profileMetadata, 'traffic-sign': signMetadata, 'traffic-signal': signalMetadata, 'road-marking': markingMetadata,
  'traffic-rule': ruleMetadata, 'traffic-regulation': regulationMetadata, 'quiz-question': quizMetadata,
  landmark: landmarkMetadata,
} satisfies Record<KnowledgeType, z.ZodType>

const bookObject = z.object({
  id,
  slug: id,
  title: z.string().min(1, tr('名稱不可空白', 'The name cannot be empty')).max(200),
  englishTitle: z.string().max(200).default(''),
  type: z.enum(KNOWLEDGE_TYPES),
  collectionIds: z.array(id).max(50).default([]),
  categoryIds: z.array(shelfId).max(50).default([]),
  tags: z.array(z.string().min(1).max(60)).max(50).default([]),
  difficulty: z.enum(DIFFICULTIES).default('beginner'),
  summary: z.string().max(2000).default(''),
  coreIdea: z.string().max(1000).default(''),
  cover: coverSchema.default({}),
  chapters: z.array(chapterSchema).max(200).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  relationships: z.array(relationshipSchema).max(200).default([]),
  references: z.array(referenceSchema).max(200).default([]),
  /** 區分已有充分證據、研究支持、假說與迷思 */
  evidence: z.array(evidenceSchema).max(100).optional(),
  /** 最後一次對照參考資料審閱內容的日期 */
  lastReviewed: isoDate.optional(),
  visualization: visualizationSchema.optional(),
  status: z.enum(['draft', 'published']).default('published'),
  createdAt: isoDate,
  updatedAt: isoDate,
  schemaVersion: z.literal(SCHEMA_VERSION),
})

/** 產生 JSON Schema 用的純結構版本（不含跨欄位檢查） */
export const bookStructureSchema = bookObject

export const bookSchema = bookObject.superRefine((book, ctx) => {
  const meta = METADATA_SCHEMAS[book.type].safeParse(book.metadata)
  if (!meta.success) {
    for (const issue of meta.error.issues) {
      ctx.addIssue({ code: 'custom', path: ['metadata', ...issue.path], message: issue.message })
    }
  }
  const seen = new Set<string>()
  book.chapters.forEach((c, i) => {
    if (seen.has(c.id)) ctx.addIssue({ code: 'custom', path: ['chapters', i, 'id'], message: tr(`章節 ID 重複：${c.id}`, `Duplicate chapter ID: ${c.id}`) })
    seen.add(c.id)
  })
  book.relationships.forEach((r, i) => {
    if (r.targetId === book.id) ctx.addIssue({ code: 'custom', path: ['relationships', i], message: tr('不可與自己建立關聯', 'A book cannot be related to itself') })
  })
})
export type KnowledgeBook = z.infer<typeof bookObject>

export const shelfSchema = z.object({
  id: shelfId,
  name: z.string().min(1, tr('書架名稱不可空白', 'The shelf name cannot be empty')).max(100),
  englishName: z.string().max(100).default(''),
  description: z.string().max(500).default(''),
})
export type Shelf = z.infer<typeof shelfSchema>

export const collectionSchema = z
  .object({
    id,
    name: z.string().min(1, tr('館藏名稱不可空白', 'The collection name cannot be empty')).max(100),
    englishName: z.string().max(100).default(''),
    icon: z.string().min(1).max(16).default('📚'),
    description: z.string().max(1000).default(''),
    color: z.string().regex(/^#[0-9a-f]{6}$/i, tr('顏色需為 #RRGGBB', 'Colors must be #RRGGBB')).default('#3f7058'),
    domain: z.string().max(60).default(''),
    order: z.number().default(1000),
    shelves: z.array(shelfSchema).max(300).default([]),
  })
  .superRefine((c, ctx) => {
    const seen = new Set<string>()
    c.shelves.forEach((s, i) => {
      if (!s.id.startsWith(`${c.id}/`)) ctx.addIssue({ code: 'custom', path: ['shelves', i, 'id'], message: tr(`書架 ID 必須以 ${c.id}/ 開頭`, `Shelf IDs must start with ${c.id}/`) })
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', path: ['shelves', i, 'id'], message: tr(`書架 ID 重複：${s.id}`, `Duplicate shelf ID: ${s.id}`) })
      seen.add(s.id)
    })
  })
export type Collection = z.infer<typeof collectionSchema>

/** 列表、搜尋與書架使用的輕量版本：不含章節全文 */
export type BookOrigin = 'builtin' | 'override' | 'custom'
export interface ChapterOutline { id: string; title: string; level?: number; length: number }
export interface BookSummary extends Omit<KnowledgeBook, 'chapters'> {
  outline: ChapterOutline[]
  origin: BookOrigin
  /** 內建版本在使用者建立 Local Override 之後又更新過 */
  upstreamChanged?: boolean
}

export function toSummary(book: KnowledgeBook, origin: BookOrigin = 'builtin'): BookSummary {
  const { chapters, ...rest } = book
  return { ...rest, origin, outline: chapters.map((c) => ({ id: c.id, title: c.title, level: c.level, length: c.content.length })) }
}

export function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((i) => tr(`${i.path.join('.') || '(root)'}：${i.message}`, `${i.path.join('.') || '(root)'}: ${i.message}`))
}
