/**
 * 歷史資料模型。每個歷史實體都是一本 KnowledgeBook，時間與空間資訊放在 metadata；
 * 這個檔案定義 metadata 的格式、歷史紀年的換算與顯示。
 *
 * 紀年：介面與內容檔使用傳統紀年（沒有西元 0 年），內部計算一律使用
 * astronomical year numbering（西元前 1 年 = 0、西元前 221 年 = -220）。
 */
import { z } from 'zod'
import { language, tr } from './i18n.ts'
import type { HistoryType, KnowledgeType } from './schema.ts'

/* ---------- 紀年 ---------- */
export interface HistoryDate { year: number; month?: number; day?: number }

export const fromBCE = (n: number): number => 1 - n
/** 傳統紀年（負數為西元前，沒有 0）→ 內部年份 */
export const toAstronomical = (historical: number): number => (historical < 0 ? historical + 1 : historical)
export const toHistorical = (year: number): number => (year <= 0 ? year - 1 : year)

const DATE = /^(?:(西元前|公元前|前|西元|公元)\s*)?(\d{1,7})(?:-(\d{1,2})(?:-(\d{1,2}))?)?\s*(?:年)?\s*(BCE|BC|CE|AD)?$/i
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/** 接受 `221 BCE`、`前221`、`1945`、`1945-08-15`；無法解讀時回傳 null */
export function parseHistoryDate(raw: unknown): HistoryDate | null {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw !== 0 ? { year: toAstronomical(raw) } : null
  if (typeof raw !== 'string') return null
  const m = DATE.exec(raw.trim().replace(/,/g, ''))
  if (!m) return null
  const n = Number(m[2])
  const bce = /前/.test(m[1] ?? '') || /^bc/i.test(m[5] ?? '')
  if (n === 0 || (bce && m[1] && m[5] && !/^bc/i.test(m[5]))) return null
  const month = m[3] ? Number(m[3]) : undefined, day = m[4] ? Number(m[4]) : undefined
  if (month !== undefined && (month < 1 || month > 12)) return null
  if (day !== undefined && (day < 1 || day > DAYS[month! - 1])) return null
  return { year: bce ? fromBCE(n) : n, ...(month ? { month } : {}), ...(day ? { day } : {}) }
}

/** 依解析度前進或後退，落在傳統紀年的整數倍上（跳過不存在的 0 年） */
export function stepYear(year: number, step: number, direction: 1 | -1): number {
  if (step <= 1) return year + direction
  const h = toHistorical(year)
  const n = direction === 1 ? (Math.floor(h / step) + 1) * step : (Math.ceil(h / step) - 1) * step
  if (n !== 0) return toAstronomical(n)
  return direction === 1 || h > 1 ? 1 : toAstronomical(-step)
}

/** 介面輸入框使用：除了 parseHistoryDate 的格式，也接受「-221」 */
export function parseYearInput(text: string): number | null {
  const s = text.trim()
  return parseHistoryDate(/^-\d+$/.test(s) ? Number(s) : s)?.year ?? null
}

/** 內部年份 → 可再次解讀的字串 */
export const yearToText = (year: number): string => (year <= 0 ? `${1 - year} BCE` : String(year))

/** 顯示用；1000 年以前的西元年份加上「西元」，避免與其他數字混淆 */
export function formatYear(year: number): string {
  const y = Math.round(year)
  if (y <= 0) return tr(`西元前 ${1 - y} 年`, `${1 - y} BCE`)
  return y < 1000 ? tr(`西元 ${y} 年`, `${y} CE`) : tr(`${y} 年`, String(y))
}
/** 時間軸刻度用的短版本 */
export const shortYear = (year: number): string => (year <= 0 ? tr(`前${1 - year}`, `${1 - year} BCE`) : String(year))

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function formatDate(d: HistoryDate): string {
  if (!d.month) return formatYear(d.year)
  if (language === 'en') return `${d.day ? `${d.day} ` : ''}${MONTHS[d.month - 1]} ${formatYear(d.year)}`
  return `${formatYear(d.year)} ${d.month} 月${d.day ? ` ${d.day} 日` : ''}`
}

