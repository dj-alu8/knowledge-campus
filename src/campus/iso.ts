/** 2:1 等角投影引擎。x 往右下、y 往左下、z 往上；x+y 越大越靠近觀者。 */
export const U = 32
export const V = 16
export const Z = 34

export interface Pt { x: number; y: number }
export const iso = (x: number, y: number, z = 0): Pt => ({ x: (x - y) * U, y: (x + y) * V - z * Z })
const n = (v: number) => Math.round(v * 10) / 10
export const toPoints = (pts: Pt[]) => pts.map((p) => `${n(p.x)},${n(p.y)}`).join(' ')
/** 世界座標點串 → SVG polygon points */
export const P = (...pts: [number, number, number?][]) => toPoints(pts.map(([x, y, z]) => iso(x, y, z)))

/** 地面：在此矩陣內可直接用世界 (x,y) 座標畫圖 */
export const GROUND = `matrix(${U},${V},${-U},${V},0,0)`
/** 左牆（y 固定）：u 沿 +x，v 往上 */
export function leftWall(x0: number, y: number, z = 0) {
  const o = iso(x0, y, z)
  return `matrix(${U},${V},0,${-Z},${n(o.x)},${n(o.y)})`
}
/** 右牆（x 固定）：u 從 y1 走向 y0，v 往上 */
export function rightWall(x: number, y1: number, z = 0) {
  const o = iso(x, y1, z)
  return `matrix(${U},${-V},0,${-Z},${n(o.x)},${n(o.y)})`
}

export function hull(points: Pt[]): Pt[] {
  const s = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const half = (list: Pt[]) => {
    const out: Pt[] = []
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop()
      out.push(p)
    }
    return out.slice(0, -1)
  }
  return [...half(s), ...half(s.reverse())]
}

export interface Footprint { x0: number; y0: number; x1: number; y1: number }
/** a 必須畫在 b 之後（a 較靠近觀者） */
export const inFront = (a: Footprint, b: Footprint) => a.x0 >= b.x1 || a.y0 >= b.y1

/** 依遮擋關係做拓撲排序：後面的先畫。footprint 不重疊時結果必定正確。 */
export function depthSort<T extends Footprint>(items: T[]): T[] {
  const list = [...items].sort((a, b) => a.x0 + a.y0 + a.x1 + a.y1 - (b.x0 + b.y0 + b.x1 + b.y1))
  const out: T[] = []
  const state = new Map<T, 1 | 2>()
  const visit = (item: T) => {
    if (state.has(item)) return
    state.set(item, 1)
    // 必須先畫完所有在 item 後面的物件
    for (const other of list) if (other !== item && !state.has(other) && inFront(item, other) && !inFront(other, item)) visit(other)
    state.set(item, 2)
    out.push(item)
  }
  list.forEach(visit)
  return out
}

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 混色：t=0 為 a，t=1 為 b */
export function mix(a: string, b: string, t: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('')
}
