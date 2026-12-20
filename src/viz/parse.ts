export function parseNumbers(text: string, { min = 1, max }: { min?: number; max: number }): number[] {
  const parts = text.split(/[\s,，、]+/).filter(Boolean)
  const numbers = parts.map(Number)
  const bad = parts.find((_, i) => !Number.isInteger(numbers[i]))
  if (bad !== undefined) throw new Error(`「${bad}」不是整數`)
  if (numbers.length < min) throw new Error(`至少需要 ${min} 個數字`)
  if (numbers.length > max) throw new Error(`最多 ${max} 個數字，畫面才看得清楚`)
  if (numbers.some((n) => Math.abs(n) > 999)) throw new Error('數字請介於 −999 到 999')
  return numbers
}
export const randomInt = (random: () => number, lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1))
