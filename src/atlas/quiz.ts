/**
 * 交通測驗出題。題目只由已對照官方資料的條目產生，題目代碼固定，所以錯題可以重新出題。
 * 「猜國家」與「選標誌」只使用外觀確實不同的標誌：如果另一個選項的國家也使用同樣外觀，就不會出現在選項裡。
 */
import { tr } from '@/core/i18n'
import { QUIZ_MODES, QUIZ_MODE_LABELS, type QUIZ_LEVELS, type QuizMode, type SignCategory } from '@/core/traffic'
import type { Entry, SignEntry, TrafficIndex } from './engine'

export type QuizLevel = (typeof QUIZ_LEVELS)[number]
export type Figure = { kind: 'sign'; id: string } | { kind: 'signal'; id: string; phase: number } | { kind: 'marking'; id: string } | { kind: 'image'; src: string }
export interface Option { text?: string; sign?: string }
export interface Question {
  key: string
  mode: QuizMode
  level: QuizLevel
  /** 題目所屬國家 */
  code: string
  prompt: string
  figure?: Figure
  options: Option[]
  answer: number
  explanation: string
  /** 解說後可以閱讀的書 */
  links: string[]
}
export interface QuizFilter { mode?: QuizMode; level?: QuizLevel; country?: string; region?: string; category?: string }
type Rng = () => number

export const LEVELS_OF: Record<QuizMode, readonly QuizLevel[]> = {
  'sign-meaning': ['beginner', 'intermediate', 'advanced'], 'sign-country': ['intermediate', 'advanced'], 'country-sign': ['beginner', 'intermediate'], 'signal-meaning': ['beginner', 'intermediate'], 'marking-meaning': ['beginner', 'intermediate'], 'similar-signs': ['intermediate', 'advanced'], scenario: ['beginner', 'intermediate', 'advanced'],
}
const shuffle = <T,>(list: readonly T[], rng: Rng): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** 可以拿來出圖片題：已查證，而且有真正的圖檔（示意圖不能考） */
export const quotable = (s: SignEntry): boolean => s.verified && !!s.meta.image && !s.meta.illustration
/** 肉眼可分辨的外觀：外形加上底色。圖案差異不算，因為無法由資料判斷 */
const look = (s: SignEntry) => `${s.meta.shape}|${[...(s.meta.colors ?? [])].sort().join(' ')}`

export interface Candidate { key: string; mode: QuizMode; code: string; category?: string }

export class QuizBank {
  readonly candidates: Candidate[] = []
  private readonly signs: SignEntry[]
  constructor(private readonly ix: TrafficIndex) {
    this.signs = ix.signs.filter(quotable)
    const add = (mode: QuizMode, id: string, code: string, category?: string) => this.candidates.push({ key: `${mode}:${id}`, mode, code, category })
    for (const s of this.signs) {
      const cat = s.meta.category
      add('sign-meaning', s.id, s.code, cat)
      const others = this.different(s)
      if (new Set(others.map((x) => x.code)).size >= 2) add('sign-country', s.id, s.code, cat)
      if (new Set(others.map(look)).size >= 1 && others.length >= 2) add('country-sign', s.id, s.code, cat)
      if (this.confusable(s).length) add('similar-signs', s.id, s.code, cat)
    }
    for (const s of ix.signals) if (s.verified) s.meta.phases?.forEach((_, i) => add('signal-meaning', `${s.id}#${i}`, s.code))
    for (const m of ix.markings) if (m.verified) add('marking-meaning', m.id, m.code)
    for (const q of ix.quiz) if (q.verified && q.meta.options && q.meta.answer !== undefined && q.meta.prompt) add(q.meta.mode ?? 'scenario', q.id, q.code, q.meta.category)
  }

  /** 同一種意義、外觀不同的他國標誌。該國若另有外觀相同的同義標誌則排除 */
  private different(s: SignEntry): SignEntry[] {
    const same = (this.ix.signsBySemantic.get(s.meta.semanticId ?? '') ?? []).filter((x) => x.code !== s.code)
    const alike = new Set(same.filter((x) => look(x) === look(s)).map((x) => x.code))
    return same.filter((x) => quotable(x) && !alike.has(x.code))
  }
  /** 同一國家中意義相近的標誌 */
  private confusable(s: SignEntry): SignEntry[] {
    const near = new Set(this.ix.base.semantics.get(s.meta.semanticId ?? '')?.similar)
    return this.signs.filter((x) => x.code === s.code && x.id !== s.id && x.meta.semanticId !== s.meta.semanticId && (near.has(x.meta.semanticId ?? '') || s.meta.similarSigns?.includes(x.id)))
  }

