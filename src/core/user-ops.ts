/**
 * 對個人資料的操作：格式與套用方式。
 * 伺服器（build/account-store.ts）與瀏覽器的離線佇列共用，離線時畫面上的結果才會和補傳後一致。
 */
import { z } from 'zod'
import { randomSuffix } from './ids.ts'
import { mergeUserData } from './merge-user-data.ts'
import { recordAnswer } from './quiz-record.ts'

const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/)
const str = z.string().max(500)

export const favoriteSchema = z.object({ bookId: id, createdAt: str })
export const progressSchema = z.object({
  bookId: id, readChapterIds: z.array(str).max(2000), lastChapterId: str.optional(), startedAt: str, updatedAt: str, completedAt: str.optional(),
})
export const bookmarkSchema = z.object({ id: str, bookId: id, chapterId: str, label: str, createdAt: str })
export const noteSchema = z.object({ id: str, bookId: id, chapterId: str.optional(), content: z.string().max(500_000), createdAt: str, updatedAt: str })
export const quizSchema = z.object({ key: str, seen: z.number().int().min(0), correct: z.number().int().min(0), wrong: z.boolean(), lastAt: str })
export const userDataSchema = z.object({
  favorites: z.array(favoriteSchema), progress: z.array(progressSchema), bookmarks: z.array(bookmarkSchema), notes: z.array(noteSchema),
  quiz: z.array(quizSchema).default([]),
})
export type UserData = z.infer<typeof userDataSchema>

/**
 * 每個操作都可以附上：
 *   opId  固定代碼。回應遺失而重送時，伺服器認得出已經套用過
 *   at    使用者實際操作的時間，只有延後補傳的操作才附上：以這個時間決定新舊，不影響之後在其他裝置的修改
 */
const stamp = { opId: z.string().max(64).optional(), at: z.iso.datetime().optional() }

/** 客戶端送來的每一個操作都重新驗證 */
export const opSchema = z.discriminatedUnion('op', [
  /** on：希望的結果；沒有提供時切換目前的狀態 */
  z.object({ op: z.literal('toggleFavorite'), bookId: id, on: z.boolean().optional(), ...stamp }),
  z.object({ op: z.literal('putProgress'), progress: progressSchema, ...stamp }),
  z.object({ op: z.literal('resetProgress'), bookId: id, ...stamp }),
  z.object({ op: z.literal('toggleBookmark'), bookId: id, chapterId: str, label: str, on: z.boolean().optional(), ...stamp }),
  z.object({ op: z.literal('putNote'), note: noteSchema, ...stamp }),
  z.object({ op: z.literal('deleteNote'), id: str, ...stamp }),
  z.object({ op: z.literal('answerQuiz'), key: str, correct: z.boolean(), ...stamp }),
  z.object({ op: z.literal('resetQuiz'), ...stamp }),
  /** merge：同一筆以較新的為準並保留其餘；replace：整份取代 */
  z.object({ op: z.literal('import'), mode: z.enum(['merge', 'replace']), data: userDataSchema, ...stamp }),
])
export type Op = z.infer<typeof opSchema>

export const emptyUserData = (): UserData => ({ favorites: [], progress: [], bookmarks: [], notes: [], quiz: [] })

const upsert = <T>(list: T[], item: T, same: (x: T) => boolean) => [...list.filter((x) => !same(x)), item]

/** 純函式：套用一個操作到 data，回傳操作結果（例如收藏後的狀態） */
export function applyOp(data: UserData, op: Op, now = new Date().toISOString()): unknown {
  // 裝置的時鐘可能太快；不接受未來的時間，否則之後的修改都會被當成較舊
  const at = op.at && op.at < now ? op.at : now
  /** 補傳的刪除不可刪掉在那之後才發生的修改 */
  const later = (stamp: string) => !!op.at && stamp > at
  switch (op.op) {
    case 'toggleFavorite': {
      const had = data.favorites.some((f) => f.bookId === op.bookId)
      const on = op.on ?? !had
      if (on !== had) data.favorites = on ? [...data.favorites, { bookId: op.bookId, createdAt: at }] : data.favorites.filter((f) => f.bookId !== op.bookId)
      return on
    }
    case 'putProgress': {
      // 補傳的舊進度不可蓋掉其他裝置後來的進度
      const cur = data.progress.find((p) => p.bookId === op.progress.bookId)
      if (cur && later(cur.updatedAt)) return null
      data.progress = upsert(data.progress, op.progress, (p) => p.bookId === op.progress.bookId)
      return null
    }
    case 'resetProgress':
      data.progress = data.progress.filter((p) => p.bookId !== op.bookId || later(p.updatedAt))
      return null
    case 'toggleBookmark': {
      const found = data.bookmarks.find((b) => b.bookId === op.bookId && b.chapterId === op.chapterId)
      const on = op.on ?? !found
      if (on !== !!found) data.bookmarks = found ? data.bookmarks.filter((b) => b !== found) : [...data.bookmarks, { id: op.opId ?? `${Date.now().toString(36)}-${randomSuffix()}`, bookId: op.bookId, chapterId: op.chapterId, label: op.label, createdAt: at }]
      return null
    }
    case 'putNote': {
      const cur = data.notes.find((n) => n.id === op.note.id)
      if (cur && later(cur.updatedAt)) return null
      data.notes = upsert(data.notes, op.note, (n) => n.id === op.note.id)
      return null
    }
    case 'deleteNote':
      data.notes = data.notes.filter((n) => n.id !== op.id || later(n.updatedAt))
      return null
    case 'answerQuiz': {
      const old = data.quiz.find((q) => q.key === op.key)
      const next = recordAnswer(old, op.key, op.correct, at)
      // 次數一定累加；「最近一次答錯」以較晚作答的那次為準
      data.quiz = upsert(data.quiz, old && old.lastAt > at ? { ...next, wrong: old.wrong, lastAt: old.lastAt } : next, (q) => q.key === op.key)
      return null
    }
    case 'resetQuiz':
      data.quiz = data.quiz.filter((q) => later(q.lastAt))
      return null
    case 'import':
      Object.assign(data, op.mode === 'replace' ? structuredClone(op.data) : mergeUserData(data, op.data))
      return null
  }
}
