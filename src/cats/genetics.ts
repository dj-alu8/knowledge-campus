/**
 * 貓咪毛色遺傳引擎（簡化模型）。純函式、不碰 UI。
 *
 * 模型假設：每個基因座只看列出的等位基因；Orange 位於 X 染色體，其餘視為體染色體並獨立分配；
 * 公貓為 XY、母貓為 XX；沒有新突變。範圍以外的基因與例外見 MODEL_NOTES。
 */
import { tr } from '@/core/i18n'

export type Sex = 'male' | 'female'
/** 等位基因由顯性到隱性排列，只用於書寫順序；W 與 O 並非單純的顯隱性 */
export const ALLELES = {
  O: ['O', 'o'], A: ['A', 'a'], B: ['B', 'b', 'bl'], D: ['D', 'd'], W: ['WD', 'ws', 'w'], T: ['Tm', 'tb'], C: ['C', 'cs'], L: ['L', 'l'],
} as const
export type Locus = keyof typeof ALLELES
export const LOCI = Object.keys(ALLELES) as Locus[]
/** 一個基因座的基因型，例如 'B/bl'；公貓的 O 基因座寫成 'O/Y' */
export type Genotype = { sex: Sex } & Record<Locus, string>

/** 書寫用記號：[主體, 上標] */
const NOTATION: Record<string, [string, string?]> = { WD: ['W', 'D'], ws: ['W', 's'], w: ['w'], bl: ['b', 'l'], Tm: ['Ta', 'M'], tb: ['Ta', 'b'], cs: ['c', 's'] }
export const alleleParts = (a: string): [string, string?] => NOTATION[a] ?? [a]
const SUP: Record<string, string> = { D: 'ᴰ', s: 'ˢ', l: 'ˡ', M: 'ᴹ', b: 'ᵇ' }
export const alleleText = (a: string): string => { const [x, s] = alleleParts(a); return x + (s ? SUP[s] : '') }
export const pairText = (g: string): string => g.split('/').map(alleleText).join('/')

export const LOCUS_INFO: Record<Locus, { name: string; gene: string; chromosome: string; about: string }> = {
  O: { name: tr('橘色', 'Orange'), gene: 'ARHGAP36', chromosome: 'X', about: tr('O 讓毛囊改做橘色色素；o 維持黑色系。在 X 染色體上，公貓只有一份。', 'O switches hair to orange pigment; o keeps the black series. It sits on the X, so males have one copy.') },
  A: { name: tr('虎斑開關', 'Agouti'), gene: 'ASIP', chromosome: 'A3', about: tr('A 讓虎斑顯現；a/a 讓黑色系的毛變成素色，但擋不住橘色毛的斑紋。', 'A lets tabby show; a/a makes black-series fur solid but cannot hide stripes in orange fur.') },
  B: { name: tr('黑／巧克力／肉桂', 'Black / chocolate / cinnamon'), gene: 'TYRP1', chromosome: 'D4', about: tr('B 黑色，b 巧克力色，bˡ 肉桂色，依序由顯性到隱性。', 'B black, b chocolate, bˡ cinnamon, from dominant to recessive.') },
  D: { name: tr('稀釋', 'Dilution'), gene: 'MLPH', chromosome: 'C1', about: tr('d/d 讓色素結塊，黑變灰（藍）、橘變奶油。', 'd/d clumps the pigment: black becomes grey (blue), orange becomes cream.') },
  W: { name: tr('白色', 'White'), gene: 'KIT', chromosome: 'B1', about: tr('Wᴰ 顯性白，遮蓋其他毛色；Wˢ 白斑；w 沒有白色。', 'Wᴰ dominant white masks every other colour; Wˢ white spotting; w no white.') },
  T: { name: tr('虎斑花樣', 'Tabby pattern'), gene: 'Taqpep (LVRN)', chromosome: 'A1', about: tr('Taᴹ 鯖魚紋對 Taᵇ 古典紋為顯性。', 'Taᴹ mackerel is dominant over Taᵇ blotched.') },
  C: { name: tr('重點色', 'Colourpoint'), gene: 'TYR', chromosome: 'D1', about: tr('cˢ/cˢ 的色素酵素怕熱，只有較冷的末端有顏色。', 'With cˢ/cˢ the pigment enzyme is heat-sensitive, so only the cooler extremities are coloured.') },
  L: { name: tr('毛長', 'Hair length'), gene: 'FGF5', chromosome: 'B1', about: tr('L 短毛對 l 長毛為顯性。', 'L short hair is dominant over l long hair.') },
}

