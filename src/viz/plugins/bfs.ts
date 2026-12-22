import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { directedField, graphView, neighbours, parseEdges, randomEdges, requireNode, type Edge, type GraphInput } from '../shared'
import { definePlugin, type Mark } from '../types'

interface Input extends GraphInput { source: string; directed: boolean }

export default definePlugin<Input>({
  id: 'bfs',
  title: tr('廣度優先搜尋', 'Breadth-First Search'),
  code: [
    { text: 'dist ← {s: 0};  queue ← [s]', label: 'init' },
    { text: tr('while queue 不是空的:', 'while queue is not empty:'), label: 'pop' },
    { text: '    u ← queue.popleft()', label: 'pop' },
    { text: '    for v in graph[u]:', label: 'edge' },
    { text: tr('        if v 尚未發現:', '        if v is undiscovered:'), label: 'edge' },
    { text: tr('            dist[v] ← dist[u] + 1;  queue.append(v)   // 入列時就標記', '            dist[v] ← dist[u] + 1;  queue.append(v)   // mark on enqueue'), label: 'discover' },
    { text: 'return dist', label: 'end' },
  ],
  fields: [
    { key: 'edges', label: tr('邊', 'Edges'), hint: tr('格式 A-B，以逗號分隔；最多 8 個節點、16 條邊', 'Format A-B, separated by commas. Up to 8 nodes and 16 edges'), multiline: true },
    { key: 'source', label: tr('起點', 'Source') },
    directedField,
  ],
  defaultInput: { edges: 'A-B, A-C, B-D, C-D, C-E, D-F, E-F, F-G', source: 'A', directed: 'no' },
  randomInput: (random = Math.random) => ({ edges: randomEdges(random, { weighted: false, min: 6, max: 8, extra: 2 }), source: 'A', directed: 'no' }),
  parse(raw) {
    const directed = raw.directed === 'yes'
    const g = parseEdges(raw.edges, { directed, weighted: false })
    return { ...g, directed, source: requireNode(g.nodes, raw.source) }
  },
  run(input) {
    const { source, directed } = input
    const P = tr('取出節點', 'Nodes popped'), E = tr('檢查邊', 'Edges checked')
    const rec = new StepRecorder([P, E])
    const adj = neighbours(input, directed)
    const dist = new Map<string, number>([[source, 0]])
    const parent = new Map<string, string>()
    const done = new Set<string>()
    const queue = [source]
    const inTree = (e: Edge) => parent.get(e.to) === e.from || (!directed && parent.get(e.from) === e.to)
    const snap = (code: string, explanation: string, reason?: string, at: { u?: string; v?: [string, Mark]; e?: [Edge, Mark] } = {}) => rec.record({
      code, explanation, reason,
      view: graphView(input, { directed, weighted: false },
        (id) => ({ note: dist.has(id) ? String(dist.get(id)) : '?', mark: at.v?.[0] === id ? at.v[1] : at.u === id ? 'pivot' : done.has(id) ? 'done' : dist.has(id) ? 'active' : undefined }),
        (e) => (at.e?.[0] === e ? at.e[1] : inTree(e) ? 'done' : undefined)),
      variables: { u: at.u ?? '—', ...Object.fromEntries(input.nodes.map((n) => [`dist[${n}]`, dist.has(n) ? dist.get(n)! : '—'])) },
      aside: { title: tr('佇列（左邊先出）', 'Queue (front on the left)'), items: [...queue] },
    })
    snap('init', tr(`從 ${source} 出發：它與自己的距離是 0，放進佇列。`, `Start at ${source}: its distance to itself is 0. Put it in the queue.`), tr('節點上的數字是「最少經過幾條邊」，? 表示還沒發現。', 'The number on each node is the fewest edges needed to reach it; ? means not discovered yet.'), { v: [source, 'changed'] })
    while (queue.length) {
      const u = queue.shift()!
      rec.count(P)
      snap('pop', tr(`取出佇列最前面的 ${u}（距離 ${dist.get(u)}），檢查它的鄰居。`, `Pop ${u} (distance ${dist.get(u)}) from the front of the queue and check its neighbours.`), tr('佇列先進先出，所以距離 d 的節點一定比距離 d + 1 的節點先處理，一層一層往外擴散。', 'The queue is first in, first out, so nodes at distance d are processed before nodes at d + 1. The search spreads out layer by layer.'), { u })
      for (const { v, e } of adj.get(u)!) {
        rec.count(E)
        if (dist.has(v)) {
          snap('edge', tr(`${u} → ${v}：${v} 已經發現過（距離 ${dist.get(v)}），不用再放進佇列。`, `${u} → ${v}: ${v} is already discovered (distance ${dist.get(v)}), so it is not queued again.`), tr('它第一次被發現時的距離就是最短的，之後的路線只會一樣長或更長。', 'The distance at first discovery is already the shortest. Later routes are only as long or longer.'), { u, e: [e, 'active'] })
          continue
        }
        dist.set(v, dist.get(u)! + 1)
        parent.set(v, u)
        queue.push(v)
        snap('discover', tr(`發現 ${v}：距離是 ${dist.get(u)} + 1 = ${dist.get(v)}，放進佇列尾端。`, `Discover ${v}: its distance is ${dist.get(u)} + 1 = ${dist.get(v)}. Add it to the back of the queue.`), tr('入列時就標記為已發現，避免同一個節點被放進佇列兩次。', 'Mark it as discovered on enqueue, so the same node is never queued twice.'), { u, v: [v, 'changed'], e: [e, 'changed'] })
      }
      done.add(u)
    }
    const lost = input.nodes.filter((n) => !dist.has(n))
    snap('end', tr(`佇列空了。${lost.length ? `從 ${source} 到不了：${lost.join('、')}。` : `所有節點都能從 ${source} 到達。`}`, `The queue is empty. ${lost.length ? `Unreachable from ${source}: ${lost.join(', ')}.` : `Every node is reachable from ${source}.`}`), tr('標示的邊組成 BFS 樹；沿著它從起點走下來，就是邊數最少的路線。', 'The highlighted edges form the BFS tree. Walking down it from the source gives a route with the fewest edges.'))
    return rec.steps
  },
})
