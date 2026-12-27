/**
 * 內文有沒有提到某個地名。中文沒有詞界，因此排除「較長詞的一部分」（印度洋裡的印度、中國餘數定理裡的中國）；
 * 英文以詞界與大小寫判斷。
 */
const NOT_PLACES = ['印度洋', '印度教', '印度支那', '印度尼西亞', '中非洲', '其中非', '中國餘數', '中國剩餘', '波蘭表示', '波蘭式', '波蘭記法', '波蘭記號']
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const latin = (s: string) => /^[\x20-\x7e\u00c0-\u024f’]+$/.test(s)
const word = (s: string) => (latin(s) ? `(?<![\\p{L}\\p{N}])${escape(s)}(?![\\p{L}\\p{N}])` : escape(s))
const anyOf = (list: string[]) => [...list].sort((a, b) => b.length - a.length).map(word).join('|')

/** others：其他地名；包含目標名稱而且更長的會被排除（巴布亞紐幾內亞之於幾內亞） */
export function mentionTest(names: readonly string[], others: readonly string[] = []): (text: string) => boolean {
  const wanted = [...new Set(names.flatMap((n) => [n, n.replaceAll('台', '臺'), n.replaceAll('臺', '台')]).map((n) => n.trim()))].filter((n) => n.length >= 2)
  if (!wanted.length) return () => false
  const longer = [...NOT_PLACES, ...others].filter((o) => !wanted.includes(o) && wanted.some((n) => o.includes(n)))
  const re = new RegExp(`${longer.length ? `(?:${anyOf(longer)})|` : ''}(${anyOf(wanted)})`, 'gu')
  return (text) => {
    for (const m of text.matchAll(re)) if (m[1]) return true
    return false
  }
}
