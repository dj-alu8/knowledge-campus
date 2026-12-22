/** 插圖需要的外觀描述，以及由表現型或基因型產生外觀的規則。只用於教育示意，不是真實貓咪的預測。 */
import type { Genotype, Phenotype, Shade } from './genetics'
import { phenotypeOf } from './genetics'

export interface CatLook {
  /** 黑色系毛色；全橘時為 null */
  base: string | null
  /** 橘色系毛色；沒有橘毛時為 null */
  orange: string | null
  /** spotted 只供插圖示意：斑點紋的修飾基因尚未完全解明，genetics.ts 不會產生它 */
  tabby: 'none' | 'mackerel' | 'blotched' | 'ticked' | 'spotted'
  /** 素色底的玳瑁只有橘毛看得到斑紋 */
  tabbyOnBase: boolean
  /** 0 沒有白色、1 少量、2 大面積、3 全白 */
  white: 0 | 1 | 2 | 3
  points: boolean
  hair: 'short' | 'long'
  eyes: string
  nose: string
  /** 體型寬度倍率，1 為標準 */
  build: number
  /** 決定色塊位置；相同種子永遠得到相同圖案 */
  seed: string
  /** 尾巴姿勢，省略時繞在身旁 */
  tail?: TailPose
}
export type TailPose = 'wrap' | 'up' | 'hook' | 'puffed' | 'low'

export const SHADE_COLORS: Record<Shade, [string, string]> = { black: ['#3b3838', '#8b95a3'], chocolate: ['#6b4433', '#b3a1a6'], cinnamon: ['#a8673f', '#cfb59d'] }
export const ORANGE_COLORS: [string, string] = ['#e39543', '#f0d2a6']

export const defaultLook: CatLook = { base: SHADE_COLORS.black[0], orange: null, tabby: 'none', tabbyOnBase: false, white: 0, points: false, hair: 'short', eyes: '#c9b545', nose: '#4a3a3c', build: 1, seed: 'cat' }

export function lookOf(p: Phenotype, seed = 'cat', spottingCopies = 1): CatLook {
  if (p.white) return { ...defaultLook, base: '#f7f3ea', white: 3, hair: p.hair, nose: '#e8a7a0', eyes: '#86a9c4', seed }
  const i = p.dilute ? 1 : 0
  return {
    ...defaultLook, seed, hair: p.hair, points: p.points,
    base: p.shade ? SHADE_COLORS[p.shade][i] : null,
    orange: p.orange === 'none' ? null : ORANGE_COLORS[i],
    tabby: p.pattern ?? 'none',
    tabbyOnBase: p.agouti === true,
    white: p.spotting ? (spottingCopies === 2 ? 2 : 1) : 0,
    eyes: p.points ? '#6fa3cf' : defaultLook.eyes,
    nose: p.orange === 'full' || p.spotting ? '#e0948a' : i ? '#7d7f8c' : defaultLook.nose,
  }
}
export const lookOfGenotype = (g: Genotype, seed?: string): CatLook => lookOf(phenotypeOf(g), seed, g.W === 'ws/ws' ? 2 : 1)

/** 常見外觀的預設值，供封面、圖鑑與測驗直接使用 */
const orange = ORANGE_COLORS[0]
const black = SHADE_COLORS.black[0]
const grey = SHADE_COLORS.black[1]
export const LOOKS = {
  black: defaultLook,
  grey: { ...defaultLook, base: grey, nose: '#6f7684' },
  chocolate: { ...defaultLook, base: SHADE_COLORS.chocolate[0] },
  cinnamon: { ...defaultLook, base: SHADE_COLORS.cinnamon[0] },
  white: lookOf({ white: true, hair: 'short' }),
  orange: { ...defaultLook, base: null, orange, tabby: 'mackerel', nose: '#e0948a' },
  tabby: { ...defaultLook, base: '#9a8468', tabby: 'mackerel', tabbyOnBase: true, nose: '#b8746c' },
  blotched: { ...defaultLook, base: '#9a8468', tabby: 'blotched', tabbyOnBase: true, nose: '#b8746c' },
  'orange-white': { ...defaultLook, base: null, orange, tabby: 'mackerel', white: 1, nose: '#e0948a' },
  'black-white': { ...defaultLook, white: 1, nose: '#e0948a' },
  tortoiseshell: { ...defaultLook, orange, tabby: 'mackerel' },
  calico: { ...defaultLook, orange, tabby: 'mackerel', white: 2, nose: '#e0948a' },
  'dilute-calico': { ...defaultLook, base: grey, orange: ORANGE_COLORS[1], tabby: 'mackerel', white: 2, nose: '#e0948a' },
  colorpoint: { ...defaultLook, points: true, eyes: '#6fa3cf', base: '#54423a' },
  'orange-longhair': { ...defaultLook, base: null, orange, tabby: 'blotched', hair: 'long', nose: '#e0948a' },
  'black-longhair': { ...defaultLook, base: black, hair: 'long' },
  'wild-tabby': { ...defaultLook, base: '#b39a74', tabby: 'mackerel', tabbyOnBase: true, build: 0.92, nose: '#b8746c' },
} satisfies Record<string, CatLook>
export type LookName = keyof typeof LOOKS

/** 書中插圖（```cat-figure```）可用的外觀：LOOKS 加上只在插圖出現的花紋。另外存放，避免改變封面的隨機結果 */
export const FIGURE_LOOKS: Record<string, CatLook> = {
  ...LOOKS,
  mackerel: LOOKS.tabby,
  spotted: { ...LOOKS.tabby, tabby: 'spotted' },
  ticked: { ...LOOKS.tabby, base: '#a88a66', tabby: 'ticked' },
  'grey-tabby': { ...LOOKS.tabby, base: '#98a0ad' },
  'chocolate-tabby': { ...LOOKS.tabby, base: '#8a6a55' },
  cream: { ...defaultLook, base: null, orange: ORANGE_COLORS[1], tabby: 'mackerel', nose: '#e0948a' },
  'grey-white': { ...defaultLook, base: grey, white: 1, nose: '#e0948a' },
  'black-white-high': { ...defaultLook, white: 2, nose: '#e0948a' },
  'dilute-tortoiseshell': { ...defaultLook, base: grey, orange: ORANGE_COLORS[1], tabby: 'mackerel', nose: '#d9a3a0' },
  'blue-point': { ...defaultLook, points: true, eyes: '#6fa3cf', base: '#6d7686', nose: '#7d7f8c' },
  'long-tabby': { ...LOOKS.tabby, hair: 'long' },
  lilac: { ...defaultLook, base: SHADE_COLORS.chocolate[1], nose: '#b48f93' },
  fawn: { ...defaultLook, base: SHADE_COLORS.cinnamon[1], nose: '#c99a8f' },
  'grey-white-blotched': { ...LOOKS.blotched, base: grey, white: 1, nose: '#e0948a' },
}
