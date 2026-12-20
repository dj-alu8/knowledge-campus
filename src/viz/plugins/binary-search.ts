import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type Mark } from '../types'

export default definePlugin<{ values: number[]; target: number }>({
  id: 'binary-search',
  title: tr('二元搜尋', 'Binary Search'),
  code: [
    { text: 'lo ← 0, hi ← n − 1', label: 'init' },
    { text: 'while lo ≤ hi:', label: 'loop' },
    { text: '    mid ← lo + ⌊(hi − lo) / 2⌋', label: 'mid' },
    { text: '    if A[mid] = target: return mid', label: 'found' },
    { text: '    if A[mid] < target: lo ← mid + 1', label: 'right' },
    { text: '    else: hi ← mid − 1', label: 'left' },
    { text: 'return −1', label: 'fail' },
  ],
  fields: [
    { key: 'array', label: tr('已排序的陣列', 'Sorted array'), hint: tr('最多 16 個整數，由小到大', 'Up to 16 integers in ascending order') },
    { key: 'target', label: tr('要找的值', 'Value to find') },
  ],
  defaultInput: { array: '2, 5, 8, 12, 16, 23, 38, 45, 56, 72, 91', target: '23' },
  randomInput(random = Math.random) {
    let v = randomInt(random, 1, 8)
    const values = Array.from({ length: randomInt(random, 9, 14) }, () => (v += randomInt(random, 1, 9)))
    const target = random() < 0.75 ? values[randomInt(random, 0, values.length - 1)] : randomInt(random, 1, v + 3)
    return { array: values.join(', '), target: String(target) }
  },
  parse(raw) {
    const values = parseNumbers(raw.array, { max: 16 })
    const i = values.findIndex((v, k) => k > 0 && v < values[k - 1])
    if (i > 0) throw new Error(tr(`二元搜尋需要已排序的資料，但 ${values[i - 1]} 排在 ${values[i]} 前面`, `Binary search needs sorted data, but ${values[i - 1]} comes before ${values[i]}`))
    const [target, extra] = parseNumbers(raw.target, { max: 2 })
    if (extra !== undefined) throw new Error(tr('一次只能找一個值', 'Only one value can be searched at a time'))
    return { values, target }
  },
  run({ values, target }) {
    const rec = new StepRecorder([tr('比較', 'Comparisons'), tr('迴圈次數', 'Iterations')])
    const items = values.map((value, id) => ({ id, value }))
    let lo = 0
    let hi = values.length - 1
    let mid: number | undefined
    const snap = (code: string, explanation: string, reason: string, marks: Record<number, Mark> = {}) => {
      const all: Record<number, Mark> = {}
      values.forEach((_, i) => { if (i < lo || i > hi) all[i] = 'excluded' })
      rec.record({
        code, explanation, reason,
        view: {
          kind: 'array', style: 'cells', items, marks: { ...all, ...marks }, range: lo <= hi ? [lo, hi] : undefined,
          pointers: [{ index: lo, label: 'lo' }, { index: hi, label: 'hi' }, ...(mid === undefined ? [] : [{ index: mid, label: 'mid' }])],
        },
        variables: { target, lo, hi, mid: mid ?? '—', 'A[mid]': mid === undefined ? '—' : values[mid], [tr('剩餘候選', 'Remaining')]: Math.max(0, hi - lo + 1) },
      })
    }
    snap('init', tr(`一開始，${target} 可能在任何位置，所以搜尋範圍是整個陣列。`, `At the start ${target} could be anywhere, so the search range is the whole array.`), tr('迴圈不變量：如果 target 存在，它一定在 [lo, hi] 之內。', 'Loop invariant: if the target exists, it lies within [lo, hi].'))
    while (lo <= hi) {
      rec.count(tr('迴圈次數', 'Iterations'))
      mid = lo + Math.floor((hi - lo) / 2)
      const at = mid
      snap('mid', tr(`取中間位置 mid = ${at}，檢查 A[${at}] = ${values[at]}。`, `Take the middle position mid = ${at} and check A[${at}] = ${values[at]}.`), tr('選中間，是因為無論結果往哪一邊，都能排除大約一半。', 'The middle is chosen because either outcome rules out about half.'), { [at]: 'active' })
      rec.count(tr('比較', 'Comparisons'))
      if (values[at] === target) {
        snap('found', tr(`A[${at}] 正好等於 ${target}，找到了。`, `A[${at}] equals ${target}. Found it.`), tr('不需要再看其他位置，直接回傳索引。', 'There is no need to look anywhere else. Return the index.'), { [at]: 'done' })
        return rec.steps
      }
      rec.count(tr('比較', 'Comparisons'))
      if (values[at] < target) {
        lo = at + 1
        snap('right', tr(`${values[at]} 小於 ${target}，捨棄 mid 與它左邊的所有元素。`, `${values[at]} is less than ${target}, so discard mid and everything to its left.`), tr(`陣列已排序，A[${at}] 左邊的值都不大於 ${values[at]}，不可能是 ${target}。`, `The array is sorted: nothing to the left of A[${at}] exceeds ${values[at]}, so none of it can be ${target}.`))
      } else {
        hi = at - 1
        snap('left', tr(`${values[at]} 大於 ${target}，捨棄 mid 與它右邊的所有元素。`, `${values[at]} is greater than ${target}, so discard mid and everything to its right.`), tr(`陣列已排序，A[${at}] 右邊的值都不小於 ${values[at]}，不可能是 ${target}。`, `The array is sorted: nothing to the right of A[${at}] is below ${values[at]}, so none of it can be ${target}.`))
      }
      mid = undefined
    }
    snap('fail', tr(`lo 已經超過 hi，候選範圍是空的：${target} 不在陣列中。`, `lo has passed hi and the candidate range is empty: ${target} is not in the array.`), tr('每次捨棄都有依據，所以範圍變空就足以證明不存在。', 'Every discard was justified, so an empty range is enough to prove it is absent.'))
    return rec.steps
  },
})
