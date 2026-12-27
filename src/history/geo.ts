/** 地圖投影與底圖。世界座標：寬 1000，Miller 圓柱投影，涵蓋北緯 84 度到南緯 58 度（與 relief.webp 相同）。 */
import { feature, merge, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { language } from '@/core/i18n'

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
export interface Shape { polygons: Polygons; path: Path2D; box: Bbox; label: { x: number; y: number; w: number }; area: number }

type LonLatPolygon = number[][][]
export const toPolygons = (g: { type: string; coordinates: unknown }): Polygons =>
  ((g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as LonLatPolygon[]).map((poly) => poly.map((ring) => ring.map((p) => project(p[0], p[1]))))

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

export function makeShape(polygons: Polygons): Shape {
  const path = new Path2D()
  const box: Bbox = [Infinity, Infinity, -Infinity, -Infinity]
  let area = 0, biggest = polygons[0], biggestArea = -1
  for (const poly of polygons) {
    poly.forEach((ring, i) => {
      ring.forEach(([x, y], j) => {
        if (j) path.lineTo(x, y)
        else path.moveTo(x, y)
        if (i === 0) {
          if (x < box[0]) box[0] = x
          if (y < box[1]) box[1] = y
          if (x > box[2]) box[2] = x
          if (y > box[3]) box[3] = y
        }
      })
      path.closePath()
    })
    const mine = Math.abs(signedArea(poly[0]))
    area += mine
    if (mine > biggestArea) [biggest, biggestArea] = [poly, mine]
  }
  return { polygons, path, box, area, label: labelSpot(biggest) }
}

export function contains(s: Pick<Shape, 'polygons' | 'box'>, x: number, y: number): boolean {
  if (x < s.box[0] || x > s.box[2] || y < s.box[1] || y > s.box[3]) return false
  for (const poly of s.polygons) {
    let inside = false
    for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[j], [x2, y2] = ring[i]
      if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) inside = !inside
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

/* ---------- 底圖 ---------- */
export interface Country { id: string; name: string; at: Point; rank: number; shape: Shape }
export interface BaseMap {
  countries: Country[]
  countryById: Map<string, Country>
  land: Path2D
  coast: Path2D
  /** 現代國界線（不含海岸線） */
  borders: Path2D
  lakes: Path2D
  rivers: Path2D
  labels: { kind: 'land' | 'sea'; name: string; at: Point; rank: number }[]
  cities: { name: string; lonlat: Point; at: Point; rank: number; country: string }[]
  relief: HTMLImageElement | null
}

const linePath = (lines: number[][][]): Path2D => {
  const p = new Path2D()
  for (const line of lines) line.forEach(([lon, lat], i) => {
    const [x, y] = project(lon, lat)
    if (i) p.lineTo(x, y)
    else p.moveTo(x, y)
  })
  return p
}
type Named = { z: string; e: string; p: [number, number]; r: number }
interface BaseFile {
  topology: Topology<{ countries: GeometryCollection<{ z: string; e: string; x: number; y: number; r: number }>; lakes: GeometryCollection; rivers: GeometryCollection }>
  labels: (Named & { k: 'land' | 'sea' })[]
  cities: (Named & { c: string })[]
}

export const historyUrl = (file: string) => `${import.meta.env.BASE_URL}history/${file}`
const nameOf = (x: { z: string; e: string }) => (language === 'en' ? x.e : x.z || x.e)

let base: Promise<BaseMap> | null = null
export function loadBaseMap(): Promise<BaseMap> {
  base ??= build().catch((e) => {
    base = null
    throw e
  })
  return base
}

async function build(): Promise<BaseMap> {
  const res = await fetch(historyUrl('base.json'))
  if (!res.ok) throw new Error(`base.json ${res.status}`)
  const { topology: t, labels, cities } = (await res.json()) as BaseFile
  const { countries, lakes, rivers } = t.objects
  const list = feature(t, countries).features.map((f): Country => ({
    id: String(f.id), name: nameOf(f.properties), at: project(f.properties.x, f.properties.y), rank: f.properties.r, shape: makeShape(toPolygons(f.geometry as never)),
  }))
  const land = makeShape(toPolygons(merge(t, countries.geometries as never)))
  const lakeShapes = feature(t, lakes).features.map((f) => makeShape(toPolygons(f.geometry as never)))
  const lakePath = new Path2D()
  lakeShapes.forEach((s) => lakePath.addPath(s.path))
  const relief = await new Promise<HTMLImageElement | null>((done) => {
    const img = new Image()
    img.onload = () => done(img)
    img.onerror = () => done(null)
    img.src = historyUrl('relief.webp')
  })
  return {
    countries: list, countryById: new Map(list.map((c) => [c.id, c])),
    land: land.path, coast: linePath(mesh(t, countries, (a, b) => a === b).coordinates), borders: linePath(mesh(t, countries, (a, b) => a !== b).coordinates),
    lakes: lakePath, rivers: linePath(mesh(t, rivers).coordinates),
    labels: labels.map((l) => ({ kind: l.k, name: nameOf(l), at: project(...l.p), rank: l.r })),
    cities: cities.map((c) => ({ name: nameOf(c), lonlat: c.p, at: project(...c.p), rank: c.r, country: c.c })),
    relief,
  }
}
export const countryAt = (b: Pick<BaseMap, 'countries'>, x: number, y: number): Country | undefined => b.countries.find((c) => contains(c.shape, x, y))
