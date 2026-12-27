/** 四選一的一輪題目；競技場與知識小測驗共用。 */
import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ProgressBar, toastError } from '@/app/ui'
import type { TrafficIndex } from '@/atlas/engine'
import { assetUrl, MarkingFigure, SignalFigure, SignImage } from '@/atlas/figures'
import { modeLabel, type Figure, type Question } from '@/atlas/quiz'
import { tr } from '@/core/i18n'
import { DIFFICULTY_LABELS } from '@/core/labels'
import { useStore } from '@/data/store'
import { RoundResult } from './RoundResult'

function Picture({ ix, figure }: { ix: TrafficIndex; figure: Figure }) {
  const alt = tr('題目圖片', 'Question picture')
  if (figure.kind === 'image') return <img src={assetUrl(figure.src)} alt={alt} className="mx-auto max-h-56" />
  if (figure.kind === 'sign') { const s = ix.signs.find((x) => x.id === figure.id); return s ? <SignImage sign={s} className="size-44" alt={alt} /> : null }
  if (figure.kind === 'signal') { const s = ix.signals.find((x) => x.id === figure.id); return s ? <SignalFigure signal={s.meta} phase={s.meta.phases?.[figure.phase]} animate className={s.meta.layout === 'horizontal' ? 'h-24 max-w-full' : 'h-52'} label={alt} /> : null }
  const m = ix.markings.find((x) => x.id === figure.id)
  return m ? <MarkingFigure marking={m.meta} side={ix.sideAt(m.code)?.side} className="w-full max-w-md" label={alt} /> : null
}

export function ChoiceRound({ ix, questions, back, onDone, onAgain }: { ix: TrafficIndex; questions: Question[]; back: string; onDone(): void; onAgain(): void }) {
  const { user, bookById } = useStore()
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const q = questions[i]
  if (!q) return <RoundResult score={score} total={questions.length} back={back} onDone={onDone} onAgain={onAgain} />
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
