import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, toItems } from '../shared'
import { definePlugin, type Mark } from '../types'

interface Input { values: number[]; target: number }

export default definePlugin<Input>({
  id: 'linear-search',
  title: tr('線性搜尋', 'Linear Search'),
  code: [
    { text: 'for i ← 0 to n − 1:', label: 'loop' },
    { text: '    if A[i] = target:', label: 'compare' },
    { text: tr('        return i            // 找到就停', '        return i            // stop at the first match'), label: 'found' },
    { text: 'return −1', label: 'fail' },
  ],
  fields: [
    { key: 'array', label: tr('數列（不需要排序）', 'Numbers (need not be sorted)'), hint: tr('1 到 14 個整數', '1 to 14 integers') },
    { key: 'target', label: tr('要找的數字', 'Number to find') },
  ],
  defaultInput: { array: '7, 3, 9, 1, 9, 4, 6', target: '9' },
  randomInput(random = Math.random) {
    const values = Array.from({ length: randomInt(random, 6, 10) }, () => randomInt(random, 1, 20))
    return { array: values.join(', '), target: String(random() < 0.7 ? values[randomInt(random, 0, values.length - 1)] : randomInt(random, 1, 20)) }
  },
  parse(raw) {
    const values = parseNumbers(raw.array, { min: 1, max: 14 })
    const [target] = parseNumbers(raw.target, { min: 1, max: 1 })
    return { values, target }
  },
  run({ values, target }) {
    const C = tr('比較', 'Comparisons')
    const rec = new StepRecorder([C])
    const items = toItems(values)
    const snap = (code: string, explanation: string, reason: string | undefined, i: number | undefined, marks: Record<number, Mark>) => rec.record({
      code, explanation, reason, view: arrayView(items, marks, i === undefined ? [] : [{ index: i, label: 'i' }], undefined, 'cells'), variables: { target, i: i ?? '—' },
    })
    const seen: Record<number, Mark> = {}
    snap('loop', tr(`從最左邊開始，一個一個檢查是不是 ${target}。`, `Start at the left and check each element for ${target}.`), tr('資料沒有排序，所以沒有捷徑：任何位置都可能是答案。', 'The data is not sorted, so there is no shortcut: the answer could be anywhere.'), undefined, {})
    for (let i = 0; i < items.length; i++) {
      rec.count(C)
      const hit = items[i].value === target
      if (hit) {
        snap('found', tr(`A[${i}] = ${target}，找到了，回傳 ${i}。`, `A[${i}] = ${target}. Found it; return ${i}.`), tr(`只用了 ${i + 1} 次比較。後面就算還有相同的值也不再看，回傳的是第一個位置。`, `That took ${i + 1} comparisons. Later copies are not examined; the first position is returned.`), i, { ...seen, [i]: 'done' })
        return rec.steps
      }
      snap('compare', tr(`A[${i}] = ${items[i].value}，不是 ${target}。`, `A[${i}] = ${items[i].value}, not ${target}.`), undefined, i, { ...seen, [i]: 'active' })
      seen[i] = 'excluded'
    }
    snap('fail', tr(`所有 ${items.length} 個元素都看過了，沒有 ${target}，回傳 −1。`, `All ${items.length} elements were checked and none is ${target}. Return −1.`), tr('找不到時一定要看完全部，這是線性搜尋的最壞情況：n 次比較。', 'When the target is missing every element must be checked. This is the worst case: n comparisons.'), undefined, seen)
    return rec.steps
  },
})
