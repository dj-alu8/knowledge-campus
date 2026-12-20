import { describePhenotype, fraction, gametes, alleleText, LOCI, LOCUS_INFO, offspring, pairText, parseGenotype, percent, punnett, type Genotype } from '@/cats/genetics'
import { tr } from '@/core/i18n'
import { StepRecorder } from '../recorder'
import { definePlugin, type GridView } from '../types'

const CELLS = tr('已組合的方格', 'Squares combined'), LOCUS = tr('已完成的基因座', 'Loci finished')
const pick = <T,>(xs: readonly T[], r: () => number) => xs[Math.floor(r() * xs.length)]
const CHOICES = { A: ['A/A', 'A/a', 'a/a'], B: ['B/B', 'B/b', 'b/bl'], D: ['D/D', 'D/d', 'd/d'], W: ['w/w', 'ws/w', 'ws/ws', 'WD/w'], T: ['Tm/Tm', 'Tm/tb'], C: ['C/C', 'C/cs'], L: ['L/L', 'L/l'] }
const random = (first: readonly string[], r: () => number) => [pick(first, r), ...Object.values(CHOICES).map((x) => pick(x, r))].join(' ')

export default definePlugin<{ mother: Genotype; father: Genotype }>({
  id: 'cat-genetics',
  title: tr('貓咪遺傳模擬器', 'Cat Genetics Simulator'),
  code: [
    { label: 'read', text: tr('讀取母親與父親的基因型', 'read the genotypes of both parents') },
    { label: 'each', text: tr('對每一個基因座：', 'for each locus:') },
    { label: 'gametes', text: tr('  列出雙方可能的配子', '  list the possible gametes of each parent') },
    { label: 'cross', text: tr('  交叉組合成後代基因型', '  combine them into offspring genotypes') },
    { label: 'multiply', text: tr('相乘各基因座的機率', 'multiply the probabilities of all loci') },
    { label: 'group', text: tr('合併外觀相同的基因型', 'group genotypes with the same phenotype') },
  ],
  fields: [
    { key: 'mother', label: tr('母親基因型', 'Mother'), hint: tr('省略的基因座使用預設值', 'Omitted loci use the defaults'), multiline: true },
    { key: 'father', label: tr('父親基因型', 'Father'), hint: tr('橘色基因座寫成 O/Y 或 o/Y', 'Write the orange locus as O/Y or o/Y'), multiline: true },
  ],
  defaultInput: { mother: 'O/o a/a D/d ws/w', father: 'o/Y a/a D/d w/w' },
  randomInput: (r = Math.random) => ({ mother: random(['O/O', 'O/o', 'o/o'], r), father: random(['O/Y', 'o/Y'], r) }),
  parse: (raw) => ({ mother: parseGenotype(raw.mother ?? '', 'female'), father: parseGenotype(raw.father ?? '', 'male') }),
  run({ mother, father }) {
    const rec = new StepRecorder([CELLS, LOCUS])
    const done: string[] = []
    const table = (l: (typeof LOCI)[number], state: 'empty' | 'now' | 'done'): GridView => {
      const t = punnett(l, mother[l], father[l])
      return {
        kind: 'grid', rowTitle: tr('母親的配子', 'Mother’s gametes'), colTitle: tr('父親的配子', 'Father’s gametes'), rows: t.rows.map(alleleText), cols: t.cols.map(alleleText),
        cells: t.cells.map((row) => row.map((c) => (state === 'empty' ? { text: '' } : { text: pairText(c.genotype), note: c.sex && (c.sex === 'male' ? tr('兒子', 'son') : tr('女兒', 'daughter')), mark: state === 'now' ? 'changed' as const : 'done' as const }))),
      }
    }
    const frame = (l: (typeof LOCI)[number]) => ({ variables: { [tr('母親', 'Mother')]: pairText(mother[l]), [tr('父親', 'Father')]: pairText(father[l]), [tr('基因座', 'Locus')]: `${l}（${LOCUS_INFO[l].gene}）`.replace('（', ' (').replace('）', ')') }, aside: { title: tr('已完成的基因座', 'Loci finished'), items: [...done] } })
    rec.record({ code: 'read', view: table('O', 'empty'), ...frame('O'), explanation: tr(`母親 ${LOCI.map((l) => pairText(mother[l])).join(' ')}；父親 ${LOCI.map((l) => pairText(father[l])).join(' ')}。`, `Mother ${LOCI.map((l) => pairText(mother[l])).join(' ')}; father ${LOCI.map((l) => pairText(father[l])).join(' ')}.`), reason: tr('外觀相同的貓可能有不同基因型，所以機率必須從基因型算起。', 'Cats that look alike can have different genotypes, so probabilities must start from genotypes.') })
    for (const l of LOCI) {
      const gm = gametes(mother[l]), gf = gametes(father[l])
      const names = (g: typeof gm) => g.map((x) => `${alleleText(x.value)} ${fraction(x.p)}`).join(tr('、', ', '))
      if (gm.length + gf.length > 2) rec.record({ code: 'gametes', view: table(l, 'empty'), ...frame(l), explanation: tr(`${LOCUS_INFO[l].name}基因座：母親的配子 ${names(gm)}；父親的配子 ${names(gf)}。`, `${LOCUS_INFO[l].name} locus: the mother’s gametes are ${names(gm)}; the father’s are ${names(gf)}.`), reason: l === 'O' ? tr('這個基因座在 X 染色體上。父親給女兒 X，給兒子的是 Y，所以兒子的橘色基因只會來自母親。', 'This locus is on the X chromosome. The father gives daughters his X and sons his Y, so a son’s orange allele comes only from his mother.') : tr('減數分裂時成對的等位基因分開，每個配子只帶一份。', 'Meiosis separates the two alleles, so each gamete carries one.') })
      rec.count(CELLS, 4); rec.count(LOCUS)
      done.push(l)
      rec.record({ code: 'cross', view: table(l, 'now'), ...frame(l), explanation: gm.length + gf.length > 2 ? tr(`把配子兩兩組合，填滿${LOCUS_INFO[l].name}基因座的四個方格。`, `Pair the gametes to fill the four squares of the ${LOCUS_INFO[l].name} locus.`) : tr(`${LOCUS_INFO[l].name}基因座：雙方都只有一種配子，後代全是 ${pairText(punnett(l, mother[l], father[l]).cells[0][0].genotype)}。`, `${LOCUS_INFO[l].name} locus: each parent makes one kind of gamete, so all offspring are ${pairText(punnett(l, mother[l], father[l]).cells[0][0].genotype)}.`), reason: LOCUS_INFO[l].about })
    }
    const girls = offspring(mother, father, 'female'), boys = offspring(mother, father, 'male')
    const top = [...new Map([...girls, ...boys].map((x) => [describePhenotype(x.phenotype), 0])).keys()]
      .map((name) => ({ name, f: girls.find((x) => describePhenotype(x.phenotype) === name)?.p ?? 0, m: boys.find((x) => describePhenotype(x.phenotype) === name)?.p ?? 0 })).sort((a, b) => b.f + b.m - a.f - a.m)
    const shown = top.slice(0, 6)
    const result = (mark?: 'done' | 'active'): GridView => ({ kind: 'grid', rowTitle: tr('外觀', 'Phenotype'), colTitle: tr('已知性別時的機率', 'Probability given the sex'), rows: shown.map((x) => x.name), cols: [tr('女兒', 'Daughters'), tr('兒子', 'Sons')], cells: shown.map((x) => [x.f, x.m].map((p) => ({ text: fraction(p), note: percent(p), mark: p > 0 ? mark : undefined }))) })
    const kinds = (xs: typeof girls) => xs.reduce((n, x) => n + x.genotypes.length, 0)
    const variables = { [tr('女兒基因型', 'Daughter genotypes')]: kinds(girls), [tr('兒子基因型', 'Son genotypes')]: kinds(boys), [tr('外觀種類', 'Phenotypes')]: top.length }
    const aside = { title: tr('已完成的基因座', 'Loci finished'), items: [...done] }
    rec.record({ code: 'multiply', view: result('active'), variables, aside, explanation: tr('把八個基因座的機率相乘，得到每一種完整基因型的機率。', 'Multiply the probabilities of the eight loci to get each complete genotype.'), reason: tr('能這樣相乘，是因為模型假設各基因座獨立分配。', 'Multiplying is allowed because the model assumes independent assortment.') })
    rec.record({ code: 'group', view: result('done'), variables, aside, explanation: tr(`合併外觀相同的基因型，共 ${top.length} 種外觀${top.length > shown.length ? `，表中是機率最高的 ${shown.length} 種` : ''}。`, `Group genotypes that look the same: ${top.length} ${top.length === 1 ? 'phenotype' : 'phenotypes'}${top.length > shown.length ? `; the table shows the ${shown.length} most likely` : ''}.`), reason: tr('一種外觀往往對應好幾種基因型，所以基因型比外觀多。', 'One phenotype often covers several genotypes, so there are more genotypes than phenotypes.') })
    return rec.steps
  },
  panel: () => import('@/cats/Simulator'),
})