  pool(f: QuizFilter): Candidate[] {
    return this.candidates.filter((c) => (!f.mode || c.mode === f.mode) && (!f.country || c.code === f.country) && (!f.region || this.ix.countryByCode.get(c.code)?.continent === f.region) && (!f.category || c.category === f.category) && (!f.level || this.levels(c).includes(f.level)))
  }
  private levels(c: Candidate): readonly QuizLevel[] {
    const own = this.ix.byId.get(c.key.slice(c.key.indexOf(':') + 1)) as Entry<{ level?: QuizLevel }> | undefined
    return own?.book.type === 'quiz-question' ? [own.meta.level ?? 'beginner'] : LEVELS_OF[c.mode]
  }

  /** 隨機抽題：不指定題型時先抽題型，避免數量多的標誌題蓋過其他題型 */
  draw(f: QuizFilter, count: number, rng: Rng = Math.random): Question[] {
    const byMode = QUIZ_MODES.map((m) => shuffle(this.pool({ ...f, mode: m }), rng)).filter((l, i) => l.length && (!f.mode || QUIZ_MODES[i] === f.mode))
    const out: Question[] = []
    while (out.length < count && byMode.some((l) => l.length)) {
      for (const list of shuffle(byMode, rng)) {
        const c = list.pop()
        const q = c && this.build(c.key, f.level, rng)
        if (q && out.length < count) out.push(q)
      }
    }
    return out
  }

