/**
 * Deterministic 封面產生器：同一個 Knowledge ID 永遠得到同一張封面。
 * 純函式，輸出與框架無關的圖元，由 BookCover.tsx 繪製。新增 motif 只需在 MOTIFS 加一個函式。
 */
import { subtitle, tr } from '@/core/i18n'
import { seeded } from '@/core/random'
import type { Shape } from '@/core/shapes'
import { CAT_MOTIFS } from './cat-motifs'
import { HISTORY_MOTIFS } from './history-motifs'
import { LANDMARK_MOTIFS } from './landmark-motifs'
import { TRAFFIC_MOTIFS } from './traffic-motifs'
import type { BookSummary, KnowledgeType } from '../core/schema.ts'

export interface Palette { name: string; bg: string; ink: string; main: string; pop: string; soft: string }
export const PALETTES: Record<string, Palette> = {
  moss: { name: tr('苔綠', 'Moss'), bg: '#2f5a48', ink: '#f3f1e2', main: '#8fc3a0', pop: '#f0b84f', soft: '#447561' },
  cream: { name: tr('奶油', 'Cream'), bg: '#f3e9d2', ink: '#3a3226', main: '#4f7f69', pop: '#d4694d', soft: '#e2d2ae' },
  dusk: { name: tr('暮藍', 'Dusk blue'), bg: '#27405a', ink: '#f2eee0', main: '#8fb9cf', pop: '#f2a65e', soft: '#3a5875' },
  terracotta: { name: tr('陶土', 'Terracotta'), bg: '#b9553b', ink: '#fdf1e1', main: '#f3c49a', pop: '#ffe08a', soft: '#cf7052' },
  sky: { name: tr('晴空', 'Clear sky'), bg: '#cfe4ea', ink: '#1f3d48', main: '#3f8194', pop: '#e0704c', soft: '#b1d1da' },
  plum: { name: tr('梅紫', 'Plum'), bg: '#5a3c5c', ink: '#f8ecee', main: '#d3a5c4', pop: '#f4c66a', soft: '#735075' },
  mustard: { name: tr('芥黃', 'Mustard'), bg: '#e3b04b', ink: '#33290f', main: '#7a4f1d', pop: '#b23f2c', soft: '#eec676' },
  sage: { name: tr('灰綠', 'Sage'), bg: '#c9d6c0', ink: '#26382d', main: '#4c735a', pop: '#b9553b', soft: '#b1c3a6' },
  night: { name: tr('夜幕', 'Nightfall'), bg: '#1f2b33', ink: '#e8ecea', main: '#6fa8a3', pop: '#f0c05a', soft: '#31424c' },
  rose: { name: tr('豆沙', 'Dusty rose'), bg: '#ecd0c6', ink: '#47272a', main: '#a5535a', pop: '#33695f', soft: '#dfb7aa' },
}

