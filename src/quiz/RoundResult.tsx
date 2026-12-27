import { tr } from '@/core/i18n'

export function RoundResult({ score, total, back, onDone, onAgain }: { score: number; total: number; back: string; onDone(): void; onAgain(): void }) {
  return (
    <div className="py-10 text-center" data-testid="quiz-result">
      <h1 className="text-3xl">{tr(`答對 ${score} / ${total} 題`, `${score} of ${total} correct`)}</h1>
      <p className="mt-2 text-ink-2">{score === total ? tr('全部答對。', 'All correct.') : tr('答錯的題目已收進錯題集，可以隨時重做。', 'The ones you missed are saved, so you can retry them any time.')}</p>
      <div className="mt-6 flex justify-center gap-2"><button type="button" className="btn btn-primary" onClick={onAgain}>{tr('再來一輪', 'Another round')}</button><button type="button" className="btn" onClick={onDone}>{back}</button></div>
    </div>
  )
}
