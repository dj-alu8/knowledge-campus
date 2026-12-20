import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'quick-sort',
  title: '快速排序（Lomuto 分割）',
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
  fields: [{ key: 'array', label: '要排序的數列', hint: '2 到 12 個整數，可以重複' }],
  defaultInput: { array: '29, 10, 14, 37, 13, 33, 25, 18' },
  randomInput: (random = Math.random) => ({ array: Array.from({ length: randomInt(random, 7, 10) }, () => randomInt(random, 1, 60)).join(', ') }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const rec = new StepRecorder(['比較', '交換'])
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
        aside: { title: '呼叫堆疊（上層在前）', items: [...stack].reverse() },
      })
    }
    const swap = (a: number, b: number) => {
      if (a === b) return
      rec.count('交換')
      ;[items[a], items[b]] = [items[b], items[a]]
    }
    const sort = (lo: number, hi: number) => {
      if (lo >= hi) {
        if (lo === hi) {
          done.add(lo)
          snap('base', lo, hi, `區間 [${lo}, ${hi}] 只有一個元素 ${items[lo].value}，它已經在正確的位置。`, '一個元素不需要排序，這是遞迴的終止條件。')
        }
        return
      }
      stack.push(`quicksort(${lo}, ${hi})`)
      const pivot = items[hi].value
      let i = lo
      snap('pivot', lo, hi, `處理區間 [${lo}, ${hi}]，選最後一個元素 ${pivot} 作為 pivot。`, 'i 標記「小於 pivot 區」的下一個空位，一開始這個區域是空的。', { [hi]: 'pivot' }, { i, pivot })
      for (let j = lo; j < hi; j++) {
        rec.count('比較')
        const v = items[j].value
        const smaller = v < pivot
        snap('compare', lo, hi, `比較 A[${j}] = ${v} 與 pivot ${pivot}：${smaller ? `${v} 較小，應該放到左區。` : `${v} 不小於 pivot，留在原地。`}`, smaller ? '較小的元素要集中到 pivot 的左邊。' : '不動它，它就自然落在 i 與 j 之間的右區。', { [hi]: 'pivot', [j]: 'active' }, { i, j, pivot })
        if (!smaller) continue
        const at = i
        swap(at, j)
        i++
        snap('swap', lo, hi, at === j ? `${v} 已經在左區的邊界上，只要把 i 往右移到 ${i}。` : `交換 A[${at}] 與 A[${j}]，再把 i 往右移到 ${i}。`, '維持不變量：A[lo..i−1] 都小於 pivot，A[i..j] 都不小於 pivot。', { [hi]: 'pivot', [at]: 'changed', [j]: 'changed' }, { i, j, pivot })
      }
      swap(i, hi)
      done.add(i)
      snap('place', lo, hi, `把 pivot ${pivot} 放到索引 ${i}，這就是它排序後的最終位置。`, '左邊都比它小，右邊都不比它小，之後的遞迴不會再動到它。', { [i]: 'changed' }, { i, pivot })
      sort(lo, i - 1)
      sort(i + 1, hi)
      stack.pop()
    }
    const last = items.length - 1
    snap('call', 0, last, `對 ${items.length} 個元素呼叫快速排序。`, '策略：先讓一個元素就定位，再分別處理它的左右兩側。')
    sort(0, last)
    snap('call', 0, last, '所有元素都就定位，最外層的呼叫結束，排序完成。')
    return rec.steps
  },
})
