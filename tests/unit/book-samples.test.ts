// 實際執行書中的 JavaScript 範例，與暴力解或標準做法比對。修改書中程式碼時，這裡會抓到錯誤。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Fn = (...args: any[]) => any

const loader = (file: string) => (book: string, names: string[]): Record<string, Fn> => {
  const md = readFileSync(`content/books/${book}/${file}`, 'utf8').replace(/\r\n/g, '\n')
  const code = [...md.matchAll(/^```javascript\n([\s\S]*?)^```/gm)].map((m) => m[1]).join('\n')
  return new Function(`${code}\nreturn { ${names.join(', ')} }`)()
}

// 固定種子，失敗時可以重現
let seed = 20261220
const rand = (lo: number, hi: number) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return lo + (seed % 65521) % (hi - lo + 1)
}
const array = (n: number, lo = -9, hi = 9) => Array.from({ length: n }, () => rand(lo, hi))
const sorted = (a: number[]) => [...a].sort((x, y) => x - y)
const ROUNDS = 400

describe.each(['book.md', 'book.en.md'])('書中的 JavaScript 範例（%s）', (file) => {
  const load = loader(file)
  it.each([
    ['bubble-sort', 'bubbleSort'], ['selection-sort', 'selectionSort'], ['insertion-sort', 'insertionSort'],
    ['merge-sort', 'mergeSort'], ['heap-sort', 'heapSort'], ['quick-sort', 'quickSort'], ['quick-sort', 'quickSort3'],
  ])('%s：%s', (book, name) => {
    const sort = load(book, [name])[name]
    for (let i = 0; i < ROUNDS; i++) {
      const a = array(rand(0, 14))
      expect(sort([...a])).toEqual(sorted(a))
    }
  })

  it('搜尋', () => {
    const { binarySearch, lowerBound } = load('binary-search', ['binarySearch', 'lowerBound'])
    const { linearSearch } = load('linear-search', ['linearSearch'])
    for (let i = 0; i < ROUNDS; i++) {
      const a = array(rand(0, 12))
      const s = sorted(a)
      const t = rand(-10, 10)
      expect(linearSearch(a, t)).toBe(a.indexOf(t))
      const at = binarySearch(s, t)
      if (s.includes(t)) expect(s[at]).toBe(t)
      else expect(at).toBe(-1)
      expect(lowerBound(s, t)).toBe(s.filter((x) => x < t).length)
    }
  })

  it('Big-O 步數、遞迴與費波那契', () => {
    const { linearSteps, pairSteps, halvingSteps } = load('big-o-notation', ['linearSteps', 'pairSteps', 'halvingSteps'])
    for (const n of [1, 2, 7, 8, 100]) {
      expect([linearSteps(n), pairSteps(n), halvingSteps(n)]).toEqual([n, (n * (n - 1)) / 2, Math.floor(Math.log2(n)) + 1])
    }
    const { factorial, deepSum } = load('recursion', ['factorial', 'deepSum'])
    expect([factorial(0), factorial(5)]).toEqual([1, 120])
    expect(() => factorial(-1)).toThrow()
    expect(deepSum([1, [2, [3, []]], 4])).toBe(10)
    const { fib, fibMemo } = load('fibonacci-dp', ['fib', 'fibMemo'])
    expect([0, 1, 10, 50].map((n) => fib(n))).toEqual([0n, 1n, 55n, 12586269025n])
    for (let n = 0; n < 100; n++) expect(fibMemo(n)).toBe(fib(n))
  })

  it('BFS 與 DFS', () => {
    const { bfs } = load('bfs', ['bfs'])
    const { dfs, hasCycle } = load('dfs', ['dfs', 'hasCycle'])
    expect(dfs({ A: ['B', 'C'], B: ['D'], C: ['D'], D: [] })).toEqual(['A', 'B', 'D', 'C'])
    for (let i = 0; i < ROUNDS; i++) {
      const n = rand(1, 7)
      const g: Record<string, string[]> = {}
      const d = Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => (x === y ? 0 : Infinity)))
      const step = Array.from({ length: n }, () => Array(n).fill(false))
      for (let u = 0; u < n; u++) {
        g[u] = []
        for (let v = 0; v < n; v++) if (rand(0, 4) === 0) { g[u].push(String(v)); d[u][v] = Math.min(d[u][v], 1); step[u][v] = true }
      }
      for (let k = 0; k < n; k++) for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
        d[x][y] = Math.min(d[x][y], d[x][k] + d[k][y])
        step[x][y] ||= step[x][k] && step[k][y]
      }
      const dist = bfs(g, '0')
      for (let v = 0; v < n; v++) expect(dist.get(String(v)) ?? Infinity).toBe(d[0][v])
      expect([...dfs(g)].sort()).toEqual(Object.keys(g).sort())
      expect(hasCycle(g)).toBe(step.some((row, x) => row[x]))
    }
  })

  it('Tarjan 強連通元件：與兩兩互達的定義一致，且依反向拓撲順序輸出', () => {
    const { tarjanScc, tarjanSccIterative } = load('tarjan-scc', ['tarjanScc', 'tarjanSccIterative'])
    expect(tarjanScc({ A: ['B', 'E'], B: ['C', 'D'], C: ['A'], D: ['E'], E: ['D'], F: ['A', 'E'] })).toEqual([['E', 'D'], ['C', 'B', 'A'], ['F']])
    for (let i = 0; i < ROUNDS; i++) {
      const n = rand(0, 8)
      const sparsity = rand(2, 7)
      const g: Record<string, string[]> = {}
      for (let u = 0; u < n; u++) g[u] = Array.from({ length: n }, (_, v) => String(v)).filter(() => rand(0, sparsity) === 0)
      const reach = Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => x === y || g[x].includes(String(y))))
      for (let k = 0; k < n; k++) for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) reach[x][y] ||= reach[x][k] && reach[k][y]
      const components: string[][] = tarjanScc(g)
      expect(tarjanSccIterative(g)).toEqual(components)
      expect(components.flat().sort()).toEqual(Object.keys(g))
      const at = new Map(components.flatMap((c, order) => c.map((v) => [Number(v), order] as const)))
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
        expect(at.get(x) === at.get(y)).toBe(reach[x][y] && reach[y][x])
        if (reach[x][y]) expect(at.get(y)!).toBeLessThanOrEqual(at.get(x)!)
      }
    }
    // 長鏈會讓遞迴版本溢位，非遞迴版本必須能完成
    const chain = Object.fromEntries(Array.from({ length: 200_000 }, (_, v) => [v, v + 1 < 200_000 ? [String(v + 1)] : []]))
    expect(tarjanSccIterative(chain)).toHaveLength(200_000)
  })

  it('最短路徑：三種演算法結果一致，並能偵測負環', () => {
    const { dijkstra } = load('dijkstra', ['dijkstra'])
    const { bellmanFord } = load('bellman-ford', ['bellmanFord'])
    const { floydWarshall } = load('floyd-warshall', ['floydWarshall'])
    expect(bellmanFord(4, [[0, 1, 4], [0, 2, 5], [2, 1, -3], [1, 3, 2]], 0)).toEqual([0, 2, 5, 4])
    expect(floydWarshall([[0, 3, 8], [Infinity, 0, 2], [1, Infinity, 0]])).toEqual([[0, 3, 5], [3, 0, 2], [1, 4, 0]])
    let negative = 0
    for (let i = 0; i < ROUNDS; i++) {
      const n = rand(1, 6)
      const allowNegative = i % 2 === 1
      const w = Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => (x === y ? 0 : rand(0, 2) ? Infinity : rand(allowNegative ? -2 : 0, 9))))
      const edges = w.flatMap((row, u) => row.flatMap((x, v) => (u !== v && x < Infinity ? [[u, v, x]] : [])))
      const all = floydWarshall(w)
      const bf = bellmanFord(n, edges, 0)
      // 從起點可到達的負環：某個可到達的節點對自己的距離為負
      const bad = all.some((row: number[], v: number) => row[v] < 0 && (v === 0 || all[0][v] < Infinity))
      if (bad) { negative++; expect(bf).toBeNull() }
      else if (!all.some((row: number[], v: number) => row[v] < 0)) expect(bf).toEqual(all[0])
      if (!allowNegative) {
        const g = Object.fromEntries(w.map((_, u) => [u, edges.filter((e) => e[0] === u).map((e) => [String(e[1]), e[2]])]))
        expect(Object.values(dijkstra(g, '0').dist)).toEqual(all[0])
      }
    }
    expect(negative).toBeGreaterThan(0)
  })

  it('最小生成樹：Kruskal 與 Prim 等於暴力解', () => {
    const { kruskal } = load('kruskal', ['kruskal'])
    const { prim } = load('prim', ['prim'])
    for (let i = 0; i < 150; i++) {
      const n = rand(2, 5)
      const w = Array.from({ length: n }, () => Array(n).fill(Infinity))
      const edges: number[][] = []
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rand(0, 3)) {
        const x = rand(-3, 9)
        w[u][v] = w[v][u] = x
        edges.push([u, v, x])
      }
      let best = Infinity
      for (let mask = 0; mask < 1 << edges.length; mask++) {
        const pick = edges.filter((_, k) => (mask >> k) & 1)
        if (pick.length !== n - 1) continue
        const reach = new Set([0])
        for (let k = 0; k < n; k++) for (const [u, v] of pick) if (reach.has(u) || reach.has(v)) { reach.add(u); reach.add(v) }
        if (reach.size === n) best = Math.min(best, pick.reduce((s, e) => s + e[2], 0))
      }
      if (best === Infinity) {
        expect(() => prim(w)).toThrow()
        expect(kruskal(n, edges).tree.length).toBeLessThan(n - 1)
      } else {
        expect(prim(w).total).toBe(best)
        expect(kruskal(n, edges).total).toBe(best)
      }
    }
  })

  it('KMP 與 Kadane', () => {
    const { kmp, prefixFunction } = load('kmp', ['kmp', 'prefixFunction'])
    expect(prefixFunction('ababaca')).toEqual([0, 0, 1, 2, 3, 0, 1])
    expect(prefixFunction('abac')).toEqual([0, 0, 1, 0])
    const { maxSubarray } = load('kadane', ['maxSubarray'])
    expect(maxSubarray([-2, 1, -3, 4, -1, 2, 1, -5, 4])).toEqual({ sum: 6, start: 3, end: 6 })
    for (let i = 0; i < ROUNDS; i++) {
      const text = array(rand(0, 20), 0, 1).join('')
      const p = array(rand(1, 4), 0, 1).join('')
      expect(kmp(text, p)).toEqual([...text].flatMap((_, k) => (text.startsWith(p, k) ? [k] : [])))
      const a = array(rand(1, 10))
      let best = -Infinity
      for (let l = 0; l < a.length; l++) for (let r = l, s = 0; r < a.length; r++) best = Math.max(best, (s += a[r]))
      const got = maxSubarray(a)
      expect(got.sum).toBe(best)
      expect(a.slice(got.start, got.end + 1).reduce((x, y) => x + y, 0)).toBe(best)
    }
  })
})
