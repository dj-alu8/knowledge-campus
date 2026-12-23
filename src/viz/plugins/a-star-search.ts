import { tr, plural } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type GridView } from '../types'

/** 格子以「列 × 欄數 + 欄」編號 */
interface Input { rows: number; cols: number; walls: Set<number>; start: number; goal: number; estimate: boolean }

export default definePlugin<Input>({
  id: 'a-star-search',
  title: tr('A* 搜尋（格子地圖）', 'A* Search on a Grid'),
  code: [
    { text: tr('open ← {起點};  g[起點] ← 0', 'open ← {start};  g[start] ← 0'), label: 'init' },
    { text: tr('while open 不是空的:', 'while open is not empty:'), label: 'expand' },
    { text: tr('    n ← open 中 g + h 最小的格子', '    n ← cell in open with the smallest g + h'), label: 'expand' },
    { text: tr('    if n 是終點: return 路徑', '    if n is the goal: return the path'), label: 'found' },
    { text: tr('    for 上下左右的鄰格 m:', '    for each neighbour m of n:'), label: 'expand' },
    { text: '        if g[n] + 1 < g[m]: g[m] ← g[n] + 1', label: 'expand' },
    { text: tr('return 無法到達', 'return unreachable'), label: 'fail' },
  ],
  fields: [
    { key: 'map', label: tr('地圖', 'Map'), hint: tr('S 起點、G 終點、# 牆、. 空地；最多 8 列 12 欄', 'S start, G goal, # wall, . open; up to 8 rows and 12 columns'), multiline: true },
    { key: 'method', label: tr('估計', 'Estimate'), options: [{ value: 'astar', label: tr('曼哈頓距離（A*）', 'Manhattan distance (A*)') }, { value: 'dijkstra', label: tr('不估計（Dijkstra）', 'None (Dijkstra)') }] },
  ],
  defaultInput: { map: '.........\n.....#...\n.S...#.G.\n.....#...\n.........', method: 'astar' },
  randomInput(random = Math.random) {
    const rows = 5, cols = 9
    const start = randomInt(random, 0, rows - 1) * cols + randomInt(random, 0, 1), goal = randomInt(random, 0, rows - 1) * cols + randomInt(random, 7, 8)
    const cells = Array.from({ length: rows * cols }, (_, i) => (i === start ? 'S' : i === goal ? 'G' : random() < 0.25 ? '#' : '.'))
    return { map: Array.from({ length: rows }, (_, r) => cells.slice(r * cols, (r + 1) * cols).join('')).join('\n'), method: random() < 0.7 ? 'astar' : 'dijkstra' }
  },
  parse(raw) {
    const lines = raw.map.split('\n').map((s) => s.replace(/\s/g, '')).filter(Boolean)
    if (!lines.length) throw new Error(tr('請輸入地圖', 'Please enter a map'))
    const cols = lines[0].length
    if (lines.length > 8 || cols > 12) throw new Error(tr('地圖最多 8 列 12 欄', 'The map can have at most 8 rows and 12 columns'))
    if (lines.some((l) => l.length !== cols)) throw new Error(tr('每一列的長度必須相同', 'All rows must have the same length'))
    const cells = lines.join('').split('')
    const odd = cells.find((c) => !'.#SG'.includes(c))
    if (odd) throw new Error(tr(`看不懂「${odd}」，只能使用 S、G、# 與 .`, `Cannot read “${odd}”. Use only S, G, # and .`))
    if (cells.filter((c) => c === 'S').length !== 1 || cells.filter((c) => c === 'G').length !== 1) throw new Error(tr('地圖需要剛好一個 S 和一個 G', 'The map needs exactly one S and one G'))
    return { rows: lines.length, cols, walls: new Set(cells.flatMap((c, i) => (c === '#' ? [i] : []))), start: cells.indexOf('S'), goal: cells.indexOf('G'), estimate: raw.method !== 'dijkstra' }
  },
  run({ rows, cols, walls, start, goal, estimate }) {
    const E = tr('展開的格子', 'Cells expanded')
    const rec = new StepRecorder([E])
    const row = (p: number) => Math.floor(p / cols)
    const name = (p: number) => `(${row(p)}, ${p % cols})`
    const h = (p: number) => (estimate ? Math.abs(row(p) - row(goal)) + Math.abs((p % cols) - (goal % cols)) : 0)
    const g = new Map([[start, 0]]), parent = new Map<number, number>()
    const f = (p: number) => g.get(p)! + h(p)
    const open = new Set([start]), closed = new Set<number>()
    // f 小的先；平手時 h 小的先，再依位置，結果可重現
    const queue = () => [...open].sort((a, b) => f(a) - f(b) || h(a) - h(b) || a - b)

    const snap = (code: string, explanation: string, { reason, at = -1, fresh = [], path = [] }: { reason?: string; at?: number; fresh?: number[]; path?: number[] } = {}) => {
      const cell = (p: number): GridView['cells'][number][number] => {
        if (walls.has(p)) return { text: '█', mark: 'excluded' }
        const label = p === start ? 'S' : p === goal ? 'G' : ''
        if (!g.has(p)) return { text: label }
        return {
          text: [label, f(p)].filter((x) => x !== '').join(' '), note: `${g.get(p)}+${h(p)}`,
          mark: path.includes(p) ? 'done' : p === at ? 'pivot' : fresh.includes(p) ? 'changed' : open.has(p) ? 'active' : 'excluded',
        }
      }
      rec.record({
        code, explanation, reason,
        view: {
          kind: 'grid', rowTitle: '', colTitle: tr('每格上方是 f，下方是 g+h', 'Each cell shows f, with g+h below'), dense: true,
          rows: Array.from({ length: rows }, (_, r) => String(r)), cols: Array.from({ length: cols }, (_, c) => String(c)),
          cells: Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => cell(r * cols + c))),
        },
        variables: { n: at < 0 ? '—' : name(at), [E]: closed.size, open: open.size },
        aside: { title: tr('待探索（f 小的先出，最多列 8 格）', 'Open cells (smallest f first, up to 8 shown)'), items: queue().slice(0, 8).map((p) => `${name(p)} f=${f(p)}`) },
      })
    }

    snap('init', tr(`從 S ${name(start)} 出發，目標是 G ${name(goal)}。座標是（列, 欄）。`, `Start at S ${name(start)}; the goal is G ${name(goal)}. Coordinates are (row, column).`), {
      reason: estimate ? tr(`h 是到終點的曼哈頓距離，起點為 ${h(start)}。它忽略牆，所以不會高估。`, `h is the Manhattan distance to the goal, ${h(start)} at the start. It ignores walls, so it never overestimates.`) : tr('h 一律是 0，這就是 Dijkstra：只依走過的距離向外擴散。', 'h is always 0, which is Dijkstra: spread outwards by distance travelled only.'),
    })
    while (open.size) {
      const [n] = queue()
      open.delete(n)
      closed.add(n)
      rec.count(E)
      if (n === goal) {
        const path = [n]
        while (parent.has(path[0])) path.unshift(parent.get(path[0])!)
        snap('found', tr(`取出終點，最短路徑長度是 ${g.get(n)}，共展開 ${closed.size} 格。`, `The goal is taken out. The shortest path has length ${g.get(n)}, with ${plural(closed.size, 'cell')} expanded.`), {
          reason: estimate ? tr('估計從不高估，所以還沒探索的路線不可能更短。改選「不估計」可以比較展開的格數。', 'The estimate never overestimates, so no unexplored route can be shorter. Choose no estimate to compare the number of expanded cells.') : tr('改用曼哈頓距離可以比較展開的格數。', 'Switch to Manhattan distance to compare the number of expanded cells.'),
          at: n, path,
        })
        return rec.steps
      }
      const fresh: number[] = []
      for (const m of [n - cols, n + cols, n % cols ? n - 1 : -1, (n + 1) % cols ? n + 1 : -1]) {
        if (m < 0 || m >= rows * cols || walls.has(m) || g.get(n)! + 1 >= (g.get(m) ?? Infinity)) continue
        g.set(m, g.get(n)! + 1)
        parent.set(m, n)
        open.add(m)
        fresh.push(m)
      }
      snap('expand', tr(`取出 f 最小的 ${name(n)}：f = ${g.get(n)} + ${h(n)} = ${f(n)}。${fresh.length ? `更新 ${fresh.length} 個鄰格。` : '沒有需要更新的鄰格。'}`, `Take out ${name(n)} with the smallest f = ${g.get(n)} + ${h(n)} = ${f(n)}. ${fresh.length ? `Update ${plural(fresh.length, 'neighbour')}.` : 'No neighbour needs an update.'}`), { at: n, fresh })
    }
    snap('fail', tr(`能到的 ${closed.size} 格都看過了，G 無法到達。`, `All reachable cells (${closed.size}) were examined. G cannot be reached.`), { reason: tr('S 與 G 被牆完全隔開。', 'Walls separate S from G completely.') })
    return rec.steps
  },
})
