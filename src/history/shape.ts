/**
 * 地圖投影與形狀。不依賴頁面環境，疆界的 Worker 與主執行緒共用。
 * 世界座標：寬 1000，Miller 圓柱投影，涵蓋北緯 84 度到南緯 58 度（與 relief.webp 相同）。
 */
export const WORLD_W = 1000
const SCALE = WORLD_W / (2 * Math.PI)
const RAD = Math.PI / 180
const miller = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))
const TOP = miller(84)
const BOTTOM = miller(-58)
export const WORLD_H = (TOP - BOTTOM) * SCALE

export type Point = [number, number]
/** [西, 南, 東, 北] */
export type Bbox = [number, number, number, number]
export const project = (lon: number, lat: number): Point => [((lon + 180) / 360) * WORLD_W, (TOP - miller(Math.max(-85, Math.min(85, lat)))) * SCALE]
export const unproject = (x: number, y: number): Point => [(x / WORLD_W) * 360 - 180, ((Math.atan(Math.exp((TOP - y / SCALE) / 1.25)) - Math.PI / 4) / 0.4) / RAD]
export const WORLD_BBOX: Bbox = [-179, -57, 179, 80]

/** 世界座標的多邊形：第一個環是外框，其餘是洞 */
export type Polygons = Point[][][]
type LonLatPolygon = number[][][]
export const toPolygons = (g: { type: string; coordinates: unknown }): Polygons =>
  ((g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as LonLatPolygon[]).map((poly) => poly.map((ring) => ring.map((p) => project(p[0], p[1]))))

/**
 * 一批形狀攤平成幾個陣列，可以整批轉移給另一個執行緒而不必複製。
 * points 是 x、y 交錯；rings、polys、shapes 各自記錄每一項「結束」的位置，依序指向下一層。
 */
export interface Packed {
  points: Float32Array<ArrayBuffer>
  rings: Uint32Array<ArrayBuffer>
  polys: Uint32Array<ArrayBuffer>
  shapes: Uint32Array<ArrayBuffer>
  /** 每個形狀 8 個數字：外框 4、面積 1、標籤位置與寬度 3 */
  facts: Float64Array<ArrayBuffer>
}
const FACTS = 8
export const buffersOf = (p: Packed): ArrayBuffer[] => [p.points, p.rings, p.polys, p.shapes, p.facts].map((x) => x.buffer)

/** path 第一次畫出來時才建立 */
export interface Shape { packed: Packed; index: number; readonly path: Path2D; box: Bbox; label: { x: number; y: number; w: number }; area: number }

const signedArea = (r: Point[]) => {
  let s = 0
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1])
  return s / 2
}

/** 標籤放在最大一塊陸地中，通過重心的水平線上最寬的一段 */
function labelSpot(poly: Point[][]): { x: number; y: number; w: number } {
  const outer = poly[0]
  let cy = 0, a = 0
  for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
    const f = outer[j][0] * outer[i][1] - outer[i][0] * outer[j][1]
    a += f
    cy += (outer[j][1] + outer[i][1]) * f
  }
  const y = a ? cy / (3 * a) : outer[0][1]
  const xs: number[] = []
  for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[j], [x2, y2] = ring[i]
    if (y1 > y !== y2 > y) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1))
  }
  xs.sort((p, q) => p - q)
  let best = { x: outer[0][0], y, w: 0 }
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > best.w) best = { x: (xs[i] + xs[i + 1]) / 2, y, w: xs[i + 1] - xs[i] }
  return best
}

function factsOf(polygons: Polygons): number[] {
  const box: Bbox = [Infinity, Infinity, -Infinity, -Infinity]
  let area = 0, biggest = polygons[0], biggestArea = -1
  for (const poly of polygons) {
    for (const [x, y] of poly[0]) {
      if (x < box[0]) box[0] = x
      if (y < box[1]) box[1] = y
      if (x > box[2]) box[2] = x
      if (y > box[3]) box[3] = y
    }
    const mine = Math.abs(signedArea(poly[0]))
    area += mine
    if (mine > biggestArea) [biggest, biggestArea] = [poly, mine]
  }
  const { x, y, w } = labelSpot(biggest)
  return [...box, area, x, y, w]
}

export function pack(list: Polygons[]): Packed {
  let points = 0, rings = 0, polys = 0
  for (const s of list) for (const poly of s) {
    polys++
    for (const ring of poly) { rings++; points += ring.length }
  }
  const out: Packed = { points: new Float32Array(points * 2), rings: new Uint32Array(rings), polys: new Uint32Array(polys), shapes: new Uint32Array(list.length), facts: new Float64Array(list.length * FACTS) }
  let p = 0, r = 0, q = 0
  list.forEach((s, i) => {
    for (const poly of s) {
      for (const ring of poly) {
        for (const [x, y] of ring) { out.points[p * 2] = x; out.points[p * 2 + 1] = y; p++ }
        out.rings[r++] = p
      }
      out.polys[q++] = r
    }
    out.shapes[i] = q
    out.facts.set(factsOf(s), i * FACTS)
  })
  return out
}

/** 第 i 項開始的位置＝前一項結束的位置 */
const start = (ends: Uint32Array, i: number) => (i ? ends[i - 1] : 0)

export function shapeAt(packed: Packed, index: number): Shape {
  const f = packed.facts.subarray(index * FACTS, (index + 1) * FACTS)
  let path: Path2D | null = null
  return {
    packed, index, box: [f[0], f[1], f[2], f[3]], area: f[4], label: { x: f[5], y: f[6], w: f[7] },
    get path() { return (path ??= tracePath(packed, index)) },
  }
}
export const makeShape = (polygons: Polygons): Shape => shapeAt(pack([polygons]), 0)

function tracePath({ points, rings, polys, shapes }: Packed, index: number): Path2D {
  const path = new Path2D()
  const from = start(polys, start(shapes, index)), to = polys[shapes[index] - 1]
  for (let r = from; r < to; r++) {
    for (let i = start(rings, r), first = i; i < rings[r]; i++) {
      if (i === first) path.moveTo(points[i * 2], points[i * 2 + 1])
      else path.lineTo(points[i * 2], points[i * 2 + 1])
    }
    path.closePath()
  }
  return path
}

export function contains(s: Pick<Shape, 'packed' | 'index' | 'box'>, x: number, y: number): boolean {
  if (x < s.box[0] || x > s.box[2] || y < s.box[1] || y > s.box[3]) return false
  const { points, rings, polys, shapes } = s.packed
  for (let q = start(shapes, s.index); q < shapes[s.index]; q++) {
    let inside = false
    for (let r = start(polys, q); r < polys[q]; r++) for (let first = start(rings, r), i = first, j = rings[r] - 1; i < rings[r]; j = i++) {
      const y1 = points[j * 2 + 1], y2 = points[i * 2 + 1]
      if (y1 > y === y2 > y) continue
      const x1 = points[j * 2]
      if (x < x1 + ((y - y1) / (y2 - y1)) * (points[i * 2] - x1)) inside = !inside
    }
    if (inside) return true
  }
  return false
}

/** 世界座標的外框 → 經緯度外框 */
export const boxToBbox = (b: Bbox): Bbox => {
  const [w, n] = unproject(b[0], b[1]), [e, s] = unproject(b[2], b[3])
  return [w, s, e, n]
}