export const MODEL_NOTES = {
  assumptions: [
    tr('公貓為 XY、母貓為 XX，而且沒有新突變。', 'Males are XY and females XX, and no new mutations occur.'),
    tr('八個基因座獨立分配。KIT 與 FGF5 其實同在 B1 染色體上，真實的白色與毛長組合可能偏離這個假設。', 'The eight loci assort independently. KIT and FGF5 actually share chromosome B1, so real combinations of white and hair length may deviate.'),
    tr('同一種基因型永遠得到同一種表現型分類。', 'A given genotype always gives the same phenotype category.'),
  ],
  excluded: [
    tr('Ticked 虎斑（DKK4）、斑點紋與修飾基因', 'Ticked tabby (DKK4), spotted patterns and modifier genes'),
    tr('銀色／煙色抑制基因、緬甸型 cᵇ 與白化等位基因', 'The silver/smoke inhibitor, Burmese cᵇ and albino alleles'),
    tr('伯曼貓的白手套、捲毛、無毛與其他品種特有變異', 'Birman gloving, curly coats, hairlessness and other breed-specific variants'),
    tr('所有長毛突變合併為一個 l；眼睛顏色不做預測', 'All long-hair variants are merged into one l; eye colour is not predicted'),
  ],
  special: [
    tr('公貓若有 XXY 染色體、嵌合體或體細胞突變，也可能是玳瑁或三花，模型不計算這些情況。', 'Males with XXY chromosomes, chimerism or a somatic mutation can be tortoiseshell or calico; the model does not compute them.'),
  ],
  unpredictable: [
    tr('玳瑁的色塊位置由隨機的 X 染色體失活決定，基因型無法預測圖案。', 'Where tortoiseshell patches fall depends on random X-inactivation, so a genotype cannot predict the pattern.'),
    tr('白斑的範圍與位置變化很大；Wˢ 一份或兩份只影響傾向，單看外觀無法分辨。', 'The extent and position of white vary widely; one or two copies of Wˢ only shift the tendency and cannot be told apart by eye.'),
  ],
}

const order = (l: Locus, a: string) => (a === 'Y' ? 99 : (ALLELES[l] as readonly string[]).indexOf(a))
const pair = (l: Locus, a: string, b: string) => (order(l, a) <= order(l, b) ? `${a}/${b}` : `${b}/${a}`)

/** 某性別在一個基因座上的所有基因型 */
export function genotypesAt(locus: Locus, sex: Sex): string[] {
  const xs = ALLELES[locus] as readonly string[]
  if (locus === 'O' && sex === 'male') return xs.map((a) => `${a}/Y`)
  return xs.flatMap((a, i) => xs.slice(i).map((b) => `${a}/${b}`))
}
export function isGenotype(g: Genotype): boolean {
  return (g.sex === 'male' || g.sex === 'female') && LOCI.every((l) => genotypesAt(l, g.sex).includes(g[l]))
}

// ---------- 基因型 → 表現型 ----------

export type Shade = 'black' | 'chocolate' | 'cinnamon'
export type Phenotype =
  | { white: true; hair: 'short' | 'long' }
  | {
      white: false
      hair: 'short' | 'long'
      /** 橘色色素的分布：沒有、全身、或與黑色系交錯（玳瑁） */
      orange: 'none' | 'full' | 'mosaic'
      /** 黑色系的底色；全橘的貓看不出來，因此是 null */
      shade: Shade | null
      dilute: boolean
      /** 黑色系毛是否有虎斑；全橘時看不出 agouti 基因 */
      agouti: boolean | null
      /** 看得見的斑紋花樣；素色時無從得知 */
      pattern: 'mackerel' | 'blotched' | null
      spotting: boolean
      points: boolean
    }

const has = (g: string, a: string) => g.split('/').includes(a)

