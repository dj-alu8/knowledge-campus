/**
 * 歷史疆界的載入與查詢。
 * 資料依年代切塊，先載入目前年份所在的一塊，再預載前後各一塊；同一塊之內移動時間只重新篩選，不重新下載或重算幾何。
 * 解析、解碼與投影在 Worker 進行（decoder.ts）。
 * 所有疆界都是資料集原本的版本，不在年份之間做任何內插。
 */
import { toAstronomical } from '@/core/history'
import { language } from '@/core/i18n'
import type { HistoryEntity } from './engine'
import { decode } from './decoder'
import { contains, historyUrl, makeShape, shapeAt, toPolygons, type Shape } from './geo'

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
/** 載入中或已載入的一塊；waiting 是還在等它的查詢數 */
interface Entry { rows: Promise<Boundary[]>; abort: AbortController; waiting: number; keep: boolean; done: boolean }
interface IndexFile { chunks: { file: string; from: number; to: number }[]; names: { n: string; z?: string; a?: number; b?: number }[] }

/** 資料集的年份：負數為西元前；少數列以 0 結尾，視為西元前 1 年 */
export const datasetYear = (y: number): number => (y === 0 ? 0 : toAstronomical(y))
const bare = (n: string) => n.replace(/^\((.*)\)$/, '$1')

/** 保留最近用過的幾塊；前後預載之外，還能往回拖幾個年代而不必重新下載 */
const KEEP = 8

export class BoundaryStore {
  names: BoundaryName[] = []
  private files: { file: string; from: number; to: number }[] = []
  private chunks = new Map<string, Entry>()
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

  private fileAt(year: number): number { return this.files.findIndex((c) => year >= c.from && year <= c.to) }

  /** 取得一塊；keep 表示就算沒有人在等也要載完（預載） */
  private chunk(n: number, keep: boolean): Entry {
    const f = this.files[n]
    let e = this.chunks.get(f.file)
    if (e) this.chunks.delete(f.file)
    else {
      const abort = new AbortController()
      const mine: Entry = e = { rows: this.load(f, abort.signal), abort, waiting: 0, keep: false, done: false }
      mine.rows.then(() => { mine.done = true }, () => { if (this.chunks.get(f.file) === mine) this.chunks.delete(f.file) })
    }
    e.keep ||= keep
    this.chunks.set(f.file, e)
    for (const [file, old] of this.chunks) {
      if (this.chunks.size <= KEEP) break
      if (old.done) this.chunks.delete(file)
    }
    return e
  }

  private async load(f: { file: string }, signal: AbortSignal): Promise<Boundary[]> {
    const res = await fetch(historyUrl(`boundaries/${f.file}`), { signal })
    if (!res.ok) throw new Error(`${f.file} ${res.status}`)
    const { rows, packed } = await decode(await res.arrayBuffer())
    return rows.map(({ i, a, b, m }, n): Boundary => {
      const name = this.names[i]
      return { id: `${f.file}#${n}`, key: name.key, title: name.title, from: datasetYear(a), to: datasetYear(b), composite: name.composite, parents: (m ?? []).map((x) => this.names[x].key), shape: shapeAt(packed, n) }
    })
  }

  /**
   * 該年份有效的疆界版本；資料未涵蓋時回傳空陣列。
   * signal 中止代表不再需要這一年：如果那一塊還沒載完，也沒有別人在等，就停止下載（快速拖曳時間軸時）。
   */
  async at(year: number, signal?: AbortSignal): Promise<Boundary[]> {
    await this.init()
    signal?.throwIfAborted()
    const n = this.fileAt(year)
    if (n < 0) return []
    const e = this.chunk(n, !signal)
    e.waiting++
    // 稍等再判斷，換到同一塊的另一年時不必重新下載
    const leave = () => setTimeout(() => { if (!--e.waiting && !e.keep && !e.done) this.drop(e) })
    signal?.addEventListener('abort', leave, { once: true })
    const rows = await e.rows
    return rows.filter((r) => r.from <= year && r.to >= year)
  }
  private drop(e: Entry): void {
    for (const [file, x] of this.chunks) if (x === e) this.chunks.delete(file)
    e.abort.abort()
  }

  /** 預先載入前後相鄰的年代，拖曳或播放到交界時不必等待 */
  prefetchAround(year: number): void {
    void this.init().then(() => {
      const n = this.fileAt(year)
      if (n < 0) return
      for (const i of [n + 1, n - 1]) if (this.files[i]) this.chunk(i, true)
      // 目前這一塊最近用過，最後才淘汰
      this.chunk(n, false)
    }).catch(() => undefined)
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
