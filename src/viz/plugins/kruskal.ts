import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { graphView, parseEdges, randomEdges, type Edge, type GraphInput } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<GraphInput>({
  id: 'kruskal',
  title: tr('Kruskal 最小生成樹', 'Kruskal’s Minimum Spanning Tree'),
  code: [
    { text: tr('依權重由小到大排序所有邊', 'sort all edges by weight, smallest first'), label: 'sort' },
    { text: 'for (u, v, w) in edges:', label: 'edge' },
    { text: '    a, b ← find(u), find(v)', label: 'edge' },
    { text: tr('    if a = b: continue        // 已經連通，會形成環', '    if a = b: continue        // already connected: would form a cycle'), label: 'skip' },
    { text: tr('    union(a, b)               // 小的接到大的底下', '    union(a, b)               // attach the smaller under the larger'), label: 'take' },
    { text: '    tree.append((u, v, w));  total += w', label: 'take' },
    { text: 'return tree, total', label: 'end' },
  ],
  fields: [{ key: 'edges', label: tr('無向邊與權重', 'Undirected edges and weights'), hint: tr('格式 A-B:4；最多 8 個節點、16 條邊', 'Format A-B:4. Up to 8 nodes and 16 edges'), multiline: true }],
  defaultInput: { edges: 'A-B:4, A-C:3, B-C:1, B-D:2, C-D:4, D-E:2, C-E:5, E-F:6, D-F:7' },
  randomInput: (random = Math.random) => ({ edges: randomEdges(random, { weighted: true, min: 5, max: 7, extra: 4 }) }),
  parse: (raw) => parseEdges(raw.edges, { directed: false, weighted: true }),
  run(input) {
    const C = tr('檢查邊', 'Edges checked'), F = tr('find 呼叫', 'find calls')
    const rec = new StepRecorder([C, F])
    const parent = new Map(input.nodes.map((n) => [n, n]))
    const size = new Map(input.nodes.map((n) => [n, 1]))
    const find = (x: string) => {
      rec.count(F)
      while (parent.get(x) !== x) {
        parent.set(x, parent.get(parent.get(x)!)!) // 路徑壓縮（隔代）
        x = parent.get(x)!
      }
      return x
    }
    const sorted = [...input.edges].sort((a, b) => a.weight - b.weight)
    const tree = new Set<Edge>()
    const rejected = new Set<Edge>()
    let total = 0
    const groups = () => {
      const by = new Map<string, string[]>()
      for (const n of input.nodes) {
        let r = n
        while (parent.get(r) !== r) r = parent.get(r)!
        by.set(r, [...(by.get(r) ?? []), n])
      }
      return [...by.values()].map((g) => `{${g.join(', ')}}`)
    }
    const snap = (code: string, explanation: string, reason?: string, at?: [Edge, Mark], final = false) => rec.record({
      code, explanation, reason,
      view: graphView(input, { directed: false, weighted: true },
        (id) => ({ note: '', mark: at && (at[0].from === id || at[0].to === id) ? 'active' : [...tree].some((e) => e.from === id || e.to === id) ? 'done' : undefined }),
        (e) => (at?.[0] === e ? at[1] : tree.has(e) ? 'done' : rejected.has(e) || final ? 'excluded' : undefined)),
      variables: { [tr('已選邊數', 'edges chosen')]: tree.size, total },
      aside: { title: tr('目前的連通群組（union-find）', 'Current groups (union-find)'), items: groups() },
    })
    snap('sort', tr(`把 ${sorted.length} 條邊依權重排序：${sorted.map((e) => e.weight).join(', ')}。`, `Sort the ${sorted.length} edges by weight: ${sorted.map((e) => e.weight).join(', ')}.`), tr('貪心策略：每次都試著加入最便宜、而且不會形成環的邊。', 'The greedy plan: always try to add the cheapest edge that does not form a cycle.'))
    for (const e of sorted) {
      rec.count(C)
      const a = find(e.from), b = find(e.to)
      if (a === b) {
        rejected.add(e)
        snap('skip', tr(`${e.from}-${e.to}（${e.weight}）：兩端已經在同一個群組，加入會形成環，捨棄。`, `${e.from}-${e.to} (${e.weight}): both ends are already in the same group. Adding it would form a cycle, so drop it.`), tr('find 找到同一個代表，就表示兩點之間已經有路。', 'find returns the same representative, so a path between them already exists.'), [e, 'excluded'])
        continue
      }
      const [big, small] = size.get(a)! >= size.get(b)! ? [a, b] : [b, a]
      parent.set(small, big)
      size.set(big, size.get(big)! + size.get(small)!)
      tree.add(e)
      total += e.weight
      snap('take', tr(`${e.from}-${e.to}（${e.weight}）連接兩個不同的群組，加入樹中，總權重 ${total}。`, `${e.from}-${e.to} (${e.weight}) joins two different groups. Add it; the total is ${total}.`), tr('合併時把小群組接到大群組底下，讓樹保持很矮，find 才會快。', 'Attach the smaller group under the larger one, which keeps the trees short and find fast.'), [e, 'changed'])
    }
    const ok = tree.size === input.nodes.length - 1
    snap('end', ok ? tr(`選了 ${tree.size} 條邊，連起全部 ${input.nodes.length} 個節點，最小總權重 ${total}。`, `${tree.size} edges chosen, connecting all ${input.nodes.length} nodes. The minimum total weight is ${total}.`) : tr(`圖不連通，得到的是最小生成森林，總權重 ${total}。`, `The graph is disconnected, so the result is a minimum spanning forest with total weight ${total}.`), ok ? tr('n 個節點的樹恰好有 n − 1 條邊。', 'A tree on n nodes has exactly n − 1 edges.') : undefined, undefined, true)
    return rec.steps
  },
})