export function phenotypeOf(g: Omit<Genotype, 'sex'>): Phenotype {
  const hair = has(g.L, 'L') ? 'short' : 'long'
  // 顯性白上位於所有毛色基因
  if (has(g.W, 'WD')) return { white: true, hair }
  const orange = !has(g.O, 'O') ? 'none' : has(g.O, 'o') ? 'mosaic' : 'full'
  const agouti = has(g.A, 'A')
  // 橘色上位於 agouti：橘色毛不論 A 或 a/a 都有斑紋
  const striped = agouti || orange !== 'none'
  return {
    white: false, hair, orange,
    shade: orange === 'full' ? null : has(g.B, 'B') ? 'black' : has(g.B, 'b') ? 'chocolate' : 'cinnamon',
    dilute: !has(g.D, 'D'),
    agouti: orange === 'full' ? null : agouti,
    pattern: !striped ? null : has(g.T, 'Tm') ? 'mackerel' : 'blotched',
    spotting: has(g.W, 'ws'),
    points: !has(g.C, 'C'),
  }
}
export const phenotypeKey = (p: Phenotype): string => (p.white ? `white|${p.hair}` : [p.orange, p.shade, p.dilute, p.agouti, p.pattern, p.spotting, p.points, p.hair].join('|'))

const SHADES: Record<Shade, [string, string]> = {
  black: [tr('黑', 'black'), tr('灰（藍）', 'blue (grey)')], chocolate: [tr('巧克力', 'chocolate'), tr('淡紫', 'lilac')], cinnamon: [tr('肉桂', 'cinnamon'), tr('淡黃褐', 'fawn')],
}
export function describePhenotype(p: Phenotype): string {
  const hair = p.hair === 'short' ? tr('短毛', 'shorthair') : tr('長毛', 'longhair')
  if (p.white) return tr(`全白${hair}`, `solid white ${hair}`)
  const i = p.dilute ? 1 : 0
  const red = [tr('橘', 'orange'), tr('奶油', 'cream')][i]
  const shade = p.shade ? SHADES[p.shade][i] : ''
  const pattern = p.pattern === 'mackerel' ? tr('鯖魚虎斑', 'mackerel tabby') : p.pattern ? tr('古典虎斑', 'blotched tabby') : tr('素色', 'solid')
  const points = p.points ? tr('重點色', ' colourpoint') : ''
  if (p.orange === 'mosaic') {
    const name = p.spotting ? tr('三花', 'calico') : tr('玳瑁', 'tortoiseshell')
    return tr(`${shade}${red}${name}${points}（${p.agouti ? '全身' : '橘毛'}${pattern}）${hair}`, `${shade} and ${red} ${name}${points} (${pattern}${p.agouti ? '' : ' in the orange only'}), ${hair}`)
  }
  const base = p.orange === 'full' ? red : shade
  return tr(`${base}${p.orange === 'full' || p.agouti ? pattern : '色'}${points}${p.spotting ? '加白' : ''}${hair}`, `${base} ${p.orange === 'full' || p.agouti ? pattern : 'solid'}${points}${p.spotting ? ' with white' : ''}, ${hair}`)
}

// ---------- 配子與後代機率 ----------

export interface Chance<T> { value: T; p: number }
/** 一個基因座上可能產生的配子；兩份相同時合併為機率 1 */
export function gametes(genotype: string): Chance<string>[] {
  const [a, b] = genotype.split('/')
  return a === b ? [{ value: a, p: 1 }] : [{ value: a, p: 0.5 }, { value: b, p: 0.5 }]
}
/** Punnett 方格：母親的配子為列、父親的配子為欄 */
export function punnett(locus: Locus, mother: string, father: string) {
  const rows = mother.split('/')
  const cols = father.split('/')
  return { rows, cols, cells: rows.map((m) => cols.map((f) => ({ genotype: pair(locus, m, f), sex: locus === 'O' ? ((f === 'Y' ? 'male' : 'female') as Sex) : undefined }))) }
}
/** 一個基因座的後代分布；O 基因座必須指定後代性別（條件機率） */
export function offspringAt(locus: Locus, mother: string, father: string, sex: Sex): Chance<string>[] {
  const fromFather = locus === 'O' ? [{ value: sex === 'male' ? 'Y' : father.split('/')[0], p: 1 }] : gametes(father)
  const out = new Map<string, number>()
  for (const m of gametes(mother)) for (const f of fromFather) {
    const g = pair(locus, m.value, f.value)
    out.set(g, (out.get(g) ?? 0) + m.p * f.p)
  }
  return [...out].map(([value, p]) => ({ value, p }))
}

