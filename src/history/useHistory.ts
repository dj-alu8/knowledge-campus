/** 歷史頁面共用：索引、底圖與該年份的疆界。 */
import { regions, tours } from 'virtual:kc/history'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '@/data/store'
import { bookBoundary, boundaryStore, type Boundary } from './boundaries'
import { HistoryIndex } from './engine'
import { loadBaseMap, type BaseMap } from './geo'

export { regions, tours }

export function useHistoryIndex(): HistoryIndex {
  const { published } = useStore()
  return useMemo(() => new HistoryIndex(published, regions), [published])
}

export interface BaseMapState { base: BaseMap | null; error: string | null; retry(): void }
export function useBaseMap(): BaseMapState {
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
    const leave = new AbortController()
    boundaryStore.at(year, leave.signal).then(
      (rows) => {
        if (leave.signal.aborted) return
        setState((s) => (s.ready !== null && same(s.rows, rows) ? { ...s, ready: year, error: null } : { rows, ready: year, error: null }))
        // 使用者開啟省流量模式時不預載
        if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) boundaryStore.prefetchAround(year)
      },
      (e: unknown) => { if (!leave.signal.aborted) setState({ rows: NONE, ready: year, error: String(e) }) },
    )
    return () => leave.abort()
  }, [year])
  const own = useMemo(() => index.getBoundariesAtYear(year).flatMap((e) => bookBoundary(e) ?? []), [index, year])
  return useMemo(() => (own.length ? { ...state, rows: [...state.rows, ...own] } : state), [state, own])
}
const same = (a: Boundary[], b: Boundary[]) => a.length === b.length && a.every((x, i) => x === b[i])
