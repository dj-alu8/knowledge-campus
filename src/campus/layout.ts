/** 校園地理：尺寸、道路與水池。繪圖與景物擺放共用同一份資料。 */
import { BUILDINGS } from './buildings'
import { rng, type Footprint } from './iso'

export const SIZE = 38
export const PLAZA = { x: 18, y: 18, r: 4.3 }
export const POND = { x: 13.2, y: 28, r: 1.9 }
export const PATHS: { pts: [number, number][]; w: number }[] = [
  { pts: [[18, 1.2], [18, 37.6]], w: 2 },
  { pts: [[1.2, 18], [36.8, 18]], w: 2 },
  { pts: [[10.2, 14], [10.2, 18]], w: 1.9 },
  { pts: [[25.7, 8.8], [25.7, 18]], w: 1.4 },
  { pts: [[22.2, 15.8], [22.2, 18]], w: 1.4 },
  { pts: [[30.55, 15], [30.55, 18]], w: 1.2 },
  { pts: [[30.55, 18], [30.55, 28]], w: 0.9 },
  { pts: [[30.55, 28], [33.4, 28]], w: 0.9 },
  { pts: [[10, 23.5], [18, 23.5]], w: 1.2 },
  { pts: [[9, 31.5], [18, 31.5]], w: 1.2 },
  { pts: [[26, 18], [26, 20.6]], w: 1.6 },
  { pts: [[15.4, 34.4], [18, 34.4]], w: 1.1 },
  { pts: [[18, 35.7], [33, 35.7]], w: 1.3 },
  { pts: [[24.7, 34], [24.7, 35.7]], w: 1.1 },
  { pts: [[33, 34], [33, 35.7]], w: 1.1 },
]

function distToSegment(x: number, y: number, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const l = (bx - ax) ** 2 + (by - ay) ** 2
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l))
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))
}
const inBox = (x: number, y: number, f: Footprint, m: number) => x > f.x0 - m && x < f.x1 + m && y > f.y0 - m && y < f.y1 + m

/** 該點周圍 margin 內沒有道路、建築、廣場與水池 */
export function isFree(x: number, y: number, margin = 0.6) {
  if (x < margin || y < margin || x > SIZE - margin || y > SIZE - margin) return false
  if (Math.hypot(x - PLAZA.x, y - PLAZA.y) < PLAZA.r + margin) return false
  if (Math.hypot(x - POND.x, y - POND.y) < POND.r + margin + 0.4) return false
  if (BUILDINGS.some((b) => inBox(x, y, b.footprint, margin))) return false
  return PATHS.every((p) => distToSegment(x, y, p.pts[0], p.pts[1]) > p.w / 2 + margin)
}

export interface TreeSpot { x: number; y: number; size: number; kind: 'round' | 'pine' | 'tall'; hue: number; sway: boolean }
/** 貓咪活動區與建築正前方保持低矮，避免樹冠遮住主角 */
const KEEP_LOW: Footprint[] = [
  { x0: 14, y0: 18, x1: 23, y1: 28 },
  ...BUILDINGS.map((b) => ({ x0: b.footprint.x0, y0: b.footprint.y0, x1: b.footprint.x1 + 1.8, y1: b.footprint.y1 + 1.8 })),
]
export function plantTrees(): TreeSpot[] {
  const r = rng(20)
  const out: TreeSpot[] = []
  for (let i = 0; i < 1400 && out.length < 74; i++) {
    // 偏好邊緣，讓校園中央保持開闊
    const edge = r() < 0.6
    let x = 0.8 + r() * (SIZE - 1.6), y = 0.8 + r() * (SIZE - 1.6)
    if (edge) { if (r() < 0.5) x = r() < 0.6 ? 0.8 + r() * 2.4 : SIZE - 0.8 - r() * 2 ; else y = r() < 0.6 ? 0.8 + r() * 2.4 : SIZE - 0.8 - r() * 2 }
    const size = 0.8 + r() * 0.5
    if (!isFree(x, y, 0.75) || KEEP_LOW.some((f) => inBox(x, y, f, 0))) continue
    if (out.some((t) => Math.hypot(t.x - x, t.y - y) < 1.25)) continue
    const k = r()
    out.push({ x, y, size, kind: k < 0.55 ? 'round' : k < 0.8 ? 'pine' : 'tall', hue: r(), sway: out.length % 7 === 0 })
  }
  return out
}
