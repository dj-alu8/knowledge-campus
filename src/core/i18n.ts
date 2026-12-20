/**
 * 介面語言。中英文就地成對寫成 `tr('中文', 'English')`。
 *
 * 語言在模組載入時決定一次，切換時重新載入頁面（見 app/LanguageButton）。
 * 因此模組層級的常數與 memo 都可以直接使用 tr()，不會殘留另一種語言。
 * 在 Node（建置、驗證、測試）中沒有 localStorage，固定使用中文。
 */
export type Language = 'zh' | 'en'
export const SETTINGS_KEY = 'kc-settings'

function read(): Language {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(SETTINGS_KEY) ?? '{}') as { language?: unknown }
    return saved.language === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

export const language: Language = read()
export const tr = (zh: string, en: string): string => (language === 'en' ? en : zh)
/** 書名或館藏的英文副標；和主標題相同時不重複顯示 */
export const subtitle = (title: string, english: string): string => (english === title ? '' : english)
/** 排序與日期使用的語系 */
export const locale = tr('zh-Hant-TW', 'en')
/** 英文的單複數；中文不需要 */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

const CJK = /[\u3400-\u9fff]/g
/** 內文是否以中文為主；用來提示「這本書目前只有中文」 */
export function isChinese(text: string): boolean {
  const n = text.match(CJK)?.length ?? 0
  return n >= 2 && n / text.length > 0.1
}
