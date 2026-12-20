import { ChevronDown, CircleHelp, Shuffle } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { plural, tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import catGenetics from '@/viz/plugins/cat-genetics'
import type { PanelProps } from '@/viz/types'
import { Player } from '@/viz/VisualizationPlayer'
import { CatFigure } from './CatFigure'
import {
  alleleText, compatible, describePhenotype, formatGenotype, fraction, gametes, genotypesAt, listCompatible, LOCI, LOCUS_INFO, matches, MODEL_NOTES, offspring, pairText, parseGenotype, percent, phenotypeKey, phenotypeOf, possibleOffspring, punnett,
  type Compatible, type Genotype, type Locus, type Observation, type Phenotype, type Sex,
} from './genetics'
import { lookOf, lookOfGenotype } from './look'
import { QUESTIONS } from './questions'

const SEX = { female: tr('母親', 'Mother'), male: tr('父親', 'Father') }
const KID = { female: tr('女兒', 'Daughters'), male: tr('兒子', 'Sons') }
const SEXES: Sex[] = ['female', 'male']
const ILLUSTRATION = tr('教育示意圖，不是真實小貓外觀的預測', 'Educational illustration, not a prediction of a real kitten')

/** 每個基因座選單的說明：這個基因型帶來什麼效果 */
function effect(l: Locus, g: string): string {
  const one = (a: string) => g.split('/').includes(a)
  switch (l) {
    case 'O': return one('O') ? (one('o') ? tr('橘黑相間', 'orange and black') : tr('橘色', 'orange')) : tr('黑色系', 'black series')
    case 'A': return one('A') ? tr('虎斑顯現', 'tabby shows') : tr('素色', 'solid')
    case 'B': return one('B') ? tr('黑', 'black') : one('b') ? tr('巧克力', 'chocolate') : tr('肉桂', 'cinnamon')
    case 'D': return one('D') ? tr('濃色', 'full colour') : tr('稀釋', 'diluted')
    case 'W': return one('WD') ? tr('全白', 'all white') : one('ws') ? tr('有白斑', 'white spotting') : tr('無白斑', 'no white')
    case 'T': return one('Tm') ? tr('鯖魚紋', 'mackerel') : tr('古典紋', 'blotched')
    case 'C': return one('C') ? tr('全身有色', 'coloured all over') : tr('重點色', 'colourpoint')
    case 'L': return one('L') ? tr('短毛', 'short hair') : tr('長毛', 'long hair')
  }
}

const start = (raw: string | undefined, fallback: string, sex: Sex) => {
  try { return parseGenotype(raw ?? fallback, sex) } catch { return parseGenotype(fallback, sex) }
}
const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="border-t border-line p-4 sm:p-5"><h4 className="font-display text-lg font-bold">{title}</h4>{hint && <p className="mt-0.5 text-sm text-ink-2">{hint}</p>}<div className="mt-3">{children}</div></section>
)

