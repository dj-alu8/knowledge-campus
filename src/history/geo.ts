/** 底圖：陸地、現代國界、河湖與地名。投影與形狀在 shape.ts。 */
import { feature, merge, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { language } from '@/core/i18n'
import { contains, makeShape, project, toPolygons, type Point, type Shape } from './shape'

export * from './shape'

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
export const nameOf = (x: { z: string; e: string }) => (language === 'en' ? x.e : x.z || x.e)

let base: Promise<BaseMap> | null = null
export function loadBaseMap(): Promise<BaseMap> {
  base ??= build().catch((e) => {
    base = null
    throw e
  })
  return base
}

export async function fetchBase(): Promise<BaseFile> {
  const res = await fetch(historyUrl('base.json'))
  if (!res.ok) throw new Error(`base.json ${res.status}`)
  return (await res.json()) as BaseFile
}

async function build(): Promise<BaseMap> {
  const { topology: t, labels, cities } = await fetchBase()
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
