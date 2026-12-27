/** 挑戰競技場：目前提供交通測驗。作答紀錄屬於個人資料，與筆記、進度存在同一個地方。 */
import { RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { TopBar } from '@/app/Shell'
import { confirmDialog, toastError, useTitle } from '@/app/ui'
import { useUrlState } from '@/app/url'
import { tr } from '@/core/i18n'
import { QUIZ_LEVELS, QUIZ_MODES, SIGN_CATEGORIES, SIGN_CATEGORY_LABELS } from '@/core/traffic'
import { DIFFICULTY_LABELS } from '@/core/labels'
import { useStore } from '@/data/store'
import { ChoiceRound } from '@/quiz/ChoiceRound'
import { Disclaimer } from './common'
import { TrafficTabs } from './TrafficTabs'
import { CONTINENTS } from './layers'
import { modeLabel, QuizBank, type Question, type QuizFilter } from './quiz'
import { useTraffic } from './useTraffic'

const ROUND = 10
const pct = (right: number, all: number) => (all ? `${Math.round((right / all) * 100)}%` : '–')

export default function ArenaPage() {
  useTitle(tr('挑戰競技場', 'Challenge Arena'))
  const ix = useTraffic()
  const { userData, user } = useStore()
  const bank = useMemo(() => new QuizBank(ix), [ix])
  const { params, set } = useUrlState()
  const [round, setRound] = useState<Question[] | null>(null)
  const get = (k: string) => params.get(k) || undefined
  const filter: QuizFilter = { mode: QUIZ_MODES.find((m) => m === get('mode')), level: QUIZ_LEVELS.find((l) => l === get('level')), country: get('country'), region: get('region'), category: get('category') }
  const available = bank.pool(filter).length
  // 知識小測驗的其他題型不屬於交通測驗，不計入這裡
  const records = userData.quiz.filter((r) => (QUIZ_MODES as readonly string[]).includes(r.key.split(':')[0]))
  const wrong = records.filter((r) => r.wrong && bank.candidates.some((c) => c.key === r.key))
  const total = records.reduce((s, r) => ({ seen: s.seen + r.seen, right: s.right + r.correct }), { seen: 0, right: 0 })
  const codes = [...new Set(bank.candidates.map((c) => c.code))]
  const codeOf = useMemo(() => new Map(bank.candidates.map((c) => [c.key, c.code])), [bank])
  const start = (list: Question[]) => { if (list.length) { setRound(list); window.scrollTo(0, 0) } }
  const select = (key: string, label: string, options: [string, string][], all: string) => (
    <label className="text-sm"><span className="label">{label}</span><select className="input" value={options.some(([v]) => v === get(key)) ? get(key) : ''} onChange={(e) => set({ topic: 'traffic', [key]: e.target.value })}><option value="">{all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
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
        {round ? <ChoiceRound key={round.map((q) => q.key).join()} ix={ix} questions={round} back={tr('回到競技場', 'Back to the arena')} onDone={() => setRound(null)} onAgain={() => start(bank.draw(filter, ROUND))} /> : (
          <>
            <h1 className="text-3xl">{tr('挑戰競技場：交通測驗', 'Challenge Arena: Traffic Quiz')}</h1>
            <p className="mt-2 max-w-3xl text-ink-2">{tr('題目由圖鑑裡已對照官方資料的條目自動產生；待查證的資料與示意圖不會出題。', 'Questions are built from entries checked against official texts. Unverified entries and sketches are never used.')}</p>
            <p className="mt-2 text-sm"><Link to="/quiz" className="underline underline-offset-4">{tr('也試試知識小測驗：世界遺產、歷史疆界與各國行車方向', 'Also try the Quick Quiz: World Heritage, historical borders and driving sides')}</Link></p>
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
                    <button type="button" className="btn btn-ghost" onClick={() => void confirmDialog({ title: tr('清除測驗紀錄？', 'Clear your quiz record?'), body: tr('正確率與錯題都會歸零，包含知識小測驗的紀錄，無法復原。', 'Your accuracy and wrong answers are erased, including those from the Quick Quiz. This cannot be undone.'), action: tr('清除', 'Clear'), danger: true }).then((ok) => (ok ? user.resetQuiz() : undefined)).catch(toastError)}>{tr('清除紀錄', 'Clear record')}</button>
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
