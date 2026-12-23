// 資料結構、作業系統與人工智慧書籍中的 JavaScript 範例：以隨機操作與標準容器或暴力解比對。
import { describe, expect, it } from 'vitest'
import { loader, seeded } from './book-code'

const { rand, array, sorted } = seeded(20261223)
const ROUNDS = 200
const total = (values: number[]) => values.reduce((a, b) => a + b, 0)

describe.each(['book.md', 'book.en.md'])('資料結構、作業系統與人工智慧的範例（%s）', (file) => {
  const load = loader(file) as (book: string, names: string[]) => Record<string, any>

  it('線性結構與標準陣列一致', () => {
    const { DynamicArray } = load('dynamic-array', ['DynamicArray'])
    const { CircularQueue } = load('queue', ['CircularQueue'])
    const { fromList, toList, reverse, hasCycle } = load('linked-list', ['fromList', 'toList', 'reverse', 'hasCycle'])
    const { nextGreater } = load('stack', ['nextGreater'])
    for (let r = 0; r < ROUNDS; r++) {
      const grown = new DynamicArray(), plain: number[] = []
      const queue = new CircularQueue(4), line: number[] = []
      for (let i = 0; i < 25; i++) {
        const v = rand(-9, 9), at = rand(0, plain.length)
        grown.insert(at, v)
        plain.splice(at, 0, v)
        if (line.length === 4 || (line.length && rand(0, 1))) expect(queue.dequeue()).toBe(line.shift())
        else { queue.enqueue(v); line.push(v) }
      }
      expect(grown.toArray()).toEqual(plain)
      const a = array(rand(0, 9))
      expect(toList(reverse(fromList(a)))).toEqual([...a].reverse())
      expect(hasCycle(fromList(a))).toBe(false)
      expect(nextGreater(a)).toEqual(a.map((x, i) => a.slice(i + 1).find((y) => y > x) ?? null))
    }
  })

  it('雜湊表與布隆過濾器', () => {
    const { HashTable } = load('hash-table', ['HashTable'])
    const { BloomFilter } = load('bloom-filter', ['BloomFilter'])
    const table = new HashTable(), map = new Map<number, number>()
    for (let i = 0; i < 4000; i++) {
      const k = rand(0, 60), v = rand(0, 999)
      if (rand(0, 2)) { table.set(k, v); map.set(k, v) } else expect(table.delete(k)).toBe(map.delete(k))
      expect(table.size).toBe(map.size)
      const probe = rand(0, 60)
      expect(table.get(probe)).toBe(map.get(probe))
    }
    const filter = new BloomFilter(200, 0.01)
    for (let i = 0; i < 200; i++) filter.add(`in${i}`)
    for (let i = 0; i < 200; i++) expect(filter.mightContain(`in${i}`)).toBe(true)
    expect(Array.from({ length: 5000 }, (_, i) => filter.mightContain(`out${i}`)).filter(Boolean).length).toBeLessThan(250)
  })

  it('搜尋樹：順序正確，AVL 與 B 樹保持平衡', () => {
    const bst = load('binary-search-tree', ['insert', 'contains', 'remove', 'inOrder'])
    const avl = load('avl-tree', ['insert', 'inOrder'])
    const { BTree } = load('b-tree', ['BTree'])
    const balanced = (n: any): number => {
      if (!n) return 0
      const l = balanced(n.left), r = balanced(n.right)
      expect(Math.abs(l - r)).toBeLessThanOrEqual(1)
      return 1 + Math.max(l, r)
    }
    for (let r = 0; r < ROUNDS; r++) {
      const set = new Set<number>()
      let a: any = null, b: any = null
      const t = rand(2, 3), tree = new BTree(t)
      for (const k of array(rand(0, 40), 0, 50)) { set.add(k); a = bst.insert(a, k); b = avl.insert(b, k); tree.add(k) }
      const keys = sorted([...set])
      expect([bst.inOrder(a), avl.inOrder(b), tree.items()]).toEqual([keys, keys, keys])
      balanced(b)
      const depths = new Set<number>()
      const check = (n: any, d: number, isRoot: boolean) => {
        expect(n.keys.length).toBeLessThanOrEqual(2 * t - 1)
        if (!isRoot) expect(n.keys.length).toBeGreaterThanOrEqual(t - 1)
        if (n.children.length) { expect(n.children).toHaveLength(n.keys.length + 1); n.children.forEach((c: any) => check(c, d + 1, false)) } else depths.add(d)
      }
      check(tree.root, 1, true)
      expect([...depths]).toEqual([tree.depth()])
      for (const k of array(15, 0, 50)) {
        expect([bst.contains(a, k), tree.has(k)]).toEqual([set.has(k), keys.includes(k)])
        set.delete(k)
        a = bst.remove(a, k)
        expect(bst.inOrder(a)).toEqual(sorted([...set]))
      }
    }
  })

  it('二元堆積、字典樹與並查集', () => {
    const { MinHeap } = load('binary-heap', ['MinHeap'])
    const { Trie } = load('trie', ['Trie'])
    const { UnionFind } = load('union-find', ['UnionFind'])
    for (let r = 0; r < ROUNDS; r++) {
      const items = array(rand(0, 15)), heap = new MinHeap(items)
      for (const v of array(5)) { heap.push(v); items.push(v) }
      expect(Array.from({ length: items.length }, () => heap.pop())).toEqual(sorted(items))

      const words = Array.from({ length: 12 }, () => array(rand(1, 4), 0, 1).map((x) => 'ab'[x]).join(''))
      const trie = new Trie()
      for (const w of words) trie.add(w)
      for (const p of ['', 'a', 'ab', 'bba']) {
        expect(trie.startingWith(p)).toEqual([...new Set(words)].filter((w) => w.startsWith(p)).sort())
        expect(trie.has(p)).toBe(words.includes(p))
      }

      const uf = new UnionFind(8)
      let label = Array.from({ length: 8 }, (_, i) => i)
      for (let i = 0; i < 8; i++) {
        const x = rand(0, 7), y = rand(0, 7), [from, to] = [label[x], label[y]]
        expect(uf.union(x, y)).toBe(from !== to)
        label = label.map((l) => (l === from ? to : l))
        expect(uf.groups).toBe(new Set(label).size)
        for (let k = 0; k < 8; k++) expect(uf.find(k) === uf.find(x)).toBe(label[k] === label[x])
      }
    }
  })

  it('排程、頁面置換與記憶體配置', () => {
    const { fcfs, sjf, roundRobin } = load('cpu-scheduling', ['fcfs', 'sjf', 'roundRobin'])
    const { faults } = load('page-replacement', ['faults'])
    const { Heap } = load('memory-allocation', ['Heap'])
    for (let r = 0; r < ROUNDS; r++) {
      // 同時到達時，最短優先的總等待不會輸給任何順序；時間片夠長的輪轉就是先到先服務
      const together = array(5, 1, 9).map((burst) => [0, burst])
      expect(total(sjf(together))).toBeLessThanOrEqual(Math.min(total(fcfs(together)), total(roundRobin(together, rand(1, 4)))))
      const jobs = Array.from({ length: 5 }, () => [rand(0, 9), rand(1, 6)])
      expect(roundRobin(jobs, 99)).toEqual(fcfs(jobs))

      const pages = array(rand(1, 20), 0, 5), k = rand(1, 5)
      expect(faults(pages, k, 'opt')).toBeLessThanOrEqual(Math.min(faults(pages, k, 'fifo'), faults(pages, k, 'lru')))
      expect(faults(pages, k + 1, 'lru')).toBeLessThanOrEqual(faults(pages, k, 'lru'))

      const heap = new Heap(64), held = new Map<number, number>()
      for (let i = 0; i < 30; i++) {
        if (held.size && rand(0, 1)) {
          const at = [...held.keys()][rand(0, held.size - 1)]
          heap.release(at)
          held.delete(at)
        } else {
          const size = rand(1, 20), at = heap.malloc(size)
          if (at !== null) {
            for (const [b, s] of held) expect(at + size <= b || b + s <= at).toBe(true)
            held.set(at, size)
          }
        }
        expect(total(heap.free.map((f: number[]) => f[1])) + total([...held.values()])).toBe(64)
      }
      for (const at of held.keys()) heap.release(at)
      expect(heap.free).toEqual([[0, 64]])
    }
  })

  it('死結的安全順序與窮舉一致', () => {
    const { safeOrder } = load('deadlock', ['safeOrder'])
    const possible = (free: number, held: number[], max: number[], left: number[]): boolean =>
      !left.length || left.some((p) => max[p] - held[p] <= free && possible(free + held[p], held, max, left.filter((x) => x !== p)))
    for (let r = 0; r < ROUNDS; r++) {
      const held = array(4, 0, 4), max = held.map((h) => h + rand(0, 6)), free = rand(0, 4)
      const order = safeOrder([free], held.map((h) => [h]), max.map((m) => [m]))
      expect(order !== null).toBe(possible(free, held, max, [0, 1, 2, 3]))
    }
  })

  it('搜尋與推理：Alpha-Beta 與 Minimax 相同，A* 與 Dijkstra 長度相同', () => {
    const { minimax, alphaBeta } = load('minimax', ['minimax', 'alphaBeta'])
    const { gridSearch } = load('a-star-search', ['gridSearch'])
    const tree = (d: number): any => (d ? Array.from({ length: rand(1, 3) }, () => tree(d - 1)) : rand(-9, 9))
    const leaves = (t: any): number => (Array.isArray(t) ? total(t.map(leaves)) : 1)
    for (let r = 0; r < ROUNDS; r++) {
      const t = tree(rand(1, 5)), [score, seen] = alphaBeta(t)
      expect(score).toBe(minimax(t))
      expect(seen).toBeLessThanOrEqual(leaves(t))
      const cells: string[] = Array.from({ length: 30 }, () => (rand(0, 3) ? '.' : '#'))
      cells[rand(0, 14)] = 'S'
      cells[rand(15, 29)] = 'G'
      const grid = Array.from({ length: 5 }, (_, i) => cells.slice(i * 6, i * 6 + 6).join(''))
      const [a, b] = [gridSearch(grid), gridSearch(grid, false)]
      expect(a[0]).toBe(b[0])
      expect(a[1]).toBeLessThanOrEqual(b[1])
    }
  })

  it('機器學習：公式解、梯度與分群', () => {
    const line = load('linear-regression', ['fitLine'])
    const descent = load('gradient-descent', ['fitLine'])
    const { kMeans } = load('k-means', ['kMeans'])
    const { Value } = load('backpropagation', ['Value'])
    for (let r = 0; r < 20; r++) {
      const xs = [0, 1, 2, 3, 4], ys = array(5), [w, b] = line.fitLine(xs, ys)
      descent.fitLine(xs, ys).forEach((v: number, i: number) => expect(v).toBeCloseTo([w, b][i], 4))
      const error = (p: number, q: number) => total(xs.map((x, i) => (p * x + q - ys[i]) ** 2))
      for (const [dw, db] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) expect(error(w + dw, b + db)).toBeGreaterThan(error(w, b))

      const points = Array.from({ length: 12 }, () => array(2)), [groups, centers] = kMeans(points, points.slice(0, 3))
      const far = (p: number[], c: number[]) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2
      points.forEach((p, i) => expect(far(p, centers[groups[i]])).toBeCloseTo(Math.min(...centers.map((c: number[]) => far(p, c))), 9))

      // 反向傳播的梯度與數值微分一致，中間值重複使用時也正確
      const f = (x: any, y: any) => { const z = x.mul(y).tanh(); return z.mul(z).add(z.mul(x)) }
      const [p, q] = [rand(-10, 10) / 10, rand(-10, 10) / 10], e = 1e-5
      const x = new Value(p), y = new Value(q)
      f(x, y).backward()
      const at = (u: number, v: number) => f(new Value(u), new Value(v)).data
      expect(x.grad).toBeCloseTo((at(p + e, q) - at(p - e, q)) / (2 * e), 6)
      expect(y.grad).toBeCloseTo((at(p, q + e) - at(p, q - e)) / (2 * e), 6)
    }
  })
})
