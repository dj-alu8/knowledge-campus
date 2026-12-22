import { tr } from '@/core/i18n'
import { parseNumbers } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, randomArray, toItems, type Item } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'merge-sort',
  title: tr('合併排序', 'Merge Sort'),
  code: [
    { text: 'merge_sort(A[lo..hi]):', label: 'call' },
    { text: '    if hi − lo < 1: return', label: 'base' },
    { text: '    mid ← ⌊(lo + hi) / 2⌋', label: 'split' },
    { text: '    merge_sort(A[lo..mid]);  merge_sort(A[mid+1..hi])', label: 'split' },
    { text: '    i ← lo;  j ← mid + 1;  out ← []', label: 'merge' },
    { text: tr('    while 兩邊都還有:', '    while both sides remain:'), label: 'compare' },
    { text: tr('        取 A[i] ≤ A[j] 的較小者放進 out    // 相等取左：穩定', '        move the smaller of A[i] ≤ A[j] to out    // ties go left: stable'), label: 'compare' },
    { text: tr('    out 接上剩下的一邊，寫回 A[lo..hi]', '    append the leftover side to out, write back to A[lo..hi]'), label: 'write' },
  ],
  fields: [{ key: 'array', label: tr('要排序的數列', 'Numbers to sort'), hint: tr('2 到 12 個整數，可以重複', '2 to 12 integers, repeats allowed') }],
  defaultInput: { array: '38, 27, 43, 3, 9, 82, 10' },
  randomInput: (random = Math.random) => ({ array: randomArray(random) }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const C = tr('比較', 'Comparisons'), W = tr('寫回', 'Writes')
    const rec = new StepRecorder([C, W])
    let items = toItems(values)
    const stack: string[] = []
    let out: Item[] = []
    const snap = (code: string, lo: number, hi: number, explanation: string, reason?: string, marks: Record<number, Mark> = {}, pointers: { index: number; label: string }[] = [], mid?: number) => {
      const all: Record<number, Mark> = {}
      items.forEach((_, k) => { if (k < lo || k > hi) all[k] = 'excluded' })
      rec.record({
        code, explanation, reason,
        view: arrayView(items, { ...all, ...marks }, pointers, [lo, hi]),
        variables: { lo, hi, mid: mid ?? '—', out: out.length ? out.map((x) => x.value).join(', ') : '—' },
        aside: { title: tr('呼叫堆疊（上層在前）', 'Call stack (top first)'), items: [...stack].reverse() },
      })
    }
    const sort = (lo: number, hi: number) => {
      stack.push(`merge_sort(${lo}, ${hi})`)
      if (hi - lo < 1) {
        snap('base', lo, hi, tr(`A[${lo}] 只有一個元素，本身就是排好的。`, `A[${lo}] is a single element and already sorted.`), tr('這是遞迴的終止條件。', 'This is the base case of the recursion.'))
        stack.pop()
        return
      }
      const mid = Math.floor((lo + hi) / 2)
      snap('split', lo, hi, tr(`把 [${lo}..${hi}] 切成 [${lo}..${mid}] 與 [${mid + 1}..${hi}]，各自排好再合併。`, `Split [${lo}..${hi}] into [${lo}..${mid}] and [${mid + 1}..${hi}]. Sort each, then merge.`), tr('一直對半切，最多切 ⌈log₂ n⌉ 層。', 'Halving again and again gives at most ⌈log₂ n⌉ levels.'), {}, [], mid)
      sort(lo, mid)
      sort(mid + 1, hi)
      out = []
      let i = lo, j = mid + 1
      const ptr = () => [...(i <= mid ? [{ index: i, label: 'i' }] : []), ...(j <= hi ? [{ index: j, label: 'j' }] : [])]
      const left = (_?: number): Record<number, Mark> => Object.fromEntries(Array.from({ length: hi - lo + 1 }, (_, d) => [lo + d, lo + d <= mid ? 'pivot' : 'active'])) as Record<number, Mark>
      snap('merge', lo, hi, tr(`兩半都排好了，開始合併 [${lo}..${mid}] 與 [${mid + 1}..${hi}]。`, `Both halves are sorted. Merge [${lo}..${mid}] with [${mid + 1}..${hi}].`), tr('兩邊各自由小到大，所以每次只要比較兩邊最前面的元素。', 'Each side runs from small to large, so only the two front elements need comparing.'), left(0), ptr(), mid)
      while (i <= mid && j <= hi) {
        rec.count(C)
        const takeLeft = items[i].value <= items[j].value
        const [a, b] = [items[i].value, items[j].value]
        out.push(takeLeft ? items[i++] : items[j++])
        snap('compare', lo, hi, tr(`比較 ${a} 與 ${b}，把 ${takeLeft ? a : b} 放進 out。`, `Compare ${a} and ${b}; move ${takeLeft ? a : b} to out.`), a === b ? tr('相等時取左邊的，原本在前面的仍在前面，所以合併排序是穩定的。', 'On a tie take the left one, so earlier elements stay earlier. That makes merge sort stable.') : undefined, left(0), ptr(), mid)
      }
      while (i <= mid) out.push(items[i++])
      while (j <= hi) out.push(items[j++])
      items = [...items.slice(0, lo), ...out, ...items.slice(hi + 1)]
      rec.count(W, out.length)
      const merged = Object.fromEntries(out.map((_, d) => [lo + d, 'changed'])) as Record<number, Mark>
      snap('write', lo, hi, tr(`其中一邊用完了，把剩下的直接接上，寫回 [${lo}..${hi}]：${out.map((x) => x.value).join(', ')}。`, `One side ran out; append the rest and write back to [${lo}..${hi}]: ${out.map((x) => x.value).join(', ')}.`), tr('合併需要一塊與區間一樣大的暫存空間，這是合併排序 O(n) 額外空間的來源。', 'Merging needs scratch space as large as the range, which is where merge sort’s O(n) extra space comes from.'), merged, [], mid)
      out = []
      stack.pop()
    }
    snap('call', 0, items.length - 1, tr(`對 ${items.length} 個元素呼叫合併排序。`, `Call merge sort on ${items.length} elements.`), tr('策略：先切開，分別排好，再把兩個排好的部分合併。', 'The plan: split, sort each part, then merge the two sorted parts.'))
    sort(0, items.length - 1)
    snap('call', 0, items.length - 1, tr('最外層的合併完成，整個陣列排好了。', 'The outermost merge is done. The whole array is sorted.'), undefined, Object.fromEntries(items.map((_, k) => [k, 'done'])) as Record<number, Mark>)
    return rec.steps
  },
})
