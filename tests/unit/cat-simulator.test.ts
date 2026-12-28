import { describe, expect, it } from 'vitest'
import { compatible, offspring, parseGenotype, possibleOffspring, phenotypeOf, phenotypeKey, type Phenotype, type Sex } from '../../src/cats/genetics'
import { QUESTIONS } from '../../src/cats/questions'
import plugin from '../../src/viz/plugins/cat-genetics'

const ask = (id: string) => QUESTIONS.find((q) => q.id === id)!
const kids = (id: string, sex: Sex, father?: string) => { const q = ask(id); return offspring(parseGenotype(q.mother, 'female'), parseGenotype(father ?? q.father, 'male'), sex) }
const chance = (xs: ReturnType<typeof offspring>, test: (p: Phenotype) => boolean) => xs.filter((x) => test(x.phenotype)).reduce((s, x) => s + x.p, 0)
const is = (o: 'none' | 'full' | 'mosaic') => (p: Phenotype) => !p.white && p.orange === o

describe('引導問題的答案由引擎核對', () => {
  it('母橘貓需要雙方的 O，但父親可能是白貓', () => {
    expect(chance(kids('orange-mother', 'female'), is('full'))).toBe(0.5)
    expect(chance(kids('orange-mother', 'female', 'o/Y'), is('full'))).toBe(0)
    expect(phenotypeOf(parseGenotype('O/Y WD/w', 'male')).white).toBe(true)
  })
  it('公橘貓的 O 來自母親', () => {
    expect(phenotypeOf(parseGenotype(ask('orange-son').father, 'male'))).toMatchObject({ orange: 'none' })
    expect(chance(kids('orange-son', 'male'), is('full'))).toBe(0.5)
    expect(chance(kids('orange-son', 'male', 'O/Y'), is('full'))).toBe(0.5)
  })
  it('三花：女兒全是 O/o，一半有白斑；兒子全橘', () => {
    expect(chance(kids('calico', 'female'), is('mosaic'))).toBe(1)
    expect(chance(kids('calico', 'female'), (p) => !p.white && p.orange === 'mosaic' && p.spotting)).toBe(0.5)
    expect(chance(kids('calico', 'male'), is('full'))).toBe(1)
  })
  it('兩隻帶 d 的黑貓有 1/4 灰色小貓；只有一方帶 d 時沒有', () => {
    for (const sex of ['female', 'male'] as const) {
      expect(chance(kids('grey', sex), (p) => !p.white && p.shade === 'black' && p.dilute)).toBe(0.25)
      expect(chance(kids('grey', sex, 'o/Y D/D'), (p) => !p.white && p.dilute)).toBe(0)
    }
  })
  it('白貓帶有的毛色基因會在沒有 Wᴰ 的小貓身上出現', () => {
    const out = kids('white', 'male')
    expect(chance(out, (p) => p.white)).toBe(0.5)
    expect(chance(out, is('full'))).toBe(0.25)
    expect(chance(out, (p) => !p.white && p.dilute)).toBe(0.125)
  })
})

describe('外觀模式', () => {
  it('可能的後代與直接枚舉基因型得到的結果一致', () => {
    const m = compatible('female', { color: 'black-series', shade: 'cinnamon', dilute: true, agouti: false, spotting: false, points: true, hair: 'short' })
    const f = compatible('male', { color: 'orange', dilute: true, pattern: 'blotched', spotting: false, points: true, hair: 'long' })
    for (const sex of ['female', 'male'] as const) {
      const brute = new Set<string>()
      const walk = (c: typeof m, s: Sex) => c.classes.flatMap((k) => Object.entries(k.loci).reduce<Record<string, string>[]>((acc, [l, gs]) => acc.flatMap((a) => gs.map((g) => ({ ...a, [l]: g }))), [{}]).map((g) => ({ ...g, sex: s }) as never))
      for (const a of walk(m, 'female')) for (const b of walk(f, 'male')) for (const x of offspring(a, b, sex)) brute.add(phenotypeKey(x.phenotype))
      expect(new Set(possibleOffspring(m, f, sex).map(phenotypeKey))).toEqual(brute)
    }
  })
  // 單獨執行約 0.6 秒。量的是這個程序用掉的 CPU 時間，才不會因為其他測試檔搶 CPU 而失敗
  it('最寬鬆的條件也能很快算完', { retry: 2 }, () => {
    const t = process.cpuUsage()
    possibleOffspring(compatible('female', { color: 'black-series' }), compatible('male', { color: 'black-series' }), 'female')
    possibleOffspring(compatible('female', {}), compatible('male', {}), 'female')
    const { user, system } = process.cpuUsage(t)
    expect((user + system) / 1000).toBeLessThan(3000)
  })
})

describe('逐步示範外掛', () => {
  it('最後一步的機率與引擎一致，計數遞增', () => {
    const steps = plugin.run(plugin.parse(plugin.defaultInput))
    const last = steps.at(-1)!.view
    if (last.kind !== 'grid') throw new Error('expected grid')
    const best = Math.max(...offspring(parseGenotype(plugin.defaultInput.mother, 'female'), parseGenotype(plugin.defaultInput.father, 'male'), 'female').map((x) => x.p))
    expect(last.cells.flat().some((c) => c.text === `${best * 16}/16` || c.text.startsWith(`${best}`) || Number(c.text.split('/')[0]) / Number(c.text.split('/')[1]) === best)).toBe(true)
    const counts = steps.map((s) => Object.values(s.operations)[0])
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
  })
  it('拒絕看不懂的基因型', () => {
    expect(() => plugin.parse({ mother: 'O/Y', father: 'O/Y' })).toThrow()
    expect(() => plugin.parse({ mother: 'O/o Z/z', father: 'O/Y' })).toThrow()
  })
})