/** 排序用的小數年份；只有年份的結束日期算到該年年底 */
export function toNumber(d: HistoryDate, end = false): number {
  if (!d.month) return d.year + (end ? 0.999 : 0)
  return d.year + (d.month - 1) / 12 + ((d.day ?? (end ? 31 : 1)) - 1) / 380
}

export const DATE_PRECISIONS = ['day', 'month', 'year', 'decade', 'century', 'millennium'] as const
export type DatePrecision = (typeof DATE_PRECISIONS)[number]
export const PRECISION_LABELS: Record<DatePrecision, string> = {
  day: tr('精確到日', 'To the day'), month: tr('精確到月', 'To the month'), year: tr('精確到年', 'To the year'),
  decade: tr('約略年代（十年內）', 'Approximate (within decades)'), century: tr('約略世紀', 'Approximate century'), millennium: tr('約略千年', 'Approximate millennium'),
}
export const isApproximate = (p: DatePrecision | undefined): boolean => p === 'decade' || p === 'century' || p === 'millennium'

/* ---------- 分類 ---------- */
export const EVENT_KINDS = ['politics', 'battle', 'war', 'treaty', 'exploration', 'migration', 'trade', 'religion', 'culture', 'science', 'disaster', 'society'] as const
export type EventKind = (typeof EVENT_KINDS)[number]
export const EVENT_KIND_LABELS: Record<EventKind, string> = {
  politics: tr('政治', 'Politics'), battle: tr('戰役', 'Battle'), war: tr('戰爭', 'War'), treaty: tr('條約與會議', 'Treaty or conference'), exploration: tr('探索', 'Exploration'), migration: tr('遷徙', 'Migration'),
  trade: tr('貿易', 'Trade'), religion: tr('宗教', 'Religion'), culture: tr('文化', 'Culture'), science: tr('科學與技術', 'Science and technology'), disaster: tr('災害與疫病', 'Disaster or epidemic'), society: tr('社會', 'Society'),
}
export const isConflict = (k: string | undefined): boolean => k === 'battle' || k === 'war'

export const CONFIDENCE = ['high', 'medium', 'low'] as const
export const CONFIDENCE_LABELS: Record<(typeof CONFIDENCE)[number], string> = {
  high: tr('可信度高', 'High confidence'), medium: tr('部分細節仍有爭議', 'Some details are debated'), low: tr('史料有限，年代或內容不確定', 'Limited sources; dates or details uncertain'),
}
export const ROUTE_KINDS = ['trade', 'culture', 'exploration', 'migration', 'campaign'] as const
export const ROUTE_KIND_LABELS: Record<(typeof ROUTE_KINDS)[number], string> = { trade: tr('貿易', 'Trade'), culture: tr('宗教與文化', 'Religion and culture'), exploration: tr('探索', 'Exploration'), migration: tr('遷徙', 'Migration'), campaign: tr('遠征', 'Campaign') }

export const BOUNDARY_TYPES = ['territory', 'influence', 'claimed', 'cultural'] as const
export const BOUNDARY_TYPE_LABELS: Record<(typeof BOUNDARY_TYPES)[number], string> = { territory: tr('實際控制', 'Controlled territory'), influence: tr('勢力範圍', 'Sphere of influence'), claimed: tr('宣稱領土', 'Claimed territory'), cultural: tr('文化分布', 'Cultural area') }
export const ACCURACIES = ['approximate', 'moderate', 'precise'] as const
export const ACCURACY_LABELS: Record<(typeof ACCURACIES)[number], string> = { approximate: tr('示意範圍', 'Approximate'), moderate: tr('中等精度', 'Moderate'), precise: tr('依條約或測量', 'Set by treaty or survey') }

