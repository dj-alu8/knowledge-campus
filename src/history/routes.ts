/** 歷史路線在地圖上的形狀：每條路線只投影一次，重畫、點選與標籤共用。不依賴 DOM，可直接測試。 */
import { routeLines, type HistoryMetadata } from '../core/history.ts'
import type { HistoryEntity } from './engine'
import { project, type Bbox, type Point } from './shape'
import type { Layer } from './style'

export interface RouteShape {
  /** 世界座標的線段 */
  lines: Point[][]
  box: Bbox
  /** 名稱可以放的位置，依序嘗試；取自最長的一段 */
  anchors: Point[]
}

const shapes = new WeakMap<HistoryMetadata, RouteShape>()
export function routeShape(meta: HistoryMetadata): RouteShape {
  let s = shapes.get(meta)
  if (!s) shapes.set(meta, (s = build(meta)))
  return s
}

function build(meta: HistoryMetadata): RouteShape {
  const lines = routeLines(meta).map((l) => l.map(([lon, lat]): Point => project(lon, lat)))
  const all = lines.flat()
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1])
  const main = lines.reduce<Point[]>((a, b) => (length(b) > length(a) ? b : a), [])
  return { lines, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], anchors: main.length ? [0.5, 0.35, 0.65, 0.2, 0.8].map((f) => along(main, f)) : [] }
}
const length = (l: Point[]) => l.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0)
function along(l: Point[], f: number): Point {
  let left = length(l) * f
  for (let i = 1; i < l.length; i++) {
    const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])
    if (d >= left && d) return [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * left) / d, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * left) / d]
    left -= d
  }
  return l[l.length - 1]
}

/** 路線屬於哪個圖層 */
export const routeLayer = (e: HistoryEntity): Layer => (e.meta.routeKind === 'trade' ? 'trade' : 'routes')

/** 離 (x, y) 最近、且在 within 之內的路線；單位都是世界座標 */
export function routeNear(routes: HistoryEntity[], x: number, y: number, within: number): HistoryEntity | undefined {
  let best: HistoryEntity | undefined, min = within
  for (const e of routes) {
    const { lines, box } = routeShape(e.meta)
    if (x < box[0] - min || x > box[2] + min || y < box[1] - min || y > box[3] + min) continue
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
      const d = Math.hypot(ax + dx * t - x, ay + dy * t - y)
      if (d < min) {
        min = d
        best = e
      }
    }
  }
  return best
}
