/**
 * 跨館索引：同一個國家或地點，在其他館有哪些書。只在館藏改變時建立一次，查詢結果會快取。
 *
 * 歷史條目沒有國家欄位，以「座標落在今日哪個國家」與「小地區」推得；包含許多國家的地區（例如歐洲）不推論。
 * 每本書的國家只由 codesOf 決定，兩個方向查的是同一份對應，因此 A 列出 B 時，B 也會列出 A。
 */
import { isoCode } from '@/core/country-codes'
import { formatSpan, type Region } from '@/core/history'
import { tr } from '@/core/i18n'
import { KIND_INFO, type LandmarkMetadata } from '@/core/landmark'
import type { BookSummary } from '@/core/schema'
import { toEntity } from '@/history/engine'
import { countryAt, project, type BaseMap } from '@/history/geo'
import { hallOf, type HallId } from './halls'

type LonLat = readonly [number, number]
export interface Subject {
  /** 面板上的書；選的是國家時沒有 */
  id?: string
  codes: readonly string[]
  coords?: LonLat
}
export interface Related { book: BookSummary; note: string; linked: boolean; km?: number }
export interface TrafficOf { code: string; profile?: BookSummary; signs: number; rules: number }
export interface CrossResult { museum: Related[]; landmarks: Related[]; library: Related[]; traffic: TrafficOf[] }

