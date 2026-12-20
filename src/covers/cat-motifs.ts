/** 貓咪與生物學主題的封面圖樣；貓的外觀與遺傳模擬器共用同一個插圖元件 */
import { tr } from '@/core/i18n'
import type { Shape } from '@/core/shapes'
import { catShapes } from '@/cats/illustration'
import { LOOKS, type LookName } from '@/cats/look'
import type { Motif, Palette } from './generate'

type Rand = () => number
const path = (d: string, stroke: string, sw = 3, o?: number): Shape => ({ t: 'path', d, stroke, sw, o })
const area = (d: string, fill: string, o?: number): Shape => ({ t: 'path', d, fill, o })
const dot = (x: number, y: number, r: number, fill: string, stroke?: string, sw?: number): Shape => ({ t: 'circle', x, y, r, fill, stroke, sw })
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const f = (n: number) => n.toFixed(1)
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]

/** 在指定位置畫一隻貓；y 是腳底 */
const cat = (r: Rand, look: LookName, x: number, y: number, k: number): Shape => ({ t: 'group', x: x - 105 * k, y: y - 192 * k, k, shapes: catShapes({ ...LOOKS[look], seed: String(r()) }) })
const paw = (x: number, y: number, s: number, fill: string, o?: number): Shape[] => [
  { t: 'rect', x: x - s, y: y - s * 0.6, w: s * 2, h: s * 1.6, rx: s * 0.8, fill, o },
  ...[[-1.15, -0.95], [-0.42, -1.55], [0.42, -1.55], [1.15, -0.95]].map(([a, b]): Shape => ({ t: 'circle', x: x + a * s, y: y + b * s, r: s * 0.4, fill, o })),
]
const ground = (p: Palette, y = 222) => path(`M10 ${y}H250`, p.main, 5)

const portrait = (look?: LookName) => (r: Rand, p: Palette): Shape[] => {
  const name = look ?? pick(r, Object.keys(LOOKS) as LookName[])
  return [dot(130, 118, 98 + r() * 12, p.soft), ...range(5).flatMap(() => paw(14 + r() * 232, 14 + r() * 190, 6, p.main, 0.35)), cat(r, name, 130, 226, 1.06)]
}
const chromosome = (x: number, y: number, s: number, fill: string, band: string): Shape[] => [
  path(`M${x - s * 0.3} ${y - s}Q${x - 2} ${y - s * 0.2} ${x - 2} ${y}Q${x - 2} ${y + s * 0.2} ${x - s * 0.36} ${y + s}`, fill, s * 0.34),
  path(`M${x + s * 0.3} ${y - s}Q${x + 2} ${y - s * 0.2} ${x + 2} ${y}Q${x + 2} ${y + s * 0.2} ${x + s * 0.36} ${y + s}`, fill, s * 0.34),
  dot(x, y, s * 0.15, band),
]

