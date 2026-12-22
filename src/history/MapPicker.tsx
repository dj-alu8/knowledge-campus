/** 內容工作室使用的地圖：點選座標、畫路線，或檢查匯入的疆界。畫面與博物館共用同一張地圖。 */
import { Undo2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Dialog, DialogHeader, Loading } from '@/app/ui'
import { formatYear, parseHistoryDate, type HistoryMetadata } from '@/core/history'
import { plural, tr } from '@/core/i18n'
import type { BookSummary, HistoryType } from '@/core/schema'
import { bookBoundary } from './boundaries'
import { toEntity, type HistoryEntity } from './engine'
import { boxToBbox } from './geo'
import { MapCanvas, type MapHandle, type Pick } from './MapCanvas'
import type { Layer } from './style'
import { useBaseMap, useBoundaries, useHistoryIndex } from './useHistory'

type Point = [number, number]
export interface Picked { point?: Point; path?: Point[]; country?: string }
const LAYERS = new Set<Layer>(['terrain', 'modern', 'polities', 'cities', 'trade', 'routes'])
const NONE = new Set<string>()
const round = (v: number) => Math.round(v * 1000) / 1000
/** 尚未儲存的內容，借用地圖的標記與路線畫法 */
const draft = (type: HistoryType, title: string, metadata: Record<string, unknown>): HistoryEntity => toEntity({ id: 'draft', slug: 'draft', type, title, englishTitle: '', summary: '', metadata: { ...metadata, importance: 1 } } as unknown as BookSummary, 2100)!

export default function MapPicker({ mode, title, meta, readOnly, onDone, onClose }: { mode: 'point' | 'path'; title: string; meta: HistoryMetadata; readOnly?: boolean; onDone(v: Picked): void; onClose(): void }) {
  const { base, error } = useBaseMap()
  const index = useHistoryIndex()
  const map = useRef<MapHandle>(null)
  const [point, setPoint] = useState<Point | undefined>(meta.coordinates as Point | undefined)
  const [path, setPath] = useState<Point[]>((meta.path as Point[] | undefined) ?? [])
  const [country, setCountry] = useState<string>()
  const date = parseHistoryDate(meta.startDate)
  const year = date?.year ?? 2000
  const { rows } = useBoundaries(index, year)
  const name = title || tr('新的歷史資料', 'New entry')
  const start = meta.startDate ?? 2000
  const own = useMemo(() => (readOnly && meta.geometry ? bookBoundary(draft('historical-boundary', name, { startDate: start, geometry: meta.geometry })) : null), [readOnly, meta.geometry, name, start])

  const placed = useRef(false)
  useEffect(() => {
    if (!base || placed.current) return
    const id = setTimeout(() => {
      placed.current = true
      if (own) map.current?.fit(boxToBbox(own.shape.box))
      else if (mode === 'path' && path.length > 1) map.current?.fit([Math.min(...path.map((p) => p[0])), Math.min(...path.map((p) => p[1])), Math.max(...path.map((p) => p[0])), Math.max(...path.map((p) => p[1]))])
      else if (point) map.current?.fit([point[0] - 9, point[1] - 6, point[0] + 9, point[1] + 6])
      else {
        const region = index.regionById.get(meta.regionIds?.[0] ?? '')
        if (region) map.current?.fit(region.bbox)
      }
    }, 60)
    return () => clearTimeout(id)
  }, [base, own, mode, path, point, index, meta.regionIds])

  const pick = (p: Pick) => {
    if (readOnly) return
    const at: Point = [round(p.lonlat[0]), round(p.lonlat[1])]
    if (mode === 'path') setPath((list) => [...list, at])
    else setPoint(at)
    setCountry((c) => (mode === 'path' ? c ?? p.country?.id : p.country?.id))
  }
  const markers = useMemo(() => {
    if (mode === 'path') return path.map((coordinates, i) => ({ ...draft('historical-place', String(i + 1), { startDate: start, coordinates }), id: `draft-${i}` }))
    return point ? [draft('historical-place', name, { startDate: start, coordinates: point })] : []
  }, [mode, path, point, name, start])
  const routes = useMemo(() => (mode === 'path' && path.length > 1 ? [draft('historical-route', name, { startDate: start, path, routeKind: meta.routeKind })] : []), [mode, path, name, start, meta.routeKind])
  const ready = mode === 'path' ? path.length > 1 : !!point

  const heading = readOnly ? tr('檢查疆界', 'Check the boundary') : mode === 'path' ? tr('依序點選路線經過的地方', 'Click the places along the route, in order') : tr('點選地點', 'Pick a place')
  return (
    <Dialog label={heading} onClose={onClose}>
      <DialogHeader title={heading} onClose={onClose} />
      <div className="p-4">
        <p className="mb-2 text-sm text-ink-2">{tr(`背景是${formatYear(year)}的疆界，僅供參考。`, `The background shows borders in ${formatYear(year)}, for reference only.`)}</p>
        <div className="relative h-[52dvh] overflow-hidden rounded-lg border border-line" data-testid="map-picker">
          {error ? <p className="p-6 text-center">{tr('地圖資料載入失敗。', 'The map data could not be loaded.')}</p> : base ? (
            <MapCanvas ref={map} base={base} boundaries={own ? [...rows, own] : rows} year={year} style="parchment" layers={LAYERS} markers={markers} civilizations={[]} routes={routes}
              highlight={own ? new Set([own.key]) : NONE} countries={NONE} selectedId="draft" outlines={own ? [{ boundary: own, dash: 'start' }] : []} inset={{ right: 0, bottom: 0 }} onPick={pick} onEntity={() => undefined} onMany={() => undefined} />
          ) : <Loading label={tr('載入地圖…', 'Loading the map…')} />}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm tabular-nums text-ink-2" role="status">{readOnly ? '' : mode === 'path' ? tr(`${path.length} 個站點`, plural(path.length, 'point')) : point ? tr(`經度 ${point[0]}，緯度 ${point[1]}`, `Longitude ${point[0]}, latitude ${point[1]}`) : tr('尚未選擇', 'Nothing chosen yet')}</p>
          {mode === 'path' && !readOnly && <><button type="button" className="btn" disabled={!path.length} onClick={() => setPath(path.slice(0, -1))}><Undo2 size={16} aria-hidden />{tr('移除最後一點', 'Remove the last point')}</button><button type="button" className="btn btn-ghost" disabled={!path.length} onClick={() => setPath([])}>{tr('清除', 'Clear')}</button></>}
          {readOnly ? <button type="button" className="btn btn-primary" onClick={onClose}>{tr('關閉', 'Close')}</button> : <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => onDone(mode === 'path' ? { path, country } : { point, country })}>{tr('使用這個位置', 'Use this')}</button>}
        </div>
      </div>
    </Dialog>
  )
}
