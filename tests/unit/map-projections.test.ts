// 《為什麼地圖都在騙你？》的公式與數字：以書中的 JavaScript 範例計算，並對照本站地圖實際使用的投影與疆界資料。
import { readFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import type { MultiPolygon, Polygon, Position } from 'geojson'
import { describe, expect, it } from 'vitest'
import { project } from '../../src/history/shape'
import { circle, parseMapFigures, PROJECTIONS, trueSize } from '@/markdown/projections'
import { loader } from './book-code'

const NAMES = ['mercatorY', 'millerY', 'mercatorScale', 'millerScale', 'numericScale']
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const rad = Math.PI / 180

/** 沿疆界積分：height 是縱座標；傳入 sin 得到球面上的真實面積（地球半徑為 1） */
function area(shape: Polygon | MultiPolygon, height: (lat: number) => number): number {
  const ring = (points: Position[]) => {
    let sum = 0
    for (let i = 1; i < points.length; i++) {
      const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]]
      const parts = Math.max(1, Math.ceil(Math.abs(y1 - y0)))
      const at = (k: number) => height(y0 + ((y1 - y0) * k) / parts)
      for (let k = 0; k < parts; k++) sum += (((x1 - x0) / parts) * rad * (at(k) + at(k + 1))) / 2
    }
    return Math.abs(sum)
  }
  const polygons = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates
  return polygons.reduce((sum, [outer, ...holes]) => sum + ring(outer) - holes.reduce((s, h) => s + ring(h), 0), 0)
}

/** 指定年份某個政權的疆界 */
function territory(name: string, year: number) {
  const index = json('public/history/boundaries/index.json')
  const chunk = index.chunks.find((c: { from: number; to: number }) => year >= c.from && year <= c.to)
  const topology = json(`public/history/boundaries/${chunk.file}`)
  const all = feature(topology, topology.objects.p) as unknown as { features: { properties: { i: number; a: number; b: number }; geometry: Polygon | MultiPolygon }[] }
  const found = all.features.filter(({ properties: p }) => index.names[p.i].n === name && p.a <= year && p.b >= year)
  expect(found, `${name} ${year}`).toHaveLength(1)
  return found[0].geometry
}

describe.each(['book.md', 'book.en.md'])('地圖投影（%s）', (file) => {
  const { mercatorY, millerY, mercatorScale, millerScale, numericScale } = loader(file)('map-projections', NAMES)

  it('倍率公式與數值微分一致，南北對稱', () => {
    for (let lat = -84; lat <= 84; lat += 3) {
      expect(numericScale(mercatorY, lat) / mercatorScale(lat)).toBeCloseTo(1, 6)
      expect(numericScale(millerY, lat) / millerScale(lat)).toBeCloseTo(1, 6)
      expect(millerScale(-lat)).toBeCloseTo(millerScale(lat), 10)
    }
  })

  it('書中表格的數字', () => {
    const table: [number, string, string][] = [[0, '1.00', '1.00'], [30, '1.33', '1.26'], [45, '2.00', '1.75'], [60, '4.00', '2.99'], [72, '10.47', '6.04'], [78.24, '24.07', '10.66'], [80, '33.16', '13.14']]
    for (const [lat, mercator, miller] of table) {
      expect([mercatorScale(lat).toFixed(2), millerScale(lat).toFixed(2)]).toEqual([mercator, miller])
    }
  })

  it('本站地圖使用的就是書中的 Miller 投影', () => {
    const scale = (project(180, 0)[0] - project(-180, 0)[0]) / (2 * Math.PI)
    for (const lat of [-50, 0, 30, 60, 80]) {
      expect((project(0, 0)[1] - project(0, lat)[1]) / scale).toBeCloseTo(millerY(lat), 6)
    }
  })

  it('歷史疆界的面積錯覺由本站資料算出', () => {
    const measure = (name: string, year: number) => {
      const shape = territory(name, year)
      const real = area(shape, (lat) => Math.sin(lat * rad))
      return { real: (real * 6371.0088 ** 2) / 1e6, miller: area(shape, millerY) / real, mercator: area(shape, mercatorY) / real }
    }
    const text = readFileSync(`content/books/map-projections/${file}`, 'utf8')
    for (const [id, name, year] of [['russian-empire', 'Russian Empire', 1880], ['mongol-empire', 'Mongol Empire', 1280], ['ottoman-empire', 'Ottoman Empire', 1550], ['mali-empire', 'Mali Empire', 1350]] as const) {
      const row = text.split('\n').find((line) => line.startsWith(`| [[${id}|`))!
      expect(row).toContain(String(year))
      const m = measure(name, year)
      expect(row.split('|').slice(-4, -1).map((cell) => parseFloat(cell)), name).toEqual([m.real, m.miller, m.mercator].map((n) => Number(n.toFixed(1))))
    }
    const [russia, brazil] = [measure('Russian Empire', 1880), measure('Empire of Brazil', 1880)]
    expect((russia.real / brazil.real).toFixed(1)).toBe('2.6')
    expect(((russia.real * russia.miller) / (brazil.real * brazil.miller)).toFixed(1)).toBe('7.6')
  })
})

describe('地圖插圖', () => {
  const size = (points: [number, number][]) => Math.abs(points.slice(1).reduce((s, [x, y], i) => s + points[i][0] * y - x * points[i][1], 0) / 2)
  const drawn = (p: (lon: number, lat: number) => [number, number], lat: number) => size(circle(10, lat, 1, 360).map(([lon, y]) => p(lon, y)))

  it('等積投影畫出的圓面積都相同，麥卡托與 Miller 依公式放大', () => {
    const real = 2 * Math.PI * (1 - Math.cos(rad))
    const sec = (x: number) => 1 / Math.cos(x * rad)
    for (const lat of [-60, 0, 45, 70]) {
      expect(drawn(PROJECTIONS['gall-peters'], lat) / real).toBeCloseTo(1, 2)
      expect(drawn(trueSize(0, lat), lat) / real).toBeCloseTo(1, 2)
      expect(drawn(PROJECTIONS.mercator, lat) / real / sec(lat) ** 2).toBeCloseTo(1, 2)
      expect(drawn(PROJECTIONS.miller, lat) / real / (sec(lat) * sec(0.8 * lat))).toBeCloseTo(1, 2)
    }
  })

  it('書中的插圖都能解析，國家代碼存在；拒絕未知的寫法', () => {
    const ids = new Set(json('public/history/base.json').topology.objects.countries.geometries.map((g: { id: string }) => g.id))
    for (const file of ['book.md', 'book.en.md']) {
      const blocks = [...readFileSync(`content/books/map-projections/${file}`, 'utf8').matchAll(/```map-figure\r?\n([\s\S]*?)```/g)].map((m) => parseMapFigures(m[1]))
      expect(blocks.map((b) => b.length)).toEqual([2, 4])
      for (const f of blocks.flat()) if (f.kind === 'size') expect(f.countries.every((c) => ids.has(c))).toBe(true)
    }
    for (const bad of ['', 'globe | x', '__proto__ | x', 'size big GRL | x', 'size true <b> | x']) expect(() => parseMapFigures(bad)).toThrow()
  })
})