export interface PhenotypeChance { phenotype: Phenotype; p: number; genotypes: Chance<Genotype>[] }
/** 指定性別的後代中，每種基因型與表現型的機率（總和為 1） */
export function offspring(mother: Genotype, father: Genotype, sex: Sex): PhenotypeChance[] {
  if (mother.sex !== 'female' || father.sex !== 'male') throw new Error(tr('需要一隻母貓與一隻公貓', 'One female and one male are required'))
  let acc: Chance<Genotype>[] = [{ value: { sex } as Genotype, p: 1 }]
  for (const l of LOCI) {
    const here = offspringAt(l, mother[l], father[l], sex)
    acc = acc.flatMap((x) => here.map((h) => ({ value: { ...x.value, [l]: h.value }, p: x.p * h.p })))
  }
  const groups = new Map<string, PhenotypeChance>()
  for (const g of acc) {
    const phenotype = phenotypeOf(g.value)
    const key = phenotypeKey(phenotype)
    const group = groups.get(key) ?? { phenotype, p: 0, genotypes: [] }
    group.p += g.p
    group.genotypes.push(g)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => b.p - a.p || phenotypeKey(a.phenotype).localeCompare(phenotypeKey(b.phenotype)))
}

// ---------- 表現型 → 相容的基因型 ----------

/** 使用者看得到的特徵；undefined 代表不確定 */
export interface Observation {
  color?: 'white' | 'black-series' | 'orange' | 'mosaic'
  shade?: Shade
  dilute?: boolean
  agouti?: boolean
  pattern?: 'mackerel' | 'blotched'
  spotting?: boolean
  points?: boolean
  hair?: 'short' | 'long'
}
export function matches(p: Phenotype, o: Observation): boolean {
  if (o.hair && p.hair !== o.hair) return false
  if (p.white) return o.color === undefined || o.color === 'white'
  if (o.color && { none: 'black-series', full: 'orange', mosaic: 'mosaic' }[p.orange] !== o.color) return false
  // 這個表現型看不出來的特徵（null）不能拿來排除它
  const same = <T,>(seen: T | undefined, actual: T | null) => seen === undefined || actual === null || seen === actual
  return same(o.shade, p.shade) && same(o.dilute, p.dilute) && same(o.agouti, p.agouti) && same(o.pattern, p.pattern) && same(o.spotting, p.spotting) && same(o.points, p.points)
}

/** 同一表現型的所有基因型。每個基因座的可能值互不牽制，因此 count = 各基因座數量的乘積 */
export interface GenotypeClass { phenotype: Phenotype; loci: Record<Locus, string[]>; count: number }

export function* allGenotypes(sex: Sex): Generator<Genotype> {
  const lists = LOCI.map((l) => genotypesAt(l, sex))
  function* walk(i: number, acc: Genotype): Generator<Genotype> {
    if (i === LOCI.length) { yield acc; return }
    for (const g of lists[i]) yield* walk(i + 1, { ...acc, [LOCI[i]]: g })
  }
  yield* walk(0, { sex } as Genotype)
}

const cache = new Map<Sex, GenotypeClass[]>()
export function genotypeClasses(sex: Sex): GenotypeClass[] {
  let out = cache.get(sex)
  if (out) return out
  const map = new Map<string, { phenotype: Phenotype; sets: Record<Locus, Set<string>>; count: number }>()
  for (const g of allGenotypes(sex)) {
    const phenotype = phenotypeOf(g)
    const key = phenotypeKey(phenotype)
    let c = map.get(key)
    if (!c) map.set(key, (c = { phenotype, count: 0, sets: Object.fromEntries(LOCI.map((l) => [l, new Set<string>()])) as Record<Locus, Set<string>> }))
    c.count++
    for (const l of LOCI) c.sets[l].add(g[l])
  }
  out = [...map.values()].map((c) => ({ phenotype: c.phenotype, count: c.count, loci: Object.fromEntries(LOCI.map((l) => [l, [...c.sets[l]]])) as Record<Locus, string[]> }))
  cache.set(sex, out)
  return out
}

export interface Compatible { classes: GenotypeClass[]; count: number; loci: Record<Locus, string[]> }
/** 外觀相容的全部基因型；count 為 0 代表模型無法解釋（例如玳瑁公貓） */
export function compatible(sex: Sex, observation: Observation): Compatible {
  const classes = genotypeClasses(sex).filter((c) => matches(c.phenotype, observation))
  return {
    classes, count: classes.reduce((n, c) => n + c.count, 0),
    loci: Object.fromEntries(LOCI.map((l) => [l, genotypesAt(l, sex).filter((g) => classes.some((c) => c.loci[l].includes(g)))])) as Record<Locus, string[]>,
  }
}
/** 逐一列出相容的基因型 */
export function* listCompatible(sex: Sex, c: Compatible): Generator<Genotype> {
  for (const k of c.classes) {
    function* walk(i: number, acc: Genotype): Generator<Genotype> {
      if (i === LOCI.length) { yield acc; return }
      for (const g of k.loci[LOCI[i]]) yield* walk(i + 1, { ...acc, [LOCI[i]]: g })
    }
    yield* walk(0, { sex } as Genotype)
  }
}

