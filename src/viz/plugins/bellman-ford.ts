import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { graphView, parseEdges, randomEdges, requireNode, showDist, type Edge, type GraphInput } from '../shared'
import { definePlugin, type Mark } from '../types'

interface Input extends GraphInput { source: string }

export default definePlugin<Input>({
  id: 'bellman-ford',
  title: tr('Bellman-Ford 最短路徑', 'Bellman-Ford Shortest Paths'),
  code: [
    { text: 'dist[v] ← ∞;  dist[s] ← 0', label: 'init' },
    { text: tr('repeat n 輪:', 'repeat n rounds:'), label: 'round' },
    { text: '    changed ← false', label: 'round' },
    { text: '    for (u, v, w) in edges:', label: 'edge' },
    { text: '        if dist[u] + w < dist[v]:', label: 'edge' },
    { text: '            dist[v] ← dist[u] + w;  changed ← true', label: 'relax' },
    { text: tr('    if not changed: return dist    // 已經穩定', '    if not changed: return dist    // settled'), label: 'stable' },
    { text: tr('error: 存在可到達的負環          // 第 n 輪仍在更新', 'error: reachable negative cycle  // still updating in round n'), label: 'cycle' },
  ],
  fields: [
    { key: 'edges', label: tr('有向邊與權重', 'Directed edges and weights'), hint: tr('格式 A-B:4，權重可以是負數；最多 8 個節點、16 條邊', 'Format A-B:4; weights may be negative. Up to 8 nodes and 16 edges'), multiline: true },
    { key: 'source', label: tr('起點', 'Source') },
  ],
  defaultInput: { edges: 'A-B:4, A-C:5, B-D:3, C-B:-2, D-E:2, C-E:6, E-F:-1, D-F:4', source: 'A' },
  randomInput(random = Math.random) {
    const edges = randomEdges(random, { weighted: true, min: 5, max: 6, extra: 2, lo: -2, hi: 9 })
    return { edges, source: 'A' }
  },
  parse(raw) {
    const g = parseEdges(raw.edges, { directed: true, weighted: true, negative: true })
    return { ...g, source: requireNode(g.nodes, raw.source) }
  },
  run(input) {
    const { nodes, edges, source } = input
    const R = tr('輪數', 'Rounds'), E = tr('檢查邊', 'Edges checked'), U = tr('更新距離', 'Distance updates')
    const rec = new StepRecorder([R, E, U])
    const dist = new Map(nodes.map((n) => [n, Infinity]))
    const prev = new Map<string, Edge>()
    let round = 0
    const snap = (code: string, explanation: string, reason?: string, at: { v?: [string, Mark]; e?: [Edge, Mark]; bad?: boolean } = {}) => rec.record({
      code, explanation, reason,
      view: graphView(input, { directed: true, weighted: true },
        (id) => ({ note: showDist(dist.get(id)!), mark: at.v?.[0] === id ? at.v[1] : id === source ? 'pivot' : undefined }),
        (e) => (at.e?.[0] === e ? at.e[1] : prev.get(e.to) === e ? (at.bad ? 'excluded' : 'done') : undefined)),
      variables: { [tr('輪', 'round')]: round || '—', ...Object.fromEntries(nodes.map((n) => [`dist[${n}]`, showDist(dist.get(n)!)])) },
      aside: { title: tr('每一輪依這個順序檢查邊', 'Edges are checked in this order every round'), items: edges.map((e) => `${e.from} → ${e.to} (${e.weight})`) },
    })
    dist.set(source, 0)
    snap('init', tr(`起點 ${source} 的距離是 0，其他先記為 ∞。`, `The source ${source} has distance 0; all others start at ∞.`), tr('與 Dijkstra 不同，這裡不挑節點，而是每一輪把所有的邊都鬆弛一次。', 'Unlike Dijkstra, no node is picked. Each round relaxes every edge once.'), { v: [source, 'changed'] })
    for (round = 1; round <= nodes.length; round++) {
      rec.count(R)
      let changed = false
      snap('round', tr(`第 ${round} 輪開始。`, `Round ${round} begins.`), round === 1 ? tr(`最短路徑最多 ${nodes.length - 1} 條邊，所以 ${nodes.length - 1} 輪後一定穩定；第 ${nodes.length} 輪還在變，就表示有負環。`, `A shortest path has at most ${nodes.length - 1} edges, so things settle within ${nodes.length - 1} rounds. Any change in round ${nodes.length} means a negative cycle.`) : undefined)
      for (const e of edges) {
        rec.count(E)
        const du = dist.get(e.from)!
        if (du === Infinity) {
          snap('edge', tr(`${e.from} → ${e.to}：${e.from} 還到不了，先跳過。`, `${e.from} → ${e.to}: ${e.from} is not reachable yet. Skip for now.`), undefined, { e: [e, 'excluded'] })
          continue
        }
        const cand = du + e.weight
        if (cand >= dist.get(e.to)!) {
          snap('edge', tr(`${e.from} → ${e.to}：${du} + (${e.weight}) = ${cand}，不比 ${showDist(dist.get(e.to)!)} 短。`, `${e.from} → ${e.to}: ${du} + (${e.weight}) = ${cand}, not shorter than ${showDist(dist.get(e.to)!)}.`), undefined, { e: [e, 'active'], v: [e.to, 'active'] })
          continue
        }
        dist.set(e.to, cand)
        prev.set(e.to, e)
        changed = true
        rec.count(U)
        snap('relax', tr(`${e.from} → ${e.to}：${du} + (${e.weight}) = ${cand}，更短，更新 dist[${e.to}]。`, `${e.from} → ${e.to}: ${du} + (${e.weight}) = ${cand} is shorter. Update dist[${e.to}].`), e.weight < 0 ? tr('負權邊讓距離變小，這正是 Dijkstra 處理不了、Bellman-Ford 可以處理的情況。', 'A negative edge lowers the distance. Dijkstra cannot handle this; Bellman-Ford can.') : undefined, { e: [e, 'changed'], v: [e.to, 'changed'] })
      }
      if (!changed) {
        snap('stable', tr(`第 ${round} 輪沒有任何更新，距離已經穩定，提早結束。`, `Nothing changed in round ${round}. The distances are settled, so stop early.`), tr('這一輪沒變，下一輪看到的也是同樣的距離，不可能再變。', 'If this round changed nothing, the next round sees the same distances and cannot change anything either.'))
        return rec.steps
      }
    }
    round = nodes.length
    snap('cycle', tr(`第 ${nodes.length} 輪仍然有更新：從 ${source} 可以走到一個負環，最短距離不存在。`, `Round ${nodes.length} still made updates: a negative cycle is reachable from ${source}, so shortest distances do not exist.`), tr('沿著負環一直繞，距離可以無限變小。', 'Going around the negative cycle again and again makes the distance smaller without limit.'), { bad: true })
    return rec.steps
  },
})