type Rand = () => number
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const shuffle = <T,>(r: Rand, xs: T[]) => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(r, 0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** 每個 motif 畫在 260×230 的畫布上 */
export type Motif = { label: string; draw: (r: Rand, p: Palette) => Shape[] }
const W = 260
const H = 230
const P = (d: string, stroke: string, sw = 3, extra: Partial<Extract<Shape, { t: 'path' }>> = {}): Shape => ({ t: 'path', d, stroke, sw, ...extra })
const dot = (x: number, y: number, r: number, fill: string, stroke?: string, sw?: number): Shape => ({ t: 'circle', x, y, r, fill, stroke, sw })
const bar = (i: number, n: number, v: number, fill: string): Shape => {
  const w = W / n
  const h = 24 + v * (H - 60)
  return { t: 'rect', x: i * w + w * 0.12, y: H - h, w: w * 0.76, h, rx: 4, fill }
}
const heights = (r: Rand, n: number) => shuffle(r, range(n).map((i) => i / (n - 1)))

type Pt = [number, number]
const NODES: Pt[] = [[26, 118], [84, 42], [92, 176], [146, 108], [196, 36], [206, 178], [240, 104]]
const EDGES: Pt[] = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 6], [5, 6]]
const jitter = (r: Rand) => NODES.map(([x, y]): Pt => [x + (r() - 0.5) * 22, y + (r() - 0.5) * 24])
const seg = (a: Pt, b: Pt) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`
const network = (r: Rand, p: Palette, hot: Pt[], radius = 12): Shape[] => {
  const n = jitter(r)
  const isHot = (a: number, b: number) => hot.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
  const on = new Set(hot.flat())
  return [
    ...EDGES.map(([a, b]) => P(seg(n[a], n[b]), isHot(a, b) ? p.pop : p.main, isHot(a, b) ? 7 : 2.5, { o: isHot(a, b) ? 1 : 0.6 })),
    ...n.map(([x, y], i) => dot(x, y, on.has(i) ? radius + 2 : radius, on.has(i) ? p.pop : p.bg, on.has(i) ? p.ink : p.main, 3)),
  ]
}
const cells = (xs: string[], y: number, size: number, p: Palette, hot: (i: number) => boolean, x0 = 0): Shape[] =>
  xs.flatMap((s, i): Shape[] => [
    { t: 'rect', x: x0 + i * size + 2, y, w: size - 4, h: size - 4, rx: 4, fill: hot(i) ? p.pop : p.soft },
    { t: 'text', x: x0 + i * size + size / 2, y: y + size * 0.64, s, size: size * 0.5, fill: hot(i) ? p.bg : p.ink },
  ])
const matrix = (r: Rand, p: Palette, n: number, hot: (i: number, j: number) => number): Shape[] => {
  const s = H / n
  return range(n * n).map((k) => {
    const i = Math.floor(k / n)
    const j = k % n
    const v = hot(i, j)
    return { t: 'rect', x: 15 + j * s + 2, y: i * s + 2, w: s - 4, h: s - 4, rx: 3, fill: v === 2 ? p.pop : v === 1 ? p.main : p.soft, o: v ? 1 : 0.5 + r() * 0.5 }
  })
}

export const MOTIFS: Record<string, Motif> = {
  ...CAT_MOTIFS,
  ...HISTORY_MOTIFS,
  ...TRAFFIC_MOTIFS,
  ...LANDMARK_MOTIFS,
  'sorting/bars': {
    label: tr('排序長條', 'Sorting bars'),
    draw: (r, p) => heights(r, 9).map((v, i) => bar(i, 9, v, v > 0.85 ? p.pop : p.main)),
  },
  'sorting/bubble': {
    label: tr('相鄰交換', 'Adjacent swaps'),
    draw: (r, p) => {
      const at = int(r, 1, 3)
      const hs = [...heights(r, 5), 1.02, 1.12]
      const w = W / 7
      const cx = (at + 1) * w
      return [
        ...hs.map((v, i) => bar(i, 7, v * 0.8, i === at || i === at + 1 ? p.pop : i > 4 ? p.ink : p.main)),
        P(`M${cx - w / 2} 26C${cx - w / 2} -6 ${cx + w / 2} -6 ${cx + w / 2} 26m-8 -9l8 10l8 -10`, p.ink, 4),
      ]
    },
  },
  'sorting/selection': {
    label: tr('選出最小', 'Pick the smallest'),
    draw: (r, p) => {
      const rest = shuffle(r, [0.55, 0.7, 0.85, 1])
      const hs = [0.05, 0.18, 0.3, ...rest, 0.42]
      const w = W / 8
      return [
        ...hs.map((v, i) => bar(i, 8, v, i < 3 ? p.ink : i === 7 ? p.pop : p.main)),
        P(`M${7.5 * w} ${H - 120}V22H${3.5 * w}v10`, p.pop, 4, { dash: '1 9' }),
        dot(7.5 * w, H - 124, 8, p.pop),
      ]
    },
  },
  'sorting/insertion': {
    label: tr('插入手牌', 'Insert a card'),
    draw: (r, p) => {
      const tilt = (r() - 0.5) * 8
      return [
        ...range(6).map((i): Shape => ({ t: 'rect', x: 24 + i * 34, y: 84 + Math.abs(i - 2.5) * 7, w: 48, h: 118, rx: 7, fill: i % 2 ? p.main : p.soft, stroke: p.bg, sw: 3, rot: (i - 2.5) * 8 })),
        { t: 'rect', x: 112, y: 8, w: 48, h: 118, rx: 7, fill: p.pop, stroke: p.bg, sw: 3, rot: tilt },
        P('M136 142v24m-9 -9l9 10l9 -10', p.ink, 4),
      ]
    },
  },
  'sorting/merge': {
    label: tr('兩路合併', 'Two-way merge'),
    draw: (r, p) => {
      const k = int(r, 0, 1)
      const row = (n: number, x: number, y: number, w: number, fill: string): Shape[] =>
        range(n).map((i) => ({ t: 'rect', x: x + i * w, y: y + (n - i) * (40 / n), w: w - 4, h: 48 - (n - i) * (40 / n), rx: 3, fill }))
      return [
        ...row(4, 2, 12, 28, p.main),
        ...row(4, 148, 12, 28, p.pop),
        P('M58 70C58 122 130 92 130 146', p.main, 5),
        P('M202 70C202 122 130 92 130 146', p.pop, 5),
        ...range(8).map((i): Shape => ({ t: 'rect', x: 4 + i * 32, y: 212 - i * 7, w: 28, h: 18 + i * 7, rx: 3, fill: i % 2 === k ? p.main : p.pop })),
      ]
    },
  },
  'sorting/quick': {
    label: tr('基準分割', 'Pivot partition'),
    draw: (r, p) => {
      const lo = shuffle(r, [0.08, 0.18, 0.28, 0.4])
      const hi = shuffle(r, [0.68, 0.8, 0.9, 1])
      const y = H - (24 + 0.54 * (H - 60))
      return [
        ...[...lo, 0.54, ...hi].map((v, i) => bar(i, 9, v, i < 4 ? p.main : i === 4 ? p.pop : p.ink)),
        P(`M0 ${y}H${W}`, p.pop, 3, { dash: '8 7' }),
      ]
    },
  },
  'sorting/heap': {
    label: tr('堆積樹', 'Heap tree'),
    draw: (r, p) => {
      const pts: Pt[] = [[130, 24], [68, 88], [192, 88], [36, 154], [100, 154], [160, 154], [224, 154]]
      const a = shuffle(r, [71, 84])
      const vals = [99, ...a, 35, 12, 58, 47]
      return [
        ...range(6).map((i) => P(seg(pts[i >> 1], pts[i + 1]), p.main, 4)),
        ...pts.flatMap(([x, y], i): Shape[] => [dot(x, y, 23 - Math.floor(Math.log2(i + 1)) * 3, i ? p.soft : p.pop, i ? p.main : p.ink, 3), { t: 'text', x, y: y + 6, s: String(vals[i]), size: 17, fill: i ? p.ink : p.bg }]),
        ...range(7).map((i): Shape => ({ t: 'rect', x: 14 + i * 34, y: 202, w: 30, h: 22, rx: 3, fill: i ? p.main : p.pop })),
      ]
    },
  },
  'searching/linear': {
    label: tr('逐一查看', 'One by one'),
    draw: (r, p) => {
      const at = int(r, 8, 15)
      return range(24).map((k): Shape => {
        const x = 22 + (k % 6) * 43
        const y = 30 + Math.floor(k / 6) * 56
        return dot(x, y, k === at ? 19 : 13, k === at ? p.pop : k < at ? p.main : 'none', k === at ? p.ink : p.main, 3)
      })
    },
  },
  'searching/bisect': {
    label: tr('搜尋區間', 'Search interval'),
    draw: (r, p) => {
      const out: Shape[] = []
      let lo = 0
      let hi = 16
      const target = int(r, 2, 13)
      for (let row = 0; row < 5; row++) {
        const mid = (lo + hi) >> 1
        out.push({ t: 'rect', x: 2, y: row * 46 + 8, w: 256, h: 26, rx: 5, fill: p.soft, o: 0.6 })
        out.push({ t: 'rect', x: 2 + lo * 16, y: row * 46 + 8, w: (hi - lo) * 16, h: 26, rx: 5, fill: row === 4 ? p.pop : p.main })
        if (row < 4) out.push({ t: 'rect', x: mid * 16 - 1, y: row * 46, w: 6, h: 42, rx: 3, fill: p.ink })
        if (target >= mid) lo = mid
        else hi = mid
      }
      return out
    },
  },
  'graph/network': { label: tr('圖論節點', 'Graph nodes'), draw: (r, p) => network(r, p, [[1, 3], [3, 5]]) },
  'graph/bfs': {
    label: tr('層層擴散', 'Spreading layers'),
    draw: (r, p) => {
      const turn = r() * 6
      const ring = (n: number, rad: number, phase: number): Pt[] => range(n).map((i) => [130 + Math.cos(turn + phase + (i * 2 * Math.PI) / n) * rad, 115 + Math.sin(turn + phase + (i * 2 * Math.PI) / n) * rad])
      const a = ring(5, 52, 0)
      const b = ring(10, 100, 0)
      return [
        ...[100, 52].map((rad) => dot(130, 115, rad, 'none', p.soft, 12)),
        ...b.map((q, i) => P(seg(a[i >> 1], q), p.main, 2.5)),
        ...a.map((q) => P(seg([130, 115], q), p.pop, 4)),
        ...b.map(([x, y]) => dot(x, y, 8, p.main)),
        ...a.map(([x, y]) => dot(x, y, 12, p.ink)),
        dot(130, 115, 18, p.pop, p.ink, 3),
      ]
    },
  },
  'graph/dfs': {
    label: tr('一路深入', 'All the way down'),
    draw: (r, p) => {
      const pts: Pt[] = [[130, 14], [70 + r() * 20, 60], [110, 106], [58, 150], [96 + r() * 20, 212]]
      const side: [Pt, Pt][] = [[pts[0], [204, 56]], [pts[1], [24, 104]], [pts[2], [172, 150]], [[204, 56], [240, 110]], [pts[3], [20, 202]], [[172, 150], [198, 206]]]
      return [
        ...side.map(([a, b]) => P(seg(a, b), p.main, 3, { dash: '2 8' })),
        ...side.map(([, [x, y]]) => dot(x, y, 10, p.bg, p.main, 3)),
        P(`M${pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`, p.pop, 8),
        ...pts.map(([x, y], i) => dot(x, y, 14, i === 4 ? p.ink : p.pop, p.ink, 3)),
      ]
    },
  },
  'shortest-path/dijkstra': {
    label: tr('最短路徑', 'Shortest path'),
    draw: (r, p) => network(r, p, r() < 0.5 ? [[0, 1], [1, 3], [3, 5], [5, 6]] : [[0, 2], [2, 3], [3, 4], [4, 6]], 13),
  },
  'shortest-path/relax': {
    label: tr('逐輪鬆弛', 'Rounds of relaxation'),
    draw: (r, p) => range(4).flatMap((row) => {
      const y = 32 + row * 58
      const reach = row + 1
      return range(5).flatMap((c): Shape[] => {
        const x = 20 + c * 55
        return [
          ...(c < 4 ? [P(`M${x} ${y}q27 ${(-18 - r() * 14).toFixed(1)} 55 0`, c < reach ? p.pop : p.main, c < reach ? 5 : 2, { o: c < reach ? 1 : 0.5 })] : []),
          dot(x, y, 10, c <= reach ? p.ink : p.bg, p.main, 3),
        ]
      })
    }),
  },
  'shortest-path/matrix': {
    label: tr('距離矩陣', 'Distance matrix'),
    draw: (r, p) => {
      const k = int(r, 1, 4)
      const c = (k + 0.5) * (H / 6)
      return [...matrix(r, p, 6, (i, j) => (i === j ? 2 : i === k || j === k ? 1 : 0)), P(`M15 ${c}H245M${15 + c} 0V230`, p.ink, 3, { dash: '4 6' })]
    },
  },
  'mst/forest': {
    label: tr('森林合併', 'Merging forests'),
    draw: (r, p) => {
      const n = jitter(r)
      const groups = [p.pop, p.main, p.ink]
      const tree = [[0, 1, 0], [0, 2, 0], [4, 6, 1], [3, 5, 2]]
      const color = [0, 0, 0, 2, 1, 2, 1]
      return [
        ...[[1, 3], [2, 5], [3, 4]].map(([a, b]) => P(seg(n[a], n[b]), p.main, 2.5, { dash: '3 8' })),
        ...tree.map(([a, b, g]) => P(seg(n[a], n[b]), groups[g], 8)),
        ...n.map(([x, y], i) => dot(x, y, 15, groups[color[i]], p.bg, 4)),
      ]
    },
  },
  'mst/grow': {
    label: tr('樹的生長', 'Growing tree'),
    draw: (r, p) => {
      const n = jitter(r)
      const inTree = [0, 1, 2, 3].map((i) => n[i])
      return [
        P(`M${[0, 1, 3, 2].map((i) => n[i].map((v) => v.toFixed(1)).join(' ')).join('L')}Z`, p.soft, 64, { fill: p.soft }),
        ...[[3, 5], [4, 6], [5, 6], [1, 4]].map(([a, b]) => P(seg(n[a], n[b]), p.main, 2.5)),
        ...[[0, 1], [0, 2], [1, 3]].map(([a, b]) => P(seg(n[a], n[b]), p.ink, 7)),
        P(seg(inTree[3], n[4]), p.pop, 7, { dash: '10 8' }),
        ...n.map(([x, y], i) => dot(x, y, 13, i < 4 ? p.ink : p.bg, i === 4 ? p.pop : p.main, 4)),
      ]
    },
  },
  'dp/matrix': {
    label: tr('動態規劃表', 'DP table'),
    draw: (r, p) => {
      const path = new Set(['0,0'])
      for (let i = 0, j = 0; i < 6 || j < 6; path.add(`${i},${j}`)) {
        if (j === 6 || (i < 6 && r() < 0.5)) i++
        else j++
      }
      return matrix(r, p, 7, (a, b) => (path.has(`${a},${b}`) ? 2 : a === 0 || b === 0 ? 1 : 0))
    },
  },
  'dp/fibonacci': {
    label: tr('費氏螺旋', 'Fibonacci spiral'),
    draw: (r, p) => {
      const u = 12
      const x0 = 4
      const y0 = 36
      const squares = [[0, 0, 13], [13, 0, 8], [16, 8, 5], [13, 10, 3], [13, 8, 2]]
      const c = shuffle(r, [p.main, p.soft, p.main, p.soft, p.ink])
      const at = (x: number, y: number) => `${x0 + x * u} ${y0 + y * u}`
      const arc = (s: number, x: number, y: number) => `A${s * u} ${s * u} 0 0 1 ${at(x, y)}`
      return [
        ...squares.map(([x, y, s], i): Shape => ({ t: 'rect', x: x0 + x * u + 2, y: y0 + y * u + 2, w: s * u - 4, h: s * u - 4, rx: 3, fill: c[i], o: 0.85 })),
        P(`M${at(0, 13)}${arc(13, 13, 0)}${arc(8, 21, 8)}${arc(5, 16, 13)}${arc(3, 13, 10)}${arc(2, 15, 8)}`, p.pop, 6),
      ]
    },
  },
  'dp/subarray': {
    label: tr('最大區段', 'Maximum segment'),
    draw: (r, p) => {
      const inside = (i: number) => i >= 3 && i <= 7
      const v = range(11).map((i) => (i === 5 ? -18 : inside(i) ? 34 + r() * 60 : -(22 + r() * 56)))
      const w = W / 11
      return [
        { t: 'rect', x: 3 * w - 3, y: 6, w: 5 * w + 4, h: 200, rx: 8, fill: p.soft },
        ...v.map((h, i): Shape => ({ t: 'rect', x: i * w + 3, y: h > 0 ? 118 - h : 118, w: w - 7, h: Math.abs(h), rx: 3, fill: inside(i) ? p.pop : p.main })),
        P(`M0 118H${W}`, p.ink, 3),
      ]
    },
  },
  recursion: {
    label: tr('遞迴樹', 'Recursion tree'),
    draw: (r, p) => {
      const out: Shape[] = []
      const lean = 0.42 + r() * 0.12
      const grow = (from: Pt, a: number, len: number, d: number) => {
        const to: Pt = [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len]
        out.push(P(seg(from, to), d > 3 ? p.ink : d > 1 ? p.main : p.pop, d * 1.9 + 1))
        if (d === 1) return void out.push(dot(to[0], to[1], 5, p.pop))
        grow(to, a - lean, len * 0.76, d - 1)
        grow(to, a + lean, len * 0.76, d - 1)
      }
      grow([130, 230], -Math.PI / 2, 62, 5)
      return out
    },
  },
  'string/match': {
    label: tr('字串比對', 'String matching'),
    draw: (_r, p) => [
      ...cells('ABABABC'.split(''), 16, 37, p, (i) => i >= 2 && i < 4),
      ...cells('ABABC'.split(''), 92, 37, p, (i) => i < 4),
      ...cells('ABABC'.split(''), 178, 37, p, (i) => i < 2, 74),
      P('M74 138q4 26 30 30m-9 -10l10 10l-12 7', p.ink, 4),
    ],
  },
  'math/growth': {
    label: tr('成長曲線', 'Growth curves'),
    draw: (r, p) => {
      const k = 0.9 + r() * 0.25
      const curve = (f: (t: number) => number) => `M${range(27).map((i) => `${(8 + i * 9.4).toFixed(1)} ${(218 - Math.min(212, f(i / 26) * 210)).toFixed(1)}`).join('L')}`
      return [
        P('M8 4V218H256', p.ink, 4),
        P(curve((t) => 0.07 * Math.log2(1 + t * 14) * k), p.main, 5),
        P(curve((t) => t * 0.62 * k), p.main, 5, { o: 0.75 }),
        P(curve((t) => t * t * 1.3 * k), p.pop, 7),
        P(curve((t) => (2 ** (t * 11) - 1) / 260), p.ink, 4, { dash: '3 9' }),
      ]
    },
  },
  concept: {
    label: tr('概念構成', 'Concept composition'),
    draw: (r, p) => [
      dot(int(r, 60, 90), 100, 78, p.main),
      { t: 'rect', x: 104, y: 66, w: 136, h: 136, rx: 10, fill: p.soft, o: 0.92, rot: int(r, -14, 14) },
      dot(170, 130, 34, p.pop),
      ...range(5).map((i) => P(`M${18 + i * 14} 222L${88 + i * 14} 152`, p.ink, 3)),
    ],
  },
  structure: {
    label: tr('節點串接', 'Linked nodes'),
    draw: (r, p) => {
      const hot = int(r, 0, 5)
      return range(6).flatMap((i): Shape[] => {
        const x = (i % 3) * 90 + 4
        const y = Math.floor(i / 3) * 110 + 24
        return [
          { t: 'rect', x, y, w: 62, h: 62, rx: 8, fill: i === hot ? p.pop : p.main },
          { t: 'rect', x: x + 40, y, w: 22, h: 62, rx: 8, fill: p.ink, o: 0.35 },
          ...(i % 3 < 2 ? [P(`M${x + 52} ${y + 31}h34m-8 -7l8 7l-8 7`, p.ink, 4)] : []),
        ]
      })
    },
  },
  paper: {
    label: tr('論文版面', 'Paper layout'),
    draw: (r, p) => [
      { t: 'rect', x: 40, y: 2, w: 180, h: 226, rx: 5, fill: p.ink, rot: int(r, -5, 5) },
      ...range(8).map((i): Shape => ({ t: 'rect', x: 62, y: 30 + i * 22, w: i === 0 ? 104 : i === 3 || i === 4 ? 60 : 110 + r() * 26, h: i === 0 ? 12 : 7, rx: 2, fill: i === 0 ? p.pop : p.main })),
      { t: 'rect', x: 136, y: 92, w: 62, h: 40, rx: 3, fill: p.pop },
    ],
  },
  gears: {
    label: tr('系統齒輪', 'System gears'),
    draw: (r, p) => {
      const gear = (x: number, y: number, rad: number, n: number, fill: string): Shape[] => {
        const t = r() * 60
        return [...range(n).map((i): Shape => ({ t: 'rect', x: x - 9, y: y - rad - 10, w: 18, h: rad * 2 + 20, rx: 4, fill, rot: t + (i * 180) / n })), dot(x, y, rad, fill), dot(x, y, rad * 0.42, p.bg)]
      }
      return [...gear(88, 92, 60, 5, p.main), ...gear(194, 168, 40, 4, p.pop)]
    },
  },
}

const BY_TYPE: Record<KnowledgeType, string> = {
  algorithm: 'sorting/bars', concept: 'concept', 'data-structure': 'structure', theory: 'concept',
  'system-mechanism': 'gears', 'mathematical-formula': 'math/growth', 'research-paper': 'paper', 'technical-note': 'paper',
  'scientific-concept': 'concept', 'biological-mechanism': 'bio/helix', genetics: 'bio/helix', species: 'cat/portrait', breed: 'cat/portrait', behavior: 'cat/portrait',
  anatomy: 'cat/portrait', physiology: 'bio/waves', nutrition: 'concept', 'health-condition': 'bio/waves', 'care-guide': 'paper', 'scientific-research': 'paper',
  'historical-event': 'history/scroll', 'historical-person': 'history/crown', 'historical-polity': 'history/crown', dynasty: 'history/crown', civilization: 'history/temple',
  'historical-period': 'history/strata', 'historical-place': 'history/temple', 'historical-route': 'history/route', 'historical-boundary': 'history/globe',
  'traffic-profile': 'traffic/atlas', 'traffic-sign': 'traffic/sign', 'traffic-signal': 'traffic/light', 'road-marking': 'traffic/road', 'traffic-rule': 'traffic/road', 'traffic-regulation': 'paper', 'quiz-question': 'traffic/sign',
  landmark: 'landmark/landform',
}
const BY_SHELF: [RegExp, string][] = [
  [/searching|two-pointers|sliding/, 'searching/bisect'], [/sorting/, 'sorting/bars'], [/shortest-path/, 'shortest-path/dijkstra'],
  [/spanning/, 'mst/grow'], [/graph/, 'graph/network'], [/dynamic-programming/, 'dp/matrix'], [/string/, 'string/match'],
  [/divide|backtracking/, 'recursion'], [/numerical|math|fundamentals/, 'math/growth'],
]

export type CoverSource = Pick<BookSummary, 'id' | 'title' | 'englishTitle' | 'type' | 'categoryIds' | 'cover'>
export type Layout = 'poster' | 'plate' | 'inset' | 'banner'
export interface CoverModel { palette: Palette; layout: Layout; art: Shape[]; title: string[]; titleSize: number; english: string }

const LAYOUTS: Layout[] = ['poster', 'plate', 'inset', 'banner']

export function motifFor(b: CoverSource): string {
  if (b.cover.motif && Object.hasOwn(MOTIFS, b.cover.motif)) return b.cover.motif
  if (b.type === 'landmark') return b.categoryIds.map((c) => `landmark/${c.split('/')[1]}`).find((m) => Object.hasOwn(MOTIFS, m)) ?? BY_TYPE.landmark
  return BY_SHELF.find(([re]) => b.categoryIds.some((c) => re.test(c)))?.[1] ?? BY_TYPE[b.type]
}

/** 中日韓字寬 1、其他約 0.56；依寬度折成最多三行 */
export function wrapTitle(title: string): { lines: string[]; size: number } {
  const width = (s: string) => [...s].reduce((n, ch) => n + (ch > '\u2e80' ? 1 : 0.56), 0)
  const total = width(title)
  const size = total <= 4.8 ? 50 : total <= 6 ? 40 : total <= 13 ? 34 : 27
  const max = 250 / size
  const tokens = title.match(/[\u2e80-\uffff]|[^\s\u2e80-\uffff]+\s*|\s+/g) ?? [title]
  const lines = ['']
  for (const t of tokens) {
    if (lines.at(-1) && width(lines.at(-1)! + t.trimEnd()) > max) lines.push('')
    lines[lines.length - 1] += t
  }
  const out = lines.map((l) => l.trim()).filter(Boolean)
  return { size, lines: out.length > 3 ? [...out.slice(0, 2), `${[...out[2]].slice(0, -1).join('')}…`] : out }
}

export function generateCover(b: CoverSource): CoverModel {
  const r = seeded(b.id)
  const names = Object.keys(PALETTES)
  const auto = names[int(r, 0, names.length - 1)]
  const layout = LAYOUTS[int(r, 0, LAYOUTS.length - 1)]
  const palette = PALETTES[b.cover.palette && Object.hasOwn(PALETTES, b.cover.palette) ? b.cover.palette : auto]
  const { lines, size } = wrapTitle(b.title)
  return { palette, layout, art: MOTIFS[motifFor(b)].draw(r, palette), title: lines, titleSize: size, english: subtitle(b.title, b.englishTitle) }
}