export default function Simulator({ input }: PanelProps) {
  const [mother, setMother] = useState(() => start(input?.mother, catGenetics.defaultInput.mother, 'female'))
  const [father, setFather] = useState(() => start(input?.father, catGenetics.defaultInput.father, 'male'))
  const [locus, setLocus] = useState<Locus>(() => LOCI.find((l) => l === input?.locus) ?? 'O')
  const [mode, setMode] = useState<'genotype' | 'phenotype'>(input?.mode === 'phenotype' ? 'phenotype' : 'genotype')
  const [question, setQuestion] = useState<string | null>(null)
  const asked = QUESTIONS.find((q) => q.id === question)
  const { bookById } = useStore()

  return (
    <section aria-label={tr('貓咪遺傳模擬器', 'Cat Genetics Simulator')} data-testid="cat-simulator" className="panel overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div><h3 className="text-lg">{tr('貓咪遺傳模擬器', 'Cat Genetics Simulator')}</h3><p className="text-sm text-ink-2">{tr('簡化模型：八個基因座。假設與限制列在最下方。', 'A simplified model of eight loci. Assumptions and limits are listed at the bottom.')}</p></div>
        <div role="group" aria-label={tr('模式', 'Mode')} className="flex gap-1">
          <button type="button" className="btn" aria-pressed={mode === 'genotype'} onClick={() => setMode('genotype')}>{tr('基因型模式', 'Genotype mode')}</button>
          <button type="button" className="btn" aria-pressed={mode === 'phenotype'} onClick={() => setMode('phenotype')}>{tr('外觀模式', 'Phenotype mode')}</button>
        </div>
      </header>
      {mode === 'phenotype' ? <PhenotypeMode /> : (
        <>
          <Section title={tr('帶著問題試試看', 'Start from a question')}>
            <div className="flex flex-wrap gap-2">{QUESTIONS.map((q) => <button key={q.id} type="button" className="btn h-auto whitespace-normal py-2 text-left" aria-pressed={question === q.id} onClick={() => { setQuestion(q.id); setMother(parseGenotype(q.mother, 'female')); setFather(parseGenotype(q.father, 'male')); setLocus(q.locus) }}><CircleHelp size={15} aria-hidden className="shrink-0" />{q.ask}</button>)}</div>
            {asked && <div role="status" className="mt-3 rounded-xl bg-brass-soft p-4"><p>{asked.answer}</p>{bookById.has(asked.book) && <Link to={`/book/${bookById.get(asked.book)!.slug}`} className="mt-2 inline-block text-sm text-moss-ink underline underline-offset-4">{tr('延伸閱讀：', 'Read more: ')}{bookById.get(asked.book)!.title}</Link>}</div>}
          </Section>
          <Section title={tr('選擇父母', 'Choose the parents')} hint={tr('改變任何一個基因，外觀與下方的機率會立刻更新。', 'Change any gene and the appearance and the probabilities below update at once.')}>
            <div className="grid gap-4 md:grid-cols-2"><Parent value={mother} onChange={setMother} onLocus={setLocus} /><Parent value={father} onChange={setFather} onLocus={setLocus} /></div>
            <button type="button" className="btn btn-ghost mt-3" onClick={() => { const r = catGenetics.randomInput(); setQuestion(null); setMother(parseGenotype(r.mother, 'female')); setFather(parseGenotype(r.father, 'male')) }}><Shuffle size={15} aria-hidden />{tr('隨機父母', 'Random parents')}</button>
          </Section>
          <Square mother={mother} father={father} locus={locus} onLocus={setLocus} />
          <Kittens mother={mother} father={father} />
          <Steps mother={mother} father={father} />
        </>
      )}
      <Notes />
    </section>
  )
}