/**
 * 只知道父母外觀時，後代「可能」出現的表現型。
 * 刻意不回傳機率：相容的基因型各占多少比例取決於族群，外觀本身沒有這項資訊。
 */
export function possibleOffspring(mother: Compatible, father: Compatible, sex: Sex): Phenotype[] {
  const out = new Map<string, Phenotype>()
  const kinds = genotypeClasses(sex)
  // 許多組合在每個基因座上得到相同的子代集合，記住算過的就不必重做
  const crossed = new Map<string, string[]>()
  const cross = (l: Locus, m: string[], f: string[]) => {
    const key = `${l}|${m}|${f}`
    let child = crossed.get(key)
    if (!child) crossed.set(key, (child = [...new Set(m.flatMap((a) => f.flatMap((b) => offspringAt(l, a, b, sex).map((x) => x.value))))].sort()))
    return child
  }
  const seen = new Set<string>()
  for (const m of mother.classes) for (const f of father.classes) {
    const child = LOCI.map((l) => cross(l, m.loci[l], f.loci[l]))
    const signature = child.join('|')
    if (seen.has(signature)) continue
    seen.add(signature)
    for (const k of kinds) {
      const key = phenotypeKey(k.phenotype)
      if (!out.has(key) && LOCI.every((l, i) => k.loci[l].some((g) => child[i].includes(g)))) out.set(key, k.phenotype)
    }
    if (out.size === kinds.length) return [...out.values()]
  }
  return [...out.values()]
}

// ---------- 輸入與輸出 ----------

export const DEFAULT_GENOTYPE: Omit<Genotype, 'sex' | 'O'> = { A: 'a/a', B: 'B/B', D: 'D/D', W: 'w/w', T: 'Tm/Tm', C: 'C/C', L: 'L/L' }
/** 省略的基因座使用預設值（黑色素色短毛） */
export const cat = (sex: Sex, g: Partial<Record<Locus, string>> = {}): Genotype => ({ sex, O: sex === 'male' ? 'o/Y' : 'o/o', ...DEFAULT_GENOTYPE, ...g })
export const formatGenotype = (g: Genotype): string => LOCI.map((l) => g[l]).join(' ')
/** 讀取「O/Y A/a …」格式；等位基因可用任何順序書寫，省略的基因座使用預設值 */
export function parseGenotype(text: string, sex: Sex): Genotype {
  const out = cat(sex)
  const seen = new Set<Locus>()
  for (const token of text.trim().split(/[\s,]+/).filter(Boolean)) {
    const [a, b, extra] = token.split('/')
    const locus = LOCI.find((l) => (ALLELES[l] as readonly string[]).includes(a === 'Y' ? b : a))
    const value = locus && b && !extra ? pair(locus, a, b) : ''
    if (!locus || !genotypesAt(locus, sex).includes(value)) throw new Error(tr(`看不懂基因型「${token}」，${sex === 'male' ? '公貓的橘色基因座請寫成 O/Y 或 o/Y' : '格式例如 O/o、A/a、B/bl'}`, `Cannot read the genotype “${token}”. ${sex === 'male' ? 'Write the orange locus of a male as O/Y or o/Y' : 'Examples: O/o, A/a, B/bl'}`))
    if (seen.has(locus)) throw new Error(tr(`基因座 ${locus} 重複`, `Locus ${locus} appears twice`))
    seen.add(locus)
    out[locus] = value
  }
  return out
}

/** 以分數表示機率；模型中的機率分母都是 2 的次方 */
export function fraction(p: number): string {
  if (p === 0 || p === 1) return String(p)
  let d = 2
  while (d < 2 ** 20 && !Number.isInteger(p * d)) d *= 2
  return `${p * d}/${d}`
}
export const percent = (p: number): string => `${Number((p * 100).toFixed(p < 0.01 ? 2 : 1))}%`
