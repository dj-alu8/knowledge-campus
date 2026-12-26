/**
 * 博物館的選取狀態：地圖強調誰、面板顯示什麼。每個動作都回傳完整的新狀態，
 * 因此換選別的東西時，不會留下前一次的清單、時期或強調。
 */
import type { Region } from '../core/history.ts'
import type { HistoryEntity, HistoryIndex } from './engine'
import type { Country } from './geo'
import type { Pick } from './MapCanvas'
import type { Place } from './panels'

export interface Selection {
  entityId?: string
  place: Place | null
  /** 同一地點、放大也分不開的多個項目 */
  many: HistoryEntity[] | null
  periodId?: string
  /** 地圖上強調的疆界名稱 */
  focusKeys: string[]
}
export const NOTHING: Selection = { place: null, many: null, focusKeys: [] }

/** 打開條目；保留所在地區，關閉條目後可以回去 */
export const chooseEntity = (s: Selection, e: HistoryEntity): Selection => ({
  ...s, entityId: e.id, many: null, focusKeys: e.type === 'historical-event' || e.type === 'historical-person' ? [] : (e.meta.geometryRefs ?? []),
})
export const chooseRegion = (region: Region): Selection => ({ ...NOTHING, place: { region, boundaries: [] } })
export const chooseCountry = (index: HistoryIndex, country: Country): Selection => ({ ...NOTHING, place: { country, region: index.regionsOfCountry(country.id)[0], boundaries: [] } })
/** 點地圖上的一點；點到海洋等於取消選取 */
export function choosePoint(index: HistoryIndex, p: Pick): Selection {
  if (!p.country && !p.boundaries.length) return NOTHING
  return { ...NOTHING, place: { region: p.country && index.regionsOfCountry(p.country.id)[0], country: p.country, boundaries: p.boundaries, lonlat: p.lonlat }, focusKeys: p.boundaries[0] ? [p.boundaries[0].key] : [] }
}
/** 只在地圖上強調，不開面板：搜尋到的政權，或歷史播放的主角 */
export const highlightOnly = (keys: string[]): Selection => ({ ...NOTHING, focusKeys: keys })
export const chooseMany = (s: Selection, many: HistoryEntity[]): Selection => ({ ...s, many, entityId: undefined })
/** 再選一次同一個時期就取消 */
export const togglePeriod = (s: Selection, e: HistoryEntity): Selection => (s.periodId === e.id ? { ...s, periodId: undefined } : { ...s, periodId: e.id, focusKeys: e.meta.geometryRefs ?? [] })
export const leavePlace = (s: Selection): Selection => ({ ...s, place: null, periodId: undefined })
export const clearFocus = (s: Selection): Selection => ({ ...s, focusKeys: [] })
export const backToPlace = (s: Selection): Selection => ({ ...s, entityId: undefined })
/** 從地區打開的條目先回到地區，其他情況全部關閉 */
export const closePanel = (s: Selection): Selection => (s.entityId && s.place && !s.many ? backToPlace(s) : NOTHING)

/** 面板的優先順序：多個項目 → 條目 → 地點 */
export const panelOf = (s: Selection): 'many' | 'entity' | 'place' | null => (s.many ? 'many' : s.entityId ? 'entity' : s.place ? 'place' : null)
