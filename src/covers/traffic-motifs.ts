/** 交通主題的封面圖樣 */
import { tr } from '@/core/i18n'
import type { Shape } from '@/core/shapes'
import type { Motif } from './generate'

const f = (n: number) => n.toFixed(1)
const area = (d: string, fill: string, o?: number): Shape => ({ t: 'path', d, fill, o })
const line = (d: string, stroke: string, sw: number, dash?: string): Shape => ({ t: 'path', d, stroke, sw, dash })
const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 2): Shape => ({ t: 'rect', x, y, w, h, fill, rx })
const dot = (x: number, y: number, r: number, fill: string): Shape => ({ t: 'circle', x, y, r, fill })
const poly = (cx: number, cy: number, r: number, n: number, turn: number) => `M${Array.from({ length: n }, (_, i) => { const a = ((i / n) + turn) * Math.PI * 2; return `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}` }).join('L')}Z`

export const TRAFFIC_MOTIFS: Record<string, Motif> = {
  'traffic/sign': {
    label: tr('道路標誌', 'Road sign'),
    draw: (r, p) => {
      const [n, turn] = ([[8, 1 / 16], [3, 0.75], [3, 0.25], [4, 0], [40, 0]] as const)[Math.floor(r() * 5)]
      return [rect(124, 90, 12, 134, p.ink), area(poly(130, 92, 84, n, turn), p.pop), area(poly(130, 92, 66, n, turn), p.main), area(poly(130, 92, 26 + r() * 10, 4, r() < 0.5 ? 0 : 1 / 8), p.bg)]
    },
  },
  'traffic/light': {
    label: tr('交通號誌', 'Traffic light'),
    draw: (r, p) => {
      const lit = Math.floor(r() * 3)
      return [rect(122, 180, 16, 44, p.ink), rect(82, 10, 96, 178, p.ink, 22), ...[0, 1, 2].map((i) => dot(130, 42 + i * 56, 22, i === lit ? p.pop : p.soft)), ...[0, 1, 2].map((i) => line(`M108 ${36 + i * 56}A24 24 0 0 1 152 ${36 + i * 56}`, p.main, 6))]
    },
  },
  'traffic/road': {
    label: tr('道路標線', 'Road markings'),
    draw: (r, p) => {
      const dash = `${f(20 + r() * 14)} ${f(12 + r() * 10)}`
      return [area('M84 0H176L250 224H10Z', p.main), line('M130 0V224', p.pop, 8, dash), line('M92 0L26 224', p.bg, 5), line('M168 0L234 224', p.bg, 5)]
    },
  },
  'traffic/atlas': {
    label: tr('交通圖鑑', 'Traffic atlas'),
    draw: (r, p) => {
      const cx = 130, cy = 108, R = 86, k = f(R * (0.3 + r() * 0.3))
      return [dot(cx, cy, R, p.main), line(`M${cx} ${cy - R}A${k} ${R} 0 0 0 ${cx} ${cy + R}A${k} ${R} 0 0 0 ${cx} ${cy - R}`, p.bg, 3), line(`M${cx - R} ${cy}H${cx + R}`, p.bg, 3), line(`M${cx - 62} ${cy + 58}Q${cx} ${cy - 60} ${cx + 66} ${cy - 52}`, p.pop, 9, '18 11'), area(poly(cx + 66, cy - 52, 18, 8, 1 / 16), p.pop)]
    },
  },
}
