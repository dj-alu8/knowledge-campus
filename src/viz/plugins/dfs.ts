import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { directedField, graphView, neighbours, parseEdges, randomEdges, type Edge, type GraphInput } from '../shared'
import { definePlugin, type Mark } from '../types'

interface Input extends GraphInput { directed: boolean }

export default definePlugin<Input>({
  id: 'dfs',
  title: tr('深度優先搜尋', 'Depth-First Search'),
  code: [
    { text: tr('for u in graph:            // 涵蓋不連通的部分', 'for u in graph:            // covers disconnected parts'), label: 'outer' },
    { text: '    if u not in seen: visit(u)', label: 'outer' },
    { text: 'visit(u):', label: 'visit' },
    { text: '    seen.add(u);  order.append(u)', label: 'visit' },
    { text: '    for v in graph[u]:', label: 'edge' },
    { text: '        if v not in seen: visit(v)', label: 'edge' },
    { text: tr('    return                  // 回到呼叫者', '    return                  // back to the caller'), label: 'return' },
    { text: 'return order', label: 'end' },
  ],
  fields: [
    { key: 'edges', label: tr('邊', 'Edges'), hint: tr('格式 A-B，以逗號分隔；最多 8 個節點、16 條邊', 'Format A-B, separated by commas. Up to 8 nodes and 16 edges'), multiline: true },
    directedField,
  ],
  defaultInput: { edges: 'A-B, A-C, B-D, C-D, D-E, F-G', directed: 'no' },
  randomInput: (random = Math.random) => ({ edges: randomEdges(random, { weighted: false, min: 6, max: 8, extra: 2 }), directed: 'no' }),
  parse(raw) {
    const directed = raw.directed === 'yes'
    return { ...parseEdges(raw.edges, { directed, weighted: false }), directed }
  },
  run(input) {
    const { directed } = input
    const V = tr('拜訪節點', 'Nodes visited'), E = tr('檢查邊', 'Edges checked')
    const rec = new StepRecorder([V, E])
    const adj = neighbours(input, directed)
    const seen = new Set<string>()
    const finished = new Set<string>()
    const order: string[] = []
    const stack: string[] = []
    const tree = new Set<Edge>()
    const snap = (code: string, explanation: string, reason?: string, at: { u?: string; e?: [Edge, Mark] } = {}) => rec.record({
      code, explanation, reason,
      view: graphView(input, { directed, weighted: false },
        (id) => ({ note: order.includes(id) ? `#${order.indexOf(id) + 1}` : '', mark: at.u === id ? 'pivot' : finished.has(id) ? 'done' : seen.has(id) ? 'active' : undefined }),
        (e) => (at.e?.[0] === e ? at.e[1] : tree.has(e) ? 'done' : undefined)),
      variables: { u: at.u ?? '—', order: order.join(' → ') || '—' },
      aside: { title: tr('呼叫堆疊（上層在前）', 'Call stack (top first)'), items: [...stack].reverse().map((u) => `visit(${u})`) },
    })
    const visit = (u: string) => {
      seen.add(u)
      order.push(u)
      stack.push(u)
      rec.count(V)
      snap('visit', tr(`拜訪 ${u}，它是第 ${order.length} 個被拜訪的節點。`, `Visit ${u}. It is visited ${order.length === 1 ? 'first' : `as number ${order.length}`}.`), tr('節點上的 #k 是拜訪順序。', 'The #k on each node is its visiting order.'), { u })
      for (const { v, e } of adj.get(u)!) {
        rec.count(E)
        if (seen.has(v)) {
          snap('edge', tr(`${u} → ${v}：${v} 已經拜訪過，跳過。`, `${u} → ${v}: ${v} was already visited. Skip it.`), undefined, { u, e: [e, 'excluded'] })
          continue
        }
        tree.add(e)
        snap('edge', tr(`${u} → ${v}：${v} 還沒拜訪，立刻深入下去。`, `${u} → ${v}: ${v} is not visited yet, so go deeper right away.`), tr('DFS 不會先把鄰居都看完，而是沿著一條路走到底再回頭。', 'DFS does not look at all neighbours first. It follows one path to the end, then backs up.'), { u, e: [e, 'changed'] })
        visit(v)
        snap('edge', tr(`從 ${v} 回到 ${u}，繼續看 ${u} 的下一個鄰居。`, `Back from ${v} to ${u}; continue with the next neighbour of ${u}.`), undefined, { u })
      }
      stack.pop()
      finished.add(u)
      snap('return', tr(`${u} 的鄰居都處理完了，visit(${u}) 結束。`, `All neighbours of ${u} are handled. visit(${u}) returns.`), tr('呼叫堆疊縮短一層，等於回溯到上一個節點。', 'The call stack shrinks by one, which is backtracking to the previous node.'))
    }
    for (const u of input.nodes) {
      if (seen.has(u)) continue
      snap('outer', seen.size ? tr(`${u} 還沒被拜訪，它在另一個連通的部分，從它重新開始。`, `${u} has not been visited. It is in another part of the graph, so start again from it.`) : tr(`從 ${u} 開始深度優先搜尋。`, `Start the depth-first search at ${u}.`), seen.size ? tr('外層迴圈保證不連通的圖也能拜訪到每一個節點。', 'The outer loop makes sure every node is visited even if the graph is disconnected.') : undefined, { u })
      visit(u)
    }
    snap('end', tr(`全部拜訪完畢，順序是 ${order.join(' → ')}。`, `Every node is visited. The order is ${order.join(' → ')}.`), tr('標示的邊組成 DFS 樹（或森林）。', 'The highlighted edges form the DFS tree (or forest).'))
    return rec.steps
  },
})
