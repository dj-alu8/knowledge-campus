/**
 * 貓咪插圖：純函式，把 CatLook 畫成一層一層的向量圖元（200×200 畫布，坐姿正面）。
 * 封面、模擬器、圖鑑與對話框共用；新增花色只需要調整 CatLook。
 */
import { seeded } from '@/core/random'
import type { Shape } from '@/core/shapes'
import type { CatLook, TailPose } from './look'

export const CAT_LAYERS = ['tail', 'body', 'base-coat', 'orange-patches', 'tabby', 'points', 'white', 'ears', 'eyes', 'face', 'paw-left', 'paw-right'] as const
export interface CatLayer { name: (typeof CAT_LAYERS)[number]; shapes: Shape[] }

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
/** 往白（t > 0）或黑（t < 0）混色 */
export function tint(c: string, t: number): string {
  const to = t > 0 ? 255 : 0
  return `#${hex(c).map((v) => Math.round(v + (to - v) * Math.abs(t)).toString(16).padStart(2, '0')).join('')}`
}

const TAIL = 'M138 178C176 182 190 152 178 124C174 114 162 117 164 128C168 148 158 160 134 160Z'
const TAIL_LONG = 'M134 184C188 192 204 148 188 112C180 96 154 102 156 124C160 146 154 156 130 158Z'
/** 其他尾巴姿勢：豎直、問號、炸毛、垂低。條紋另外給，才會橫跨尾巴 */
const TAILS: Record<Exclude<TailPose, 'wrap'>, { d: string; stripes: string[] }> = {
  up: { d: 'M136 168C152 150 160 112 160 62C160 46 176 46 176 62C176 114 164 160 142 184Z', stripes: ['M156 80H180', 'M156 104H180', 'M154 128H178'] },
  hook: { d: 'M142 184C162 160 176 116 176 66C176 34 144 30 138 50C144 46 162 46 162 68C162 110 152 150 136 168Z', stripes: ['M156 86H182', 'M156 112H182', 'M150 46L160 30'] },
  puffed: { d: 'M132 170C146 150 148 110 146 58C144 34 190 34 188 58C188 112 172 164 146 188Z', stripes: ['M144 76H192', 'M144 104H192', 'M142 132H190'] },
  low: { d: 'M136 180C160 182 184 184 198 194L194 200C176 194 156 194 136 194Z', stripes: ['M160 178V198', 'M178 180V200'] },
}
const HEAD = 'M56 70C56 40 76 28 100 28C124 28 144 40 144 70C144 98 124 112 100 112C76 112 56 98 56 70Z'
const HEAD_LONG = 'M54 68C54 38 76 27 100 27C124 27 146 38 146 68L152 82L143 86L146 98L133 98C124 110 113 114 100 114C87 114 76 110 67 98L54 98L57 86L48 82Z'
const EARS = ['M60 58L56 14Q58 10 62 13L92 34Z', 'M140 58L144 14Q142 10 138 13L108 34Z']
const INNER = ['M65 46L63 24L80 36Z', 'M135 46L137 24L120 36Z']
const body = (k: number, long: boolean) => {
  const x = (v: number) => (100 + (v - 100) * k).toFixed(1)
  return long
    ? `M${x(74)} 94L${x(62)} 116L${x(54)} 124L${x(56)} 138L${x(46)} 152L${x(50)} 166L${x(44)} 182Q${x(52)} 194 ${x(76)} 193L${x(124)} 193Q${x(148)} 194 ${x(156)} 182L${x(150)} 166L${x(154)} 152L${x(144)} 138L${x(146)} 124L${x(138)} 116L${x(126)} 94Z`
    : `M${x(76)} 94C${x(62)} 116 ${x(52)} 142 ${x(52)} 170C${x(52)} 186 ${x(60)} 192 ${x(76)} 192L${x(124)} 192C${x(140)} 192 ${x(148)} 186 ${x(148)} 170C${x(148)} 142 ${x(138)} 116 ${x(124)} 94Z`
}
const fill = (d: string, f: string, o?: number): Shape => ({ t: 'path', d, fill: f, o })
const line = (d: string, stroke: string, sw: number, o?: number): Shape => ({ t: 'path', d, stroke, sw, o })

