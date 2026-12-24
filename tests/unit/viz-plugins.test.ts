import { describe, expect, it } from 'vitest'
import aStar from '@/viz/plugins/a-star-search'
import bellmanFord from '@/viz/plugins/bellman-ford'
import bfs from '@/viz/plugins/bfs'
import bigO from '@/viz/plugins/big-o-notation'
import searchTree from '@/viz/plugins/binary-search-tree'
import bubbleSort from '@/viz/plugins/bubble-sort'
import buddyAllocator from '@/viz/plugins/buddy-allocator'
import cfs from '@/viz/plugins/cfs'
import cpuScheduling from '@/viz/plugins/cpu-scheduling'
import dfs from '@/viz/plugins/dfs'
import diffusion from '@/viz/plugins/diffusion'
import eevdf from '@/viz/plugins/eevdf'
import fibonacci from '@/viz/plugins/fibonacci-dp'
import floydWarshall from '@/viz/plugins/floyd-warshall'
import hashTable from '@/viz/plugins/hash-table'
import heapSort from '@/viz/plugins/heap-sort'
import insertionSort from '@/viz/plugins/insertion-sort'
import kadane from '@/viz/plugins/kadane'
import kmp from '@/viz/plugins/kmp'
import kruskal from '@/viz/plugins/kruskal'
import linearSearch from '@/viz/plugins/linear-search'
import mergeSort from '@/viz/plugins/merge-sort'
import nextToken from '@/viz/plugins/next-token'
import pageReplacement from '@/viz/plugins/page-replacement'
import prim from '@/viz/plugins/prim'
import recursion from '@/viz/plugins/recursion'
import selectionSort from '@/viz/plugins/selection-sort'
import tarjan from '@/viz/plugins/tarjan-scc'
import { loader } from './book-code'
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

