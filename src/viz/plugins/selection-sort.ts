import { tr } from '@/core/i18n'
import { parseNumbers } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, randomArray, toItems } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'selection-sort',
  title: tr('選擇排序', 'Selection Sort'),
  code: [
    { text: 'for i ← 0 to n − 2:', label: 'start' },
    { text: '    smallest ← i', label: 'start' },
    { text: '    for j ← i + 1 to n − 1:', label: 'compare' },
    { text: '        if A[j] < A[smallest]: smallest ← j', label: 'compare' },
    { text: '    if smallest ≠ i: swap A[i], A[smallest]', label: 'swap' },
    { text: 'return A', label: 'end' },
  ],
  fields: [{ key: 'array', label: tr('要排序的數列', 'Numbers to sort'), hint: tr('2 到 12 個整數，可以重複', '2 to 12 integers, repeats allowed') }],
  defaultInput: { array: '64, 25, 12, 22, 11' },
  randomInput: (random = Math.random) => ({ array: randomArray(random) }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const C = tr('比較', 'Comparisons'), S = tr('交換', 'Swaps')
    const rec = new StepRecorder([C, S])
    const items = toItems(values)
    const n = items.length
    let done = 0
    const snap = (code: string, explanation: string, reason: string | undefined, marks: Record<number, Mark> = {}, vars: { i?: number; j?: number; smallest?: number } = {}) => {
      const all: Record<number, Mark> = {}
      for (let k = 0; k < done; k++) all[k] = 'done'
      rec.record({
        code, explanation, reason,
        view: arrayView(items, { ...all, ...marks }, [...(vars.i === undefined ? [] : [{ index: vars.i, label: 'i' }]), ...(vars.j === undefined ? [] : [{ index: vars.j, label: 'j' }])], vars.i === undefined ? undefined : [vars.i, n - 1]),
        variables: { i: vars.i ?? '—', j: vars.j ?? '—', smallest: vars.smallest === undefined ? '—' : `${vars.smallest}（${items[vars.smallest].value}）` },
      })
    }
    for (let i = 0; i < n - 1; i++) {
      let smallest = i
      snap('start', tr(`第 ${i + 1} 輪：在 A[${i}..${n - 1}] 裡找最小值，先假設是 A[${i}] = ${items[i].value}。`, `Round ${i + 1}: find the minimum of A[${i}..${n - 1}], starting with the guess A[${i}] = ${items[i].value}.`), tr('找到後放到位置 i，左邊就多一個排好的元素。', 'Once found, it goes to position i, and the sorted part on the left grows by one.'), { [i]: 'pivot' }, { i, smallest })
      for (let j = i + 1; j < n; j++) {
        rec.count(C)
        const less = items[j].value < items[smallest].value
        const old = smallest
        if (less) smallest = j
        snap('compare', tr(`比較 A[${j}] = ${items[j].value} 與目前最小值 ${items[old].value}。`, `Compare A[${j}] = ${items[j].value} with the current minimum ${items[old].value}.`), less ? tr(`更小，記住位置 ${j}。只記位置、先不交換。`, `Smaller, so remember position ${j}. Only the position is noted; nothing is swapped yet.`) : tr('沒有更小，繼續看下一個。', 'Not smaller. Move on.'), { [smallest]: 'pivot', [j]: less ? 'changed' : 'active' }, { i, j, smallest })
      }
      if (smallest !== i) {
        ;[items[i], items[smallest]] = [items[smallest], items[i]]
        rec.count(S)
      }
      done = i + 1
      snap('swap', smallest !== i ? tr(`把最小值 ${items[i].value} 換到位置 ${i}。`, `Swap the minimum ${items[i].value} into position ${i}.`) : tr(`最小值本來就在位置 ${i}，不用交換。`, `The minimum is already at position ${i}. No swap needed.`), tr('每輪最多交換一次，所以選擇排序的交換次數很少，但比較次數固定是 n(n−1)/2。', 'At most one swap per round, so selection sort swaps rarely, but always makes n(n−1)/2 comparisons.'), { [i]: 'changed', ...(smallest !== i ? { [smallest]: 'changed' as Mark } : {}) }, { i })
    }
    done = n
    snap('end', tr('剩下最後一個元素自然是最大的，排序完成。', 'The last remaining element must be the largest. Sorting is complete.'), undefined)
    return rec.steps
  },
})