const STRIPES = {
  head: ['M100 30V46', 'M88 32L90 46', 'M112 32L110 46', 'M58 72L72 74', 'M60 84L73 82', 'M142 72L128 74', 'M140 84L127 82'],
  mackerel: ['M60 124Q72 128 78 136', 'M55 140Q68 143 75 152', 'M52 157Q66 159 73 167', 'M140 124Q128 128 122 136', 'M145 140Q132 143 125 152', 'M148 157Q134 159 127 167', 'M82 180V190', 'M118 180V190'],
  blotched: ['M56 150C58 132 80 130 80 148C80 162 64 162 66 152', 'M144 150C142 132 120 130 120 148C120 162 136 162 134 152', 'M64 118Q76 122 80 130', 'M136 118Q124 122 120 130', 'M54 172Q68 168 78 176', 'M146 172Q132 168 122 176'],
  ticked: ['M62 128L68 130', 'M138 128L132 130', 'M58 150L64 152', 'M142 150L136 152'],
  spotted: [],
  tail: ['M166 160L176 170', 'M170 146L184 148', 'M166 130L181 126'],
}

/** 不規則色塊：以種子固定位置，內容真的隨機分布，不代表可以預測的圖案 */
function patches(seed: string, color: string): Shape[] {
  const r = seeded(`patch:${seed}`)
  const spots: [number, number, number][] = [[76 + r() * 12, 44 + r() * 8, 20], [128, 84, 13 + r() * 6], [62 + r() * 8, 128, 20], [128 + r() * 12, 146 + r() * 10, 25], [84 + r() * 14, 172, 17], [172, 132 + r() * 20, 13], [104, 120, 9 + r() * 6]]
  return spots.map(([x, y, s]) => {
    const pts = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2
      const q = s * (0.72 + r() * 0.55)
      return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const
    })
    const mid = pts.map((p, i) => { const n = pts[(i + 1) % 7]; return [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2] as const })
    return fill(`M${mid[6].map((v) => v.toFixed(1)).join(' ')}${pts.map((p, i) => `Q${p.map((v) => v.toFixed(1)).join(' ')} ${mid[i].map((v) => v.toFixed(1)).join(' ')}`).join('')}Z`, color)
  })
}

/** 斑點紋：在身體兩側排成幾列的圓點 */
const SPOTS: [number, number, number][] = [[64, 124, 4.5], [76, 132, 4], [58, 142, 5], [72, 150, 4.5], [86, 146, 3.5], [56, 162, 5], [70, 170, 4.5], [84, 164, 4]].flatMap(([x, y, r]) => [[x, y, r], [200 - x, y, r]] as [number, number, number][])