const all = [aStar, bellmanFord, bfs, bigO, bubbleSort, buddyAllocator, cfs, cpuScheduling, dfs, diffusion, eevdf, fibonacci, floydWarshall, hashTable, heapSort, insertionSort, kadane, kmp, kruskal, linearSearch, mergeSort, nextToken, pageReplacement, prim, recursion, searchTree, selectionSort, tarjan] as VizPlugin<unknown>[]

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

  it('雜湊表找到的結果正確，而且每個鍵都能沿探測路線找回', () => {
    for (const input of inputs(hashTable)) {
      const end = last(hashTable, input)
      expect(end.code).toBe(input.keys.includes(input.find) ? 'found' : 'missing')
      const slots = (end.view as GridView).cells[0].map((c) => c.text)
      expect(slots.filter(Boolean).map(Number).sort((a, b) => a - b)).toEqual([...input.keys].sort((a, b) => a - b))
      for (const k of input.keys) {
        let i = k % input.size
        while (slots[i] !== String(k)) { expect(slots[i]).not.toBe(''); i = (i + 1) % input.size }
      }
    }
  })

  it('二元搜尋樹的畫面符合「左小右大」，搜尋結果正確', () => {
    for (const input of [...inputs(searchTree), searchTree.parse({ keys: '1,2,3,4,5,6,7,8,9,10', find: '11' })]) {
      const end = last(searchTree, input)
      expect(end.code).toBe(input.keys.includes(input.find) ? 'found' : 'missing')
      const { nodes, edges } = end.view as GraphView
      expect(edges).toHaveLength(input.keys.length - 1)
      const at = new Map(nodes.map((n) => [n.id, n]))
      const left = new Map<string, string>(), right = new Map<string, string>()
      for (const e of edges) {
        expect(at.get(e.to)!.y).toBeGreaterThan(at.get(e.from)!.y)
        const side = Number(e.to) < Number(e.from) ? left : right
        expect(side.has(e.from)).toBe(false)
        side.set(e.from, e.to)
      }
      const walk = (id?: string): number[] => (id === undefined ? [] : [...walk(left.get(id)), Number(id), ...walk(right.get(id))])
      expect(walk(String(input.keys[0]))).toEqual([...input.keys].sort((a, b) => a - b))
      for (const a of nodes) {
        expect(a.x).toBeGreaterThanOrEqual(53)
        expect(a.x).toBeLessThanOrEqual(547)
        for (const b of nodes) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(46)
      }
    }
  })

  it('CPU 排程的完成時間與逐單位模擬一致', () => {
    for (const s of SEEDS) for (const method of ['fcfs', 'sjf', 'rr']) {
      const input = cpuScheduling.parse({ ...cpuScheduling.randomInput(rng(s)), method })
      const { jobs, quantum } = input
      const left = jobs.map((j) => j.burst), finish = jobs.map(() => 0)
      const order = jobs.map((_, i) => i).sort((a, b) => jobs[a].arrival - jobs[b].arrival || a - b)
      const ready: number[] = []
      let running = -1, slice = 0
      for (let t = 0; left.some(Boolean); t++) {
        for (const i of order) if (jobs[i].arrival === t) ready.push(i)
        if (running >= 0 && (!left[running] || (method === 'rr' && slice === quantum))) {
          if (left[running]) ready.push(running)
          running = -1
        }
        if (running < 0 && ready.length) {
          if (method === 'sjf') ready.sort((a, b) => jobs[a].burst - jobs[b].burst || a - b)
          running = ready.shift()!
          slice = 0
        }
        if (running < 0) continue
        slice++
        if (!--left[running]) finish[running] = t + 1
      }
      expect(Object.values(last(cpuScheduling, input).variables).slice(0, jobs.length)).toEqual(finish)
    }
  })

  it('EEVDF 的執行順序與以大整數逐一檢查落後量的模擬一致', () => {
    for (const s of SEEDS) {
      const input = eevdf.parse({ ...eevdf.randomInput(rng(s)), picks: '20' })
      const { tasks } = input
      // 虛擬時間先乘上所有權重的乘積，就不會有小數
      const scale = tasks.reduce((p, t) => p * BigInt(t.weight), 1n)
      const step = tasks.map((t) => (BigInt(t.slice) * scale) / BigInt(t.weight))
      const total = tasks.reduce((a, t) => a + BigInt(t.weight), 0n)
      const v = tasks.map(() => 0n), order: string[] = []
      while (order.length < 20) {
        const sum = tasks.reduce((a, t, i) => a + BigInt(t.weight) * v[i], 0n)
        const [i] = tasks.map((_, k) => k).filter((k) => sum - v[k] * total >= 0n).sort((a, b) => Number(v[a] + step[a] - v[b] - step[b]) || a - b)
        v[i] += step[i]
        order.push(tasks[i].name)
      }
      expect(last(eevdf, input).aside!.items).toEqual(order)
    }
  })

  it('CFS 與 EEVDF 的比較：CFS 與書中的程式一致，EEVDF 與獨立的示範一致', () => {
    const book = loader('book.md')('linux-cfs', ['cfs'])
    for (const s of SEEDS) {
      const input = cfs.parse(cfs.randomInput(rng(s)))
      const { tasks, latency } = input
      const rows = (last(cfs, input).view as GridView).cells
      const line = (from: number) => Array.from({ length: 24 }, (_, c) => rows.slice(from, from + tasks.length).findIndex((row) => row[c].text === '■'))
      expect(line(0)).toEqual(book.cfs(tasks.map((t) => t.weight), 24, latency))
      const order = last(eevdf, eevdf.parse({ tasks: tasks.map((t) => `${t.name}:${t.weight}:${t.slice}`).join(), picks: '20' })).aside!.items
      const ticks = order.flatMap((name) => { const i = tasks.findIndex((t) => t.name === name); return Array<number>(tasks[i].slice).fill(i) }).slice(0, 24)
      expect(line(tasks.length).slice(0, ticks.length)).toEqual(ticks)
    }
  })

  it('夥伴系統：使用中與空閒的區塊恰好鋪滿所有頁，空閒的夥伴一定已合併', () => {
    for (const s of SEEDS) {
      const input = buddyAllocator.parse(buddyAllocator.randomInput(rng(s)))
      for (const step of buddyAllocator.run(input).filter((x) => ['give', 'fail', 'put', 'end'].includes(x.code))) {
        const { cells } = step.view as GridView
        const lists = cells.slice(0, -1), owner = cells.at(-1)!.map((c) => c.text)
        expect(owner.map((o, c) => (o ? 1 : 0) + lists.filter((row) => row[c].text).length)).toEqual(Array(16).fill(1))
        lists.slice(1).forEach((row, k) => {
          const size = 2 ** (3 - k)
          for (let c = 0; c < 16; c += 2 * size) expect(row[c].text === '■' && row[c + size].text === '■').toBe(false)
        })
        // 拿到的是不小於需求的最小 2 的次方，而且起點對齊
        for (const name of new Set(owner.filter(Boolean))) {
          const need = input.operations.find((o) => o.name === name && o.size)!.size, got = owner.filter((o) => o === name).length
          expect(got >= need && got < 2 * need && Number.isInteger(Math.log2(got))).toBe(true)
          expect(owner.indexOf(name) % got).toBe(0)
        }
      }
    }
    expect((last(buddyAllocator, buddyAllocator.parse(buddyAllocator.defaultInput)).view as GridView).cells[0].map((c) => c.text)).toEqual(['■', ...Array(15).fill('─')])
    expect(() => buddyAllocator.parse({ operations: 'A:1, -A, -A' })).toThrow()
  })

  it('頁面置換：重現 Belady 異常，且 OPT 不輸任何方法', () => {
    const faults = (pages: string, frames: number, method: string) => Object.values(last(pageReplacement, pageReplacement.parse({ pages, frames: String(frames), method })).operations)[0]
    const classic = pageReplacement.defaultInput.pages
    expect([3, 4].map((k) => ['fifo', 'lru', 'opt'].map((m) => faults(classic, k, m)))).toEqual([[9, 10, 7], [10, 8, 6]])
    for (const s of SEEDS) {
      const { pages } = pageReplacement.randomInput(rng(s))
      for (let k = 1; k <= 4; k++) {
        const [fifo, lru, opt] = ['fifo', 'lru', 'opt'].map((m) => faults(pages, k, m))
        // LRU 的參考答案：距離上次使用之間出現過至少 k 個不同的頁，就會缺頁
        const list = pages.split(', ')
        expect(lru).toBe(list.filter((p, t) => { const before = list.lastIndexOf(p, t - 1); return t === 0 || before < 0 || new Set(list.slice(before + 1, t)).size >= k }).length)
        expect(opt).toBeLessThanOrEqual(Math.min(fifo, lru))
        expect(faults(pages, k + 1, 'lru')).toBeLessThanOrEqual(lru)
      }
    }
  })

  it('A* 與 BFS 的最短路徑相同，展開的格子不多於 Dijkstra', () => {
    for (const s of SEEDS) {
      const raw = aStar.randomInput(rng(s))
      const input = aStar.parse({ ...raw, method: 'astar' })
      const dist = new Map([[input.start, 0]])
      for (const q = [input.start]; q.length;) {
        const p = q.shift()!, c = p % input.cols
        for (const m of [p - input.cols, p + input.cols, c ? p - 1 : -1, c < input.cols - 1 ? p + 1 : -1]) {
          if (m >= 0 && m < input.rows * input.cols && !input.walls.has(m) && !dist.has(m)) { dist.set(m, dist.get(p)! + 1); q.push(m) }
        }
      }
      const end = last(aStar, input)
      const path = (end.view as GridView).cells.flat().filter((c) => c.mark === 'done')
      expect(end.code).toBe(dist.has(input.goal) ? 'found' : 'fail')
      if (dist.has(input.goal)) expect(path).toHaveLength(dist.get(input.goal)! + 1)
      const expanded = (x: typeof end) => Object.values(x.operations)[0]
      expect(expanded(end)).toBeLessThanOrEqual(expanded(last(aStar, { ...input, estimate: false })))
    }
    // 書中的數字
    const book = (method: string) => Object.values(last(aStar, aStar.parse({ ...aStar.defaultInput, method })).operations)[0]
    expect([book('astar'), book('dijkstra')]).toEqual([19, 40])
  })

  it('逐一產生詞元：機率符合次數與溫度，而且只會接出現過的詞元', () => {
    for (const input of inputs(nextToken)) {
      const steps = nextToken.run(input), T = input.temperature
      let now = input.start
      for (const s of steps.filter((x) => x.code === 'pick')) {
        const view = s.view as GridView
        const after = input.tokens.slice(1).filter((_, i) => input.tokens[i] === now)
        const times = view.rows.map((t) => after.filter((x) => x === t).length)
        expect(view.rows).toEqual([...new Set(after)])
        const total = times.reduce((a, n) => a + n ** (1 / T), 0), first = times.indexOf(Math.max(...times))
        times.forEach((n, i) => expect(Math.abs(parseFloat(view.cells[i][2].text) / 100 - (T ? n ** (1 / T) / total : Number(i === first)))).toBeLessThan(0.001))
        const picked = view.rows.filter((_, i) => view.cells[i][0].mark === 'done')
        expect(picked).toHaveLength(1)
        now = picked[0]
      }
      const made = Object.values(steps.at(-1)!.operations)[0] + 1
      expect(made === input.length || !input.tokens.slice(0, -1).includes(now)).toBe(true)
    }
    // a 後面有 3 次 b、1 次 c，抽到 b 的比例應接近 75%
    const runs = Array.from({ length: 1000 }, (_, i) => last(nextToken, nextToken.parse({ text: 'a b . a b . a b . a c .', start: 'a', temperature: '1', length: '2', seed: String(i) })).aside!.items[0])
    expect(Math.abs(runs.filter((x) => x === 'a b').length / 1000 - 0.75)).toBeLessThan(0.05)
  })

  it('擴散模型去噪：與書中的 generate 結果相同', () => {
    const { generate } = loader('book.md')('diffusion-model', ['generate'])
    const show = (x: number) => x.toFixed(2).replace(/^-(0\.00)$/, '$1').replace('-', '−')
    for (const input of inputs(diffusion)) {
      const { cells } = last(diffusion, input).view as GridView
      input.noise.forEach((x, i) => expect(cells[i].at(-1)!.text).toBe(show(generate(x, input.data, input.steps))))
    }
  })
})
