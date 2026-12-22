import { describe, expect, it } from 'vitest'
import bellmanFord from '@/viz/plugins/bellman-ford'
import bfs from '@/viz/plugins/bfs'
import bigO from '@/viz/plugins/big-o-notation'
import bubbleSort from '@/viz/plugins/bubble-sort'
import dfs from '@/viz/plugins/dfs'
import fibonacci from '@/viz/plugins/fibonacci-dp'
import floydWarshall from '@/viz/plugins/floyd-warshall'
import heapSort from '@/viz/plugins/heap-sort'
import insertionSort from '@/viz/plugins/insertion-sort'
import kadane from '@/viz/plugins/kadane'
import kmp from '@/viz/plugins/kmp'
import kruskal from '@/viz/plugins/kruskal'
import linearSearch from '@/viz/plugins/linear-search'
import mergeSort from '@/viz/plugins/merge-sort'
import prim from '@/viz/plugins/prim'
import recursion from '@/viz/plugins/recursion'
import selectionSort from '@/viz/plugins/selection-sort'
import tarjan from '@/viz/plugins/tarjan-scc'
import type { Edge, GraphInput } from '@/viz/shared'
import type { ArrayView, GraphView, GridView, VizPlugin } from '@/viz/types'

/** 可重現的亂數，失敗時能重跑同一組輸入 */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
const inputs = <I,>(p: VizPlugin<I>) => [p.parse(p.defaultInput), ...SEEDS.map((s) => p.parse(p.randomInput(rng(s))))]
const last = <I,>(p: VizPlugin<I>, input: I) => p.run(input).at(-1)!

const all = [bellmanFord, bfs, bigO, bubbleSort, dfs, fibonacci, floydWarshall, heapSort, insertionSort, kadane, kmp, kruskal, linearSearch, mergeSort, prim, recursion, selectionSort, tarjan] as VizPlugin<unknown>[]

