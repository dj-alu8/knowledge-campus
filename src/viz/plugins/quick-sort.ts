import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'quick-sort',
  title: tr('快速排序（Lomuto 分割）', 'Quick Sort (Lomuto partition)'),
  code: [
    { text: 'quicksort(A, lo, hi):', label: 'call' },
    { text: '    if lo ≥ hi: return', label: 'base' },
    { text: '    pivot ← A[hi];  i ← lo', label: 'pivot' },
    { text: '    for j ← lo to hi − 1:', label: 'loop' },
    { text: '        if A[j] < pivot:', label: 'compare' },
    { text: '            swap A[i], A[j];  i ← i + 1', label: 'swap' },
    { text: '    swap A[i], A[hi]', label: 'place' },
    { text: '    quicksort(A, lo, i − 1)', label: 'left' },
    { text: '    quicksort(A, i + 1, hi)', label: 'right' },
  ],
  fields: [{ key: 'array', label: tr('要排序的數列', 'Numbers to sort'), hint: tr('2 到 12 個整數，可以重複', '2 to 12 integers, repeats allowed') }],
  defaultInput: { array: '29, 10, 14, 37, 13, 33, 25, 18' },
  randomInput: (random = Math.random) => ({ array: Array.from({ length: randomInt(random, 7, 10) }, () => randomInt(random, 1, 60)).join(', ') }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const rec = new StepRecorder([tr('比較', 'Comparisons'), tr('交換', 'Swaps')])
    const items = values.map((value, id) => ({ id, value }))
    const done = new Set<number>()
    const stack: string[] = []
    const snap = (code: string, lo: number, hi: number, explanation: string, reason?: string, marks: Record<number, Mark> = {}, vars: { i?: number; j?: number; pivot?: number } = {}) => {
      const all: Record<number, Mark> = {}
      items.forEach((_, k) => { if (done.has(k)) all[k] = 'done'; else if (k < lo || k > hi) all[k] = 'excluded' })
      rec.record({
        code, explanation, reason,
        view: {
          kind: 'array', style: 'bars', items, marks: { ...all, ...marks }, range: lo <= hi ? [lo, hi] : undefined,
          pointers: [...(vars.i === undefined ? [] : [{ index: vars.i, label: 'i' }]), ...(vars.j === undefined ? [] : [{ index: vars.j, label: 'j' }])],
        },
        variables: { lo, hi, pivot: vars.pivot ?? '—', i: vars.i ?? '—', j: vars.j ?? '—' },
        aside: { title: tr('呼叫堆疊（上層在前）', 'Call stack (top first)'), items: [...stack].reverse() },
      })
    }
    const swap = (a: number, b: number) => {
      if (a === b) return
      rec.count(tr('交換', 'Swaps'))
      ;[items[a], items[b]] = [items[b], items[a]]
    }
    const sort = (lo: number, hi: number) => {
      if (lo >= hi) {
        if (lo === hi) {
          done.add(lo)
          snap('base', lo, hi, tr(`區間 [${lo}, ${hi}] 只有一個元素 ${items[lo].value}，它已經在正確的位置。`, `The range [${lo}, ${hi}] has a single element, ${items[lo].value}. It is already in place.`), tr('一個元素不需要排序，這是遞迴的終止條件。', 'A single element needs no sorting. This is the base case of the recursion.'))
        }
        return
      }
      stack.push(`quicksort(${lo}, ${hi})`)
      const pivot = items[hi].value
      let i = lo
      snap('pivot', lo, hi, tr(`處理區間 [${lo}, ${hi}]，選最後一個元素 ${pivot} 作為 pivot。`, `Process the range [${lo}, ${hi}], taking the last element ${pivot} as the pivot.`), tr('i 標記「小於 pivot 區」的下一個空位，一開始這個區域是空的。', 'i marks the next free slot of the “less than pivot” region, which starts out empty.'), { [hi]: 'pivot' }, { i, pivot })
      for (let j = lo; j < hi; j++) {
        rec.count(tr('比較', 'Comparisons'))
        const v = items[j].value
        const smaller = v < pivot
        snap('compare', lo, hi, tr(`比較 A[${j}] = ${v} 與 pivot ${pivot}：${smaller ? `${v} 較小，應該放到左區。` : `${v} 不小於 pivot，留在原地。`}`, `Compare A[${j}] = ${v} with the pivot ${pivot}: ${smaller ? `${v} is smaller and belongs on the left.` : `${v} is not less than the pivot, so it stays.`}`), smaller ? tr('較小的元素要集中到 pivot 的左邊。', 'Smaller elements are gathered to the left of the pivot.') : tr('不動它，它就自然落在 i 與 j 之間的右區。', 'Left alone, it naturally falls into the right region between i and j.'), { [hi]: 'pivot', [j]: 'active' }, { i, j, pivot })
        if (!smaller) continue
        const at = i
        swap(at, j)
        i++
        snap('swap', lo, hi, at === j ? tr(`${v} 已經在左區的邊界上，只要把 i 往右移到 ${i}。`, `${v} is already at the edge of the left region. Just move i right to ${i}.`) : tr(`交換 A[${at}] 與 A[${j}]，再把 i 往右移到 ${i}。`, `Swap A[${at}] and A[${j}], then move i right to ${i}.`), tr('維持不變量：A[lo..i−1] 都小於 pivot，A[i..j] 都不小於 pivot。', 'Invariant kept: A[lo..i−1] are all less than the pivot, A[i..j] are all at least the pivot.'), { [hi]: 'pivot', [at]: 'changed', [j]: 'changed' }, { i, j, pivot })
      }
      swap(i, hi)
      done.add(i)
      snap('place', lo, hi, tr(`把 pivot ${pivot} 放到索引 ${i}，這就是它排序後的最終位置。`, `Put the pivot ${pivot} at index ${i}, its final position in the sorted order.`), tr('左邊都比它小，右邊都不比它小，之後的遞迴不會再動到它。', 'Everything to its left is smaller and nothing to its right is smaller, so the recursion never moves it again.'), { [i]: 'changed' }, { i, pivot })
      sort(lo, i - 1)
      sort(i + 1, hi)
      stack.pop()
    }
    const last = items.length - 1
    snap('call', 0, last, tr(`對 ${items.length} 個元素呼叫快速排序。`, `Call quick sort on ${items.length} elements.`), tr('策略：先讓一個元素就定位，再分別處理它的左右兩側。', 'The plan: put one element in place, then handle its left and right sides separately.'))
    sort(0, last)
    snap('call', 0, last, tr('所有元素都就定位，最外層的呼叫結束，排序完成。', 'Every element is in place and the outermost call returns. Sorting is complete.'))
    return rec.steps
  },
})
