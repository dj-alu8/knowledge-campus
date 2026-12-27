/** 靠左、靠右快問快答：答對自動換下一題，答錯停下來看說明。 */
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ProgressBar, toastError } from '@/app/ui'
import type { TrafficIndex } from '@/atlas/engine'
import { tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import type { BaseMap } from '@/history/geo'
import type { Card } from './decks'
import { MiniMap } from './MiniMap'
import { RoundResult } from './RoundResult'

type Side = 'left' | 'right'
const SIDES: Record<Side, string> = { left: tr('靠左', 'Left'), right: tr('靠右', 'Right') }
const PAUSE = 900

export function SideRound({ ix, base, cards, back, onDone, onAgain }: { ix: TrafficIndex; base: BaseMap; cards: Card[]; back: string; onDone(): void; onAgain(): void }) {
  const { user } = useStore()
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<Side | null>(null)
  const [score, setScore] = useState(0)
  const card = cards[i]
  const truth = card && ix.sideAt(card.code!)!
  const next = useCallback(() => { setPicked(null); setI((n) => n + 1) }, [])
  const answer = (side: Side) => {
    if (!card || picked) return
    const right = side === truth.side
    setPicked(side)
    if (right) setScore((n) => n + 1)
    user.answerQuiz(card.key, right).catch(toastError)
  }
  const right = picked !== null && picked === truth?.side
  useEffect(() => {
    if (!right) return
    const t = setTimeout(next, PAUSE)
    return () => clearTimeout(t)
  }, [right, next])
  const latest = useRef(answer)
  useEffect(() => { latest.current = answer })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') latest.current('left')
      if (e.key === 'ArrowRight') latest.current('right')
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  if (!card) return <RoundResult score={score} total={cards.length} back={back} onDone={onDone} onAgain={onAgain} />
  const country = base.countryById.get(card.code!)
  const button = (side: Side) => {
    const good = picked !== null && side === truth.side, bad = picked === side && !good
    return (
      <button type="button" aria-disabled={picked !== null} data-right={good || undefined} onClick={() => answer(side)}
        className={`flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 text-lg font-semibold ${good ? 'border-moss bg-moss-soft text-moss-ink' : bad ? 'border-coral bg-coral-soft text-coral-ink' : picked ? 'border-line bg-surface opacity-60' : 'border-line bg-surface hover:border-ink-3'}`}>
        {side === 'left' && <ArrowLeft size={20} aria-hidden />}{SIDES[side]}{side === 'right' && <ArrowRight size={20} aria-hidden />}
      </button>
    )
  }
  return (
    <div data-testid="quiz-question">
      <div className="flex items-center gap-4 text-sm text-ink-2"><span className="tabular-nums">{i + 1} / {cards.length}</span><ProgressBar value={i / cards.length} className="flex-1" /><button type="button" className="btn btn-ghost" onClick={onDone}>{tr('結束', 'Quit')}</button></div>
      <h1 className="mt-5 text-2xl leading-snug">{tr(`${card.name}的車輛靠哪一邊行駛？`, `Which side do they drive on in ${card.name}?`)}</h1>
      {country && <MiniMap base={base} shapes={[country.shape]} label={tr(`${card.name}的位置`, `Where ${card.name} is`)} className="mx-auto mt-4 max-w-md" />}
      <div className="mt-5 grid grid-cols-2 gap-3" role="group" aria-label={tr('選項', 'Options')}>{button('left')}{button('right')}</div>
      <div aria-live="polite" className="mt-4 min-h-24">
        {picked && <>
          <p className="font-semibold">{right ? tr('答對了。', 'Correct.') : tr(`答錯了，${card.name}${SIDES[truth.side]}行駛。`, `Not quite. They drive on the ${truth.side} in ${card.name}.`)}{truth.changed && <span className="font-normal text-ink-2">{tr(`（${truth.changed.slice(0, 4)} 年改為${SIDES[truth.side]}）`, ` (switched to the ${truth.side} in ${truth.changed.slice(0, 4)})`)}</span>}</p>
          {!right && <button type="button" autoFocus className="btn btn-primary mt-3" onClick={next}>{i + 1 < cards.length ? tr('下一題', 'Next question') : tr('看結果', 'See the result')}</button>}
        </>}
      </div>
    </div>
  )
}