export const CAT_MOTIFS: Record<string, Motif> = {
  'cat/portrait': { label: tr('貓咪肖像', 'Cat portrait'), draw: portrait() },
  ...Object.fromEntries((['orange', 'calico', 'dilute-calico', 'tortoiseshell', 'black', 'grey', 'chocolate', 'white', 'black-white', 'tabby', 'blotched', 'colorpoint', 'orange-longhair', 'wild-tabby'] as const).map((k): [string, Motif] => [`cat/${k}`, { label: tr('貓咪：', 'Cat: ') + LOOK_LABELS()[k], draw: portrait(k) }])),
  'cat/duo': { label: tr('兩隻貓', 'Two cats'), draw: (r, p) => [dot(130, 120, 100, p.soft), cat(r, 'black', 80, 222, 0.78), cat(r, pick(r, ['grey', 'orange', 'white'] as const), 176, 222, 0.78), ground(p)] },
  'cat/box': {
    label: tr('紙箱', 'Cardboard box'),
    draw: (r, p) => [dot(130, 96, 84, p.soft), cat(r, 'orange', 132, 214, 0.95), area('M44 146H216L206 226H54Z', '#b98a55'), area('M44 146L22 122L96 128L116 146Z', '#cfa26c'), area('M216 146L238 122L164 128L144 146Z', '#cfa26c'), path(`M${f(100 + r() * 8)} 184H${f(152 + r() * 8)}`, '#8a6238', 4)],
  },
  'cat/shelves': { label: tr('高處', 'High perch'), draw: (r, p) => [...[[20, 206], [104, 158], [38, 110]].map(([x, y]): Shape => ({ t: 'rect', x: x + r() * 14, y, w: 92, h: 11, rx: 4, fill: p.main })), { t: 'rect', x: 148, y: 112, w: 100, h: 12, rx: 4, fill: p.pop }, cat(r, 'black-white', 200, 113, 0.56), ...paw(80, 196, 6, p.pop), ...paw(150, 148, 6, p.pop), ...paw(84, 100, 6, p.pop)] },
  'cat/paws': { label: tr('腳掌', 'Paws'), draw: (r, p) => [{ t: 'rect', x: 4, y: 150, w: 252, h: 76, rx: 30, fill: p.soft }, ...range(6).map((i) => path(`M${16 + i * 42} 170Q${32 + i * 42} ${f(184 + r() * 12)} ${48 + i * 42} 170`, p.main, 3, 0.7)), ...paw(86, 100, 32, p.main), ...paw(180, 126, 32, p.pop)] },
  'cat/dash': { label: tr('衝刺軌跡', 'Zoomies'), draw: (r, p) => [...range(6).map((i) => path(`M${f(6 + r() * 20)} ${48 + i * 28}Q${f(60 + r() * 30)} ${f(30 + i * 28 + r() * 20)} ${f(120 + r() * 26)} ${48 + i * 28}`, i % 2 ? p.pop : p.main, 5, 0.8)), cat(r, 'orange', 184, 218, 0.86)] },
  'cat/litter': { label: tr('貓砂盆', 'Litter box'), draw: (r, p) => [cat(r, 'grey', 150, 176, 0.76), area('M22 150H238L222 222H38Z', p.main), { t: 'rect', x: 14, y: 142, w: 232, h: 14, rx: 7, fill: p.pop }, ...range(16).map(() => dot(46 + r() * 168, 168 + r() * 44, 2.6, p.soft))] },
  'cat/territory': { label: tr('領域地圖', 'Territory map'), draw: (r, p) => [...[104, 74, 42].map((v, i): Shape => ({ t: 'circle', x: 130, y: 116, r: v + r() * 6, fill: i === 2 ? p.pop : p.soft, stroke: p.main, sw: 3, o: 0.55 })), cat(r, 'tabby', 130, 148, 0.4), ...range(6).flatMap((i) => { const a = (i / 6) * Math.PI * 2 + r(); return paw(130 + Math.cos(a) * 82, 116 + Math.sin(a) * 82, 6, p.ink, 0.8) })] },
  'cat/hunt': { label: tr('狩獵', 'Hunting'), draw: (r, p) => [...range(13).map((i) => path(`M${8 + i * 20} 222Q${f(4 + i * 20 + r() * 10)} ${f(180 + r() * 14)} ${f(i * 20 + r() * 22)} ${f(150 + r() * 34)}`, p.main, 6, 0.9)), cat(r, 'wild-tabby', 82, 204, 0.76), area('M186 206Q196 180 222 190Q236 198 232 208Z', p.pop), dot(192, 198, 2.4, p.bg), path('M232 206Q250 208 252 192', p.pop, 3), ground(p)] },
  'cat/tail': { label: tr('尾巴語言', 'Tail signals'), draw: (r, p) => [path(`M40 216V${f(60 + r() * 10)}Q40 34 62 40`, p.pop, 18), path(`M112 216Q${f(100 + r() * 10)} 150 128 118Q148 92 130 66`, p.main, 18), path('M178 216Q176 170 214 168Q250 168 246 206', p.pop, 18), ...range(7).map((i) => path(`M${f(100 + r() * 4)} ${116 + i * 12}L${f(88 + r() * 6)} ${110 + i * 12}`, p.main, 3)), ground(p)] },
  'cat/eye': { label: tr('貓眼', 'Cat eye'), draw: (r, p) => [area('M8 118Q130 4 252 118Q130 232 8 118Z', p.ink), dot(130, 118, 70, p.pop), ...range(26).map((i) => { const a = (i / 26) * Math.PI * 2; const q = 50 + r() * 14; return path(`M${f(130 + Math.cos(a) * 30)} ${f(118 + Math.sin(a) * 30)}L${f(130 + Math.cos(a) * q)} ${f(118 + Math.sin(a) * q)}`, p.main, 3, 0.7) }), area(`M130 54Q${f(144 + r() * 14)} 118 130 182Q${f(116 - r() * 14)} 118 130 54Z`, '#1b1a1a'), dot(146, 92, 8, '#ffffff')] },
  'cat/eyes-pair': { label: tr('耳朵與瞳孔', 'Ears and pupils'), draw: (r, p) => [area('M30 104L38 14L108 70Z', p.main), area('M230 104L222 14L152 70Z', p.main), area('M48 78L50 42L80 68Z', p.pop), area('M212 78L210 42L180 68Z', p.pop), dot(78, 152, 44, p.ink), dot(182, 152, 44, p.ink), dot(78, 152, 36, p.pop), dot(182, 152, 36, p.pop), area(`M78 118Q${f(84 + r() * 4)} 152 78 186Q${f(70 - r() * 2)} 152 78 118Z`, '#1b1a1a'), dot(182, 152, 24 + r() * 5, '#1b1a1a')] },
  'cat/blink': { label: tr('慢眨眼', 'Slow blink'), draw: (r, p) => [dot(130, 112, 104, p.soft), ...[70, 190].flatMap((x) => [path(`M${x - 36} 104Q${x} ${f(138 + r() * 8)} ${x + 36} 104`, p.ink, 9), ...[-18, 0, 18].map((d) => path(`M${x + d} ${128 - Math.abs(d) * 0.35}l${d * 0.25} 12`, p.ink, 4))]), area('M116 156H144Q138 174 130 174Q122 174 116 156Z', p.pop), path('M130 174Q122 198 106 190M130 174Q138 198 154 190', p.ink, 4)] },
  'cat/whiskers': { label: tr('鬍鬚', 'Whiskers'), draw: (r, p) => [dot(130, 118, 62, p.main), area('M108 94H152Q144 120 130 120Q116 120 108 94Z', p.pop), path('M130 120V136Q116 156 98 144M130 136Q144 156 162 144', p.ink, 4), ...range(5).flatMap((i) => { const y = 106 + i * 11; const e = y + (i - 2) * 18 + r() * 6; return [path(`M96 ${y}Q50 ${f(y - 6)} 4 ${f(e)}`, p.ink, 2.6), path(`M164 ${y}Q210 ${f(y - 6)} 256 ${f(e)}`, p.ink, 2.6), dot(98, y, 2.6, p.bg), dot(162, y, 2.6, p.bg)] })] },
  'cat/tongue': { label: tr('舌頭倒刺', 'Tongue papillae'), draw: (r, p) => [{ t: 'rect', x: 50, y: 4, w: 160, h: 222, rx: 76, fill: '#d98a8a' }, ...range(6).flatMap((y) => range(5 - (y % 2)).map((x) => { const cx = 78 + x * 26 + (y % 2) * 13; const cy = 40 + y * 30 + r() * 4; return area(`M${f(cx - 7)} ${f(cy)}Q${f(cx - 4)} ${f(cy + 20)} ${f(cx + 5)} ${f(cy + 24)}Q${f(cx + 9)} ${f(cy + 12)} ${f(cx + 7)} ${f(cy)}Z`, p.ink, 0.8) }))] },
  'cat/righting': { label: tr('翻正反射', 'Righting reflex'), draw: (r, p) => [path('M20 12Q124 60 130 226', p.main, 3, 0.6), ...[[54, 44, 170], [104, 110, 95], [134, 186, 0]].flatMap(([x, y, a]): Shape[] => { const k = (a * Math.PI) / 180; const q = (u: number, v: number) => `${f(x + u * Math.cos(k) - v * Math.sin(k))} ${f(y + u * Math.sin(k) + v * Math.cos(k))}`; const hot = a === 0; const c = hot ? p.pop : p.main; return [path(`M${q(-26, 0)}Q${q(0, -12)} ${q(26, 0)}`, c, 24), path(`M${q(-22, 6)}L${q(-24, 28)}M${q(20, 6)}L${q(22, 28)}`, c, 8), path(`M${q(-34, -4)}Q${q(-56, -12)} ${q(-52 - r() * 6, -32)}`, c, 7)] }), ground(p)] },
  'cat/sleep': { label: tr('睡眠', 'Sleep'), draw: (r, p) => [dot(206, 44, 28, p.pop), dot(194, 36, 26, p.bg), ...range(9).map(() => dot(r() * 180, r() * 90, 1.5 + r() * 2, p.ink)), { t: 'rect', x: 14, y: 196, w: 232, h: 26, rx: 13, fill: p.soft }, area('M44 198C36 138 92 116 140 120C202 124 224 160 214 198Z', p.main), dot(84, 172, 33, p.main), area('M58 156L58 126L82 142ZM92 140L112 124L112 154Z', p.main), path('M66 174Q73 180 80 174M92 174Q99 180 106 174', p.ink, 3.5), path('M212 196Q160 214 120 196', p.ink, 3, 0.5)] },
  'cat/family-tree': { label: tr('演化樹', 'Evolution tree'), draw: (r, p) => [path('M14 206V150H70M14 180V206H120M70 150V92H120M70 150H70V176H182M120 92V48H196M120 92V120H196', p.main, 5), ...([[208, 44], [208, 120], [196, 176], [134, 206]] as const).flatMap(([x, y], i) => paw(x + r() * 4, y + 4, 11, i === 0 ? p.pop : p.ink))] },
  'cat/journey': { label: tr('馴化之路', 'The road to domestication'), draw: (r, p) => [area('M0 70Q60 34 116 58T260 40V230H0Z', p.soft), path(`M28 196Q${f(70 + r() * 20)} 120 124 150T236 70`, p.pop, 4), ...range(7).flatMap((i) => paw(36 + i * 29, 178 - i * 17 + Math.sin(i + r()) * 8, 6.5, p.ink)), ...range(4).map((i) => path(`M${200 + i * 12} 218V${f(170 + r() * 12)}m0 8l7 -9m-7 9l-7 -9`, p.main, 3)), cat(r, 'wild-tabby', 60, 224, 0.42)] },
  'bio/helix': {
    label: tr('DNA 雙螺旋', 'DNA double helix'),
    draw: (r, p) => {
      const t = r() * Math.PI
      const x = (i: number, side: number) => 130 + Math.sin(i * 0.46 + t) * 66 * side
      return [...range(18).map((i) => path(`M${f(x(i, 1))} ${6 + i * 12.8}L${f(x(i, -1))} ${6 + i * 12.8}`, i % 4 === 0 ? p.pop : p.main, 4, 0.8)), ...[1, -1].map((s) => path(range(18).map((i) => `${i ? 'L' : 'M'}${f(x(i, s))} ${f(6 + i * 12.8)}`).join(''), s > 0 ? p.ink : p.pop, 8))]
    },
  },
  'bio/chromosomes': { label: tr('染色體', 'Chromosomes'), draw: (r, p) => [...chromosome(62, 66, 50, p.main, p.pop), ...chromosome(150, 70, 44 + r() * 8, p.main, p.pop), ...chromosome(224, 62, 36, p.main, p.pop), ...chromosome(86, 174, 42, p.pop, p.ink), ...chromosome(188, 180, 28 + r() * 8, p.main, p.pop)] },
  'bio/sex-linked': { label: tr('X 與 Y', 'X and Y'), draw: (r, p) => [dot(130, 115, 104, p.soft), ...chromosome(84, 112, 78, p.pop, p.ink), ...chromosome(192, 156, 34 + r() * 4, p.main, p.ink)] },
  'bio/mosaic': { label: tr('細胞馬賽克', 'Cell mosaic'), draw: (r, p) => range(7).flatMap((y) => range(8 - (y % 2)).map((x): Shape => { const cx = 18 + x * 32 + (y % 2) * 16; const cy = 18 + y * 32; return { t: 'circle', x: cx, y: cy, r: 16, fill: Math.sin(x * 0.9 + r() * 2.2) + Math.cos(y * 0.8) > 0.25 ? '#e39543' : '#3b3838', stroke: p.ink, sw: 2 } })) },
  'bio/punnett': { label: tr('Punnett 方格', 'Punnett square'), draw: (r, p) => { const hot = Math.floor(r() * 4); return [...range(4).map((i): Shape => ({ t: 'rect', x: 70 + (i % 2) * 88, y: 52 + Math.floor(i / 2) * 88, w: 82, h: 82, rx: 8, fill: i === hot ? p.pop : p.main })), ...['A', 'a'].flatMap((s, i): Shape[] => [{ t: 'text', x: 111 + i * 88, y: 40, s, size: 30, fill: p.ink }, { t: 'text', x: 44, y: 104 + i * 88, s, size: 30, fill: p.ink }]), ...['A/A', 'A/a', 'A/a', 'a/a'].map((s, i): Shape => ({ t: 'text', x: 111 + (i % 2) * 88, y: 101 + Math.floor(i / 2) * 88, s, size: 26, fill: i === hot ? p.bg : p.ink }))] } },
  'bio/waves': { label: tr('聲波', 'Sound waves'), draw: (r, p) => [...range(4).map((k) => path(range(53).map((i) => `${i ? 'L' : 'M'}${i * 5} ${f(40 + k * 48 + Math.sin(i * (0.2 + k * 0.28) + r() * 0.05) * (26 - k * 4))}`).join(''), k === 3 ? p.pop : p.main, 5))] },
  'bio/layers': { label: tr('基因層疊', 'Layers of genes'), draw: (r, p) => range(5).map((i) => area(`M130 ${150 - i * 30}L246 ${f(188 - i * 32 + r() * 2)}L130 ${226 - i * 32}L14 ${188 - i * 32}Z`, [p.ink, p.main, p.pop, p.soft, p.main][i], 0.92)) },
}

function LOOK_LABELS(): Record<string, string> {
  return {
    orange: tr('橘貓', 'orange'), calico: tr('三花', 'calico'), 'dilute-calico': tr('淡三花', 'dilute calico'), tortoiseshell: tr('玳瑁', 'tortoiseshell'), black: tr('黑貓', 'black'), grey: tr('灰貓', 'grey'), chocolate: tr('巧克力色', 'chocolate'),
    white: tr('白貓', 'white'), 'black-white': tr('黑白', 'black and white'), tabby: tr('鯖魚虎斑', 'mackerel tabby'), blotched: tr('古典虎斑', 'blotched tabby'), colorpoint: tr('重點色', 'colourpoint'), 'orange-longhair': tr('長毛橘貓', 'orange longhair'), 'wild-tabby': tr('野貓', 'wildcat'),
  }
}
