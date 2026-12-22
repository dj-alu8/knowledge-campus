/**
 * Temporal Query Engine：把館藏中的歷史書籍整理成可依「時間 × 空間」查詢的索引。
 * 只在館藏改變時建立一次；移動年份時只查索引。這個檔案不依賴 DOM，可直接測試。
 */
import { isConflict, parseHistoryDate, toNumber, type HistoryMetadata, type Region } from '../core/history.ts'
import { isHistory, type BookSummary, type HistoryType, type RelationType } from '../core/schema.ts'

export interface HistoryEntity {
  id: string
  type: HistoryType
  title: string
  englishTitle: string
  summary: string
  meta: HistoryMetadata
  /** 小數年份，用於排序與時間軸位置 */
  start: number
  end: number
  /** 內部紀年的整數年份 */
  startYear: number
  endYear: number
  /** 沒有結束年代且仍在延續 */
  ongoing: boolean
  regionIds: string[]
  coords?: [number, number]
  importance: number
  kind?: string
  book: BookSummary
}
export interface Edge { from: string; to: string; type: RelationType; note?: string; perspective?: string; source?: string }

const POINT_LIKE = new Set<HistoryType>(['historical-event'])
/** 相容「上古」這類沒有年代的使用者資料：沒有開始年代就不進時間索引 */
export function toEntity(book: BookSummary, now: number): HistoryEntity | null {
  if (!isHistory(book.type)) return null
  const meta = book.metadata as HistoryMetadata
  const a = parseHistoryDate(meta.startDate), b = parseHistoryDate(meta.endDate)
  if (!a) return null
  const ongoing = !b && !POINT_LIKE.has(book.type)
  const last = b ?? (ongoing ? { year: now } : a)
  return {
    id: book.id, type: book.type, title: book.title, englishTitle: book.englishTitle, summary: book.summary, meta,
    start: toNumber(a), end: toNumber(last, true), startYear: a.year, endYear: last.year, ongoing,
    regionIds: meta.regionIds ?? [], coords: meta.coordinates, importance: meta.importance ?? 2, kind: meta.kind, book,
  }
}

const BUCKET = 100
const CELL = 10
/** 更早的年代全部放在同一格，避免史前時代產生數百個空格 */
const FLOOR = -40
const bucketOf = (year: number) => Math.max(FLOOR, Math.floor(year / BUCKET))
const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => {
  const list = m.get(k)
  if (list) list.push(v)
  else m.set(k, [v])
}

export class HistoryIndex {
  readonly entities: HistoryEntity[]
  readonly byId: Map<string, HistoryEntity>
  /** 依開始時間排序 */
  readonly events: HistoryEntity[]
  readonly regions: Region[]
  readonly regionById: Map<string, Region>
  readonly edges: Edge[]
  private buckets = new Map<number, HistoryEntity[]>()
  private cells = new Map<string, HistoryEntity[]>()
  private outgoing = new Map<string, Edge[]>()
  private incoming = new Map<string, Edge[]>()
  /** 最長的事件跨度，用來決定往前找多遠 */
  private longest = 0

  constructor(books: BookSummary[], regions: Region[], now = new Date().getFullYear()) {
    this.regions = regions
    this.regionById = new Map(regions.map((r) => [r.id, r]))
    this.entities = books.flatMap((b) => toEntity(b, now) ?? []).sort((a, b) => a.start - b.start || a.end - b.end)
    this.byId = new Map(this.entities.map((e) => [e.id, e]))
    this.events = this.entities.filter((e) => e.type === 'historical-event')
    for (const e of this.events) this.longest = Math.max(this.longest, e.end - e.start)
    for (const e of this.entities) {
      for (let b = bucketOf(e.startYear); b <= bucketOf(e.endYear); b++) push(this.buckets, b, e)
      if (e.coords) push(this.cells, `${Math.floor(e.coords[0] / CELL)},${Math.floor(e.coords[1] / CELL)}`, e)
    }
    this.edges = books.flatMap((b) => b.relationships.flatMap((r) => (r.targetId ? [{ from: b.id, to: r.targetId, type: r.type, note: r.note, perspective: r.perspective, source: r.source }] : [])))
    for (const e of this.edges) {
      push(this.outgoing, e.from, e)
      push(this.incoming, e.to, e)
    }
  }

  /** 該年份存在的實體；types 省略時回傳所有類型 */
  getEntitiesAtYear(year: number, types?: readonly HistoryType[]): HistoryEntity[] {
    return (this.buckets.get(bucketOf(year)) ?? []).filter((e) => e.startYear <= year && e.endYear >= year && (!types || types.includes(e.type)))
  }