/* ---------- metadata 格式 ---------- */
const refId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/)
/** 地區：登記的地區 ID，或 `country-` 加上 ISO 三碼 */
const regionId = z.string().regex(/^(country-[A-Z]{3}|[a-z0-9][a-z0-9-]{0,95})$/)
export const historyDateSchema = z.union([z.string().max(40), z.number().int()]).refine((v) => parseHistoryDate(v) !== null, tr('年代格式不正確。可用「221 BCE」「前221」「1945」「1945-08-15」；沒有西元 0 年', 'Invalid date. Use “221 BCE”, “1945” or “1945-08-15”. There is no year 0'))
const position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)])
const routeLine = z.array(position).min(2).max(500)
const ring = z.array(z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).rest(z.number())).min(4).max(20_000)
export const geometrySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('Polygon'), coordinates: z.array(ring).min(1).max(500) }),
  z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(z.array(ring).min(1).max(500)).min(1).max(500) }),
])
export type BoundaryGeometry = z.infer<typeof geometrySchema>
const note = z.string().max(1000).optional()

export const historyMetadata = z.looseObject({
  originalName: z.string().max(200).optional(),
  aliases: z.array(z.string().max(120)).max(30).optional(),
  startDate: historyDateSchema.optional(),
  endDate: historyDateSchema.optional(),
  datePrecision: z.enum(DATE_PRECISIONS).optional(),
  dateUncertainty: note,
  regionIds: z.array(regionId).max(40).optional(),
  polityIds: z.array(refId).max(40).optional(),
  civilizationIds: z.array(refId).max(40).optional(),
  /** [經度, 緯度] */
  coordinates: position.optional(),
  placeName: z.string().max(200).optional(),
  /** 疆界資料集（Cliopatria）中的政權名稱 */
  geometryRefs: z.array(z.string().max(120)).max(20).optional(),
  kind: z.enum(EVENT_KINDS).optional(),
  confidence: z.enum(CONFIDENCE).optional(),
  /** 1 為全球尺度就顯示，3 為放大後才顯示 */
  importance: z.number().int().min(1).max(3).optional(),
  /** 領土、敘事或年代的爭議說明 */
  disputed: note,
  /** 地點在各時期的沿革，依時間排序；沒有 endDate 表示至今 */
  stages: z.array(z.object({ startDate: historyDateSchema, endDate: historyDateSchema.optional(), text: z.string().max(1000) })).max(60).optional(),
  /** 歷史路線的主線（GeoJSON 的 LineString）；可以跨越換日線 */
  path: routeLine.optional(),
  /** 支線；與主線合起來等同 GeoJSON 的 MultiLineString */
  branches: z.array(routeLine).max(30).optional(),
  routeKind: z.enum(ROUTE_KINDS).optional(),
  /** 歷史疆界；startDate、endDate 即 validFrom、validTo */
  polityId: refId.optional(),
  geometry: geometrySchema.optional(),
  boundaryType: z.enum(BOUNDARY_TYPES).optional(),
  accuracy: z.enum(ACCURACIES).optional(),
  source: note,
  license: z.string().max(200).optional(),
}).superRefine((m, ctx) => {
  const a = parseHistoryDate(m.startDate), b = parseHistoryDate(m.endDate)
  if (a && b && toNumber(b, true) < toNumber(a)) ctx.addIssue({ code: 'custom', path: ['endDate'], message: tr('結束年代早於開始年代', 'The end date is before the start date') })
  if (m.branches?.length && !m.path) ctx.addIssue({ code: 'custom', path: ['branches'], message: tr('有支線時也要有主線', 'Branches need a main line') })
  if (b && !a) ctx.addIssue({ code: 'custom', path: ['startDate'], message: tr('有結束年代時也要填開始年代', 'A start date is needed when there is an end date') })
})
export type HistoryMetadata = z.infer<typeof historyMetadata>

