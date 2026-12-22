import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { graphView, neighbours, parseEdges, randomEdges, requireNode, type Edge, type GraphInput } from '../shared'
import { definePlugin, type Mark } from '../types'

interface Input extends GraphInput { start: string }
interface Entry { w: number; v: string; parent?: string; e?: Edge }

export default definePlugin<Input>({
  id: 'prim',
  title: tr('Prim 最小生成樹', 'Prim’s Minimum Spanning Tree'),
  code: [
    { text: tr('pq ← [(0, start, 無)]', 'pq ← [(0, start, none)]'), label: 'init' },
    { text: tr('while pq 非空 且 樹還沒包含所有節點:', 'while pq is not empty and the tree lacks some node:'), label: 'pop' },
    { text: '    (w, u, parent) ← pq.pop_min()', label: 'pop' },
    { text: tr('    if u 已在樹內: continue', '    if u is already in the tree: continue'), label: 'stale' },
    { text: '    in_tree.add(u);  total += w;  tree.append((parent, u, w))', label: 'add' },
    { text: tr('    for (v, weight) in graph[u]: 若 v 不在樹內，pq.push((weight, v, u))', '    for (v, weight) in graph[u]: if v not in tree, pq.push((weight, v, u))'), label: 'push' },
    { text: tr('若樹沒包含所有節點：圖不連通', 'if the tree lacks some node: the graph is disconnected'), label: 'end' },
  ],
  fields: [
    { key: 'edges', label: tr('無向邊與權重', 'Undirected edges and weights'), hint: tr('格式 A-B:4；最多 8 個節點、16 條邊', 'Format A-B:4. Up to 8 nodes and 16 edges'), multiline: true },
    { key: 'start', label: tr('起點', 'Start') },
  ],
  defaultInput: { edges: 'A-B:4, A-C:3, B-C:1, B-D:2, C-D:4, D-E:2, C-E:5, E-F:6, D-F:7', start: 'A' },
  randomInput: (random = Math.random) => ({ edges: randomEdges(random, { weighted: true, min: 5, max: 7, extra: 4 }), start: 'A' }),
  parse(raw) {
    const g = parseEdges(raw.edges, { directed: false, weighted: true })
    return { ...g, start: requireNode(g.nodes, raw.start, tr('起點', 'start')) }
  },
  run(input) {
    const P = tr('取出', 'Pops'), H = tr('放入', 'Pushes')
    const rec = new StepRecorder([P, H])
    const adj = neighbours(input, false)
    const inTree = new Set<string>()
    const tree = new Set<Edge>()
    let total = 0
    const pq: Entry[] = []
    const push = (x: Entry) => {
      pq.push(x)
      pq.sort((a, b) => a.w - b.w || a.v.localeCompare(b.v) || (a.parent ?? '').localeCompare(b.parent ?? ''))
      rec.count(H)
    }
    const snap = (code: string, explanation: string, reason?: string, at: { u?: string; e?: [Edge, Mark] } = {}, final = false) => rec.record({
      code, explanation, reason,
      view: graphView(input, { directed: false, weighted: true },
        (id) => ({ note: '', mark: at.u === id ? 'pivot' : inTree.has(id) ? 'done' : undefined }),
        (e) => (at.e?.[0] === e ? at.e[1] : tree.has(e) ? 'done' : final || (inTree.has(e.from) && inTree.has(e.to)) ? 'excluded' : undefined)),
      variables: { u: at.u ?? '—', total, [tr('樹內節點', 'in tree')]: [...inTree].join(', ') || '—' },
      aside: { title: tr('Priority Queue（權重小的先出）', 'Priority queue (smallest weight first)'), items: pq.map((x) => `(${x.w}, ${x.v}, ${x.parent ?? '—'})`) },
    })
    push({ w: 0, v: input.start })
    snap('init', tr(`從 ${input.start} 開始長出一棵樹。`, `Grow a tree starting from ${input.start}.`), tr('每一步都把「連到樹外、權重最小」的邊加進來。', 'At every step, add the cheapest edge that leaves the tree.'))
    while (pq.length && inTree.size < input.nodes.length) {
      const { w, v: u, parent, e } = pq.shift()!
      rec.count(P)
      if (inTree.has(u)) {
        snap('stale', tr(`取出 (${w}, ${u}, ${parent})，但 ${u} 已經在樹內，略過。`, `Pop (${w}, ${u}, ${parent}), but ${u} is already in the tree. Skip it.`), tr('它已經用更便宜的邊接上了，這筆是過期的紀錄。', 'It was already joined by a cheaper edge; this entry is stale.'), { u, e: e ? [e, 'excluded'] : undefined })
        continue
      }
      inTree.add(u)
      total += w
      if (e) tree.add(e)
      snap('add', parent ? tr(`用 ${parent}-${u}（${w}）把 ${u} 接進樹，總權重 ${total}。`, `Join ${u} with ${parent}-${u} (${w}). The total is ${total}.`) : tr(`${u} 是起點，直接放進樹。`, `${u} is the start, so it joins the tree directly.`), parent ? tr('這是目前跨越「樹內／樹外」邊界最便宜的邊，切割性質保證它屬於某棵最小生成樹。', 'It is the cheapest edge crossing from the tree to the rest; the cut property guarantees it belongs to some minimum spanning tree.') : undefined, { u, e: e ? [e, 'changed'] : undefined })
      const added: string[] = []
      for (const { v, e: edge } of adj.get(u)!) {
        if (inTree.has(v)) continue
        push({ w: edge.weight, v, parent: u, e: edge })
        added.push(`${v}(${edge.weight})`)
      }
      if (added.length) snap('push', tr(`把 ${u} 連到樹外的邊放進佇列：${added.join('、')}。`, `Push the edges from ${u} to outside the tree: ${added.join(', ')}.`), undefined, { u })
    }
    const ok = inTree.size === input.nodes.length
    snap('end', ok ? tr(`樹包含全部 ${input.nodes.length} 個節點，最小總權重 ${total}。`, `The tree spans all ${input.nodes.length} nodes. The minimum total weight is ${total}.`) : tr(`佇列空了，但 ${input.nodes.filter((n) => !inTree.has(n)).join('、')} 還不在樹內：圖不連通，沒有生成樹。`, `The queue is empty but ${input.nodes.filter((n) => !inTree.has(n)).join(', ')} is not in the tree: the graph is disconnected and has no spanning tree.`), undefined, {}, true)
    return rec.steps
  },
})
