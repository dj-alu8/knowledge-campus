/** 景觀地圖的資料：由書籍的 metadata 取得，並負責篩選。 */
import { language } from '@/core/i18n'
import { KIND_INFO, LANDMARK_KINDS, landmarkMetadata, type LandmarkPhotoData, type LandmarkContinent, type LandmarkKind, type LandmarkMetadata, type LandmarkSpec } from '@/core/landmark'
import type { BookSummary } from '@/core/schema'
import type { MapItem } from '@/history/markers'

export interface Landmark extends MapItem {
  slug: string
  englishTitle: string
  summary: string
  kind?: LandmarkKind
  continent?: LandmarkContinent
  country: string
  codes: string[]
  formed?: string
  unescoId?: number
  photo?: LandmarkPhotoData
  photoCaption?: string
  specs: LandmarkSpec[]
  highlight?: string
  pin: { color: string; note: string; glyph?: string }
  book: BookSummary
}
export interface LandmarkFilter { q?: string; kinds?: ReadonlySet<string>; continent?: string; heritage?: boolean }

const OTHER = '#5b5f55'
/** 使用者自建的景點可能缺欄位；缺座標的只出現在清單 */
export function toLandmarks(books: readonly BookSummary[]): Landmark[] {
  return books.filter((b) => b.type === 'landmark').map((b): Landmark => {
    const m: Partial<LandmarkMetadata> = landmarkMetadata.safeParse(b.metadata).data ?? {}
    return {
      id: b.id, slug: b.slug, type: b.type, title: b.title, englishTitle: b.englishTitle, summary: b.coreIdea || b.summary, book: b,
      kind: m.kind, continent: m.continent, country: m.country ?? '', codes: m.countryCodes ?? [], formed: m.formed, unescoId: m.unescoId, photo: m.photo, photoCaption: m.photoCaption, specs: (m.specs ?? []).filter((s) => s.value), highlight: m.highlight, coords: m.coordinates,
      importance: m.importance ?? 2, start: 0, pin: { color: m.kind ? KIND_INFO[m.kind].color : OTHER, glyph: m.kind && KIND_INFO[m.kind].glyph, note: [m.country, m.kind && KIND_INFO[m.kind].name].filter(Boolean).join(' · ') },
    }
  }).sort((a, b) => a.importance - b.importance || a.title.localeCompare(b.title, language === 'en' ? 'en' : 'zh-Hant'))
}

export function filterLandmarks(all: readonly Landmark[], f: LandmarkFilter): Landmark[] {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  return all.filter((l) => {
    if (f.kinds?.size && !(l.kind && f.kinds.has(l.kind))) return false
    if (f.continent && l.continent !== f.continent) return false
    if (f.heritage && !l.unescoId) return false
    const text = `${l.title} ${l.englishTitle} ${l.codes.join(' ')} ${l.pin.note}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

export const countKinds = (items: readonly Landmark[]) => new Map(LANDMARK_KINDS.map((k) => [k, items.filter((l) => l.kind === k).length]))

/** 小數兩位；景點座標不需要更細 */
export const formatLonLat = ([lon, lat]: readonly [number, number]) =>
  `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`
