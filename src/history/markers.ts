/** 標記聚合：只處理視野內的項目，並以格網把螢幕上太近的合併。 */
import { project } from './geo.ts'

/** 地圖標記需要的欄位；HistoryEntity 直接符合，其他圖層另外提供 pin 決定顏色與說明 */
export interface MapItem {
  id: string
  type: string
  title: string
  coords?: [number, number]
  importance: number
  start: number
  startYear?: number
  kind?: string
  /** glyph 是 24×24 的線條路徑；有圖示的標記較大，形狀是方形 */
  pin?: { color: string; note: string; glyph?: string }
}

export interface Marker<T extends MapItem = MapItem> {
  key: string
  /** 世界座標 */
  x: number
  y: number
  /** 重要的在前 */
  items: T[]
  label: boolean
  /** 放大後能分開 */
  spread: boolean
}
const RADIUS = 30
const MARGIN = 120
export const MAX_K = 90

export function cluster<T extends MapItem>(items: T[], view: { k: number; x: number; y: number; w: number; h: number }, selectedId?: string): Marker<T>[] {
  if (!view.w) return []
  const { k, x: tx, y: ty, w, h } = view
  const cells = new Map<string, Marker<T>[]>()
  const out: Marker<T>[] = []
  const order = [...items].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId) || Number(a.type === 'historical-place') - Number(b.type === 'historical-place') || a.importance - b.importance || a.start - b.start)
  for (const e of order) {
    if (!e.coords) continue
    const [x, y] = project(...e.coords)
    const sx = x * k + tx, sy = y * k + ty
    if (sx < -MARGIN || sx > w + MARGIN || sy < -MARGIN || sy > h + MARGIN) continue
    const cx = Math.floor(sx / RADIUS), cy = Math.floor(sy / RADIUS)
    let home: Marker<T> | undefined
    for (let i = -1; i <= 1 && !home; i++) for (let j = -1; j <= 1 && !home; j++) {
      home = cells.get(`${cx + i},${cy + j}`)?.find((m) => Math.hypot((m.x - x) * k, (m.y - y) * k) < RADIUS)
    }
    // 選取中的項目保持獨立，才看得出是哪一個
    if (home && home.items[0].id !== selectedId) {
      home.items.push(e)
      if (Math.hypot(home.x - x, home.y - y) * MAX_K > RADIUS) home.spread = true
      continue
    }
    const m: Marker<T> = { key: e.id, x, y, items: [e], label: false, spread: false }
    out.push(m)
    const id = `${cx},${cy}`
    cells.set(id, [...(cells.get(id) ?? []), m])
  }
  // 標籤：放得下才顯示，避免互相覆蓋
  const boxes: [number, number, number, number][] = []
  for (const m of out) {
    if (m.items.length > 1) continue
    const sx = m.x * k + tx, sy = m.y * k + ty
    const width = [...m.items[0].title].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 12 : 6.6), 0) + 16
    const r: [number, number, number, number] = [sx + 8, sy - 9, sx + width + 8, sy + 9]
    const free = !boxes.some((b) => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]) && !out.some((o) => o !== m && Math.abs(o.y * k + ty - sy) < 14 && o.x * k + tx > sx && o.x * k + tx < r[2])
    if (free) {
      m.label = true
      boxes.push(r)
    }
  }
  return out
}
