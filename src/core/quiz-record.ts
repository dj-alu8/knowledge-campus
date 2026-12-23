/** 測驗紀錄：每一題一筆，正確率與錯題都由此推得。瀏覽器與本機帳號伺服器共用。 */
export interface QuizRecord {
  /** 題目的固定代碼，例如 sign-meaning:sign-tw-w1 */
  key: string
  seen: number
  correct: number
  /** 最近一次答錯，還在錯題本裡 */
  wrong: boolean
  lastAt: string
}
export const recordAnswer = (old: QuizRecord | undefined, key: string, correct: boolean, at: string): QuizRecord =>
  ({ key, seen: (old?.seen ?? 0) + 1, correct: (old?.correct ?? 0) + (correct ? 1 : 0), wrong: !correct, lastAt: at })
