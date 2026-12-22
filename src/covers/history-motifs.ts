/** 歷史主題的封面圖樣 */
import { tr } from '@/core/i18n'
import type { Shape } from '@/core/shapes'
import type { Motif } from './generate'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const f = (n: number) => n.toFixed(1)
const line = (d: string, stroke: string, sw = 3, o?: number, dash?: string): Shape => ({ t: 'path', d, stroke, sw, o, dash })
const area = (d: string, fill: string, o?: number): Shape => ({ t: 'path', d, fill, o })
const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 2): Shape => ({ t: 'rect', x, y, w, h, fill, rx })
const dot = (x: number, y: number, r: number, fill: string): Shape => ({ t: 'circle', x, y, r, fill })

export const HISTORY_MOTIFS: Record<string, Motif> = {
  'history/globe': {
    label: tr('地球儀', 'Globe'),
    draw: (r, p) => {
      const cx = 130, cy = 104, R = 84, tilt = (r() - 0.5) * 24
      const blob = (x: number, y: number, s: number) => area(`M${f(x - s)} ${f(y)}Q${f(x - s * 0.6)} ${f(y - s * (0.7 + r() * 0.5))} ${f(x + s * 0.2)} ${f(y - s * 0.7)}T${f(x + s)} ${f(y + s * 0.1)}Q${f(x + s * (0.4 + r() * 0.3))} ${f(y + s)} ${f(x - s * 0.2)} ${f(y + s * 0.7)}Z`, p.pop, 0.85)
      return [
        dot(cx, cy, R, p.main),
        { t: 'clip', d: `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${R * 2} 0a${R} ${R} 0 1 0 ${-R * 2} 0Z`, shapes: [blob(92 + r() * 20, 72, 34), blob(150 + r() * 26, 120, 40), blob(96 + r() * 16, 156, 22)] },
        ...[0.35, 0.75].map((k) => line(`M${cx} ${cy - R}A${f(R * k)} ${R} 0 0 0 ${cx} ${cy + R}A${f(R * k)} ${R} 0 0 0 ${cx} ${cy - R}`, p.bg, 2, 0.55)),
        ...[-0.45, 0, 0.45].map((k) => line(`M${f(cx - R * Math.sqrt(1 - k * k))} ${f(cy + R * k)}H${f(cx + R * Math.sqrt(1 - k * k))}`, p.bg, 2, 0.55)),
        line(`M${f(cx + tilt)} 8A98 98 0 0 1 ${f(cx - tilt)} 202`, p.ink, 6), rect(cx - 5, 200, 10, 16, p.ink), rect(cx - 42, 214, 84, 10, p.ink, 5),
      ]
    },
  },
  'history/temple': {
    label: tr('神殿石柱', 'Temple columns'),
    draw: (r, p) => {
      const n = 4 + Math.floor(r() * 3), w = 200 / n
      return [
        area('M18 78L130 18L242 78Z', p.main), dot(130, 56, 9 + r() * 4, p.pop), rect(18, 80, 224, 14, p.ink),
        ...range(n).flatMap((i): Shape[] => { const x = 30 + i * w + w / 2; const h = r() < 0.14 ? 60 + r() * 30 : 96; return [rect(x - w * 0.26, 196 - h, w * 0.52, h, i % 2 ? p.main : p.pop), rect(x - w * 0.36, 194 - h, w * 0.72, 7, p.ink), line(`M${f(x)} ${f(204 - h)}V194`, p.bg, 2, 0.5)] }),
        rect(16, 196, 228, 12, p.ink), rect(4, 210, 252, 14, p.main),
      ]
    },
  },
  'history/scroll': {
    label: tr('書卷', 'Scroll'),
    draw: (r, p) => [
      rect(44, 26, 172, 180, p.main, 3), rect(30, 14, 200, 20, p.pop, 10), rect(30, 198, 200, 20, p.pop, 10), dot(30, 24, 9, p.ink), dot(230, 24, 9, p.ink), dot(30, 208, 9, p.ink), dot(230, 208, 9, p.ink),
      ...range(5).map((c) => line(`M${188 - c * 28} 52V${f(110 + r() * 70)}`, p.bg, 7, 0.8, `${f(9 + r() * 6)} 6`)), rect(58, 156, 24, 24, p.pop, 4),
    ],
  },
  'history/crown': {
    label: tr('王冠', 'Crown'),
    draw: (r, p) => {
      const pts = range(5).map((i) => [30 + i * 50, 60 + (i % 2 ? 30 : 0) + r() * 22] as const)
      return [area(`M30 176L${pts.map(([x, y]) => `${x} ${f(y)}`).map((s, i) => (i < 4 ? `${s}L${55 + i * 50} 122` : s)).join('L')}L230 176Z`, p.pop), rect(26, 172, 208, 30, p.main, 6), ...pts.map(([x, y]) => dot(x, y - 6, 10, p.main)), ...range(5).map((i) => dot(50 + i * 40, 187, 7, i % 2 ? p.bg : p.pop))]
    },
  },
  'history/shield': {
    label: tr('盾與長矛', 'Shield and spears'),
    draw: (r, p) => {
      const k = r() * 14
      return [line(`M${f(34 + k)} 220L${f(214 - k)} 16`, p.main, 8), line(`M${f(226 - k)} 220L${f(46 + k)} 16`, p.main, 8), area(`M${f(214 - k)} 16l14 -14l4 26Z`, p.ink), area(`M${f(46 + k)} 16l-14 -14l-4 26Z`, p.ink), area('M130 40Q176 58 194 54Q200 150 130 206Q60 150 66 54Q84 58 130 40Z', p.pop), area('M130 58Q166 72 178 70Q180 142 130 186Z', p.soft), dot(130, 118, 12 + r() * 10, p.ink)]
    },
  },
  'history/route': {
    label: tr('航線', 'Voyage'),
    draw: (r, p) => {
      const y = () => f(40 + r() * 70)
      return [...range(5).map((i) => line(`M0 ${150 + i * 18}q16 -10 32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0`, p.main, 3, 0.35 + i * 0.1)), line(`M22 60Q70 ${y()} 120 72T238 ${y()}`, p.pop, 5, 1, '4 12'), dot(22, 60, 9, p.pop), area('M92 152H176L160 186H110Z', p.ink), line('M134 152V72', p.ink, 5), area('M140 78Q178 104 140 140Z', p.pop), area('M128 86Q100 108 128 138Z', p.main)]
    },
  },
  'history/strata': {
    label: tr('年代層', 'Layers of time'),
    draw: (r, p) => range(6).flatMap((i): Shape[] => { const x = f(r() * 60), w = 120 + r() * 120; return [rect(Number(x), 12 + i * 36, Math.min(w, 256 - Number(x)), 26, [p.main, p.pop, p.soft][(i + Math.floor(r() * 2)) % 3], 5), dot(20 + r() * 220, 25 + i * 36, 6, p.ink)] }),
  },
}
