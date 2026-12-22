import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { parseEdges, randomEdges, showDist, type GraphInput } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

export default definePlugin<GraphInput>({
  id: 'floyd-warshall',
  title: tr('Floyd-Warshall 全點對最短路徑', 'Floyd-Warshall All-Pairs Shortest Paths'),
  code: [
    { text: tr('dist ← 權重矩陣（沒有邊為 ∞，對角線為 0）', 'dist ← weight matrix (∞ where no edge, 0 on the diagonal)'), label: 'init' },
    { text: tr('for k in nodes:                 // 中繼站在最外層', 'for k in nodes:                 // the via node is outermost'), label: 'via' },
    { text: '    for i in nodes:', label: 'row' },
    { text: '        for j in nodes:', label: 'row' },
    { text: '            if dist[i][k] + dist[k][j] < dist[i][j]:', label: 'row' },
    { text: '                dist[i][j] ← dist[i][k] + dist[k][j]', label: 'relax' },
    { text: 'return dist', label: 'end' },
  ],
  fields: [{ key: 'edges', label: tr('有向邊與權重', 'Directed edges and weights'), hint: tr('格式 A-B:4，權重可以是負數；最多 5 個節點', 'Format A-B:4; weights may be negative. Up to 5 nodes'), multiline: true }],
  defaultInput: { edges: 'A-B:3, A-C:8, B-C:2, C-A:1, C-D:4, D-B:-1' },
  randomInput: (random = Math.random) => ({ edges: randomEdges(random, { weighted: true, min: 4, max: 5, extra: 2 }) }),
  parse(raw) {
    const g = parseEdges(raw.edges, { directed: true, weighted: true, negative: true })
    if (g.nodes.length > 5) throw new Error(tr('最多 5 個節點，矩陣才看得清楚', 'At most 5 nodes, so the matrix stays readable'))
    return g
  },
  run({ nodes, edges }) {
    const C = tr('檢查', 'Checks'), U = tr('更新', 'Updates')
    const rec = new StepRecorder([C, U])
    const n = nodes.length
    const at = new Map(nodes.map((v, i) => [v, i]))
    const dist = nodes.map((_, i) => nodes.map((_, j) => (i === j ? 0 : Infinity)))
    for (const e of edges) dist[at.get(e.from)!][at.get(e.to)!] = Math.min(dist[at.get(e.from)!][at.get(e.to)!], e.weight)
    let k = -1
    const view = (marks: Record<string, Mark> = {}, notes: Record<string, string> = {}): GridView => ({
      kind: 'grid', rowTitle: tr('從 ↓', 'from ↓'), colTitle: tr('到 →', 'to →'), rows: nodes, cols: nodes,
      cells: dist.map((row, i) => row.map((d, j) => ({ text: showDist(d), note: notes[`${i},${j}`], mark: marks[`${i},${j}`] ?? (i === k || j === k ? 'pivot' : undefined) }))),
    })
    rec.record({ code: 'init', explanation: tr('先放入直接相連的邊：自己到自己是 0，沒有邊的格子是 ∞。', 'Start with the direct edges: 0 from a node to itself, ∞ where there is no edge.'), reason: tr('此時 dist[i][j] 是「不經過任何中繼站」的最短距離。', 'At this point dist[i][j] is the shortest distance using no intermediate node.'), view: view(), variables: { k: '—' } })
    for (k = 0; k < n; k++) {
      rec.record({ code: 'via', explanation: tr(`允許經過 ${nodes[k]} 中轉。標示的一列一欄就是 dist[i][${nodes[k]}] 與 dist[${nodes[k]}][j]。`, `Now allow paths through ${nodes[k]}. The highlighted row and column are dist[i][${nodes[k]}] and dist[${nodes[k]}][j].`), reason: tr(`做完這一輪，dist[i][j] 就是「只經過 ${nodes.slice(0, k + 1).join('、')} 中轉」的最短距離。`, `After this round, dist[i][j] is the shortest distance using only ${nodes.slice(0, k + 1).join(', ')} as intermediate nodes.`), view: view(), variables: { k: nodes[k] } })
      for (let i = 0; i < n; i++) {
        const changed: string[] = []
        for (let j = 0; j < n; j++) {
          rec.count(C)
          const via = dist[i][k] + dist[k][j]
          if (via < dist[i][j]) {
            const old = dist[i][j]
            dist[i][j] = via
            rec.count(U)
            changed.push(nodes[j])
            rec.record({ code: 'relax', explanation: tr(`${nodes[i]} → ${nodes[k]} → ${nodes[j]}：${showDist(dist[i][k])} + ${showDist(dist[k][j])} = ${via}，比 ${showDist(old)} 短，更新。`, `${nodes[i]} → ${nodes[k]} → ${nodes[j]}: ${showDist(dist[i][k])} + ${showDist(dist[k][j])} = ${via}, shorter than ${showDist(old)}. Update.`), view: view({ [`${i},${k}`]: 'active', [`${k},${j}`]: 'active', [`${i},${j}`]: 'changed' }, { [`${i},${j}`]: tr(`原本 ${showDist(old)}`, `was ${showDist(old)}`) }), variables: { k: nodes[k], i: nodes[i], j: nodes[j] } })
          }
        }
        if (!changed.length) rec.record({ code: 'row', explanation: tr(`從 ${nodes[i]} 出發的這一列，經過 ${nodes[k]} 都沒有更短。`, `For row ${nodes[i]}, going through ${nodes[k]} shortens nothing.`), view: view(Object.fromEntries(nodes.map((_, j) => [`${i},${j}`, 'active']))), variables: { k: nodes[k], i: nodes[i] } })
      }
    }
    k = -1
    const negative = nodes.filter((_, i) => dist[i][i] < 0)
    rec.record({ code: 'end', explanation: negative.length ? tr(`對角線出現負數（${negative.join('、')}），表示有負環，這些距離不可靠。`, `Negative values appear on the diagonal (${negative.join(', ')}), which means a negative cycle. These distances are not meaningful.`) : tr(`完成。三層迴圈共檢查 ${n ** 3} 次，矩陣就是每一對節點的最短距離。`, `Done. The three loops made ${n ** 3} checks, and the matrix holds the shortest distance for every pair.`), reason: negative.length ? undefined : tr('時間 O(n³)，與邊的數量無關。', 'O(n³) time, regardless of the number of edges.'), view: view(Object.fromEntries(nodes.map((_, i) => [`${i},${i}`, negative.includes(nodes[i]) ? 'excluded' : 'done']))), variables: { k: '—' } })
    return rec.steps
  },
})
