import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { graphView, neighbours, parseEdges, type Edge, type GraphInput } from '../shared'
import { randomInt } from '../parse'
import { definePlugin, type Mark } from '../types'

export default definePlugin<GraphInput>({
  id: 'tarjan-scc',
  title: tr('Tarjan 強連通元件', 'Tarjan’s Strongly Connected Components'),
  code: [
    { text: 'for v in graph: if v not in index: visit(v)', label: 'outer' },
    { text: 'visit(v):', label: 'visit' },
    { text: '    index[v] ← low[v] ← counter++;  stack.push(v)', label: 'visit' },
    { text: '    for w in graph[v]:', label: 'edge' },
    { text: '        if w not in index: visit(w);  low[v] ← min(low[v], low[w])', label: 'tree' },
    { text: tr('        elif w 在 stack 上: low[v] ← min(low[v], index[w])', '        elif w is on the stack: low[v] ← min(low[v], index[w])'), label: 'back' },
    { text: tr('    if low[v] = index[v]: 從 stack 取到 v 為止，組成一個元件', '    if low[v] = index[v]: pop the stack down to v as one component'), label: 'root' },
    { text: 'return components', label: 'end' },
  ],
  fields: [{ key: 'edges', label: tr('有向邊', 'Directed edges'), hint: tr('格式 A-B 表示 A → B；最多 8 個節點、16 條邊', 'Format A-B means A → B. Up to 8 nodes and 16 edges'), multiline: true }],
  defaultInput: { edges: 'A-B, B-C, C-A, B-D, D-E, E-F, F-D, G-F, G-H, H-G' },
  randomInput(random = Math.random) {
    const n = randomInt(random, 5, 7)
    const names = [...'ABCDEFG'].slice(0, n)
    const pairs = new Set<string>()
    for (let tries = 0; pairs.size < n + 3 && tries < 80; tries++) {
      const a = randomInt(random, 0, n - 1), b = randomInt(random, 0, n - 1)
      if (a !== b) pairs.add(`${names[a]}-${names[b]}`)
    }
    return { edges: [...pairs].join(', ') }
  },
  parse: (raw) => parseEdges(raw.edges, { directed: true, weighted: false }),
  run(input) {
    const V = tr('拜訪節點', 'Nodes visited'), E = tr('檢查邊', 'Edges checked')
    const rec = new StepRecorder([V, E])
    const adj = neighbours(input, true)
    const index = new Map<string, number>(), low = new Map<string, number>()
    const stack: string[] = [], onStack = new Set<string>()
    const components: string[][] = []
    const compOf = new Map<string, number>()
    const snap = (code: string, explanation: string, reason?: string, at: { v?: string; e?: [Edge, Mark] } = {}) => rec.record({
      code, explanation, reason,
      view: graphView(input, { directed: true, weighted: false },
        (id) => ({ note: index.has(id) ? `${index.get(id)}/${low.get(id)}` : '', mark: at.v === id ? 'pivot' : compOf.has(id) ? 'done' : onStack.has(id) ? 'active' : undefined }),
        (e) => (at.e?.[0] === e ? at.e[1] : compOf.has(e.from) && compOf.get(e.from) === compOf.get(e.to) ? 'done' : undefined)),
      variables: { v: at.v ?? '—', [tr('元件', 'components')]: components.map((c) => `{${c.join(', ')}}`).join(' ') || '—' },
      aside: { title: tr('stack（上層在前）', 'Stack (top first)'), items: [...stack].reverse() },
    })
    const visit = (v: string) => {
      index.set(v, index.size)
      low.set(v, index.get(v)!)
      stack.push(v)
      onStack.add(v)
      rec.count(V)
      snap('visit', tr(`拜訪 ${v}：index = low = ${index.get(v)}，推進 stack。`, `Visit ${v}: index = low = ${index.get(v)}. Push it onto the stack.`), tr('節點上標的是 index/low。low 是「從這裡往下走，能回到 stack 上最早的那個 index」。', 'Each node shows index/low. low is the earliest index on the stack reachable by going down from here.'), { v })
      for (const { v: w, e } of adj.get(v)!) {
        rec.count(E)
        if (!index.has(w)) {
          snap('edge', tr(`${v} → ${w}：${w} 還沒拜訪，往下走。`, `${v} → ${w}: ${w} is unvisited. Go down.`), undefined, { v, e: [e, 'changed'] })
          visit(w)
          const before = low.get(v)!
          low.set(v, Math.min(before, low.get(w)!))
          snap('tree', tr(`從 ${w} 回到 ${v}：low[${v}] = min(${before}, ${low.get(w)}) = ${low.get(v)}。`, `Back from ${w} to ${v}: low[${v}] = min(${before}, ${low.get(w)}) = ${low.get(v)}.`), low.get(v)! < before ? tr(`${w} 底下能回到更早的節點，${v} 也就能。`, `Something below ${w} reaches an earlier node, so ${v} can too.`) : undefined, { v, e: [e, 'active'] })
        } else if (onStack.has(w)) {
          const before = low.get(v)!
          low.set(v, Math.min(before, index.get(w)!))
          snap('back', tr(`${v} → ${w}：${w} 還在 stack 上，low[${v}] = min(${before}, ${index.get(w)}) = ${low.get(v)}。`, `${v} → ${w}: ${w} is still on the stack, so low[${v}] = min(${before}, ${index.get(w)}) = ${low.get(v)}.`), tr(`${w} 在 stack 上代表它與 ${v} 可能屬於同一個元件：從 ${w} 能走到 ${v}，現在 ${v} 又能走回 ${w}。`, `${w} on the stack means it may share a component with ${v}: ${w} reaches ${v}, and now ${v} reaches back to ${w}.`), { v, e: [e, 'active'] })
        } else {
          snap('back', tr(`${v} → ${w}：${w} 已經屬於完成的元件，忽略這條邊。`, `${v} → ${w}: ${w} already belongs to a finished component. Ignore this edge.`), tr('完成的元件不可能走回來，否則它當時就不會被取出。', 'A finished component cannot lead back here, or it would not have been popped.'), { v, e: [e, 'excluded'] })
        }
      }
      if (low.get(v) === index.get(v)) {
        const comp: string[] = []
        for (;;) {
          const w = stack.pop()!
          onStack.delete(w)
          comp.push(w)
          compOf.set(w, components.length)
          if (w === v) break
        }
        components.push(comp)
        snap('root', tr(`low[${v}] = index[${v}]，${v} 是元件的根。取出 {${comp.join(', ')}}。`, `low[${v}] = index[${v}], so ${v} is the root of a component. Pop {${comp.join(', ')}}.`), tr(`${v} 底下沒有任何節點能回到比 ${v} 更早的地方，所以 stack 上 ${v} 以上的節點自成一組。`, `Nothing below ${v} reaches anything earlier than ${v}, so the nodes above ${v} on the stack form one group.`), { v })
      }
    }
    for (const v of input.nodes) {
      if (index.has(v)) continue
      snap('outer', tr(`${v} 還沒拜訪，從它開始。`, `${v} is unvisited. Start from it.`), undefined, { v })
      visit(v)
    }
    snap('end', tr(`共找到 ${components.length} 個強連通元件：${components.map((c) => `{${c.join(', ')}}`).join('、')}。`, `Found ${components.length} strongly connected component${components.length === 1 ? '' : 's'}: ${components.map((c) => `{${c.join(', ')}}`).join(', ')}.`), tr('元件被取出的順序，是元件圖的反向拓撲順序。', 'Components come out in reverse topological order of the component graph.'))
    return rec.steps
  },
})
