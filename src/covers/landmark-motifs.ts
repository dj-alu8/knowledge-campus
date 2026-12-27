/** 世界景觀的封面圖樣，一種類型一個 */
import { KIND_INFO, LANDMARK_KINDS, type LandmarkKind } from '@/core/landmark'
import type { Shape } from '@/core/shapes'
import type { Motif } from './generate'

const f = (n: number) => n.toFixed(1)
const area = (d: string, fill: string, o?: number): Shape => ({ t: 'path', d, fill, o })
const line = (d: string, stroke: string, sw = 3, o?: number): Shape => ({ t: 'path', d, stroke, sw, o })
const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0): Shape => ({ t: 'rect', x, y, w, h, fill, rx })
const dot = (x: number, y: number, r: number, fill: string, o?: number): Shape => ({ t: 'circle', x, y, r, fill, o })
const wave = (y: number, amp: number) => `M20 ${f(y)}${Array.from({ length: 4 }, (_, i) => `q13.75 ${i % 2 ? amp : -amp} 27.5 0t27.5 0`).join('')}`

const DRAW: Record<LandmarkKind, Motif['draw']> = {
  landform: (r, p) => {
    const x = 105 + r() * 50, y = 40 + r() * 20
    return [dot(x > 130 ? 60 : 200, 58, 18, p.pop), area(`M20 210L${f(x)} ${f(y)}L240 210Z`, p.main), area(`M${f(x)} ${f(y)}L240 210H${f(x + 15)}Z`, p.ink, 0.35), area(`M20 210L${f(x - 55)} 130L${f(x - 5)} 210Z`, p.soft), area(`M${f(x)} ${f(y)}l-20 38l13 -7l9 13l11 -14l14 10Z`, p.soft)]
  },
  volcano: (r, p) => {
    const s = 10 + r() * 14
    return [dot(130 - s, 48, 20, p.soft), dot(142 + s, 34, 26, p.soft), dot(130, 62, 16, p.soft), area('M20 212L104 88Q130 102 156 88L240 212Z', p.main), area('M104 88Q130 102 156 88L150 100Q130 112 110 100Z', p.pop), line(`M128 104L${f(128 - s)} 142L${f(130 + s / 2)} 168L122 210`, p.pop, 7)]
  },
  water: (r, p) => {
    const w = 60 + r() * 40, x = 130 - w / 2
    return [area(`M20 60H${f(x)}V180L20 212Z`, p.main), area(`M240 60H${f(x + w)}V180L240 212Z`, p.main), area(`M${f(x)} 66H${f(x + w)}V190H${f(x)}Z`, p.soft), ...Array.from({ length: 4 }, (_, i) => line(`M${f(x + (w * (i + 0.7)) / 4.4)} 72V${f(150 + r() * 34)}`, p.bg, 4)), dot(x + 8, 194, 14, p.bg), dot(130, 198, 18, p.bg), dot(x + w - 8, 194, 14, p.bg), line(wave(216, 8), p.pop, 4)]
  },
  coast: (r, p) => {
    const s = r() * 26
    return [dot(196 - s, 60, 20, p.pop), area(`M20 ${f(70 + s)}H96Q112 ${f(76 + s)} 116 108Q142 78 160 112V178H138V134Q128 118 116 134V178H20Z`, p.main), rect(184 - s, 116, 20, 62, p.main, 5), line(wave(182, 9), p.ink, 4), line(wave(200, 9), p.soft, 4), line(wave(218, 9), p.soft, 4)]
  },
  karst: (r, p) => {
    const spike = (x: number, h: number, top: boolean, c: string) => area(top ? `M${x - 13} 36L${x} ${f(36 + h)}L${x + 13} 36Z` : `M${x - 13} 212L${x} ${f(212 - h)}L${x + 13} 212Z`, c)
    return [area('M20 36H240V212H20Z', p.main), area('M40 212Q34 60 130 56Q226 60 220 212Z', p.ink), ...[66, 98, 130, 162, 194].map((x) => spike(x, 44 + r() * 46, true, p.soft)), ...[82, 114, 146, 178].map((x) => spike(x, 24 + r() * 40, false, p.pop))]
  },
  ecosystem: (r, p) => {
    const x = 70 + r() * 50
    return [dot(196, 64, 22, p.pop), area('M20 164Q78 120 136 158T240 146V212H20Z', p.soft), area('M20 192Q92 158 150 184T240 180V212H20Z', p.main), line(`M${f(x)} 178Q${f(x + 6)} 132 ${f(x + 2)} 98M${f(x + 4)} 128L${f(x + 30)} 100`, p.ink, 6), area(`M${f(x - 48)} 100Q${f(x)} 48 ${f(x + 58)} 100Z`, p.ink)]
  },
  ancient: (r, p) => {
    const missing = 1 + Math.floor(r() * 3)
    return [area('M36 84L130 34L224 84Z', p.main), rect(40, 84, 180, 12, p.ink), ...[0, 1, 2, 3, 4].map((i) => { const h = i === missing ? 44 : 96; return rect(50 + i * 36, 192 - h, 16, h, i === missing ? p.pop : p.main, 2) }), rect(34, 192, 192, 10, p.ink), rect(24, 202, 212, 10, p.soft)]
  },
  palace: (r, p) => {
    const tower = (x: number, w: number, y: number, c: string) => [rect(x, y, w, 212 - y, c), area(`M${x - 5} ${y}L${x + w / 2} ${y - 40}L${x + w + 5} ${y}Z`, p.pop)]
    return [rect(60, 132, 140, 80, p.soft), ...Array.from({ length: 5 }, (_, i) => rect(62 + i * 29, 120, 18, 14, p.soft)), ...tower(34, 34, 96 + Math.round(r() * 24), p.main), ...tower(192, 34, 96 + Math.round(r() * 24), p.main), ...tower(110, 40, 78, p.main), area('M112 212V182Q130 158 148 182V212Z', p.ink)]
  },
  sacred: (r, p) => {
    const h = 30 + r() * 24
    return [line(`M130 ${f(72 - h)}V72`, p.pop, 5), dot(130, 70 - h, 6, p.pop), area('M78 132Q70 98 104 84Q124 76 130 62Q136 76 156 84Q190 98 182 132Z', p.main), rect(66, 132, 128, 80, p.soft), rect(38, 104, 14, 108, p.main, 3), rect(208, 104, 14, 108, p.main, 3), dot(45, 100, 10, p.pop), dot(215, 100, 10, p.pop), area('M106 212V172Q130 134 154 172V212Z', p.ink)]
  },
  modern: (r, p) => {
    const n = 3 + Math.floor(r() * 3)
    return [rect(38, 132, 40, 80, p.soft), rect(182, 112, 40, 100, p.soft), line('M130 22V60', p.pop, 5), area('M118 58H142L160 212H100Z', p.main), ...Array.from({ length: n }, (_, i) => { const y = 84 + (i * 108) / (n - 1), w = 11 + (y - 58) * 0.117; return line(`M${f(130 - w)} ${f(y)}H${f(130 + w)}`, p.bg, 5) }), rect(24, 210, 212, 6, p.ink)]
  },
  engineering: (r, p) => {
    const lift = r() * 10
    return [area(`M20 ${f(96 - lift)}H240V${f(116 - lift)}H20Z`, p.ink), ...[0, 1, 2].map((i) => { const x = 24 + i * 73; return area(`M${x} ${f(116 - lift)}H${x + 66}V196H${x + 54}V158Q${x + 33} 118 ${x + 12} 158V196H${x}Z`, p.main) }), dot(200, 56, 18, p.pop), line(wave(202, 8), p.pop, 4), line(wave(218, 8), p.soft, 4)]
  },
  'mega-engineering': (r, p) => {
    const top = 52 + r() * 26, sag = 150
    const cable = (x: number) => { const t = (x - 130) / 52; return sag - (sag - top) * t * t }
    return [dot(r() > 0.5 ? 40 : 220, 52, 16, p.pop), line(`M20 ${f(sag)}L78 ${f(top)}Q130 ${f(2 * sag - top)} 182 ${f(top)}L240 ${f(sag)}`, p.pop, 5), ...[95, 112, 130, 148, 165].map((x) => line(`M${x} ${f(cable(x))}V166`, p.soft, 3)), rect(70, top - 8, 16, 204 - top, p.main, 2), rect(174, top - 8, 16, 204 - top, p.main, 2), rect(20, 162, 220, 12, p.ink), line(wave(204, 8), p.main, 4), line(wave(220, 8), p.soft, 4)]
  },
  'science-facility': (r, p) => {
    const turn = -8 + r() * 16
    const stars = Array.from({ length: 6 }, () => dot(28 + r() * 204, 26 + r() * 50, 2 + r() * 2.5, p.pop))
    return [...stars, area('M118 150H142L166 212H94Z', p.ink), area(`M${f(62 + turn)} 84Q${f(74 + turn)} 168 ${f(198 + turn)} 152Z`, p.main), line(`M${f(62 + turn)} 84L${f(198 + turn)} 152`, p.soft, 6), line(`M${f(130 + turn)} 118L${f(164 + turn)} 76`, p.ink, 4), dot(164 + turn, 74, 9, p.pop), rect(24, 210, 212, 6, p.soft)]
  },
}

export const LANDMARK_MOTIFS: Record<string, Motif> = Object.fromEntries(LANDMARK_KINDS.map((k) => [`landmark/${k}`, { label: KIND_INFO[k].name, draw: DRAW[k] }]))
