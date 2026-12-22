/**
 * 歷史疆界的載入與查詢。
 * 資料依年代切塊，只載入目前年份所在的一塊；同一塊之內移動時間只重新篩選，不重新下載或重算幾何。
 * 所有疆界都是資料集原本的版本，不在年份之間做任何內插。
 */
import { feature } from 'topojson-client'
import type { GeometryCollection, GeometryObject, Topology } from 'topojson-specification'
import { toAstronomical } from '@/core/history'
import { language } from '@/core/i18n'
import type { HistoryEntity } from './engine'
import { contains, historyUrl, makeShape, toPolygons, type Shape } from './geo'

export interface BoundaryName { index: number; key: string; title: string; from: number; to: number; composite: boolean }
export interface Boundary {
  id: string
  /** 資料集名稱；使用者新增的疆界為書籍 ID */
  key: string
  title: string
  /** 這個版本適用的年份（內部紀年，含頭尾） */
  from: number
  to: number
  composite: boolean
  /** 所屬的上層組合（帝國、聯盟）名稱 */
  parents: string[]
  /** 使用者新增的疆界 */
  book?: HistoryEntity
  readonly shape: Shape
}
interface Row { i: number; a: number; b: number; m?: number[] }
interface Chunk { from: number; to: number; rows: Boundary[] }
interface IndexFile { chunks: { file: string; from: number; to: number }[]; names: { n: string; z?: string; a?: number; b?: number }[] }

/** 資料集的年份：負數為西元前；少數列以 0 結尾，視為西元前 1 年 */
export const datasetYear = (y: number): number => (y === 0 ? 0 : toAstronomical(y))
const bare = (n: string) => n.replace(/^\((.*)\)$/, '$1')

const KEEP = 4

export class BoundaryStore {
  names: BoundaryName[] = []
  private files: { file: string; from: number; to: number }[] = []
  private chunks = new Map<string, Promise<Chunk>>()
  private ready: Promise<void> | null = null

  init(): Promise<void> {
    this.ready ??= (async () => {
      const res = await fetch(historyUrl('boundaries/index.json'))
      if (!res.ok) throw new Error(`boundaries/index.json ${res.status}`)
      const data = (await res.json()) as IndexFile
      this.files = data.chunks.map((c) => ({ file: c.file, from: datasetYear(c.from), to: datasetYear(c.to) }))
      this.names = data.names.map((x, index) => ({
        index, key: x.n, title: language === 'en' ? bare(x.n) : (x.z ?? bare(x.n)), composite: x.n.startsWith('('),
        from: datasetYear(x.a ?? 0), to: datasetYear(x.b ?? 0),
      }))
    })().catch((e) => {
      this.ready = null
      throw e
    })
    return this.ready
  }

  /** 資料涵蓋的年份 */
  get extent(): [number, number] { return this.files.length ? [this.files[0].from, this.files.at(-1)!.to] : [0, 0] }

  private chunkFor(year: number): Promise<Chunk> | null {
    const f = this.files.find((c) => year >= c.from && year <= c.to)
    if (!f) return null
    let p = this.chunks.get(f.file)
    if (p) this.chunks.delete(f.file)
    else {
      p = this.load(f).catch((e) => {
        this.chunks.delete(f.file)
        throw e
      })
    }
    this.chunks.set(f.file, p)
    while (this.chunks.size > KEEP) this.chunks.delete(this.chunks.keys().next().value!)
    return p
  }

  private async load(f: { file: string; from: number; to: number }): Promise<Chunk> {
    const res = await fetch(historyUrl(`boundaries/${f.file}`))
    if (!res.ok) throw new Error(`${f.file} ${res.status}`)
    const topology = (await res.json()) as Topology<{ p: GeometryCollection<Row> }>
    const rows = topology.objects.p.geometries.map((g, n): Boundary => {
      const { i, a, b, m } = g.properties as Row
      const name = this.names[i]
      // 幾何在第一次畫出來時才解碼
      let shape: Shape | null = null
      return {
        id: `${f.file}#${n}`, key: name.key, title: name.title, from: datasetYear(a), to: datasetYear(b), composite: name.composite, parents: (m ?? []).map((x) => this.names[x].key),
        get shape() { return (shape ??= makeShape(toPolygons((feature(topology, g as GeometryObject<Row>) as { geometry: unknown }).geometry as never))) },
      }
    })
    return { from: f.from, to: f.to, rows }
  }

  /** 該年份有效的疆界版本；資料未涵蓋時回傳空陣列 */
  async at(year: number): Promise<Boundary[]> {
    await this.init()
    const chunk = await this.chunkFor(year)
    return chunk ? chunk.rows.filter((r) => r.from <= year && r.to >= year) : []
  }
  /** 播放時預先載入下一塊 */
  prefetch(year: number): void {
    void this.init().then(() => this.chunkFor(year)).catch(() => undefined)
  }
}
export const boundaryStore = new BoundaryStore()

/** 使用者新增的疆界 */
export function bookBoundary(e: HistoryEntity): Boundary | null {
  const g = e.meta.geometry
  if (!g) return null
  let shape: Shape | null = null
  return { id: e.id, key: e.id, title: e.title, from: e.startYear, to: e.endYear, composite: false, parents: [], book: e, get shape() { return (shape ??= makeShape(toPolygons(g))) } }
}

/**
 * 同一塊土地可能同時屬於「帝國」與其「成員」。遠看顯示上層組合，近看顯示成員，
 * 避免同一地點疊上兩層顏色。
 */
export function visibleBoundaries(rows: Boundary[], detailed: boolean): Boundary[] {
  const present = new Set(rows.filter((r) => r.composite).map((r) => r.key))
  const withMembers = new Set(rows.flatMap((r) => r.parents))
  return rows.filter((r) => (detailed ? !(r.composite && withMembers.has(r.key)) : !r.parents.some((p) => present.has(p))))
}

/** 該點的疆界，由小到大 */
export const boundariesAt = (rows: Boundary[], x: number, y: number): Boundary[] => rows.filter((r) => contains(r.shape, x, y)).sort((a, b) => a.shape.area - b.shape.area)
