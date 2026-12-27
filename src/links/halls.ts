/**
 * 「館」登記處：每個知識家族屬於哪一館，以及一本書在該館的位置。
 * 全站搜尋的分組與跨館連結共用；新增家族沒有補上時，型別檢查會失敗。
 */
import { familyOf, type FamilyId } from '@/core/families'
import { parseHistoryDate } from '@/core/history'
import { tr } from '@/core/i18n'
import type { BookSummary, KnowledgeType } from '@/core/schema'

export type HallId = 'library' | 'museum' | 'landmarks' | 'traffic'
export const HALL_NAMES: Record<HallId, string> = {
  library: tr('圖書館', 'Library'), museum: tr('世界歷史博物館', 'World History Museum'), landmarks: tr('世界景觀', 'World Landmarks'), traffic: tr('交通圖鑑', 'Traffic Atlas'),
}
const HALL_OF: Record<FamilyId, HallId> = { general: 'library', science: 'library', history: 'museum', landmark: 'landmarks', traffic: 'traffic' }
export const hallOf = (type: KnowledgeType): HallId => HALL_OF[familyOf(type)]

type Located = Pick<BookSummary, 'id' | 'slug' | 'type' | 'metadata'>
/** 書在地圖上的網址；資料不足以放上地圖（沒有年代或座標）時沒有 */
export function mapHref(b: Located): string | undefined {
  const m = b.metadata
  const hall = hallOf(b.type)
  if (hall === 'museum' && parseHistoryDate(m.startDate)) return `/museum?e=${encodeURIComponent(b.id)}`
  if (hall === 'landmarks' && Array.isArray(m.coordinates)) return `/atlas/landmarks?id=${encodeURIComponent(b.id)}`
  if (b.type === 'traffic-profile' && typeof m.countryCode === 'string') return `/atlas?c=${encodeURIComponent(m.countryCode)}`
  return undefined
}
/** 點選後前往的位置：有地圖就到地圖，否則打開書 */
export const hrefOf = (b: Located): string => mapHref(b) ?? `/book/${b.slug}`
