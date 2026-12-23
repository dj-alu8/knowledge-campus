/** 挑戰競技場：目前提供交通測驗。作答紀錄屬於個人資料，與筆記、進度存在同一個地方。 */
import { Check, RotateCcw, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { confirmDialog, ProgressBar, toastError, useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { QUIZ_LEVELS, QUIZ_MODES, SIGN_CATEGORIES, SIGN_CATEGORY_LABELS } from '@/core/traffic'
import { DIFFICULTY_LABELS } from '@/core/labels'
import { useStore } from '@/data/store'
import { liveParams } from '@/history/useHistory'
import { Disclaimer, TrafficTabs } from './common'
import type { TrafficIndex } from './engine'
import { assetUrl, MarkingFigure, SignalFigure, SignImage } from './figures'
import { CONTINENTS } from './layers'
import { modeLabel, QuizBank, type Figure, type Question, type QuizFilter } from './quiz'
import { useTraffic } from './useTraffic'

const ROUND = 10
const pct = (right: number, all: number) => (all ? `${Math.round((right / all) * 100)}%` : '–')

export default function ArenaPage() {
  useTitle(tr('挑戰競技場', 'Challenge Arena'))
  const ix = useTraffic()
  const { userData, user } = useStore()
  const bank = useMemo(() => new QuizBank(ix), [ix])
  const [params, setParams] = useSearchParams()
  const [round, setRound] = useState<Question[] | null>(null)
  const get = (k: string) => params.get(k) || undefined
  const filter: QuizFilter = { mode: QUIZ_MODES.find((m) => m === get('mode')), level: QUIZ_LEVELS.find((l) => l === get('level')), country: get('country'), region: get('region'), category: get('category') }
  const set = (k: string, v: string) => setParams(() => { const n = liveParams(); n.set('topic', 'traffic'); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  const available = bank.pool(filter).length
  const records = userData.quiz
  const wrong = records.filter((r) => r.wrong && bank.candidates.some((c) => c.key === r.key))
  const total = records.reduce((s, r) => ({ seen: s.seen + r.seen, right: s.right + r.correct }), { seen: 0, right: 0 })
  const codes = [...new Set(bank.candidates.map((c) => c.code))]
  const codeOf = useMemo(() => new Map(bank.candidates.map((c) => [c.key, c.code])), [bank])
  const start = (list: Question[]) => { if (list.length) { setRound(list); window.scrollTo(0, 0) } }
  const select = (key: string, label: string, options: [string, string][], all: string) => (
    <label className="text-sm"><span className="label">{label}</span><select className="input" value={options.some(([v]) => v === get(key)) ? get(key) : ''} onChange={(e) => set(key, e.target.value)}><option value="">{all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  )
  const breakdown = (rows: [string, string][], of: (key: string) => string | undefined) => rows.flatMap(([id, label]) => {
    const mine = records.filter((r) => of(r.key) === id)
    const seen = mine.reduce((n, r) => n + r.seen, 0), right = mine.reduce((n, r) => n + r.correct, 0)
    return seen ? [{ id, label, seen, right }] : []
  })
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('挑戰競技場', 'Challenge Arena') }]} />
      <TrafficTabs />
      <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
        {round ? <Round key={round.map((q) => q.key).join()} ix={ix} questions={round} onDone={() => setRound(null)} onAgain={() => start(bank.draw(filter, ROUND))} /> : (
          <>
            <h1 className="text-3xl">{tr('挑戰競技場：交通測驗', 'Challenge Arena: Traffic Quiz')}</h1>
            <p className="mt-2 max-w-3xl text-ink-2">{tr('題目由圖鑑裡已對照官方資料的條目自動產生；待查證的資料與示意圖不會出題。', 'Questions are built from entries checked against official texts. Unverified entries and sketches are never used.')}</p>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {select('mode', tr('題型', 'Question type'), QUIZ_MODES.map((m) => [m, modeLabel(m)]), tr('混合', 'Mixed'))}
              {select('level', tr('難度', 'Level'), QUIZ_LEVELS.map((l) => [l, DIFFICULTY_LABELS[l]]), tr('不限', 'Any'))}
              {select('country', tr('國家', 'Country'), codes.map((c) => [c, ix.countryByCode.get(c)?.name ?? c]), tr('全部', 'All'))}
              {select('region', tr('地區', 'Region'), Object.entries(CONTINENTS).filter(([k]) => codes.some((c) => ix.countryByCode.get(c)?.continent === k)), tr('全世界', 'Worldwide'))}
              {select('category', tr('標誌分類', 'Sign category'), SIGN_CATEGORIES.map((c) => [c, SIGN_CATEGORY_LABELS[c]]), tr('全部', 'All'))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary min-h-12 px-6 text-base" disabled={!available} onClick={() => start(bank.draw(filter, ROUND))}>{tr(`開始 ${Math.min(ROUND, available)} 題`, `Start ${Math.min(ROUND, available)} questions`)}</button>
              <span className="text-sm text-ink-2" role="status">{available ? tr(`符合條件的題目有 ${available} 題`, `${available} questions match`) : tr('沒有符合條件的題目，請放寬條件。', 'No questions match. Try fewer filters.')}</span>
            </div>
            <section className="mt-12" aria-label={tr('個人紀錄', 'Your record')}>
              <h2 className="text-2xl">{tr('個人紀錄', 'Your record')}</h2>
              {total.seen === 0 ? <p className="mt-2 text-ink-2">{tr('作答後，這裡會顯示正確率與錯題。', 'Your accuracy and wrong answers appear here once you play.')}</p> : (
                <>
                  <p className="mt-2" data-testid="accuracy">{tr(`答過 ${total.seen} 次，正確率 `, `${total.seen} answers, `)}<b>{pct(total.right, total.seen)}</b>{tr('。', ' correct.')}</p>
                  <div className="mt-4 grid gap-8 sm:grid-cols-2">
                    {([[tr('題型', 'By type'), breakdown(QUIZ_MODES.map((m) => [m, modeLabel(m)]), (k) => k.split(':')[0])], [tr('國家', 'By country'), breakdown(codes.map((c) => [c, ix.countryByCode.get(c)?.name ?? c]), (k) => codeOf.get(k))]] as const).map(([title, rows]) => (
                      <div key={title}><h3 className="text-lg">{title}</h3><ul className="mt-2 space-y-2 text-sm">{rows.map((r) => <li key={r.id} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3"><span>{r.label}</span><span className="h-2 overflow-hidden rounded-full bg-sunken"><span className="block h-full rounded-full bg-moss" style={{ width: pct(r.right, r.seen) }} /></span><span className="text-right tabular-nums text-ink-2">{r.right}/{r.seen}</span></li>)}</ul></div>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <button type="button" className="btn" disabled={!wrong.length} onClick={() => start(wrong.slice(0, 20).flatMap((r) => bank.build(r.key, filter.level) ?? []))}><RotateCcw size={15} aria-hidden />{tr(`重做錯題（${wrong.length}）`, `Retry wrong answers (${wrong.length})`)}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => void confirmDialog({ title: tr('清除測驗紀錄？', 'Clear your quiz record?'), body: tr('正確率與錯題都會歸零，無法復原。', 'Your accuracy and wrong answers are erased. This cannot be undone.'), action: tr('清除', 'Clear'), danger: true }).then((ok) => (ok ? user.resetQuiz() : undefined)).catch(toastError)}>{tr('清除紀錄', 'Clear record')}</button>
                  </div>
                </>
              )}
            </section>
            <Disclaimer className="mt-12 border-t border-line pt-4" />
          </>
        )}
      </div>
    </>
  )
}

function Picture({ ix, figure }: { ix: TrafficIndex; figure: Figure }) {
  const alt = tr('題目圖片', 'Question picture')
  if (figure.kind === 'image') return <img src={assetUrl(figure.src)} alt={alt} className="mx-auto max-h-56" />
  if (figure.kind === 'sign') { const s = ix.signs.find((x) => x.id === figure.id); return s ? <SignImage sign={s} className="size-44" alt={alt} /> : null }
  if (figure.kind === 'signal') { const s = ix.signals.find((x) => x.id === figure.id); return s ? <SignalFigure signal={s.meta} phase={s.meta.phases?.[figure.phase]} animate className={s.meta.layout === 'horizontal' ? 'h-24 max-w-full' : 'h-52'} label={alt} /> : null }
  const m = ix.markings.find((x) => x.id === figure.id)
  return m ? <MarkingFigure marking={m.meta} side={ix.sideAt(m.code)?.side} className="w-full max-w-md" label={alt} /> : null
}

function Round({ ix, questions, onDone, onAgain }: { ix: TrafficIndex; questions: Question[]; onDone(): void; onAgain(): void }) {
  const { user, bookById } = useStore()
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const q = questions[i]
  if (!q) return (
    <div className="py-10 text-center" data-testid="quiz-result">
      <h1 className="text-3xl">{tr(`答對 ${score} / ${questions.length} 題`, `${score} of ${questions.length} correct`)}</h1>
      <p className="mt-2 text-ink-2">{score === questions.length ? tr('全部答對。', 'All correct.') : tr('答錯的題目已收進錯題本，可以隨時重做。', 'The ones you missed are saved, so you can retry them any time.')}</p>
      <div className="mt-6 flex justify-center gap-2"><button type="button" className="btn btn-primary" onClick={onAgain}>{tr('再來一輪', 'Another round')}</button><button type="button" className="btn" onClick={onDone}>{tr('回到競技場', 'Back to the arena')}</button></div>
    </div>
  )
  const answer = (k: number) => {
    if (picked !== null) return
    setPicked(k)
    if (k === q.answer) setScore(score + 1)
    user.answerQuiz(q.key, k === q.answer).catch(toastError)
  }
  const pictures = q.options.some((o) => o.sign)
  return (
    <div data-testid="quiz-question">
      <div className="flex items-center gap-4 text-sm text-ink-2"><span className="tabular-nums">{i + 1} / {questions.length}</span><ProgressBar value={i / questions.length} className="flex-1" /><button type="button" className="btn btn-ghost" onClick={onDone}>{tr('結束', 'Quit')}</button></div>
      <p className="mt-5 text-sm text-ink-2">{modeLabel(q.mode)} · {DIFFICULTY_LABELS[q.level]}</p>
      <h1 className="mt-1 text-2xl leading-snug">{q.prompt}</h1>
      {q.figure && <div className="mt-5 grid place-items-center rounded-xl bg-sunken p-6"><Picture ix={ix} figure={q.figure} /></div>}
      <div className={`mt-5 grid gap-3 ${pictures ? 'grid-cols-2 sm:grid-cols-4' : ''}`} role="group" aria-label={tr('選項', 'Options')}>
        {q.options.map((o, k) => {
          const right = picked !== null && k === q.answer, bad = picked === k && k !== q.answer
          const s = o.sign ? ix.signs.find((x) => x.id === o.sign) : undefined
          return (
            <button key={k} type="button" aria-disabled={picked !== null} onClick={() => answer(k)} data-right={right || undefined} className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left ${s ? 'flex-col justify-center' : ''} ${right ? 'border-moss bg-moss-soft' : bad ? 'border-coral bg-coral-soft' : picked === null ? 'border-line bg-surface hover:border-ink-3' : 'border-line bg-surface opacity-60'}`}>
              {s ? <SignImage sign={s} className="size-24" alt={tr(`選項 ${k + 1}`, `Option ${k + 1}`)} /> : <span className="flex-1">{o.text}</span>}
              {right && <span className="inline-flex items-center gap-1 text-sm font-semibold text-moss-ink"><Check size={16} aria-hidden />{tr('正確答案', 'Correct')}</span>}
              {bad && <span className="inline-flex items-center gap-1 text-sm font-semibold text-coral-ink"><X size={16} aria-hidden />{tr('你的答案', 'Your answer')}</span>}
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {picked !== null && (
          <div className="panel mt-5 p-5">
            <p className="font-semibold">{picked === q.answer ? tr('答對了。', 'Correct.') : tr('答錯了，這題已加入錯題本。', 'Not quite. This one is saved for review.')}</p>
            <p className="mt-1">{q.explanation}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{q.links.flatMap((id) => { const b = bookById.get(id); return b ? [<Link key={id} to={`/book/${b.slug}`} target="_blank" className="underline underline-offset-4">{b.title}</Link>] : [] })}</p>
            <button type="button" autoFocus className="btn btn-primary mt-4" onClick={() => { setPicked(null); setI(i + 1) }}>{i + 1 < questions.length ? tr('下一題', 'Next question') : tr('看結果', 'See the result')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
