import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type Mark } from '../types'

interface Edge { from: string; to: string; weight: number }
interface Input { nodes: string[]; edges: Edge[]; source: string; directed: boolean }
const show = (d: number) => (d === Infinity ? '∞' : String(d))

export default definePlugin<Input>({
  id: 'dijkstra',
  title: tr('Dijkstra 最短路徑', 'Dijkstra’s Shortest Paths'),
  code: [
    { text: 'dist[v] ← ∞;  dist[s] ← 0', label: 'init' },
    { text: 'PQ ← {(0, s)}', label: 'init' },
    { text: tr('while PQ 不是空的:', 'while PQ is not empty:'), label: 'loop' },
    { text: '    (d, u) ← PQ.extract_min()', label: 'pop' },
    { text: '    if d > dist[u]: continue', label: 'stale' },
    { text: '    for each edge (u, v, w):', label: 'edge' },
    { text: '        if dist[u] + w < dist[v]:', label: 'edge' },
    { text: '            dist[v] ← dist[u] + w', label: 'relax' },
    { text: '            prev[v] ← u;  PQ.push((dist[v], v))', label: 'relax' },
    { text: 'return dist, prev', label: 'end' },
  ],
  fields: [
    { key: 'edges', label: tr('邊與權重', 'Edges and weights'), hint: tr('格式 A-B:4，以逗號分隔；最多 8 個節點、16 條邊', 'Format A-B:4, separated by commas. Up to 8 nodes and 16 edges'), multiline: true },
    { key: 'source', label: tr('起點', 'Source') },
    { key: 'directed', label: tr('圖的類型', 'Graph type'), options: [{ value: 'no', label: tr('無向圖', 'Undirected') }, { value: 'yes', label: tr('有向圖', 'Directed') }] },
  ],
  defaultInput: { edges: 'A-B:4, A-C:2, C-B:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3', source: 'A', directed: 'no' },
  randomInput(random = Math.random) {
    const n = randomInt(random, 5, 7)
    const names = [...'ABCDEFG'].slice(0, n)
    const pairs = new Set<string>()
    for (let i = 1; i < n; i++) pairs.add(`${names[randomInt(random, Math.max(0, i - 2), i - 1)]}-${names[i]}`)
    for (let tries = 0; pairs.size < n + 3 && tries < 60; tries++) {
      const a = randomInt(random, 0, n - 2)
      pairs.add(`${names[a]}-${names[randomInt(random, a + 1, n - 1)]}`)
    }
    return { edges: [...pairs].map((p) => `${p}:${randomInt(random, 1, 12)}`).join(', '), source: 'A', directed: 'no' }
  },
  parse(raw) {
    const directed = raw.directed === 'yes'
    const seen = new Set<string>()
    const edges = raw.edges.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = /^([\p{L}\p{N}]{1,3})\s*(?:->|-|–)\s*([\p{L}\p{N}]{1,3})\s*[:：]\s*(-?\d+)$/u.exec(s)
      if (!m) throw new Error(tr(`看不懂「${s}」，請使用像 A-B:4 的格式`, `Cannot read “${s}”. Use a format like A-B:4`))
      const [, from, to, w] = m
      const weight = Number(w)
      if (weight < 0) throw new Error(tr(`「${s}」是負權重。Dijkstra 不能處理負權邊，請改用 Bellman-Ford`, `“${s}” has a negative weight. Dijkstra cannot handle negative edges; use Bellman-Ford instead`))
      if (weight > 999) throw new Error(tr('權重請不要超過 999', 'Weights cannot exceed 999'))
      if (from === to) throw new Error(tr(`「${s}」連到自己，不會影響最短路徑，請移除`, `“${s}” is a self-loop. It never affects shortest paths, so please remove it`))
      const key = directed ? `${from}>${to}` : [from, to].sort().join('>')
      if (seen.has(key)) throw new Error(tr(`${from} 與 ${to} 之間的邊重複了`, `The edge between ${from} and ${to} is repeated`))
      seen.add(key)
      return { from, to, weight }
    })
    const nodes = [...new Set(edges.flatMap((e) => [e.from, e.to]))].sort()
    const source = raw.source.trim()
    if (!edges.length) throw new Error(tr('至少需要一條邊', 'At least one edge is required'))
    if (nodes.length > 8) throw new Error(tr('最多 8 個節點，畫面才看得清楚', 'At most 8 nodes, so the picture stays readable'))
    if (edges.length > 16) throw new Error(tr('最多 16 條邊，畫面才看得清楚', 'At most 16 edges, so the picture stays readable'))
    if (!nodes.includes(source)) throw new Error(tr(`圖中沒有起點「${source}」`, `The source “${source}” is not in the graph`))
    return { nodes, edges, source, directed }
  },
  run({ nodes, edges, source, directed }) {
    const rec = new StepRecorder([tr('取出節點', 'Nodes popped'), tr('檢查邊', 'Edges checked'), tr('更新距離', 'Distance updates')])
    const dist = new Map(nodes.map((n) => [n, Infinity]))
    const prev = new Map<string, string>()
    const settled = new Set<string>()
    const pq: { d: number; v: string }[] = []
    const place = new Map(nodes.map((id, i) => {
      const a = Math.PI + (i * 2 * Math.PI) / nodes.length
      return [id, { x: 300 + 225 * Math.cos(a), y: 175 + 120 * Math.sin(a) }]
    }))
    const inTree = (e: Edge) => prev.get(e.to) === e.from || (!directed && prev.get(e.from) === e.to)
    const snap = (code: string, explanation: string, reason?: string, at: { u?: string; node?: [string, Mark]; edge?: [Edge, Mark]; final?: boolean } = {}) => rec.record({
      code, explanation, reason,
      view: {
        kind: 'graph', directed,
        nodes: nodes.map((id) => ({ id, ...place.get(id)!, note: show(dist.get(id)!), mark: at.node?.[0] === id ? at.node[1] : at.u === id ? 'pivot' : settled.has(id) ? 'done' : undefined })),
        edges: edges.map((e) => ({ ...e, mark: at.edge?.[0] === e ? at.edge[1] : inTree(e) ? 'done' : at.final ? 'excluded' : undefined })),
      },
      variables: { u: at.u ?? '—', ...Object.fromEntries(nodes.map((n) => [`dist[${n}]`, show(dist.get(n)!) + (prev.has(n) ? ` ← ${prev.get(n)}` : '')])) },
      aside: { title: tr('Priority Queue（小的先出）', 'Priority queue (smallest first)'), items: pq.map((x) => `(${x.d}, ${x.v})`) },
    })
    const push = (d: number, v: string) => {
      pq.push({ d, v })
      pq.sort((a, b) => a.d - b.d || a.v.localeCompare(b.v))
    }
    dist.set(source, 0)
    push(0, source)
    snap('init', tr(`起點 ${source} 的距離是 0，其他節點還不知道怎麼去，先記為 ∞。`, `The source ${source} has distance 0. No route to the other nodes is known yet, so they start at ∞.`), tr('把起點放進 Priority Queue，接下來永遠先處理目前最近的節點。', 'Put the source in the priority queue. From here on, always process the nearest node.'), { node: [source, 'changed'] })
    while (pq.length) {
      const { d, v: u } = pq.shift()!
      rec.count(tr('取出節點', 'Nodes popped'))
      if (d > dist.get(u)!) {
        snap('stale', tr(`取出 (${d}, ${u})，但 ${u} 已經有更短的距離 ${dist.get(u)}，直接略過。`, `Pop (${d}, ${u}), but ${u} already has a shorter distance ${dist.get(u)}. Skip it.`), tr('這是稍早留下的過期紀錄。略過它，比在佇列中尋找並修改舊紀錄更簡單。', 'This is a stale entry left earlier. Skipping it is simpler than finding and changing old entries in the queue.'), { u })
        continue
      }
      settled.add(u)
      snap('pop', tr(`取出目前最近的節點 ${u}，距離 ${d} 就此確定。`, `Pop the nearest node ${u}. Its distance ${d} is now final.`), u === source ? tr('所有權重都不是負的，到起點自己的距離不可能小於 0。', 'No weight is negative, so the distance from the source to itself cannot be below 0.') : tr(`其他還沒確定的節點距離都不小於 ${d}，而權重不是負的，繞路不會更近。`, `Every unsettled node is at distance ${d} or more, and no weight is negative, so a detour cannot be shorter.`), { u })
      for (const e of edges) {
        const v = e.from === u ? e.to : !directed && e.to === u ? e.from : undefined
        if (v === undefined || settled.has(v)) continue
        rec.count(tr('檢查邊', 'Edges checked'))
        const candidate = d + e.weight
        const old = dist.get(v)!
        const better = candidate < old
        snap('edge', tr(`檢查 ${u} → ${v}：${d} + ${e.weight} = ${candidate}，目前 dist[${v}] = ${show(old)}。`, `Check ${u} → ${v}: ${d} + ${e.weight} = ${candidate}; currently dist[${v}] = ${show(old)}.`), better ? tr('新路線比較短，需要更新。', 'The new route is shorter, so an update is needed.') : tr('沒有比較短，保留原本的路線。', 'It is not shorter, so keep the existing route.'), { u, node: [v, 'active'], edge: [e, 'active'] })
        if (!better) continue
        dist.set(v, candidate)
        prev.set(v, u)
        rec.count(tr('更新距離', 'Distance updates'))
        push(candidate, v)
        snap('relax', tr(`把 dist[${v}] 更新為 ${candidate}，並記住是從 ${u} 過來的。`, `Update dist[${v}] to ${candidate} and remember that we came from ${u}.`), tr('這個動作稱為鬆弛（relaxation）。', 'This operation is called relaxation.'), { u, node: [v, 'changed'], edge: [e, 'changed'] })
      }
    }
    const lost = nodes.filter((n) => dist.get(n) === Infinity)
    snap('end', tr(`Priority Queue 空了，從 ${source} 出發的所有最短距離都已確定。${lost.length ? `無法到達的節點：${lost.join('、')}。` : ''}`, `The priority queue is empty. All shortest distances from ${source} are final.${lost.length ? ` Unreachable nodes: ${lost.join(', ')}.` : ''}`), tr('標示的邊組成最短路徑樹，沿著 prev 往回走就能還原每一條路線。', 'The highlighted edges form a shortest-path tree. Follow prev backwards to recover each route.'), { final: true })
    return rec.steps
  },
})