/** 路線的所有線段：主線加支線。相鄰兩點的經度差超過 180° 視為跨越換日線，在 ±180° 切成兩段 */
export function routeLines(m: Pick<HistoryMetadata, 'path' | 'branches'>): [number, number][][] {
  return [...(m.path ? [m.path] : []), ...(m.branches ?? [])].flatMap((line) => {
    const out: [number, number][][] = [[]]
    line.forEach((p, i) => {
      const last = line[i - 1]
      if (last && Math.abs(p[0] - last[0]) > 180) {
        const side = last[0] > 0 ? 180 : -180
        const span = p[0] + 2 * side - last[0]
        const lat = last[1] + (span ? ((side - last[0]) / span) * (p[1] - last[1]) : 0)
        out.at(-1)!.push([side, lat])
        out.push([[-side, lat]])
      }
      out.at(-1)!.push(p)
    })
    return out
  })
}
/** 定位時要看的經緯度範圍 [西, 南, 東, 北]；沒有路線時為 null。跨越換日線的路線會占滿整張地圖，因此只取最寬的一段 */
export function routeBounds(m: Pick<HistoryMetadata, 'path' | 'branches'>): [number, number, number, number] | null {
  const lines = routeLines(m)
  if (!lines.length) return null
  const box = (list: [number, number][]): [number, number, number, number] => {
    const xs = list.map((p) => p[0]), ys = list.map((p) => p[1])
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  }
  const all = box(lines.flat())
  return all[2] - all[0] < 300 ? all : lines.map(box).reduce((a, b) => (b[2] - b[0] > a[2] - a[0] ? b : a))
}

export type Stage = NonNullable<HistoryMetadata['stages']>[number]
/** 該年份所處的沿革階段；相鄰兩段共用同一年時取較晚的一段 */
export const stageAt = (stages: readonly Stage[] | undefined, year: number): Stage | undefined =>
  stages?.findLast((s) => parseHistoryDate(s.startDate)!.year <= year && (!s.endDate || parseHistoryDate(s.endDate)!.year >= year))

export function formatSpan(m: Pick<HistoryMetadata, 'startDate' | 'endDate' | 'datePrecision'>, ongoing = false): string {
  const a = parseHistoryDate(m.startDate), b = parseHistoryDate(m.endDate)
  if (!a) return tr('年代未定', 'Date unknown')
  const about = isApproximate(m.datePrecision) ? tr('約', 'c. ') : ''
  if (!b) return about + formatDate(a) + (ongoing ? tr('至今', ' – present') : '')
  if (a.year === b.year && !b.month) return about + formatDate(a)
  return `${about}${formatDate(a)}${tr('至', ' – ')}${formatDate(b)}`
}

/* ---------- 館藏位置 ---------- */
export const HISTORY_COLLECTION = 'world-history'
const SHELF: Record<HistoryType, string> = {
  'historical-event': 'events', 'historical-person': 'people', 'historical-polity': 'polities', dynasty: 'polities', civilization: 'civilizations',
  'historical-period': 'periods', 'historical-place': 'places', 'historical-route': 'routes', 'historical-boundary': 'boundaries',
}
/** 歷史類型對應的書架；其他類型沒有預設書架 */
export const historyShelf = (type: KnowledgeType): string | undefined => (type in SHELF ? `${HISTORY_COLLECTION}/${SHELF[type as HistoryType]}` : undefined)

/* ---------- 地區 ---------- */
export const regionSchema = z.object({
  id: refId, name: z.string(), englishName: z.string(), summary: z.string().default(''), summaryEn: z.string().default(''),
  /** 歷史上的名稱 */
  names: z.array(z.string()).default([]), namesEn: z.array(z.string()).default([]),
  parent: refId.optional(),
  /** 對應的現代國家（ISO 三碼），只用於判斷地理位置 */
  countries: z.array(z.string().length(3)).default([]),
  /** [西, 南, 東, 北] */
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  neighbors: z.array(refId).default([]),
  color: z.string().default('#8a6d3b'),
})
export type Region = z.infer<typeof regionSchema>

export const tourSchema = z.object({
  id: refId, name: z.string(), englishName: z.string(), summary: z.string(), summaryEn: z.string(),
  from: historyDateSchema, to: historyDateSchema, step: z.number().int().positive(),
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  /** 疆界資料中要強調的名稱 */
  highlight: z.array(z.string()).default([]),
  /** boundaries：疆界資料足以呈現演變；events：疆界資料不足，以事件為主 */
  evidence: z.enum(['boundaries', 'events']),
  captions: z.array(z.object({ year: historyDateSchema, zh: z.string(), en: z.string(), entity: refId.optional() })).min(1),
})
export type Tour = z.infer<typeof tourSchema>
