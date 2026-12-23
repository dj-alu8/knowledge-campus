/** 歷史頁面共用：索引、底圖與該年份的疆界。 */
import { regions, tours } from 'virtual:kc/history'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '@/data/store'
import { bookBoundary, boundaryStore, type Boundary } from './boundaries'
import { HistoryIndex } from './engine'
import { loadBaseMap, type BaseMap } from './geo'

export { regions, tours }

/** 延後寫入網址前確認還在同一頁：前往新頁時，舊頁在新頁載入完成前仍會掛載，此時改寫網址會把人拉回來 */
export const stillAt = (path: string): boolean => window.location.hash.replace(/^#/, '').split('?')[0] === path

/** 目前網址的查詢參數。react-router 的 setParams(old) 給的是上次繪製時的值，重繪前連續更新會蓋掉前一次，所以從網址重新讀取 */
export const liveParams = (): URLSearchParams => new URLSearchParams(window.location.hash.split('?')[1] ?? '')

export function useHistoryIndex(): HistoryIndex {
  const { published } = useStore()
  return useMemo(() => new HistoryIndex(published, regions), [published])
}

export function useBaseMap(): { base: BaseMap | null; error: string | null; retry(): void } {
  const [base, setBase] = useState<BaseMap | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let alive = true
    setError(null)
    loadBaseMap().then((b) => alive && setBase(b), (e: unknown) => alive && setError(String(e)))
    return () => { alive = false }
  }, [turn])
  return { base, error, retry: () => setTurn((n) => n + 1) }
}

const NONE: Boundary[] = []
/** 載入期間保留前一年的畫面，loading 用來標示；ready 是目前畫面真正對應的年份 */
export function useBoundaries(index: HistoryIndex, year: number): { rows: Boundary[]; ready: number | null; error: string | null } {
  const [state, setState] = useState<{ rows: Boundary[]; ready: number | null; error: string | null }>({ rows: NONE, ready: null, error: null })
  useEffect(() => {
    let alive = true
    boundaryStore.at(year).then(
      (rows) => alive && setState((s) => (s.ready !== null && same(s.rows, rows) ? { ...s, ready: year, error: null } : { rows, ready: year, error: null })),
      (e: unknown) => alive && setState({ rows: NONE, ready: year, error: String(e) }),
    )
    return () => { alive = false }
  }, [year])
  const own = useMemo(() => index.getBoundariesAtYear(year).flatMap((e) => bookBoundary(e) ?? []), [index, year])
  return useMemo(() => (own.length ? { ...state, rows: [...state.rows, ...own] } : state), [state, own])
}
const same = (a: Boundary[], b: Boundary[]) => a.length === b.length && a.every((x, i) => x === b[i])