export function catLayers(look: CatLook): CatLayer[] {
  const long = look.hair === 'long'
  const k = look.build
  const BODY = body(k, long)
  const head = long ? HEAD_LONG : HEAD
  const pose = look.tail && look.tail !== 'wrap' ? TAILS[look.tail] : null
  const tail = pose ? pose.d : long ? TAIL_LONG : TAIL
  const white = '#fbf8f1'
  const coat = look.white === 3 ? white : (look.base ?? look.orange ?? '#999999')
  const main = look.points ? tint(coat, 0.8) : coat
  const outline = tint(coat, look.points ? -0.1 : -0.45)
  const clip = (d: string, shapes: Shape[]): Shape => ({ t: 'clip', d, shapes })
  // 逐一裁切：各部位的路徑方向不同，合成單一路徑時重疊處會互相抵銷
  const onCat = (shapes: Shape[]) => (shapes.length ? [BODY, ...EARS, head].map((d) => clip(d, shapes)) : [])
  const mixed = !!look.base && !!look.orange && look.white !== 3
  const orange = look.orange && look.points ? tint(look.orange, 0.7) : look.orange

  const stripes = (c: string, o = 0.75): Shape[] => {
    if (look.tabby === 'none' || look.white === 3) return []
    const s = tint(c, look.points ? -0.18 : -0.42)
    const w = look.tabby === 'blotched' ? 6.5 : look.tabby === 'ticked' ? 2.5 : 4.5
    const extra: Shape[] = look.tabby === 'spotted'
      ? SPOTS.map(([x, y, r]) => ({ t: 'circle', x, y, r, fill: s, o }))
      : look.tabby === 'ticked' ? speckles(look.seed, s) : []
    return [...STRIPES.head.map((d) => line(d, s, 4, o)), ...STRIPES[look.tabby].map((d) => line(d, s, w, o)), ...extra, ...(pose ? pose.stripes : STRIPES.tail).map((d) => line(d, s, 5, o))]
  }
  const tabby: Shape[] = mixed
    ? [...(look.tabbyOnBase ? stripes(main) : []), ...patches(look.seed, orange!).map((p) => clip((p as { d: string }).d, stripes(orange!)))]
    : stripes(main)
  const whites: Shape[] = look.white === 1
    ? [fill('M100 60C94 74 82 84 82 98C86 112 114 112 118 98C118 84 106 74 100 60Z', white), fill('M80 106Q100 98 120 106C124 130 112 148 100 150C88 148 76 130 80 106Z', white), fill('M60 182H140V200H60Z', white), fill('M158 108H190V127H158Z', white)]
    : look.white === 2
      ? [fill('M100 34C94 64 72 80 74 102C84 118 116 118 126 102C128 80 106 64 100 34Z', white), fill('M74 98Q100 92 126 98C142 134 128 172 150 200H50C72 172 58 134 74 98Z', white)]
      : []
  const point = look.points ? (look.base ?? look.orange)! : ''
  const points: Shape[] = look.points
    ? [fill('M100 52C80 54 76 76 80 94C88 108 112 108 120 94C124 76 120 54 100 52Z', point, 0.82), ...EARS.map((d) => fill(d, point, 0.9)), fill('M60 178H140V200H60Z', point, 0.82)]
    : []
  const ink = tint(coat, -0.6)
  const dark = hex(main).reduce((a, b) => a + b) < 300 && look.white !== 1 && look.white !== 2
  return [
    { name: 'tail', shapes: [fill(tail, look.points ? tint(point, 0.15) : main), clip(tail, [...(mixed ? patches(look.seed, orange!) : []), ...(look.tabbyOnBase || !mixed ? stripes(main) : [])]), line(tail, outline, look.tail === 'puffed' ? 4 : 2)] },
    { name: 'body', shapes: [fill(BODY, main), line(BODY, outline, 2.5), ...EARS.map((d) => fill(d, main)), ...EARS.map((d) => line(d, outline, 2.5))] },
    { name: 'base-coat', shapes: [fill(head, main)] },
    { name: 'orange-patches', shapes: mixed ? onCat(patches(look.seed, orange!)) : [] },
    { name: 'tabby', shapes: onCat(tabby) },
    { name: 'points', shapes: onCat(points) },
    { name: 'white', shapes: whites.length ? [...onCat(whites), ...(look.white === 1 ? [clip(tail, whites.slice(-1))] : [])] : [] },
    { name: 'ears', shapes: INNER.map((d) => fill(d, '#e2a79d', look.points ? 0.35 : 0.75)) },
    { name: 'eyes', shapes: [80, 120].flatMap((x): Shape[] => [{ t: 'circle', x, y: 70, r: 8.5, fill: look.eyes, stroke: ink, sw: 1.5 }, fill(`M${x} 63Q${x + 4} 70 ${x} 77Q${x - 4} 70 ${x} 63Z`, '#1d1a1a'), { t: 'circle', x: x + 2.4, y: 67, r: 1.8, fill: '#ffffff' }]) },
    { name: 'face', shapes: [
      line(head, outline, 2.5),
      fill('M95 83H105Q103 90 100 90Q97 90 95 83Z', look.nose),
      line('M100 90V94Q94 101 88 96M100 94Q106 101 112 96', dark || look.points ? tint(main, 0.45) : ink, 1.8),
      ...['M70 88L48 84', 'M70 93L49 96', 'M130 88L152 84', 'M130 93L151 96'].map((d) => line(d, '#b9b2a6', 1.2, 0.9)),
    ] },
    // 前腳分成左右兩層，插圖的踩踩動畫才能交替移動
    ...([88, 112] as const).map((x, i): CatLayer => ({ name: i ? 'paw-right' : 'paw-left', shapes: [line(`M${x} 192V166`, outline, 2.5), line(`M${x - 9} 192Q${x - 6} 188 ${x - 3} 192M${x + 3} 192Q${x + 6} 188 ${x + 9} 192`, outline, 1.4, 0.7)] })),
  ]
}

/** 細紋（ticked）：每根毛都有深淺環帶，遠看像細小的胡椒點 */
function speckles(seed: string, color: string): Shape[] {
  const r = seeded(`ticked:${seed}`)
  return Array.from({ length: 70 }, (): Shape => ({ t: 'circle', x: 54 + r() * 92, y: 100 + r() * 90, r: 0.9 + r() * 0.8, fill: color, o: 0.55 }))
}
export const catShapes = (look: CatLook): Shape[] => catLayers(look).flatMap((l) => l.shapes)
