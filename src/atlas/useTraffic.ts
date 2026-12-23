/** 把建置時的共用資料接到 TrafficIndex；語言在載入時決定，所以只需要做一次。 */
import { countries, markingKinds, semantics, world } from 'virtual:kc/traffic'
import { useMemo } from 'react'
import { language } from '@/core/i18n'
import type { BookSummary } from '@/core/schema'
import type { Semantic } from '@/core/traffic'
import { useStore } from '@/data/store'
import { TrafficIndex, type TrafficBase } from './engine'

const en = language === 'en'
/** 底圖（Natural Earth）對少數地區使用自己的代碼 */
const MAP_CODES: Record<string, string> = { SDS: 'SSD', SAH: 'ESH', PSX: 'PSE', ALD: 'ALA', KOS: 'XKS' }
export const base: TrafficBase = {
  countries: countries.map((c) => (en ? { ...c, name: c.englishName } : c)),
  semantics: new Map(Object.entries(semantics).map(([id, s]): [string, Semantic] => [id, { category: s[0], name: s[en ? 2 : 1], meaning: s[en ? 4 : 3], similar: s[5] }])),
  markingKinds: new Map(Object.entries(markingKinds).map(([id, s]) => [id, s[en ? 1 : 0]])),
  world: { ...world, ...Object.fromEntries(Object.entries(MAP_CODES).flatMap(([map, iso]) => (world[iso] ? [[map, world[iso]]] : []))) },
}
/** 多個頁面與元件共用同一份索引，書籍沒有變動時不重建 */
let last: { books: readonly BookSummary[]; index: TrafficIndex } | null = null
const indexFor = (books: readonly BookSummary[]) => {
  if (last?.books !== books) last = { books, index: new TrafficIndex(books, base) }
  return last.index
}
export function useTraffic(): TrafficIndex {
  const { published } = useStore()
  return useMemo(() => indexFor(published), [published])
}
