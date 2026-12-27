/**
 * 合併兩份個人資料：同一筆以較新的為準，其餘保留。
 * 伺服器（build/account-store.ts）與還原備份的預覽共用，兩邊的結果才會一致。
 */
import type { QuizRecord } from './quiz-record.ts'

interface Data {
  favorites: { bookId: string; createdAt: string }[]
  progress: { bookId: string; updatedAt: string }[]
  bookmarks: { id: string; bookId: string; chapterId: string; createdAt: string }[]
  notes: { id: string; updatedAt: string }[]
  quiz: QuizRecord[]
}
type Rule<T> = { key(x: T): string; stamp(x: T): string }
export const USER_DATA_RULES: { [K in keyof Data]: Rule<Data[K][number]> } = {
  favorites: { key: (f) => f.bookId, stamp: (f) => f.createdAt },
  progress: { key: (p) => p.bookId, stamp: (p) => p.updatedAt },
  // 書籤以「書＋章節」判斷是否重複
  bookmarks: { key: (b) => `${b.bookId}#${b.chapterId}`, stamp: (b) => b.createdAt },
  notes: { key: (n) => n.id, stamp: (n) => n.updatedAt },
  quiz: { key: (q) => q.key, stamp: (q) => q.lastAt },
}

export function mergeNewer<T>(mine: T[], theirs: T[], { key, stamp }: Rule<T>): T[] {
  const map = new Map(mine.map((x) => [key(x), x]))
  for (const x of theirs) {
    const cur = map.get(key(x))
    if (!cur || stamp(x) > stamp(cur)) map.set(key(x), x)
  }
  return [...map.values()]
}

export function mergeUserData<D extends Data>(mine: D, theirs: D): D {
  const r = USER_DATA_RULES
  return {
    ...mine,
    favorites: mergeNewer(mine.favorites, theirs.favorites, r.favorites),
    progress: mergeNewer(mine.progress, theirs.progress, r.progress),
    bookmarks: mergeNewer(mine.bookmarks, theirs.bookmarks, r.bookmarks),
    notes: mergeNewer(mine.notes, theirs.notes, r.notes),
    quiz: mergeNewer(mine.quiz, theirs.quiz, r.quiz),
  }
}
