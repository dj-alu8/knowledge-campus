/** 知識小測驗：四種題型、正確率與錯題集。題目全部由館藏與地圖資料產生，見 decks.ts。 */
import { Landmark as LandmarkIcon, Map as MapIcon, MoveHorizontal, RotateCcw, TrafficCone } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { TopBar } from '@/app/Shell'
import { confirmDialog, Loading, toastError, useTitle } from '@/app/ui'
import { toLandmarks } from '@/atlas/landmarks'
import { QuizBank, type Question } from '@/atlas/quiz'
import { useTraffic } from '@/atlas/useTraffic'
import { formatYear } from '@/core/history'
import { tr } from '@/core/i18n'
import { useStore } from '@/data/store'
import { boundaryStore } from '@/history/boundaries'
import { useBaseMap, useHistoryIndex } from '@/history/useHistory'
import { explainLoadError } from '@/pwa/client'
import { ChoiceRound } from './ChoiceRound'
import { boards, boundaryCards, findBorders, type Borders, DECK_INFO, DECKS, heritageCards, pick, scoreOf, sideCards, signCards, type Card, type DeckId } from './decks'
import { MatchRound } from './MatchRound'
import { MiniMap } from './MiniMap'
import { SideRound } from './SideRound'

const ICONS: Record<DeckId, typeof MapIcon> = { sign: TrafficCone, side: MoveHorizontal, heritage: LandmarkIcon, boundary: MapIcon }
const COUNT: Record<DeckId, number> = { sign: 10, side: 12, heritage: 12, boundary: 8 }
const BOARD = 4
const pct = (right: number, all: number) => (all ? `${Math.round((right / all) * 100)}%` : '–')
const POLITIES = new Set(['dynasty', 'historical-polity', 'civilization'])

type Round = { id: number } & ({ deck: 'sign'; questions: Question[] } | { deck: 'side'; cards: Card[] } | { deck: 'heritage'; boards: Card[][] } | { deck: 'boundary'; boards: Card[][]; shapes: Map<string, Borders> })

/** 題目當年的疆界；資料集沒有這個政權時不出題 */
async function loadShapes(sets: Card[][]) {
  const shapes = new Map<string, Borders>()
  for (const c of sets.flat()) {
    const found = await findBorders(boundaryStore, c)
    if (found) shapes.set(c.key, found)
  }
  return { shapes, sets: sets.map((b) => b.filter((c) => shapes.has(c.key))).filter((b) => b.length > 1) }
}