describe('演算法動畫外掛', () => {
  it.each(all)('$id 的每一步都對應到程式碼，且有說明', (p) => {
    for (const input of inputs(p)) {
      const steps = p.run(input)
      expect(steps.length).toBeGreaterThan(1)
      for (const s of steps) {
        expect(p.code.some((l) => l.label === s.code), s.code).toBe(true)
        expect(s.explanation).not.toBe('')
      }
    }
  })

  it.each([bubbleSort, insertionSort, selectionSort, mergeSort, heapSort] as VizPlugin<number[]>[])('$id 排序正確，元素只移動不被替換', (p) => {
    for (const input of inputs(p)) {
      const steps = p.run(input)
      for (const s of steps) for (const x of (s.view as ArrayView).items) expect(input[x.id]).toBe(x.value)
      expect((steps.at(-1)!.view as ArrayView).items.map((x) => x.value)).toEqual([...input].sort((a, b) => a - b))
    }
  })

  it('合併排序是穩定的：相等的值維持原本的先後順序', () => {
    const input = mergeSort.parse({ array: '3, 1, 3, 2, 1, 3' })
    const ids = (last(mergeSort, input).view as ArrayView).items.map((x) => x.id)
    expect(ids).toEqual([1, 4, 3, 0, 2, 5])
  })

  it('線性搜尋回傳第一個符合的位置', () => {
    for (const input of inputs(linearSearch)) {
      const end = last(linearSearch, input)
      const at = input.values.indexOf(input.target)
      expect(end.code).toBe(at >= 0 ? 'found' : 'fail')
      if (at >= 0) expect(end.variables.i).toBe(at)
    }
  })

  it('Kadane 的最大子陣列和與暴力法一致', () => {
    for (const input of inputs(kadane)) {
      let best = -Infinity
      for (let i = 0; i < input.length; i++) for (let j = i, s = 0; j < input.length; j++) best = Math.max(best, (s += input[j]))
      const shown = Object.values(last(kadane, input).variables).map(String).find((v) => /^-?\d+ {2}\[/.test(v))!
      expect(Number(shown.split(' ')[0])).toBe(best)
    }
  })

  const adjacency = ({ nodes, edges }: GraphInput, directed: boolean) => {
    const adj = new Map(nodes.map((n) => [n, [] as Edge[]]))
    for (const e of edges) {
      adj.get(e.from)!.push(e)
      if (!directed) adj.get(e.to)!.push({ from: e.to, to: e.from, weight: e.weight })
    }
    return adj
  }
  const notes = (p: VizPlugin<never>, input: unknown) => Object.fromEntries((last(p, input as never).view as GraphView).nodes.map((n) => [n.id, n.note]))

  it('BFS 的距離與參考實作一致', () => {
    for (const directed of ['no', 'yes']) for (const s of SEEDS) {
      const input = bfs.parse({ ...bfs.randomInput(rng(s)), directed })
      const adj = adjacency(input, input.directed)
      const dist = new Map([[input.source, 0]])
      for (const q = [input.source]; q.length;) {
        const u = q.shift()!
        for (const e of adj.get(u)!) if (!dist.has(e.to)) { dist.set(e.to, dist.get(u)! + 1); q.push(e.to) }
      }
      expect(notes(bfs as VizPlugin<never>, input)).toEqual(Object.fromEntries(input.nodes.map((n) => [n, dist.has(n) ? String(dist.get(n)) : '?'])))
    }
  })

  it('DFS 的拜訪順序與參考實作一致，且涵蓋不連通的部分', () => {
    for (const input of inputs(dfs)) {
      const adj = adjacency(input, input.directed)
      const seen = new Set<string>(), order: string[] = []
      const visit = (u: string) => {
        seen.add(u); order.push(u)
        for (const v of adj.get(u)!.map((e) => e.to).sort()) if (!seen.has(v)) visit(v)
      }
      for (const u of input.nodes) if (!seen.has(u)) visit(u)
      expect(order).toHaveLength(input.nodes.length)
      expect(last(dfs, input).variables.order).toBe(order.join(' → '))
    }
  })

  it('Bellman-Ford 與重複鬆弛的結果一致，並能偵測負環', () => {
    for (const input of inputs(bellmanFord)) {
      const dist = new Map(input.nodes.map((n) => [n, Infinity]))
      dist.set(input.source, 0)
      for (let r = 0; r < input.nodes.length - 1; r++) for (const e of input.edges) dist.set(e.to, Math.min(dist.get(e.to)!, dist.get(e.from)! + e.weight))
      expect(last(bellmanFord, input).code).toBe('stable')
      expect(notes(bellmanFord as VizPlugin<never>, input)).toEqual(Object.fromEntries(input.nodes.map((n) => [n, dist.get(n) === Infinity ? '∞' : String(dist.get(n))])))
    }
    expect(last(bellmanFord, bellmanFord.parse({ edges: 'A-B:1, B-C:-3, C-B:1', source: 'A' })).code).toBe('cycle')
  })

  it('Kruskal 與 Prim 的總權重相同，且等於窮舉的最小生成樹', () => {
    for (const s of SEEDS.slice(0, 40)) {
      const raw = kruskal.randomInput(rng(s))
      const input = kruskal.parse(raw)
      const n = input.nodes.length
      let best = Infinity
      const pick = (from: number, chosen: Edge[]) => {
        if (chosen.length === n - 1) {
          const parent = new Map(input.nodes.map((x) => [x, x]))
          const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!))
          for (const e of chosen) { const a = find(e.from), b = find(e.to); if (a === b) return; parent.set(a, b) }
          best = Math.min(best, chosen.reduce((t, e) => t + e.weight, 0))
          return
        }
        for (let i = from; i < input.edges.length; i++) pick(i + 1, [...chosen, input.edges[i]])
      }
      pick(0, [])
      expect(last(kruskal, input).variables.total).toBe(best)
      expect(last(prim, prim.parse({ ...raw, start: 'A' })).variables.total).toBe(best)
    }
  })

  it('Prim 在不連通的圖上回報錯誤', () => {
    expect(last(prim, prim.parse({ edges: 'A-B:1, C-D:2', start: 'A' })).explanation).toMatch(/不連通|disconnected/)
  })

  it('Tarjan 的強連通元件與「互相可達」一致', () => {
    for (const input of inputs(tarjan)) {
      const adj = adjacency(input, true)
      const reach = (s: string) => {
        const seen = new Set([s])
        for (const q = [s]; q.length;) for (const e of adj.get(q.pop()!)!) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to) }
        return seen
      }
      const R = new Map(input.nodes.map((n) => [n, reach(n)]))
      const expected = new Set(input.nodes.map((a) => input.nodes.filter((b) => R.get(a)!.has(b) && R.get(b)!.has(a)).sort().join(',')))
      const text = String(Object.values(last(tarjan, input).variables).at(-1))
      const got = new Set([...text.matchAll(/\{([^}]*)\}/g)].map((m) => m[1].split(', ').sort().join(',')))
      expect(got).toEqual(expected)
    }
  })

  it('費氏數列與遞迴階乘的答案正確', () => {
    const F = [0, 1]
    for (let i = 2; i <= 16; i++) F.push(F[i - 1] + F[i - 2])
    for (let n = 0; n <= 15; n++) expect(last(fibonacci, n).variables.a).toBe(F[n])
    let fact = 1
    for (let n = 0; n <= 8; n++) {
      if (n) fact *= n
      const grid = recursion.run(n).at(-1)!.view as GridView
      expect(grid.cells[0][1].text).toBe(String(fact))
    }
  })

  it('Floyd-Warshall 的矩陣與逐點 Bellman-Ford 一致', () => {
    for (const input of inputs(floydWarshall)) {
      const grid = last(floydWarshall, input).view as GridView
      input.nodes.forEach((s, i) => {
        const d = new Map(input.nodes.map((n) => [n, n === s ? 0 : Infinity]))
        for (let r = 0; r < input.nodes.length; r++) for (const e of input.edges) d.set(e.to, Math.min(d.get(e.to)!, d.get(e.from)! + e.weight))
        expect(grid.cells[i].map((c) => c.text)).toEqual(input.nodes.map((n) => (d.get(n) === Infinity ? '∞' : String(d.get(n)))))
      })
    }
  })

  it('KMP 找到所有出現位置，包含重疊的', () => {
    for (const input of inputs(kmp)) {
      const expected: number[] = []
      for (let i = 0; i + input.pattern.length <= input.text.length; i++) if (input.text.startsWith(input.pattern, i)) expected.push(i)
      expect(String(last(kmp, input).variables.found)).toBe(expected.join(', ') || '—')
    }
    expect(last(kmp, kmp.parse({ text: 'AAAA', pattern: 'AA' })).variables.found).toBe('0, 1, 2')
  })

  it('Big-O 表格的步數與公式一致', () => {
    const input = bigO.parse({ ns: '1, 4, 16, 999' })
    const grid = last(bigO, input).view as GridView
    input.forEach((n, i) => expect(grid.cells[i].map((c) => Number(c.text.replace(/,/g, '')))).toEqual([n, (n * (n - 1)) / 2, Math.floor(Math.log2(n)) + 1]))
  })
})
