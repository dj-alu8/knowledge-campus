import { describe, expect, it } from 'vitest'
import { allGenotypes, cat, compatible, describePhenotype, formatGenotype, fraction, genotypeClasses, genotypesAt, LOCI, listCompatible, offspring, offspringAt, parseGenotype, phenotypeOf, possibleOffspring, phenotypeKey, punnett, type Genotype, type Sex } from '@/cats/genetics'

const sum = (xs: { p: number }[]) => xs.reduce((n, x) => n + x.p, 0)
const chance = (m: Genotype, f: Genotype, sex: Sex, test: (p: ReturnType<typeof phenotypeOf>) => boolean) => sum(offspring(m, f, sex).filter((x) => test(x.phenotype)))
const orange = (p: ReturnType<typeof phenotypeOf>) => !p.white && p.orange === 'full'
const tortie = (p: ReturnType<typeof phenotypeOf>) => !p.white && p.orange === 'mosaic'

describe('基因型與機率', () => {
  it('每個基因座、每種親代組合的後代機率總和都是 1', () => {
    for (const l of LOCI) for (const m of genotypesAt(l, 'female')) for (const f of genotypesAt(l, 'male')) for (const sex of ['male', 'female'] as const) {
      const out = offspringAt(l, m, f, sex)
      expect(sum(out)).toBeCloseTo(1, 12)
      for (const x of out) expect(genotypesAt(l, sex)).toContain(x.value)
    }
  })
  it('全部雜合的最壞情況仍是完整的機率分布', () => {
    const g = { A: 'A/a', B: 'b/bl', D: 'D/d', W: 'ws/w', T: 'Tm/tb', C: 'C/cs', L: 'L/l' }
    for (const sex of ['male', 'female'] as const) {
      const out = offspring(cat('female', { ...g, O: 'O/o' }), cat('male', { ...g, O: 'O/Y' }), sex)
      expect(sum(out)).toBeCloseTo(1, 10)
      for (const x of out) expect(sum(x.genotypes)).toBeCloseTo(x.p, 12)
    }
  })
  it('Punnett 方格與機率分布一致', () => {
    const p = punnett('B', 'B/b', 'B/bl')
    expect(p.cells.flat().map((c) => c.genotype)).toEqual(['B/B', 'B/bl', 'B/b', 'b/bl'])
    const x = punnett('O', 'O/o', 'o/Y')
    expect(x.cells.flat()).toEqual([{ genotype: 'O/o', sex: 'female' }, { genotype: 'O/Y', sex: 'male' }, { genotype: 'o/o', sex: 'female' }, { genotype: 'o/Y', sex: 'male' }])
    expect(fraction(3 / 16)).toBe('3/16')
  })
})

describe('性聯遺傳', () => {
  it('公貓的橘色只看母親，父親的 O 不影響兒子', () => {
    for (const father of ['O/Y', 'o/Y']) expect(chance(cat('female', { O: 'O/o' }), cat('male', { O: father }), 'male', orange)).toBe(0.5)
    expect(chance(cat('female'), cat('male', { O: 'O/Y' }), 'male', orange)).toBe(0)
  })
  it('母橘貓一定有橘色父親；黑母配橘父的女兒全為玳瑁', () => {
    for (const m of genotypesAt('O', 'female')) expect(chance(cat('female', { O: m }), cat('male', { O: 'o/Y' }), 'female', orange)).toBe(0)
    expect(chance(cat('female'), cat('male', { O: 'O/Y' }), 'female', tortie)).toBe(1)
  })
  it('XY 公貓不會是玳瑁，而模型會如實說明沒有相容基因型', () => {
    for (const g of allGenotypes('male')) expect(tortie(phenotypeOf(g))).toBe(false)
    expect(compatible('male', { color: 'mosaic' }).count).toBe(0)
    expect(compatible('female', { color: 'mosaic' }).count).toBeGreaterThan(0)
  })
})