/** 這個距離以內算「附近」，不受國界限制 */
export const NEAR_KM = 100
/** 地區包含的國家不超過這個數目時，才把地區的條目歸到這些國家 */
export const SMALL_REGION = 3
const RAD = Math.PI / 180
export function distanceKm([a, b]: LonLat, [c, d]: LonLat): number {
  const h = Math.sin(((d - b) * RAD) / 2) ** 2 + Math.cos(b * RAD) * Math.cos(d * RAD) * Math.sin(((c - a) * RAD) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** 底圖的海岸線較粗略，港口可能落在海上；依序往外找最近的陸地（單位：度） */
const RINGS = [0, 0.25, 0.6]
export const landAt = (base: Pick<BaseMap, 'countries'>) => ([lon, lat]: LonLat): string | undefined => {
  for (const r of RINGS) for (let i = 0; i < (r ? 8 : 1); i++) {
    const a = (i * Math.PI) / 4
    const c = countryAt(base, ...project(lon + r * Math.cos(a), lat + r * Math.sin(a)))
    if (c) return c.id
  }
  return undefined
}

interface Item { book: BookSummary; hall: 'museum' | 'landmarks'; coords?: LonLat; importance: number; start: number; note: string }
const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const list = m.get(k); if (list) list.push(v); else m.set(k, [v]) }

export class CrossIndex {
  private readonly items = new Map<string, Item>()
  private readonly codes = new Map<string, string[]>()
  private readonly byCode = new Map<string, Item[]>()
  private readonly traffic = new Map<string, TrafficOf>()
  private readonly links = new Map<string, Set<string>>()
  private readonly books: Map<string, BookSummary>
  private readonly cache = new Map<string, CrossResult>()

  constructor(books: readonly BookSummary[], regions: readonly Region[], countryAt: (at: LonLat) => string | undefined) {
    this.books = new Map(books.map((b) => [b.id, b]))
    const small = new Map(regions.filter((r) => r.countries.length <= SMALL_REGION).map((r) => [r.id, r.countries]))
    const now = new Date().getFullYear()
    for (const book of books) {
      const hall = hallOf(book.type)
      for (const r of book.relationships) if (r.targetId) { this.link(book.id, r.targetId); this.link(r.targetId, book.id) }
      if (hall === 'traffic') this.addTraffic(book)
      else if (hall === 'museum') {
        const e = toEntity(book, now)
        if (!e) continue
        const at = e.coords && countryAt(e.coords)
        this.add({ book, hall, coords: e.coords, importance: e.importance, start: e.start, note: formatSpan(e.meta, e.ongoing) },
          [...(at ? [at] : []), ...e.regionIds.flatMap((r) => (r.startsWith('country-') ? [r.slice(8)] : (small.get(r) ?? [])))])
      } else if (hall === 'landmarks') {
        const m = book.metadata as LandmarkMetadata
        const at = !m.countryCodes?.length && m.coordinates ? countryAt(m.coordinates) : undefined
        this.add({ book, hall, coords: m.coordinates, importance: m.importance ?? 2, start: 0, note: [m.country, m.kind && KIND_INFO[m.kind]?.name].filter(Boolean).join(' · ') }, m.countryCodes ?? (at ? [at] : []))
      }
    }
  }
  private link(a: string, b: string) {
    const s = this.links.get(a)
    if (s) s.add(b)
    else this.links.set(a, new Set([b]))
  }
  private add(item: Item, codes: string[]) {
    const own = [...new Set(codes.map(isoCode))]
    this.items.set(item.book.id, item)
    this.codes.set(item.book.id, own)
    for (const c of own) push(this.byCode, c, item)
  }
  private addTraffic(book: BookSummary) {
    const raw = book.metadata.countryCode
    if (typeof raw !== 'string' || !raw || book.type === 'quiz-question') return
    const code = isoCode(raw)
    const t = this.traffic.get(code) ?? { code: raw, signs: 0, rules: 0 }
    if (book.type === 'traffic-profile') t.profile = book
    else if (book.type === 'traffic-sign') t.signs++
    else if (book.type === 'traffic-rule' || book.type === 'traffic-regulation') t.rules++
    this.traffic.set(code, t)
  }

  /** 一本歷史或景觀書屬於今日哪些國家 */
  codesOf(id: string): readonly string[] { return this.codes.get(id) ?? [] }

  /** 其他館的相關資料；own 是目前所在的館，不列出 */
  related(s: Subject, own: HallId): CrossResult {
    const key = `${own}|${s.id ?? ''}|${s.codes.join(',')}|${s.coords?.join(',') ?? ''}`
    let r = this.cache.get(key)
    if (!r) this.cache.set(key, (r = this.find(s, own)))
    return r
  }
  private find(s: Subject, own: HallId): CrossResult {
    const codes = [...new Set(s.codes.map(isoCode))]
    const linked = (s.id && this.links.get(s.id)) || new Set<string>()
    const found = new Map<Item, number | undefined>()
    for (const c of codes) for (const i of this.byCode.get(c) ?? []) found.set(i, undefined)
    for (const i of this.items.values()) {
      const km = s.coords && i.coords ? distanceKm(s.coords, i.coords) : Infinity
      if (km <= NEAR_KM) found.set(i, km)
      else if (linked.has(i.book.id)) found.set(i, undefined)
    }
    const list = (hall: HallId) => (hall === own ? [] : [...found]
      .filter(([i]) => i.hall === hall && i.book.id !== s.id)
      .map(([i, km]) => ({ i, km, linked: linked.has(i.book.id) }))
      .sort((a, b) => Number(b.linked) - Number(a.linked) || (a.km ?? 1e6) - (b.km ?? 1e6) || a.i.importance - b.i.importance || a.i.start - b.i.start || (a.i.book.id < b.i.book.id ? -1 : 1))
      .map(({ i, km, linked }): Related => ({ book: i.book, note: i.note, km, linked })))
    return {
      museum: list('museum'), landmarks: list('landmarks'),
      library: [...linked].flatMap((id) => { const b = this.books.get(id); return b && own !== 'library' && hallOf(b.type) === 'library' ? [{ book: b, note: '', linked: true }] : [] }),
      traffic: own === 'traffic' ? [] : codes.flatMap((c) => this.traffic.get(c) ?? []),
    }
  }
}

export const describe = (r: Related): string => [
  r.linked && tr('有關聯', 'Linked'),
  r.km !== undefined && (r.km < 1 ? tr('同一地點', 'Same place') : tr(`距離約 ${Math.round(r.km)} 公里`, `about ${Math.round(r.km)} km away`)),
  r.note,
].filter(Boolean).join(' · ')
