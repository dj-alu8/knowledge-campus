import { describe, expect, it } from 'vitest'
import type { Region } from '@/core/history'
import type { HistoryEntity, HistoryIndex } from '@/history/engine'
import type { Country } from '@/history/geo'
import * as choose from '@/history/selection'
import { NOTHING, panelOf, type Selection } from '@/history/selection'

const region = { id: 'japan' } as Region
const country = { id: 'CAN' } as Country
const index = { regionsOfCountry: () => [region] } as unknown as HistoryIndex
const entity = (id: string, type = 'historical-polity', geometryRefs?: string[]) => ({ id, type, meta: { geometryRefs } }) as unknown as HistoryEntity
const items = [entity('a'), entity('b')]
/** 什麼都選過的狀態 */
const busy: Selection = { entityId: undefined, place: { region, boundaries: [] }, many: items, periodId: 'edo', focusKeys: ['Tokugawa'] }

describe('博物館的選取狀態', () => {
  it('換選地區、國家、地圖上的一點或政權時，不留下前一次的清單、時期與強調', () => {
    const point = { lonlat: [0, 0] as [number, number], country, boundaries: [] }
    for (const next of [choose.chooseRegion(region), choose.chooseCountry(index, country), choose.choosePoint(index, point)]) {
      expect(next).toMatchObject({ many: null, focusKeys: [] })
      expect(next.periodId ?? next.entityId).toBeUndefined()
      expect(panelOf(next)).toBe('place')
    }
    expect(choose.highlightOnly(['Yuan'])).toEqual({ ...NOTHING, focusKeys: ['Yuan'] })
    expect(choose.choosePoint(index, { lonlat: [0, 0], boundaries: [] })).toEqual(NOTHING)
  })
  it('從地區打開條目，關閉後先回到地區，再關閉才清空', () => {
    const opened = choose.chooseEntity(choose.chooseRegion(region), entity('yuan', 'dynasty', ['Yuan']))
    expect([panelOf(opened), opened.focusKeys]).toEqual(['entity', ['Yuan']])
    const back = choose.closePanel(opened)
    expect(panelOf(back)).toBe('place')
    expect(choose.closePanel(back)).toEqual(NOTHING)
  })
  it('多個項目優先顯示；打開其中一項後清單消失，直接關閉則全部清空', () => {
    expect(panelOf(choose.chooseMany(choose.chooseEntity(NOTHING, items[0]), items))).toBe('many')
    expect(panelOf(choose.chooseEntity(busy, items[0]))).toBe('entity')
    expect(choose.closePanel(busy)).toEqual(NOTHING)
  })
  it('事件不強調疆界；再選一次同一個時期就取消', () => {
    expect(choose.chooseEntity(busy, entity('w', 'historical-event', ['X'])).focusKeys).toEqual([])
    const p = entity('meiji', 'historical-period', ['Japan'])
    const on = choose.togglePeriod(busy, p)
    expect([on.periodId, on.focusKeys]).toEqual(['meiji', ['Japan']])
    expect(choose.togglePeriod(on, p).periodId).toBeUndefined()
    expect(choose.leavePlace(on)).toMatchObject({ place: null, periodId: undefined })
  })
})