  /** 與 [from, to] 重疊的事件，依時間排序 */
  getEventsInRange(from: number, to: number, regionId?: string): HistoryEntity[] {
    const scope = regionId ? this.scopeOf(regionId) : null
    const out: HistoryEntity[] = []
    for (let i = this.lowerBound(from - this.longest); i < this.events.length; i++) {
      const e = this.events[i]
      if (e.startYear > to) break
      if (e.endYear >= from && (!scope || e.regionIds.some((r) => scope.has(r)))) out.push(e)
    }
    return out
  }
  private lowerBound(start: number): number {
    let lo = 0, hi = this.events.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (this.events[mid].start < start) lo = mid + 1
      else hi = mid
    }
    return lo
  }

  /** 使用者新增、該年份有效的疆界。內建疆界由 BoundaryStore.at() 依年代載入 */
  getBoundariesAtYear(year: number): HistoryEntity[] {
    return this.getEntitiesAtYear(year, ['historical-boundary']).filter((e) => e.meta.geometry)
  }

  /** 地區本身、其下層地區；country-XXX 只包含自己 */
  scopeOf(regionId: string): Set<string> {
    const out = new Set([regionId])
    for (let grew = true; grew; ) {
      grew = false
      for (const r of this.regions) if (r.parent && out.has(r.parent) && !out.has(r.id)) grew = !!out.add(r.id)
    }
    return out
  }
  /** 包含某個現代國家位置的地區，範圍小的在前 */
  regionsOfCountry(iso: string): Region[] {
    return this.regions.filter((r) => r.countries.includes(iso)).sort((a, b) => a.countries.length - b.countries.length)
  }

  /**
   * timeline 是地區時間線：時期，加上以這個地區為核心的王朝、政權與文明。
   * 與某個時期幾乎等長的政權（例如鎌倉幕府與鎌倉時代）不重複列出。
   */
  getHistoryByRegion(regionId: string): { timeline: HistoryEntity[]; periods: HistoryEntity[]; events: HistoryEntity[]; polities: HistoryEntity[]; people: HistoryEntity[]; places: HistoryEntity[] } {
    const scope = this.scopeOf(regionId)
    // 時期只列直接屬於這個地區的，避免下層地區的分期混入
    const mine = this.entities.filter((e) => e.regionIds.some((r) => scope.has(r)))
    const pick = (...types: HistoryType[]) => mine.filter((e) => types.includes(e.type))
    const periods = pick('historical-period').filter((e) => e.regionIds.includes(regionId))
    const same = (a: HistoryEntity, b: HistoryEntity) => (Math.min(a.end, b.end) - Math.max(a.start, b.start)) / (Math.max(a.end, b.end) - Math.min(a.start, b.start)) > 0.8
    const core = pick('dynasty', 'historical-polity', 'civilization').filter((e) => e.regionIds[0] === regionId && !periods.some((p) => same(p, e)))
    return {
      timeline: [...periods, ...core].sort((a, b) => a.start - b.start || b.end - a.end), periods, events: pick('historical-event'),
      polities: pick('historical-polity', 'dynasty', 'civilization'), people: pick('historical-person'), places: pick('historical-place', 'historical-route'),
    }
  }

  /** 其他地區同時發生的事件，時間最接近的在前。只表示時間相近，不代表有因果關係 */
  getContemporaryEvents(id: string, tolerance?: number, limit = 8, at?: number): HistoryEntity[] {
    const found = this.byId.get(id)
    if (!found) return []
    // 延續很久的城市、政權以目前年份為準，不用整段存續期間
    const e = at === undefined ? found : { ...found, start: at, end: at + 0.999, startYear: at, endYear: at }
    const span = tolerance ?? (e.startYear < -1000 ? 200 : e.startYear < 1000 ? 60 : e.startYear < 1800 ? 15 : 4)
    const mine = new Set(e.regionIds)
    const distance = (x: HistoryEntity) => Math.max(0, x.start - e.end, e.start - x.end)
    return this.getEventsInRange(e.startYear - span, e.endYear + span)
      .filter((x) => x.id !== id && !x.regionIds.some((r) => mine.has(r)))
      .sort((a, b) => distance(a) - distance(b) || a.importance - b.importance || Math.abs(a.start - e.start) - Math.abs(b.start - e.start))
      .slice(0, limit)
  }

  /** 某地區在該年份前後的事件；愈早的年代資料愈疏，範圍放得愈寬 */
  getEventsAround(year: number, regionId: string, limit = 6): HistoryEntity[] {
    const span = year < -1000 ? 300 : year < 1000 ? 100 : year < 1800 ? 40 : 12
    const gap = (e: HistoryEntity) => Math.max(0, e.start - year, year - e.end)
    return this.getEventsInRange(year - span, year + span, regionId).sort((a, b) => gap(a) - gap(b) || a.importance - b.importance).slice(0, limit).sort((a, b) => a.start - b.start)
  }

  /** 與某個實體或地區相關的文明 */
  getRelatedCivilizations(id: string): HistoryEntity[] {
    const e = this.byId.get(id)
    const all = this.entities.filter((x) => x.type === 'civilization')
    if (!e) {
      const scope = this.scopeOf(id)
      return all.filter((c) => c.regionIds.some((r) => scope.has(r)))
    }
    const linked = new Set([...(e.meta.civilizationIds ?? []), ...this.edgesOf(id).flatMap((x) => [x.from, x.to])])
    return all.filter((c) => c.id !== id && (linked.has(c.id) || (c.start <= e.end && c.end >= e.start && c.regionIds.some((r) => e.regionIds.includes(r)))))
  }

  /** 某地點附近的實體（度），使用空間格網 */
  near([lon, lat]: [number, number], radius: number): HistoryEntity[] {
    const out: HistoryEntity[] = []
    const c = (v: number) => Math.floor(v / CELL)
    for (let x = c(lon - radius); x <= c(lon + radius); x++) for (let y = c(lat - radius); y <= c(lat + radius); y++) {
      for (const e of this.cells.get(`${x},${y}`) ?? []) if (Math.hypot(e.coords![0] - lon, e.coords![1] - lat) <= radius) out.push(e)
    }
    return out
  }

  edgesOf(id: string): Edge[] { return [...(this.outgoing.get(id) ?? []), ...(this.incoming.get(id) ?? [])] }
  outgoingOf(id: string): Edge[] { return this.outgoing.get(id) ?? [] }
  incomingOf(id: string): Edge[] { return this.incoming.get(id) ?? [] }

  /** 事件密度：把 [from, to] 分成 bins 格，回傳每格與之重疊的事件開始數 */
  density(from: number, to: number, bins: number, regionId?: string): number[] {
    const out = new Array<number>(bins).fill(0)
    const scope = regionId ? this.scopeOf(regionId) : null
    for (let i = this.lowerBound(from); i < this.events.length && this.events[i].start < to; i++) {
      const e = this.events[i]
      if (!scope || e.regionIds.some((r) => scope.has(r))) out[Math.min(bins - 1, Math.floor(((e.start - from) / (to - from)) * bins))]++
    }
    return out
  }
  /** 下一個或上一個事件的開始年 */
  stepEvent(year: number, direction: 1 | -1, regionId?: string): HistoryEntity | undefined {
    const scope = regionId ? this.scopeOf(regionId) : null
    const list = scope ? this.events.filter((e) => e.regionIds.some((r) => scope.has(r))) : this.events
    return direction === 1 ? list.find((e) => e.startYear > year) : list.findLast((e) => e.startYear < year)
  }
}
export const isConflictEvent = (e: HistoryEntity): boolean => e.type === 'historical-event' && isConflict(e.kind)

