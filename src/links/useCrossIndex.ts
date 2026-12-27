/** 各館面板共用同一份跨館索引；館藏或底圖沒有變動時不重建。 */
import { regions } from 'virtual:kc/history'
import { useMemo } from 'react'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import type { BaseMap } from '@/history/geo'
import { CrossIndex, landAt } from './engine'

let last: { books: readonly BookSummary[]; base: BaseMap; index: CrossIndex } | null = null
export function useCrossIndex(base: BaseMap | null): CrossIndex | null {
  const { published } = useStore()
  return useMemo(() => {
    if (!base) return null
    if (last?.books !== published || last.base !== base) last = { books: published, base, index: new CrossIndex(published, regions, landAt(base)) }
    return last.index
  }, [published, base])
}
