/** 疆界的載入策略與解碼結果。 */
import { readdirSync, readFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BoundaryStore } from '@/history/boundaries'
import { decodeChunk } from '@/history/decode'
import { buffersOf, contains, project, shapeAt, toPolygons } from '@/history/shape'

const DIR = 'public/history/boundaries'
let asked: string[], aborted: string[], hold: boolean
beforeEach(() => {
  asked = []; aborted = []; hold = false
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
    const file = url.slice(url.lastIndexOf('/') + 1)
    if (file !== 'index.json') asked.push(file)
    if (!hold || file === 'index.json') return Promise.resolve(new Response(readFileSync(`${DIR}/${file}`)))
    return new Promise((_, fail) => init!.signal!.addEventListener('abort', () => { aborted.push(file); fail(new DOMException('', 'AbortError')) }))
  })
})
afterEach(() => vi.unstubAllGlobals())
const settle = () => new Promise((r) => setTimeout(r, 20))

describe('疆界檔的解碼', () => {
  it('每個年代檔都能解碼，座標與逐筆投影一致', () => {
    for (const file of readdirSync(DIR).filter((f) => f !== 'index.json')) {
      const raw = readFileSync(`${DIR}/${file}`)
      const { rows, packed } = decodeChunk(new Uint8Array(raw).buffer)
      expect(packed.shapes.length, file).toBe(rows.length)
      expect(packed.rings.at(-1)! * 2, file).toBe(packed.points.length)
      expect(packed.facts.every(Number.isFinite), file).toBe(true)
      expect(new Set(buffersOf(packed)).size).toBe(5)
    }
    const topology = JSON.parse(readFileSync(`${DIR}/1200.json`, 'utf8'))
    const { packed } = decodeChunk(new TextEncoder().encode(JSON.stringify(topology)).buffer as ArrayBuffer)
    const flat = (feature(topology, topology.objects.p) as unknown as { features: { geometry: never }[] }).features.flatMap((f) => toPolygons(f.geometry).flat(3))
    expect(flat.length).toBe(packed.points.length)
    expect(flat.every((v, i) => Math.abs(v - packed.points[i]) < 1e-4)).toBe(true)
  }, 60_000)
  it('洞裡的點不屬於這個形狀', () => {
    const ring = (a: number, b: number) => [[a, a], [b, a], [b, b], [a, b], [a, a]]
    const topo = { type: 'Topology', arcs: [], objects: { p: { type: 'GeometryCollection', geometries: [] } } }
    expect(decodeChunk(new TextEncoder().encode(JSON.stringify(topo)).buffer as ArrayBuffer).rows).toEqual([])
    const arcs = [ring(0, 10), ring(4, 6), ring(20, 30)]
    const s = { ...topo, arcs, objects: { p: { type: 'GeometryCollection', geometries: [{ type: 'MultiPolygon', arcs: [[[0], [1]], [[2]]], properties: { i: 0, a: 1, b: 2 } }] } } }
    const shape = shapeAt(decodeChunk(new TextEncoder().encode(JSON.stringify(s)).buffer as ArrayBuffer).packed, 0)
    expect([[2, 2], [5, 5], [25, 25], [15, 15]].map(([x, y]) => contains(shape, ...project(x, y)))).toEqual([true, false, true, false])
  })
})

describe('疆界的載入策略', () => {
  it('先只載入目前的年代，預載時才加上前後各一塊', async () => {
    const store = new BoundaryStore()
    await store.at(1250)
    expect(asked).toEqual(['1200.json'])
    store.prefetchAround(1250)
    await settle()
    expect(asked).toHaveLength(3)
    const files = [...asked]
    await store.at(1250)
    store.prefetchAround(1250)
    await settle()
    expect(asked).toEqual(files)
  })
  it('快速拖過的年代停止下載，停在同一塊則繼續', async () => {
    const store = new BoundaryStore()
    await store.init()
    hold = true
    const a = new AbortController(), b = new AbortController(), c = new AbortController()
    store.at(1250, a.signal).catch(() => {})
    await settle()
    a.abort()
    store.at(1251, b.signal).catch(() => {})
    await settle()
    expect([asked, aborted]).toEqual([['1200.json'], []])
    b.abort()
    store.at(1850, c.signal).catch(() => {})
    await settle()
    expect(asked).toEqual(['1200.json', '1800.json'])
    expect(aborted).toEqual(['1200.json'])
  })
  it('中止後再回到同一年會重新下載', async () => {
    const store = new BoundaryStore()
    await store.init()
    hold = true
    const a = new AbortController()
    store.at(1250, a.signal).catch(() => {})
    await settle()
    a.abort()
    await settle()
    hold = false
    expect((await store.at(1250)).length).toBeGreaterThan(5)
  })
})