/* ---------- 因果圖與平行歷史 ---------- */
/** from → to 表示 from 在前、影響 to 的關聯；succeeds 的方向相反 */
export const FORWARD: readonly RelationType[] = ['causes', 'contributes-to', 'influences', 'precedes']
export interface Flow { edge: Edge; other: HistoryEntity }

export function flows(index: HistoryIndex, id: string): { before: Flow[]; after: Flow[] } {
  const before = new Map<string, Flow>(), after = new Map<string, Flow>()
  // 同一對條目有多種關聯時，保留說明較完整的一筆
  const put = (m: Map<string, Flow>, edge: Edge, otherId: string) => {
    const other = index.byId.get(otherId)
    if (!other) return
    const old = m.get(otherId)
    if (!old || rank(edge) < rank(old.edge)) m.set(otherId, { edge, other })
  }
  const rank = (e: Edge) => FORWARD.indexOf(e.type) + (e.type === 'succeeds' ? 5 : 0) - (e.note ? 0.5 : 0)
  for (const e of index.edgesOf(id)) {
    const outgoing = e.from === id
    if (FORWARD.includes(e.type)) put(outgoing ? after : before, e, outgoing ? e.to : e.from)
    else if (e.type === 'succeeds') put(outgoing ? before : after, e, outgoing ? e.to : e.from)
  }
  const sort = (m: Map<string, Flow>) => [...m.values()].sort((a, b) => a.other.start - b.other.start)
  return { before: sort(before), after: sort(after) }
}

/** 時期重疊時往下排一列；被包含的時期自然落在外層時期的下方 */
export function lanes(list: HistoryEntity[]): HistoryEntity[][] {
  const rows: HistoryEntity[][] = []
  for (const e of [...list].sort((a, b) => a.start - b.start || b.end - a.end)) {
    const row = rows.find((r) => r.at(-1)!.end <= e.start + 0.999)
    if (row) row.push(e)
    else rows.push([e])
  }
  return rows
}

/* ---------- 時間軸的大分期 ---------- */
/** 只用於時間軸導覽的概略分期；各地區真正的分期見地區時間線 */
export const ERAS = [
  { id: 'prehistory', zh: '史前', en: 'Prehistory', from: -29999, to: -2999 },
  { id: 'ancient', zh: '古代', en: 'Ancient', from: -2999, to: 500 },
  { id: 'medieval', zh: '中古', en: 'Medieval', from: 500, to: 1500 },
  { id: 'early-modern', zh: '近世', en: 'Early modern', from: 1500, to: 1800 },
  { id: 'modern', zh: '近代', en: 'Modern', from: 1800, to: 1945 },
  { id: 'contemporary', zh: '當代', en: 'Contemporary', from: 1945, to: 2100 },
] as const