export default function QuizPage() {
  useTitle(tr('知識小測驗', 'Quick Quiz'))
  const ix = useTraffic()
  const history = useHistoryIndex()
  const { base, error, retry } = useBaseMap()
  const { userData, user, published } = useStore()
  const [named, setNamed] = useState(boundaryStore.names.length > 0)
  const [round, setRound] = useState<Round | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    boundaryStore.init().then(() => alive && setNamed(true), () => {})
    return () => { alive = false }
  }, [error])

  const bank = useMemo(() => new QuizBank(ix), [ix])
  const landmarks = useMemo(() => toLandmarks(published), [published])
  const byId = useMemo(() => new Map(landmarks.map((l) => [l.id, l])), [landmarks])
  /** 底圖或疆界名稱還沒載入（或離線而沒有存過）時是 null */
  const decks = useMemo((): Record<DeckId, Card[] | null> => ({
    sign: signCards(bank, ix),
    side: base && sideCards(ix, base.countries),
    heritage: heritageCards(landmarks),
    boundary: base && named ? boundaryCards(history.entities.filter((e) => POLITIES.has(e.type)), boundaryStore.names) : null,
  }), [bank, ix, base, named, landmarks, history])
  const records = useMemo(() => new Map(userData.quiz.map((r) => [r.key, r])), [userData.quiz])
  const scores = useMemo(() => Object.fromEntries(DECKS.map((d) => [d, scoreOf(decks[d] ?? [], records)])) as Record<DeckId, ReturnType<typeof scoreOf>>, [decks, records])
  const total = DECKS.reduce((s, d) => ({ seen: s.seen + scores[d].seen, correct: s.correct + scores[d].correct }), { seen: 0, correct: 0 })
  const wrong = DECKS.flatMap((d) => scores[d].wrong)

  const start = async (deck: DeckId, only?: Card[]) => {
    const all = decks[deck]
    if (!all) return
    const cards = pick(only ?? all, userData.quiz, COUNT[deck])
    const id = Date.now()
    setBusy(true)
    try {
      if (deck === 'sign') setRound({ id, deck, questions: cards.flatMap((c) => bank.build(c.key) ?? []) })
      else if (deck === 'side') setRound({ id, deck, cards })
      else if (deck === 'heritage') setRound({ id, deck, boards: boards(cards, all, BOARD) })
      else {
        const { shapes, sets } = await loadShapes(boards(cards, all, BOARD))
        setRound({ id, deck, boards: sets, shapes })
      }
      window.scrollTo(0, 0)
    } catch (e) {
      toastError(explainLoadError(e))
    } finally {
      setBusy(false)
    }
  }
  const back = tr('回到小測驗', 'Back to the quiz')
  const leave = useCallback(() => setRound(null), [])

  const play = (r: Round): ReactNode => {
    const common = { back, onDone: leave, onAgain: () => void start(r.deck) }
    if (r.deck === 'sign') return <ChoiceRound key={r.id} ix={ix} questions={r.questions} {...common} />
    if (r.deck === 'side') return <SideRound key={r.id} ix={ix} base={base!} cards={r.cards} {...common} />
    if (r.deck === 'heritage') return (
      <MatchRound key={r.id} boards={r.boards} prompt={tr('這些世界遺產分別是哪裡？', 'Which World Heritage sites are these?')} {...common}
        note={(c) => byId.get(c.bookId!)?.country ?? ''}
        picture={(c) => { const p = byId.get(c.bookId!)!.photo!; return <><img src={`${import.meta.env.BASE_URL}${p.src}`} alt={tr('世界遺產照片', 'Photo of a World Heritage site')} className="aspect-[4/3] w-full rounded-lg bg-sunken object-cover" /><span className="block break-words px-1 pt-1 text-xs text-ink-3">{tr('攝影：', 'Photo: ')}{p.author} · {p.licence}</span></> }} />
    )
    return (
      <>
        <MatchRound key={r.id} boards={r.boards} prompt={tr('圖上標示的是哪個政權的疆界？', 'Whose borders are marked on each map?')} {...common}
          note={(c) => history.byId.get(c.bookId!)?.englishTitle ?? ''}
          picture={(c) => { const { year, shapes } = r.shapes.get(c.key)!; return <><MiniMap base={base!} shapes={shapes} label={tr(`${formatYear(year)}的疆界`, `Borders in ${formatYear(year)}`)} /><span className="block px-1 pt-1 text-sm font-semibold">{formatYear(year)}</span></> }} />
        <p className="mt-6 text-xs text-ink-3">{tr('疆界：', 'Boundaries: ')}<Link to="/museum/sources" target="_blank" className="underline">Cliopatria</Link>{tr('（CC BY 4.0），為該年份的資料版本。海岸線為今日位置。', ' (CC BY 4.0), as recorded for that year. Coastlines are modern.')}</p>
      </>
    )
  }

  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('知識小測驗', 'Quick Quiz') }]} />
      <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
        {round ? play(round) : (
          <>
            <h1 className="text-3xl">{tr('知識小測驗', 'Quick Quiz')}</h1>
            <p className="mt-2 max-w-3xl text-ink-2">{tr('幾分鐘複習一輪。答錯的題目會優先再出現，接著是還沒答過的。', 'A few minutes of active recall. Questions you missed come back first, followed by ones you have not seen.')}</p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {DECKS.map((d) => {
                const Icon = ICONS[d], s = scores[d], all = decks[d]
                return (
                  <li key={d} className="panel flex flex-col p-5" data-testid={`deck-${d}`}>
                    <h2 className="flex items-center gap-2 text-xl"><Icon size={20} aria-hidden />{DECK_INFO[d].name}</h2>
                    <p className="mt-1 text-[0.95rem] text-ink-2">{DECK_INFO[d].hint}</p>
                    {all ? <p className="mt-2 text-sm text-ink-3">{tr(`${all.length} 題，答過 ${s.answered} 題`, `${all.length} questions, ${s.answered} answered`)}{s.seen > 0 && tr(`，正確率 ${pct(s.correct, s.seen)}`, `, ${pct(s.correct, s.seen)} correct`)}</p>
                      : error ? <p className="mt-2 text-sm text-coral-ink">{tr('地圖資料無法載入。', 'The map data could not be loaded.')}<button type="button" className="ml-1 underline" onClick={retry}>{tr('重試', 'Retry')}</button></p>
                      : <p className="mt-2 text-sm text-ink-3">{tr('載入地圖資料中…', 'Loading map data…')}</p>}
                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      <button type="button" className="btn btn-primary" disabled={!all?.length || busy} onClick={() => void start(d)} aria-label={tr(`開始${DECK_INFO[d].name}`, `Start: ${DECK_INFO[d].name}`)}>{tr('開始', 'Start')}</button>
                      {s.wrong.length > 0 && <button type="button" className="btn" disabled={busy} onClick={() => void start(d, s.wrong)}><RotateCcw size={15} aria-hidden />{tr(`重做錯題（${s.wrong.length}）`, `Retry missed (${s.wrong.length})`)}</button>}
                    </div>
                  </li>
                )
              })}
            </ul>
            {busy && <Loading />}
            <section className="mt-12" aria-label={tr('測驗紀錄', 'Your record')}>
              <h2 className="text-2xl">{tr('測驗紀錄', 'Your record')}</h2>
              {total.seen === 0 ? <p className="mt-2 text-ink-2">{tr('作答後，這裡會顯示正確率與錯題集。', 'Your accuracy and missed questions appear here once you play.')}</p> : <>
                <p className="mt-2" data-testid="accuracy">{tr(`答過 ${total.seen} 次，正確率 `, `${total.seen} answers, `)}<b>{pct(total.correct, total.seen)}</b>{tr('。', ' correct.')}</p>
                <h3 className="mt-6 text-lg">{tr(`錯題集（${wrong.length}）`, `Missed questions (${wrong.length})`)}</h3>
                {wrong.length === 0 ? <p className="mt-1 text-ink-2">{tr('目前沒有答錯的題目。答對之後，題目會自動移出錯題集。', 'Nothing here right now. A question leaves this list once you answer it correctly.')}</p> : (
                  <ul className="mt-2 divide-y divide-line" data-testid="wrong-list">{wrong.map((c) => {
                    const to = c.bookId ? `/book/${published.find((b) => b.id === c.bookId)?.slug ?? c.bookId}` : ix.countryByCode.has(c.code!) ? `/atlas/country/${c.code}` : undefined
                    return <li key={c.key} className="flex flex-wrap items-baseline gap-x-3 py-2">{to ? <Link to={to} className="underline underline-offset-4">{c.name}</Link> : <span>{c.name}</span>}<span className="text-sm text-ink-3">{DECK_INFO[c.deck].name}</span></li>
                  })}</ul>
                )}
                <button type="button" className="btn btn-ghost mt-4" onClick={() => void confirmDialog({ title: tr('清除測驗紀錄？', 'Clear your quiz record?'), body: tr('正確率與錯題都會歸零，包含挑戰競技場的紀錄，無法復原。', 'Your accuracy and missed questions are erased, including those from the Challenge Arena. This cannot be undone.'), action: tr('清除', 'Clear'), danger: true }).then((ok) => (ok ? user.resetQuiz() : undefined)).catch(toastError)}>{tr('清除紀錄', 'Clear record')}</button>
              </>}
            </section>
            <p className="mt-12 border-t border-line pt-4 text-sm text-ink-3">{tr('行車方向以 Wikidata 與各國交通檔案為準；標誌題只用已對照官方資料的條目；世界遺產已對照 UNESCO 名錄。想練習更多交通題型，請到', 'Driving sides come from Wikidata and the country profiles, sign questions only use entries checked against official texts, and World Heritage sites are checked against the UNESCO list. For more traffic questions, visit the ')}<Link className="underline" to="/arena">{tr('挑戰競技場', 'Challenge Arena')}</Link>{tr('。', '.')}</p>
          </>
        )}
      </div>
    </>
  )
}
