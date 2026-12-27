/** 配對題：先選一張圖，再選名稱。每張圖只有第一次嘗試計入紀錄。 */
import { Check } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ProgressBar, toastError } from '@/app/ui'
import { tr } from '@/core/i18n'
import { shuffle } from '@/core/random'
import { useStore } from '@/data/store'
import type { Card } from './decks'
import { RoundResult } from './RoundResult'

interface Props {
  boards: Card[][]
  prompt: string
  picture(card: Card): ReactNode
  /** 名稱旁的補充，例如所在國家 */
  note(card: Card): string
  back: string
  onDone(): void
  onAgain(): void
}

export function MatchRound({ boards, prompt, picture, note, back, onDone, onAgain }: Props) {
  const { user, bookById } = useStore()
  const [i, setI] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const [matched, setMatched] = useState<ReadonlySet<string>>(new Set())
  const [missed, setMissed] = useState<ReadonlySet<string>>(new Set())
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  const [score, setScore] = useState(0)
  const board = boards[i]
  const names = useMemo(() => shuffle(board ?? []), [board])
  if (!board) return <RoundResult score={score} total={boards.flat().length} back={back} onDone={onDone} onAgain={onAgain} />

  const numberOf = (key: string) => board.findIndex((c) => c.key === key) + 1
  const choose = (name: Card) => {
    if (matched.has(name.key)) return
    const card = board.find((c) => c.key === active)
    if (!card) return setSaid({ ok: false, text: tr('先選一張圖。', 'Pick a picture first.') })
    const ok = card.key === name.key
    if (!missed.has(card.key)) {
      if (ok) setScore((n) => n + 1)
      user.answerQuiz(card.key, ok).catch(toastError)
    }
    if (ok) {
      setMatched(new Set([...matched, card.key]))
      setActive(board.find((c) => c.key !== card.key && !matched.has(c.key))?.key ?? null)
    } else setMissed(new Set([...missed, card.key]))
    setSaid({ ok, text: ok ? tr(`配對成功：圖 ${numberOf(card.key)} 是${card.name}。`, `Matched: picture ${numberOf(card.key)} is ${card.name}.`) : tr(`圖 ${numberOf(card.key)} 不是${name.name}，再試一次。`, `Picture ${numberOf(card.key)} is not ${name.name}. Try again.`) })
  }
  const done = matched.size === board.length
  const next = () => { setMatched(new Set()); setMissed(new Set()); setActive(null); setSaid(null); setI(i + 1); window.scrollTo(0, 0) }
  return (
    <div data-testid="quiz-question">
      <div className="flex items-center gap-4 text-sm text-ink-2"><span className="tabular-nums">{i + 1} / {boards.length}</span><ProgressBar value={i / boards.length} className="flex-1" /><button type="button" className="btn btn-ghost" onClick={onDone}>{tr('結束', 'Quit')}</button></div>
      <h1 className="mt-5 text-2xl leading-snug">{prompt}</h1>
      <div className="mt-5 grid grid-cols-2 gap-3" role="group" aria-label={tr('圖片', 'Pictures')}>
        {board.map((c, k) => {
          const ok = matched.has(c.key)
          return (
            <button key={c.key} type="button" data-key={c.key} aria-pressed={active === c.key} disabled={ok} onClick={() => { setActive(c.key); setSaid(null) }}
              className={`relative flex flex-col overflow-hidden rounded-xl border-2 p-1.5 text-left ${ok ? 'border-moss bg-moss-soft' : active === c.key ? 'border-ink bg-sunken' : 'border-line bg-surface hover:border-ink-3'}`}>
              {picture(c)}
              <span className="absolute left-3 top-3 grid size-6 place-items-center rounded-full bg-ink text-xs font-bold text-paper"><span className="sr-only">{tr('圖 ', 'Picture ')}</span>{k + 1}</span>
              {ok && <span className="px-1 pt-1 text-sm font-semibold text-moss-ink">{c.name}</span>}
            </button>
          )
        })}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2" role="group" aria-label={tr('名稱', 'Names')}>
        {names.map((c) => {
          const ok = matched.has(c.key)
          return (
            <button key={c.key} type="button" data-key={c.key} disabled={ok} onClick={() => choose(c)} className={`flex min-h-12 items-center gap-2 rounded-xl border-2 px-4 py-2 text-left ${ok ? 'border-moss bg-moss-soft' : 'border-line bg-surface hover:border-ink-3'}`}>
              <span className="flex-1"><span className="font-medium">{c.name}</span><span className="block text-sm text-ink-2">{note(c)}</span></span>
              {ok && <span className="inline-flex items-center gap-1 text-sm font-semibold text-moss-ink"><Check size={16} aria-hidden />{numberOf(c.key)}</span>}
            </button>
          )
        })}
      </div>
      <p aria-live="polite" className={`mt-4 min-h-6 font-semibold ${said && !said.ok ? 'text-coral-ink' : ''}`}>{said?.text ?? (active ? tr(`已選圖 ${numberOf(active)}，接著選名稱。`, `Picture ${numberOf(active)} selected. Now pick a name.`) : tr('先選一張圖，再選名稱。', 'Pick a picture, then a name.'))}</p>
      {done && (
        <div className="panel mt-3 p-5">
          <ul className="space-y-2 text-sm">{board.map((c) => { const b = bookById.get(c.bookId!); return b && <li key={c.key}><Link to={`/book/${b.slug}`} target="_blank" className="font-semibold underline underline-offset-4">{b.title}</Link><span className="text-ink-2">{tr('：', ': ')}{b.summary}</span></li> })}</ul>
          <button type="button" autoFocus className="btn btn-primary mt-4" onClick={next}>{i + 1 < boards.length ? tr('下一組', 'Next set') : tr('看結果', 'See the result')}</button>
        </div>
      )}
    </div>
  )
}
