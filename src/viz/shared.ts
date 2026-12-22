import { tr } from '@/core/i18n'
import { randomInt } from './parse'
import type { ArrayView, GraphView, Mark } from './types'

/** 多個外掛共用的小工具。放在 plugins/ 之外，才不會被當成外掛載入 */

export interface Item { id: number; value: number }
export const toItems = (values: number[]): Item[] => values.map((value, id) => ({ id, value }))

export function arrayView(items: Item[], marks: Record<number, Mark>, pointers: { index: number; label: string }[] = [], range?: [number, number], style: ArrayView['style'] = 'bars'): ArrayView {
  return { kind: 'array', style, items: items.map((x) => ({ ...x })), marks, pointers: pointers.filter((p) => p.index >= 0 && p.index < items.length), range }
}

export const randomArray = (random: () => number, lo = 7, hi = 10, min = 1, max = 60) => Array.from({ length: randomInt(random, lo, hi) }, () => randomInt(random, min, max)).join(', ')

export interface Edge { from: string; to: string; weight: number }
export interface GraphInput { nodes: string[]; edges: Edge[] }

/** 解析「A-B:4, B-C:2」或（不帶權重）「A-B, B-C」 */
export function parseEdges(text: string, { directed, weighted, negative = false }: { directed: boolean; weighted: boolean; negative?: boolean }): GraphInput {
  const seen = new Set<string>()
  const edges = text.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const m = /^([\p{L}\p{N}]{1,3})\s*(?:->|-|–|→)\s*([\p{L}\p{N}]{1,3})\s*(?:[:：]\s*(-?\d+))?$/u.exec(s)
    if (!m || (weighted && m[3] === undefined)) throw new Error(weighted ? tr(`看不懂「${s}」，請使用像 A-B:4 的格式`, `Cannot read “${s}”. Use a format like A-B:4`) : tr(`看不懂「${s}」，請使用像 A-B 的格式`, `Cannot read “${s}”. Use a format like A-B`))
    const [, from, to, w] = m
    const weight = weighted ? Number(w) : 1
    if (!negative && weight < 0) throw new Error(tr(`「${s}」是負權重，這個演算法不處理負權邊`, `“${s}” has a negative weight, which this algorithm does not handle`))
    if (Math.abs(weight) > 999) throw new Error(tr('權重請介於 −999 到 999', 'Weights must be between −999 and 999'))
    if (from === to) throw new Error(tr(`「${s}」連到自己，請移除`, `“${s}” is a self-loop. Please remove it`))
    const key = directed ? `${from}>${to}` : [from, to].sort().join('>')
    if (seen.has(key)) throw new Error(tr(`${from} 與 ${to} 之間的邊重複了`, `The edge between ${from} and ${to} is repeated`))
    seen.add(key)
    return { from, to, weight }
  })
  const nodes = [...new Set(edges.flatMap((e) => [e.from, e.to]))].sort()
  if (!edges.length) throw new Error(tr('至少需要一條邊', 'At least one edge is required'))
  if (nodes.length > 8) throw new Error(tr('最多 8 個節點，畫面才看得清楚', 'At most 8 nodes, so the picture stays readable'))
  if (edges.length > 16) throw new Error(tr('最多 16 條邊，畫面才看得清楚', 'At most 16 edges, so the picture stays readable'))
  return { nodes, edges }
}

export function requireNode(nodes: string[], raw: string, what = tr('起點', 'source')): string {
  const v = raw.trim()
  if (!nodes.includes(v)) throw new Error(tr(`圖中沒有${what}「${v}」`, `The ${what} “${v}” is not in the graph`))
  return v
}

/** 節點排成橢圓，與 Dijkstra 相同的版面 */
export function circleLayout(nodes: string[]) {
  return new Map(nodes.map((id, i) => {
    const a = Math.PI + (i * 2 * Math.PI) / nodes.length
    return [id, { x: Math.round(300 + 225 * Math.cos(a)), y: Math.round(175 + 120 * Math.sin(a)) }]
  }))
}

/** 隨機產生連通的小圖（無向時保證連通） */
export function randomEdges(random: () => number, { weighted, min = 5, max = 7, extra = 3, lo = 1, hi = 12 }: { weighted: boolean; min?: number; max?: number; extra?: number; lo?: number; hi?: number }) {
  const n = randomInt(random, min, max)
  const names = [...'ABCDEFGH'].slice(0, n)
  const pairs = new Set<string>()
  for (let i = 1; i < n; i++) pairs.add(`${names[randomInt(random, Math.max(0, i - 2), i - 1)]}-${names[i]}`)
  for (let tries = 0; pairs.size < n - 1 + extra && tries < 60; tries++) {
    const a = randomInt(random, 0, n - 2)
    pairs.add(`${names[a]}-${names[randomInt(random, a + 1, n - 1)]}`)
  }
  return [...pairs].map((p) => (weighted ? `${p}:${randomInt(random, lo, hi)}` : p)).join(', ')
}

/** 鄰居依名稱排序，結果可重現 */
export function neighbours({ nodes, edges }: GraphInput, directed: boolean) {
  const adj = new Map<string, { v: string; e: Edge }[]>(nodes.map((n) => [n, []]))
  for (const e of edges) {
    adj.get(e.from)!.push({ v: e.to, e })
    if (!directed) adj.get(e.to)!.push({ v: e.from, e })
  }
  for (const list of adj.values()) list.sort((a, b) => a.v.localeCompare(b.v))
  return adj
}

export const showDist = (d: number) => (d === Infinity ? '∞' : String(d))

/** 圖的畫面：節點位置固定，只換說明與標記 */
export function graphView(g: GraphInput, { directed, weighted }: { directed: boolean; weighted: boolean }, node: (id: string) => { note: string; mark?: Mark }, edge: (e: Edge) => Mark | undefined): GraphView {
  const place = circleLayout(g.nodes)
  return {
    kind: 'graph', directed,
    nodes: g.nodes.map((id) => ({ id, ...place.get(id)!, ...node(id) })),
    edges: g.edges.map((e) => ({ from: e.from, to: e.to, weight: weighted ? e.weight : undefined, mark: edge(e) })),
  }
}

export const directedField = {
  key: 'directed', label: tr('圖的類型', 'Graph type'),
  options: [{ value: 'no', label: tr('無向圖', 'Undirected') }, { value: 'yes', label: tr('有向圖', 'Directed') }],
}

export function parseWhole(raw: string, what: string, lo: number, hi: number): number {
  const v = Number(raw.trim())
  if (!raw.trim() || !Number.isInteger(v)) throw new Error(tr(`${what}必須是整數`, `${what} must be an integer`))
  if (v < lo || v > hi) throw new Error(tr(`${what}請介於 ${lo} 到 ${hi}`, `${what} must be between ${lo} and ${hi}`))
  return v
}
