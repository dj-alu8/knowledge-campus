// 從書中取出 JavaScript 範例並執行，供各組範例測試共用。
import { readFileSync } from 'node:fs'

type Fn = (...args: any[]) => any

export const loader = (file: string) => (book: string, names: string[]): Record<string, Fn> => {
  const md = readFileSync(`content/books/${book}/${file}`, 'utf8').replace(/\r\n/g, '\n')
  const code = [...md.matchAll(/^```javascript\n([\s\S]*?)^```/gm)].map((m) => m[1]).join('\n')
  return new Function(`${code}\nreturn { ${names.join(', ')} }`)()
}

/** 固定種子的亂數，失敗時可以重現 */
export function seeded(seed: number) {
  const rand = (lo: number, hi: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return lo + (seed % 65521) % (hi - lo + 1)
  }
  return {
    rand,
    array: (n: number, lo = -9, hi = 9) => Array.from({ length: n }, () => rand(lo, hi)),
    sorted: (a: number[]) => [...a].sort((x, y) => x - y),
  }
}
