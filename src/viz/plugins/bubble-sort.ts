import { tr } from '@/core/i18n'
import { parseNumbers } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, randomArray, toItems } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'bubble-sort',
  title: tr('泡沫排序', 'Bubble Sort'),
  code: [
    { text: 'for end ← n − 1 down to 1:', label: 'pass' },
    { text: '    swapped ← false', label: 'pass' },
    { text: '    for j ← 0 to end − 1:', label: 'compare' },
    { text: '        if A[j] > A[j + 1]:', label: 'compare' },
    { text: '            swap A[j], A[j + 1];  swapped ← true', label: 'swap' },
    { text: tr('    if not swapped: break      // 已排序', '    if not swapped: break      // already sorted'), label: 'stop' },
    { text: 'return A', label: 'end' },
  ],
  fields: [{ key: 'array', label: tr('要排序的數列', 'Numbers to sort'), hint: tr('2 到 12 個整數，可以重複', '2 to 12 integers, repeats allowed') }],
  defaultInput: { array: '5, 1, 4, 2, 8, 3' },
  randomInput: (random = Math.random) => ({ array: randomArray(random) }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const C = tr('比較', 'Comparisons'), S = tr('交換', 'Swaps')
    const rec = new StepRecorder([C, S])
    const items = toItems(values)
    const n = items.length
    let sortedFrom = n
    const snap = (code: string, explanation: string, reason: string | undefined, marks: Record<number, Mark> = {}, vars: { end?: number; j?: number; swapped?: boolean } = {}) => {
      const all: Record<number, Mark> = {}
      for (let k = sortedFrom; k < n; k++) all[k] = 'done'
      rec.record({
        code, explanation, reason,
        view: arrayView(items, { ...all, ...marks }, vars.j === undefined ? [] : [{ index: vars.j, label: 'j' }, { index: vars.j + 1, label: 'j+1' }], vars.end === undefined ? undefined : [0, vars.end]),
        variables: { end: vars.end ?? '—', j: vars.j ?? '—', swapped: vars.swapped === undefined ? '—' : String(vars.swapped) },
      })
    }
    snap('pass', tr(`開始排序 ${n} 個數字：每一輪把相鄰的兩個數字比大小，大的往右換。`, `Sort ${n} numbers. Each pass compares neighbours and swaps the larger one to the right.`), tr('一輪結束時，這一輪裡最大的數字會「浮」到最右邊。', 'At the end of a pass, the largest number in it has “bubbled” to the right end.'))
    for (let end = n - 1; end >= 1; end--) {
      let swapped = false
      for (let j = 0; j < end; j++) {
        rec.count(C)
        const [a, b] = [items[j].value, items[j + 1].value]
        const out = a > b
        snap('compare', tr(`比較 A[${j}] = ${a} 與 A[${j + 1}] = ${b}。`, `Compare A[${j}] = ${a} with A[${j + 1}] = ${b}.`), out ? tr(`${a} > ${b}，順序反了，要交換。`, `${a} > ${b}: out of order, so swap.`) : tr(`${a} ≤ ${b}，順序正確。相等時不交換，排序才會穩定。`, `${a} ≤ ${b}: in order. Equal values are not swapped, which keeps the sort stable.`), { [j]: 'active', [j + 1]: 'active' }, { end, j, swapped })
        if (!out) continue
        ;[items[j], items[j + 1]] = [items[j + 1], items[j]]
        swapped = true
        rec.count(S)
        snap('swap', tr(`交換後，${a} 往右移了一格。`, `After the swap, ${a} has moved one place right.`), undefined, { [j]: 'changed', [j + 1]: 'changed' }, { end, j, swapped })
      }
      sortedFrom = end
      if (!swapped) {
        sortedFrom = 0
        snap('stop', tr('這一輪完全沒有交換，表示每一對相鄰數字都已經排好，可以提早結束。', 'No swaps in this pass, so every neighbouring pair is in order. Stop early.'), tr('這個檢查讓已排序的輸入只需要一輪，也就是 O(n)。', 'This check makes already-sorted input take a single pass, which is O(n).'), {}, { end, swapped })
        break
      }
      snap('pass', tr(`第 ${n - end} 輪結束，A[${end}] = ${items[end].value} 已就定位。`, `Pass ${n - end} is done. A[${end}] = ${items[end].value} is in its final place.`), tr('下一輪只需要處理它左邊的部分。', 'The next pass only needs to handle the part to its left.'), {}, { end, swapped })
    }
    sortedFrom = 0
    snap('end', tr('排序完成。', 'Sorting is complete.'), undefined)
    return rec.steps
  },
})