function Parent({ value, onChange, onLocus }: { value: Genotype; onChange: (g: Genotype) => void; onLocus: (l: Locus) => void }) {
  const name = describePhenotype(phenotypeOf(value))
  return (
    <fieldset className="rounded-xl bg-sunken p-3 sm:p-4" data-testid={`parent-${value.sex}`}>
      <legend className="sr-only">{SEX[value.sex]}</legend>
      <div className="flex items-center gap-3"><CatFigure look={lookOfGenotype(value, value.sex)} label={tr(`${SEX[value.sex]}：${name}`, `${SEX[value.sex]}: ${name}`)} className="h-28 w-24 shrink-0" /><div><p className="font-semibold">{SEX[value.sex]} <span className="font-normal text-ink-2">{value.sex === 'female' ? 'XX' : 'XY'}</span></p><p>{name}</p></div></div>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
        {LOCI.map((l) => (
          <label key={l} className="min-w-0"><span className="block truncate text-sm text-ink-2">{LOCUS_INFO[l].name}</span>
            <select className="input text-sm" value={value[l]} onFocus={() => onLocus(l)} onChange={(e) => onChange({ ...value, [l]: e.target.value })}>{genotypesAt(l, value.sex).map((g) => <option key={g} value={g}>{pairText(g)} {effect(l, g)}</option>)}</select>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Square({ mother, father, locus, onLocus }: { mother: Genotype; father: Genotype; locus: Locus; onLocus: (l: Locus) => void }) {
  const t = punnett(locus, mother[locus], father[locus])
  const info = LOCUS_INFO[locus]
  const list = (g: string) => gametes(g).map((x) => `${alleleText(x.value)}（${fraction(x.p)}）`.replace('（', ' (').replace('）', ')')).join(tr('、', ', '))
  return (
    <Section title={tr('龐尼特方格', 'Punnett square')} hint={tr('每個方格的機率都是 1/4。', 'Each square has a probability of 1/4.')}>
      <div role="group" aria-label={tr('基因座', 'Locus')} className="flex flex-wrap gap-1.5">{LOCI.map((l) => <button key={l} type="button" className="btn min-h-9 px-2.5" aria-pressed={l === locus} onClick={() => onLocus(l)}>{LOCUS_INFO[l].name}</button>)}</div>
      <div className="mt-4 grid items-start gap-5 md:grid-cols-[auto_1fr]">
        <table className="border-separate border-spacing-1.5 text-center" data-testid="punnett">
          <thead><tr><td className="text-xs text-ink-2">{tr('母 ＼ 父', 'Dam \\ Sire')}</td>{t.cols.map((c, i) => <th key={i} scope="col" className="h-10 w-24 rounded-lg bg-sky font-mono text-sky-ink">{alleleText(c)}</th>)}</tr></thead>
          <tbody>{t.rows.map((r, i) => <tr key={i}><th scope="row" className="h-16 w-16 rounded-lg bg-coral-soft font-mono text-coral-ink">{alleleText(r)}</th>{t.cells[i].map((c, j) => <td key={j} className="rounded-lg border border-line bg-surface px-1"><span className="block font-mono font-semibold">{pairText(c.genotype)}</span><span className="block text-xs text-ink-2">{c.sex && `${c.sex === 'male' ? tr('兒子', 'son') : tr('女兒', 'daughter')} · `}{effect(locus, c.genotype)}</span></td>)}</tr>)}</tbody>
        </table>
        <div className="space-y-2 text-[0.95rem]">
          <p>{info.about}</p>
          <p className="text-sm text-ink-2">{tr(`基因 ${info.gene}，位於 ${info.chromosome} 染色體`, `Gene ${info.gene} on chromosome ${info.chromosome}`)}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm"><dt className="text-ink-2">{tr('母親的配子', 'Mother’s gametes')}</dt><dd className="font-mono">{list(mother[locus])}</dd><dt className="text-ink-2">{tr('父親的配子', 'Father’s gametes')}</dt><dd className="font-mono">{list(father[locus])}</dd></dl>
        </div>
      </div>
    </Section>
  )
}

function Kittens({ mother, father }: { mother: Genotype; father: Genotype }) {
  const [sex, setSex] = useState<Sex>('female')
  const [all, setAll] = useState(false)
  const kids = useMemo(() => offspring(mother, father, sex), [mother, father, sex])
  useEffect(() => setAll(false), [kids])
  const shown = all ? kids : kids.slice(0, 8)
  return (
    <Section title={tr('可能的小貓', 'Possible kittens')} hint={tr('主要數字是「已知性別時」的條件機率；每一胎是公是母各以 1/2 計算，括號內是不分性別的整體機率。', 'The main figure is conditional on the kitten’s sex. Each sex counts as 1/2, and the figure in parentheses is the overall probability.')}>
      <div role="group" aria-label={tr('後代性別', 'Sex of the offspring')} className="flex gap-1.5">{SEXES.map((s) => <button key={s} type="button" className="btn" aria-pressed={sex === s} onClick={() => setSex(s)}>{KID[s]}</button>)}</div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="kittens">
        {shown.map((k) => {
          const name = describePhenotype(k.phenotype)
          return (
            <li key={phenotypeKey(k.phenotype)} className="rounded-xl border border-line p-3">
              <div className="flex gap-3"><CatFigure look={lookOf(k.phenotype, phenotypeKey(k.phenotype))} label={name} className="h-24 w-20 shrink-0" />
                <div className="min-w-0 flex-1"><p className="font-medium">{name}</p><p className="mt-1"><b className="font-display text-xl tabular-nums">{percent(k.p)}</b> <span className="text-sm tabular-nums text-ink-2">{fraction(k.p)}（{tr('整體', 'overall')} {percent(k.p / 2)}）</span></p><div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-sunken"><div className="h-full rounded-full bg-moss" style={{ width: `${k.p * 100}%` }} /></div></div></div>
              <details className="mt-2 text-sm"><summary className="text-moss-ink">{tr(`${k.genotypes.length} 種基因型`, plural(k.genotypes.length, 'genotype'))}</summary><ul className="mt-1.5 max-h-48 space-y-1 overflow-auto">{k.genotypes.map((g) => <li key={formatGenotype(g.value)} className="flex justify-between gap-2"><span className="font-mono text-xs leading-5">{LOCI.map((l) => pairText(g.value[l])).join(' ')}</span><span className="shrink-0 tabular-nums text-ink-2">{fraction(g.p)}</span></li>)}</ul></details>
            </li>
          )
        })}
      </ul>
      {kids.length > 8 && <button type="button" className="btn mt-3" onClick={() => setAll(!all)}>{all ? tr('只看機率最高的 8 種', 'Show only the 8 most likely') : tr(`顯示全部 ${kids.length} 種外觀`, `Show all ${kids.length} phenotypes`)}</button>}
      <p className="mt-3 text-sm text-ink-2">{tr('以上機率合計 100%。', 'These probabilities add up to 100%. ')}{ILLUSTRATION}{tr('。機率是每一隻小貓各自的機會，不保證一窩小貓剛好照比例出現。', '. Each probability applies to each kitten separately; a litter need not match the proportions.')}</p>
    </Section>
  )
}

function Steps({ mother, father }: { mother: Genotype; father: Genotype }) {
  const [open, setOpen] = useState(false)
  const raw = { mother: formatGenotype(mother), father: formatGenotype(father) }
  return (
    <div className="border-t border-line p-4 sm:p-5">
      <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown size={16} aria-hidden className={`transition-transform ${open ? 'rotate-180' : ''}`} />{tr('逐步看懂這組父母的遺傳過程', 'Step through the inheritance of this pair')}</button>
      {open && <div className="mt-4"><Player key={`${raw.mother}|${raw.father}`} plugin={catGenetics} input={raw} /></div>}
    </div>
  )
}

// ---------- 外觀模式：只知道外觀，不假設唯一基因型，也不給機率 ----------

type Field = { key: keyof Observation; label: string; options: [string, string][]; when?: (o: Observation) => boolean }
const yes = tr('有', 'Yes'), no = tr('沒有', 'No')
const coloured = (o: Observation) => o.color !== 'white'
const dark = (o: Observation) => coloured(o) && o.color !== 'orange'
const FIELDS: Field[] = [
  { key: 'color', label: tr('主要毛色', 'Main colour'), options: [['black-series', tr('黑、灰、巧克力等', 'Black, grey, chocolate…')], ['orange', tr('橘色或奶油', 'Orange or cream')], ['mosaic', tr('橘黑相間（玳瑁、三花）', 'Orange and black (tortoiseshell, calico)')], ['white', tr('全白', 'All white')]] },
  { key: 'shade', label: tr('黑色系底色', 'Black-series shade'), when: dark, options: [['black', tr('黑／灰', 'Black / grey')], ['chocolate', tr('巧克力／淡紫', 'Chocolate / lilac')], ['cinnamon', tr('肉桂／淡黃褐', 'Cinnamon / fawn')]] },
  { key: 'dilute', label: tr('毛色偏淡（灰、奶油）', 'Diluted (grey, cream)'), when: coloured, options: [['true', yes], ['false', no]] },
  { key: 'agouti', label: tr('黑色系毛上的虎斑', 'Tabby in the black-series fur'), when: dark, options: [['true', yes], ['false', no]] },
  { key: 'pattern', label: tr('虎斑花樣', 'Tabby pattern'), when: coloured, options: [['mackerel', tr('鯖魚紋', 'Mackerel')], ['blotched', tr('古典紋', 'Blotched')]] },
  { key: 'spotting', label: tr('白斑', 'White spotting'), when: coloured, options: [['true', yes], ['false', no]] },
  { key: 'points', label: tr('重點色', 'Colourpoint'), when: coloured, options: [['true', yes], ['false', no]] },
  { key: 'hair', label: tr('毛長', 'Hair length'), options: [['short', tr('短毛', 'Short')], ['long', tr('長毛', 'Long')]] },
]
const example = (c: Compatible, sex: Sex, o: Observation): Phenotype | undefined => c.classes.find((k) => matches(k.phenotype, o) && !(o.color === undefined && k.phenotype.white) && (sex === 'male' || o.color === 'mosaic' || k.phenotype.white || k.phenotype.orange !== 'mosaic'))?.phenotype ?? c.classes[0]?.phenotype

function PhenotypeMode() {
  const [seen, setSeen] = useState<Record<Sex, Observation>>({ female: { color: 'mosaic', spotting: true, hair: 'short' }, male: { color: 'black-series', shade: 'black', dilute: false, agouti: false, spotting: false, points: false, hair: 'short' } })
  const found = useMemo(() => ({ female: compatible('female', seen.female), male: compatible('male', seen.male) }), [seen])
  const kids = useMemo(() => (found.female.count && found.male.count ? { female: possibleOffspring(found.female, found.male, 'female'), male: possibleOffspring(found.female, found.male, 'male') } : null), [found])
  return (
    <>
      <Section title={tr('你看到的父母', 'What you can see')} hint={tr('只填看得到的特徵，不確定就保留「不確定」。', 'Fill in only what you can see. Leave the rest as “Not sure”.')}>
        <div className="grid gap-4 md:grid-cols-2">{SEXES.map((s) => <Observed key={s} sex={s} value={seen[s]} found={found[s]} onChange={(o) => setSeen({ ...seen, [s]: o })} />)}</div>
      </Section>
      {kids && (
        <Section title={tr('可能出現的小貓', 'Kittens that could occur')} hint={tr('這裡刻意不顯示機率。只看外觀無法知道父母是哪一種基因型，也不知道各種基因型有多常見，所以只能列出「可能」與「不可能」。', 'No probabilities are shown here on purpose. Appearance alone reveals neither the parents’ genotypes nor how common each genotype is, so the model can only say what is possible and what is not.')}>
          <div className="grid gap-5 md:grid-cols-2">{SEXES.map((s) => <Possible key={s} title={KID[s]} list={kids[s]} />)}</div>
        </Section>
      )}
    </>
  )
}

function Observed({ sex, value, found, onChange }: { sex: Sex; value: Observation; found: Compatible; onChange: (o: Observation) => void }) {
  const look = example(found, sex, value)
  const set = (key: keyof Observation, raw: string) => {
    const next: Observation = { ...value, [key]: raw === '' ? undefined : raw === 'true' ? true : raw === 'false' ? false : raw }
    // 換了主要毛色後，看不出來的特徵不再當作條件
    for (const f of FIELDS) if (f.when && !f.when(next)) delete next[f.key]
    onChange(next)
  }
  return (
    <fieldset className="min-w-0 rounded-xl bg-sunken p-3 sm:p-4" data-testid={`observed-${sex}`}>
      <legend className="sr-only">{SEX[sex]}</legend>
      <div className="flex items-center gap-3">
        {look ? <CatFigure look={lookOf(look, sex)} label={tr(`${SEX[sex]}的一種可能外觀`, `One possible look of the ${SEX[sex].toLowerCase()}`)} className="h-28 w-24 shrink-0" /> : <span className="grid h-28 w-24 shrink-0 place-items-center rounded-xl border-2 border-dashed border-line font-display text-3xl text-ink-3">?</span>}
        <div><p className="font-semibold">{SEX[sex]}</p>{found.count ? <p data-testid="count">{tr('相容的基因型：', 'Compatible genotypes: ')}<b className="font-display text-xl tabular-nums">{found.count.toLocaleString('en-US')}</b>{tr(' 種', '')}</p> : <p className="text-sm text-coral-ink">{sex === 'male' && value.color === 'mosaic' ? MODEL_NOTES.special[0] : tr('這個模型沒有任何基因型符合這組特徵。', 'No genotype in this model matches these features.')}</p>}</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
        {FIELDS.filter((f) => !f.when || f.when(value)).map((f) => <label key={f.key} className="min-w-0"><span className="block truncate text-sm text-ink-2" title={f.label}>{f.label}</span><select className="input text-sm" value={value[f.key] === undefined ? '' : String(value[f.key])} onChange={(e) => set(f.key, e.target.value)}><option value="">{tr('不確定', 'Not sure')}</option>{f.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>)}
      </div>
      {found.count > 0 && (
        <>
          <p className="mt-4 text-sm font-semibold">{tr('每個基因座可能的基因型', 'Possible genotypes at each locus')}</p>
          <dl className="mt-1 space-y-1 text-sm">{LOCI.map((l) => <div key={l} className="flex gap-2"><dt className="w-28 shrink-0 text-ink-2">{LOCUS_INFO[l].name}</dt><dd className="font-mono">{found.loci[l].map(pairText).join(tr('、', ', '))}</dd></div>)}</dl>
          <AllGenotypes key={JSON.stringify(value)} sex={sex} found={found} />
        </>
      )}
    </fieldset>
  )
}

const PAGE = 50
function AllGenotypes({ sex, found }: { sex: Sex; found: Compatible }) {
  const [page, setPage] = useState(-1)
  const rows = useMemo(() => {
    if (page < 0) return []
    const out: Genotype[] = []
    let i = 0
    for (const g of listCompatible(sex, found)) {
      if (i >= (page + 1) * PAGE) break
      if (i++ >= page * PAGE) out.push(g)
    }
    return out
  }, [sex, found, page])
  const pages = Math.ceil(found.count / PAGE)
  return (
    <div className="mt-3">
      <button type="button" className="btn min-h-9" aria-expanded={page >= 0} onClick={() => setPage(page < 0 ? 0 : -1)}>{page < 0 ? tr('列出全部基因型', 'List every genotype') : tr('收起清單', 'Hide the list')}</button>
      {page >= 0 && <>
        <ol start={page * PAGE + 1} className="mt-2 max-h-64 list-decimal overflow-auto rounded-lg bg-surface py-2 pl-14 pr-2 font-mono text-xs leading-6">{rows.map((g) => <li key={formatGenotype(g)}>{LOCI.map((l) => pairText(g[l])).join(' ')}</li>)}</ol>
        {pages > 1 && <div className="mt-2 flex items-center gap-2 text-sm"><button type="button" className="btn min-h-9" disabled={!page} onClick={() => setPage(page - 1)}>{tr('上一頁', 'Previous')}</button><span className="tabular-nums">{page + 1} / {pages}</span><button type="button" className="btn min-h-9" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>{tr('下一頁', 'Next')}</button></div>}
      </>}
    </div>
  )
}

function Possible({ title, list }: { title: string; list: Phenotype[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, 6)
  return (
    <div>
      <p className="font-semibold">{title}<span className="ml-2 font-normal text-ink-2">{tr(`${list.length} 種外觀`, plural(list.length, 'phenotype'))}</span></p>
      <ul className="mt-2 max-h-96 space-y-1 overflow-auto">{shown.map((p) => <li key={phenotypeKey(p)} className="flex items-center gap-2"><CatFigure look={lookOf(p, phenotypeKey(p))} label="" className="h-12 w-10 shrink-0" /><span className="text-sm">{describePhenotype(p)}</span></li>)}</ul>
      {list.length > 6 && <button type="button" className="btn mt-2 min-h-9" onClick={() => setAll(!all)}>{all ? tr('收起', 'Show fewer') : tr(`顯示全部 ${list.length} 種`, `Show all ${list.length}`)}</button>}
    </div>
  )
}

function Notes() {
  const parts: [string, string[]][] = [
    [tr('模型假設', 'Assumptions'), MODEL_NOTES.assumptions], [tr('尚未納入的基因', 'Genes not included'), MODEL_NOTES.excluded],
    [tr('染色體特殊情況', 'Special chromosome cases'), MODEL_NOTES.special], [tr('無法預測的部分', 'What cannot be predicted'), MODEL_NOTES.unpredictable],
    [tr('基因之間的交互作用', 'Gene interactions'), [
      tr('毛色沒有一條「誰比誰顯性」的總排名。顯性只發生在同一基因座的等位基因之間。', 'There is no single dominance ranking of colours. Dominance only applies between alleles of the same locus.'),
      tr('不同基因座之間是上位作用：Wᴰ 遮蓋所有毛色；橘色毛不受 a/a 影響，所以橘貓總是看得到斑紋；全橘的貓看不出 B 基因座。', 'Between loci the relation is epistasis: Wᴰ masks every colour; orange fur ignores a/a, so orange cats always show some tabby; and a fully orange cat hides its B locus.'),
    ]],
  ]
  return (
    <details className="border-t border-line p-4 sm:p-5"><summary className="font-semibold">{tr('這個模型的假設、範圍與限制', 'Assumptions, scope and limits of this model')}</summary>
      <div className="mt-3 grid gap-4 text-sm md:grid-cols-2">{parts.map(([t, xs]) => <div key={t}><p className="font-semibold">{t}</p><ul className="mt-1 list-disc space-y-1 pl-5 text-ink-2">{xs.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
    </details>
  )
}
