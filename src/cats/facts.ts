/** 每日推薦與隨機冷知識都取自館藏中的書，不另外存一份內容，每一則都能追到參考資料。 */
import type { BookSummary } from '@/core/schema'
import { seeded } from '@/core/random'

export const CAT_COLLECTION = 'cat'
export const catBooks = (books: BookSummary[]) => books.filter((b) => b.collectionIds.includes(CAT_COLLECTION)).sort((a, b) => a.id.localeCompare(b.id))

export interface Fact { text: string; book: BookSummary; myth: boolean }
/** 已有充分證據的說法與常見迷思；尚未確認的假說不拿來當冷知識 */
export const factsOf = (books: BookSummary[]): Fact[] => catBooks(books).flatMap((book) => (book.evidence ?? []).filter((e) => e.level === 'established' || e.level === 'myth').map((e) => ({ text: e.level === 'myth' ? (e.note ?? e.claim) : e.claim, book, myth: e.level === 'myth' })))

function shuffled(list: BookSummary[], round: number): BookSummary[] {
  const r = seeded(`daily:${round}`)
  const order = [...list]
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  return order
}

/** 同一天永遠推薦同一本；每一輪把所有書各推薦一次，換輪時也不會連兩天同一本 */
export function dailyBook(books: BookSummary[], date: Date): BookSummary | undefined {
  const list = catBooks(books)
  if (!list.length) return undefined
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
  const round = Math.floor(day / list.length)
  const order = shuffled(list, round)
  // 只調換前兩本，不影響這一輪的最後一本，所以上一輪不必再往前推算
  if (list.length > 2 && shuffled(list, round - 1)[list.length - 1] === order[0]) [order[0], order[1]] = [order[1], order[0]]
  return order[day % list.length]
}

export function pickFact<T>(facts: T[], previous?: T): T | undefined {
  const rest = facts.length > 1 ? facts.filter((f) => f !== previous) : facts
  return rest[Math.floor(Math.random() * rest.length)]
}