  /** 由固定代碼重建題目；資料已刪除或不再符合條件時回傳 null */
  build(key: string, level?: QuizLevel, rng: Rng = Math.random): Question | null {
    const mode = key.slice(0, key.indexOf(':')) as QuizMode
    const [id, extra] = key.slice(key.indexOf(':') + 1).split('#')
    if (!this.candidates.some((c) => c.key === key)) return null
    const e = this.ix.byId.get(id)!
    const nation = this.ix.countryByCode.get(e.code)?.name ?? e.code
    const lv: QuizLevel = level && LEVELS_OF[mode].includes(level) ? level : LEVELS_OF[mode][0]
    const make = (right: Option, wrong: Option[], rest: Pick<Question, 'prompt' | 'explanation'> & Partial<Question>): Question | null => {
      if (!wrong.length) return null
      const options = shuffle([right, ...wrong], rng)
      return { key, mode, level: lv, code: e.code, links: [id], ...rest, options, answer: options.indexOf(right) }
    }
    /** 依文字去除重複，且不可與正確答案相同 */
    const distinct = (list: string[], right: string, n: number) => shuffle([...new Set(list)].filter((x) => x !== right), rng).slice(0, n).map((text): Option => ({ text }))

    if (e.book.type === 'quiz-question') {
      const q = this.ix.quiz.find((x) => x.id === id)!
      const right: Option = { text: q.meta.options![q.meta.answer!] }
      return make(right, q.meta.options!.filter((_, i) => i !== q.meta.answer).map((text) => ({ text })), { level: q.meta.level ?? 'beginner', prompt: q.meta.prompt!, explanation: q.meta.explanation ?? q.summary, links: q.meta.relatedIds?.length ? q.meta.relatedIds : [id], figure: q.meta.image ? { kind: 'image', src: q.meta.image } : undefined })
    }
    if (mode === 'signal-meaning') {
      const s = this.ix.signals.find((x) => x.id === id)!, phases = s.meta.phases!, p = phases[Number(extra)]
      const same = phases.filter((x) => x !== p).map((x) => x.meaning)
      const rest = this.ix.signals.filter((x) => x.code === s.code && x.id !== id && x.meta.kind !== s.meta.kind).flatMap((x) => x.meta.phases?.map((y) => y.meaning) ?? [])
      const first = distinct(same, p.meaning, 3)
      return make({ text: p.meaning }, [...first, ...distinct(rest, p.meaning, 3 - first.length)], { figure: { kind: 'signal', id, phase: Number(extra) }, prompt: tr(`${nation}的${s.name}亮成這樣，代表什麼？`, `${nation}, ${s.name.toLowerCase()}: what does this light mean?`), explanation: `${p.label}${tr('：', ': ')}${p.meaning}${tr('', ' ')}${p.action ?? ''}` })
    }
    if (mode === 'marking-meaning') {
      const m = this.ix.markings.find((x) => x.id === id)!
      const rest = this.ix.markings.filter((x) => x.code === m.code && x.id !== id)
      const close = lv === 'intermediate' ? rest.filter((x) => x.meta.pattern === m.meta.pattern) : rest.filter((x) => x.meta.pattern !== m.meta.pattern)
      const first = distinct(close.map((x) => x.summary), m.summary, 3)
      const fill = distinct(rest.map((x) => x.summary).filter((x) => !first.some((y) => y.text === x)), m.summary, 3 - first.length)
      return make({ text: m.summary }, [...first, ...fill], { figure: { kind: 'marking', id }, prompt: tr(`在${nation}看到這種標線，它代表什麼？`, `You see this marking in ${nation}. What does it mean?`), explanation: [m.name, m.summary, m.meta.crossingNote, m.meta.parkingNote].filter(Boolean).join(tr('。', '. ')).replace(/。。/g, '。').replace(/\.\. /g, '. ') })
    }
    const s = this.signs.find((x) => x.id === id)!
    const figure: Figure = { kind: 'sign', id }
    const explanation = `${s.name}${tr('：', ': ')}${s.summary}${tr('', ' ')}${s.action}`
    if (mode === 'sign-country') {
      const others = shuffle([...new Map(this.different(s).map((x) => [x.code, x])).values()], rng).slice(0, 3)
      return make({ text: nation }, others.map((x) => ({ text: this.ix.countryByCode.get(x.code)?.name ?? x.code })), { figure, prompt: tr(`這是「${this.ix.semanticName(s.meta.semanticId!)}」標誌。下列哪個國家或地區使用這種樣式？`, `This sign means “${this.ix.semanticName(s.meta.semanticId!)}”. Which of these places uses this design?`), explanation: tr(`這是${nation}的樣式。選項中的其他地方，同一個意思用的是外形或顏色不同的標誌。`, `This is the design used in ${nation}. The other places listed use a different shape or colours for the same meaning.`), links: [id, ...others.map((x) => x.id)] })
    }
    if (mode === 'country-sign') {
      const seen = new Set<string>()
      const others = shuffle(this.different(s), rng).filter((x) => !seen.has(look(x)) && seen.add(look(x))).slice(0, 3)
      return make({ sign: id }, others.map((x) => ({ sign: x.id })), { prompt: tr(`哪一個是${nation}的「${s.name}」標誌？`, `Which one is the “${s.name}” sign in ${nation}?`), explanation: tr(`這是${nation}使用的樣式。`, `This is the design used in ${nation}.`) + tr('', ' ') + s.summary, links: [id, ...others.map((x) => x.id)] })
    }
    if (mode === 'similar-signs') {
      const others = shuffle(this.confusable(s), rng).slice(0, 3)
      return make({ sign: id }, others.map((x) => ({ sign: x.id })), { prompt: tr(`這些${nation}標誌很像。哪一個是「${s.name}」？`, `These signs in ${nation} look alike. Which one is “${s.name}”?`), explanation, links: [id, ...others.map((x) => x.id)] })
    }
    // 看標誌猜意思：難度決定干擾選項有多接近
    const near = new Set(this.confusable(s).map((x) => x.id))
    const mine = this.signs.filter((x) => x.code === s.code && x.meta.semanticId !== s.meta.semanticId)
    const cat = (x: SignEntry): SignCategory | undefined => x.meta.category
    const similar = mine.filter((x) => near.has(x.id))
    const wanted = lv === 'beginner' ? mine.filter((x) => cat(x) !== cat(s) && !near.has(x.id)) : lv === 'intermediate' ? mine.filter((x) => cat(x) === cat(s) && !near.has(x.id)) : similar
    const right = s.summary
    const first = distinct(wanted.map((x) => x.summary), right, 3)
    const fill = distinct(mine.filter((x) => !near.has(x.id)).map((x) => x.summary).filter((x) => !first.some((y) => y.text === x)), right, 3 - first.length)
    return make({ text: right }, [...first, ...fill], { figure, prompt: tr(`${nation}的這個標誌是什麼意思？`, `What does this sign mean in ${nation}?`), explanation })
  }
}
export const modeLabel = (m: QuizMode) => QUIZ_MODE_LABELS[m]