describe('基因交互作用', () => {
  it('兩隻帶 d 的黑貓有 1/4 機率生出灰貓', () => {
    const p = chance(cat('female', { D: 'D/d' }), cat('male', { D: 'D/d' }), 'male', (x) => !x.white && x.dilute && x.shade === 'black')
    expect(p).toBe(0.25)
  })
  it('顯性白遮蓋其他顏色，但仍把它們傳給後代', () => {
    const white = cat('male', { W: 'WD/w', O: 'O/Y' })
    expect(phenotypeOf(white)).toEqual({ white: true, hair: 'short' })
    expect(chance(cat('female'), white, 'female', (p) => p.white)).toBe(0.5)
    expect(chance(cat('female'), white, 'female', tortie)).toBe(0.5)
  })
  it('a/a 讓黑毛變素色，卻擋不住橘毛的斑紋', () => {
    expect(phenotypeOf(cat('female'))).toMatchObject({ agouti: false, pattern: null })
    expect(phenotypeOf(cat('female', { O: 'O/O' }))).toMatchObject({ agouti: null, pattern: 'mackerel', shade: null })
  })
  it('B > b > bˡ，重點色與長毛為隱性', () => {
    const shade = (B: string) => phenotypeOf(cat('male', { B }))
    expect(shade('B/bl')).toMatchObject({ shade: 'black' })
    expect(shade('b/bl')).toMatchObject({ shade: 'chocolate' })
    expect(shade('bl/bl')).toMatchObject({ shade: 'cinnamon' })
    expect(phenotypeOf(cat('male', { C: 'C/cs', L: 'L/l' }))).toMatchObject({ points: false, hair: 'short' })
    expect(phenotypeOf(cat('male', { C: 'cs/cs', L: 'l/l' }))).toMatchObject({ points: true, hair: 'long' })
  })
})

describe('由外觀反推基因型', () => {
  it('同一表現型的各基因座互不牽制，分類涵蓋所有基因型', () => {
    for (const sex of ['male', 'female'] as const) {
      const classes = genotypeClasses(sex)
      for (const c of classes) expect(c.count).toBe(LOCI.reduce((n, l) => n * c.loci[l].length, 1))
      expect(classes.reduce((n, c) => n + c.count, 0)).toBe(LOCI.reduce((n, l) => n * genotypesAt(l, sex).length, 1))
      expect(new Set(classes.map((c) => describePhenotype(c.phenotype))).size).toBe(classes.length)
    }
  })
  it('列出的每一個基因型都真的符合外觀，而且沒有遺漏', () => {
    const seen = { color: 'black-series', shade: 'black', dilute: false, agouti: false, spotting: false, points: false, hair: 'short' } as const
    const c = compatible('female', seen)
    const all = [...listCompatible('female', c)]
    expect(all).toHaveLength(c.count)
    // 黑色 3 × 稀釋 2 × 花樣 3 × 重點色 2 × 毛長 2
    expect(c.count).toBe(72)
    expect(new Set(all.map(formatGenotype)).size).toBe(72)
    expect(new Set(all.map((g) => phenotypeKey(phenotypeOf(g)))).size).toBe(1)
  })
  it('白貓無法判斷底色；白斑看不出一份或兩份', () => {
    expect(compatible('female', { color: 'white' }).loci.O).toEqual(['O/O', 'O/o', 'o/o'])
    expect(compatible('male', { color: 'black-series', spotting: true }).loci.W).toEqual(['ws/ws', 'ws/w'])
  })
  it('可能的後代恰好是所有相容親代組合的聯集', () => {
    const seen = { color: 'black-series', shade: 'black', dilute: false, agouti: false, points: false, hair: 'short', spotting: false } as const
    const m = compatible('female', seen)
    const f = compatible('male', { ...seen, color: 'orange' })
    const brute = new Set<string>()
    const fathers = [...listCompatible('male', f)].filter((g) => g.T === 'Tm/tb')
    for (const a of [...listCompatible('female', m)].filter((g) => g.T === 'Tm/tb')) for (const b of fathers) offspring(a, b, 'female').forEach((x) => brute.add(phenotypeKey(x.phenotype)))
    expect(new Set(possibleOffspring(m, f, 'female').map(phenotypeKey))).toEqual(brute)
  })
})

it('基因型文字可以往返，錯誤輸入會說明', () => {
  const g = cat('male', { O: 'O/Y', B: 'b/bl' })
  expect(parseGenotype(formatGenotype(g), 'male')).toEqual(g)
  expect(parseGenotype('a/A bl/B', 'female')).toMatchObject({ A: 'A/a', B: 'B/bl' })
  expect(() => parseGenotype('O/o', 'male')).toThrow()
  expect(() => parseGenotype('A/b', 'female')).toThrow()
  expect(() => parseGenotype('A/a a/a', 'female')).toThrow()
})
