/**
 * 知識小測驗的題庫與抽題。每張題卡有固定代碼，作答紀錄與錯題集都以它參照：
 *   sign       沿用競技場的標誌題，代碼相同，兩邊的紀錄互通
 *   side       driving-side:<國家代碼>
 *   heritage   heritage-match:<景點 ID>
 *   boundary   boundary-match:<政權 ID>
 */
import type { QuizBank } from '@/atlas/quiz'
import type { TrafficIndex } from '@/atlas/engine'
import type { Landmark } from '@/atlas/landmarks'
import { tr } from '@/core/i18n'
import type { QuizRecord } from '@/core/quiz-record'
import { shuffle, type Rng } from '@/core/random'
import type { BoundaryName, BoundaryStore } from '@/history/boundaries'
import type { HistoryEntity } from '@/history/engine'
import type { Shape } from '@/history/geo'

export const DECKS = ['sign', 'side', 'heritage', 'boundary'] as const
export type DeckId = (typeof DECKS)[number]
export const DECK_INFO: Record<DeckId, { name: string; hint: string }> = {
  sign: { name: tr('交通標誌辨識', 'Road signs'), hint: tr('看標誌選意思，或從圖中挑出正確的標誌。', 'Pick the meaning of a sign, or pick the sign itself.') },
  side: { name: tr('靠左還是靠右', 'Left or right'), hint: tr('各國行車方向的快問快答，也可以按鍵盤的 ← 與 →。', 'Quick questions on which side each country drives. The ← and → keys work too.') },
  heritage: { name: tr('世界遺產配對', 'Match the World Heritage site'), hint: tr('把照片配上正確的景點。', 'Match each photo to the right site.') },
  boundary: { name: tr('歷史疆界配對', 'Match the historical borders'), hint: tr('看某一年的疆界，認出是哪個政權。', 'Recognise a state from its borders in a given year.') },
}

export interface Card {
  key: string
  deck: DeckId
  /** 題目對應的書；用來顯示名稱與延伸閱讀 */
  bookId?: string
  name: string
  /** 同一輪配對中不可重複，否則會有兩個合理的答案 */
  groups: string[]
  /** side：國家代碼 */
  code?: string
  /** boundary：可以出題的年份，依序嘗試（資料集在期間內可能有空白），以及它在資料集中的名稱 */
  years?: number[]
  refs?: string[]
}

const SIGN_MODES = new Set(['sign-meaning', 'country-sign'])
export const signCards = (bank: QuizBank, ix: TrafficIndex): Card[] =>
  bank.candidates.filter((c) => SIGN_MODES.has(c.mode)).map((c) => {
    const bookId = c.key.slice(c.key.indexOf(':') + 1)
    return { key: c.key, deck: 'sign', bookId, name: ix.byId.get(bookId)?.title ?? bookId, groups: [bookId] }
  })

/** countries：底圖上的國家與地區；沒有行駛方向資料的不出題 */
export const sideCards = (ix: TrafficIndex, countries: readonly { id: string; name: string }[]): Card[] =>
  countries.filter((c) => ix.sideAt(c.id)).map((c) => ({ key: `driving-side:${c.id}`, deck: 'side', code: c.id, name: c.name, groups: [c.id] }))

/** 只用有世界遺產編號（已對照 UNESCO 名錄）與照片的景點 */
export const heritageCards = (all: readonly Landmark[]): Card[] =>
  all.filter((l) => l.unescoId && l.photo).map((l) => ({ key: `heritage-match:${l.id}`, deck: 'heritage', bookId: l.id, name: l.title, groups: l.codes.length ? l.codes : [l.id] }))

/**
 * 每個政權用固定的年份：資料集與條目年代重疊區間的中點；那一年沒有資料時改用前後四分之一處。
 * 畫面只顯示資料集在該年的版本；領土有爭議說明的條目不出題。
 */
export function boundaryCards(entities: readonly HistoryEntity[], names: readonly BoundaryName[]): Card[] {
  const spans = new Map(names.map((n) => [n.key, n]))
  return entities.flatMap((e): Card[] => {
    const refs = e.meta.geometryRefs?.filter((r) => spans.has(r))
    if (!refs?.length || e.meta.disputed) return []
    const n = spans.get(refs[0])!
    const from = Math.max(n.from, e.startYear), to = Math.min(n.to, e.endYear)
    if (from > to) return []
    return [{ key: `boundary-match:${e.id}`, deck: 'boundary', bookId: e.id, name: e.title, groups: refs, years: [0.5, 0.25, 0.75].map((x) => Math.floor(from + (to - from) * x)), refs }]
  })
}

export interface Borders { year: number; shapes: Shape[] }
export async function findBorders(store: Pick<BoundaryStore, 'at'>, card: Card): Promise<Borders | null> {
  for (const year of card.years ?? []) {
    const rows = (await store.at(year)).filter((r) => card.refs!.includes(r.key))
    // 幾何在讀取 shape 時才解碼，陣列要固定下來，畫面才不會重畫
    if (rows.length) return { year, shapes: rows.map((r) => r.shape) }
  }
  return null
}

/** 抽題順序：答錯的優先，其次是沒答過的，最後是最久沒答的。答錯的最多占一半，其餘留給新題目 */
export function pick(cards: readonly Card[], records: readonly QuizRecord[], count: number, rng: Rng = Math.random): Card[] {
  const seen = new Map(records.map((r) => [r.key, r]))
  const mixed = shuffle(cards, rng)
  const wrong = mixed.filter((c) => seen.get(c.key)?.wrong).slice(0, Math.ceil(count / 2))
  const fresh = mixed.filter((c) => !seen.has(c.key))
  const old = mixed.filter((c) => seen.has(c.key) && !wrong.includes(c)).sort((a, b) => seen.get(a.key)!.lastAt.localeCompare(seen.get(b.key)!.lastAt))
  return shuffle([...wrong, ...fresh, ...old].slice(0, count), rng)
}

/** 分成每組 size 張的配對題，同組的答案不會互相混淆；湊不滿時由 all 補足 */
export function boards(wanted: readonly Card[], all: readonly Card[], size: number, rng: Rng = Math.random): Card[][] {
  const out: Card[][] = []
  const fits = (b: readonly Card[], c: Card) => b.every((x) => x.name !== c.name && !x.groups.some((g) => c.groups.includes(g)))
  for (const c of wanted) {
    const room = out.find((b) => b.length < size && fits(b, c))
    if (room) room.push(c)
    else out.push([c])
  }
  const used = new Set(wanted.map((c) => c.key))
  const spare = shuffle(all.filter((c) => !used.has(c.key)), rng)
  for (const b of out) while (b.length < size) {
    const i = spare.findIndex((c) => fits(b, c))
    if (i < 0) break
    b.push(...spare.splice(i, 1))
  }
  // 只有一張就不成配對
  return out.filter((b) => b.length > 1).map((b) => shuffle(b, rng))
}

export interface Score { seen: number; correct: number; answered: number; wrong: Card[] }
export function scoreOf(cards: readonly Card[], records: ReadonlyMap<string, QuizRecord>): Score {
  const s: Score = { seen: 0, correct: 0, answered: 0, wrong: [] }
  for (const c of cards) {
    const r = records.get(c.key)
    if (!r) continue
    s.seen += r.seen
    s.correct += r.correct
    s.answered++
    if (r.wrong) s.wrong.push(c)
  }
  return s
}
