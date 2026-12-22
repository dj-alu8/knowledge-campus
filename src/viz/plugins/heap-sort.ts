import { tr } from '@/core/i18n'
import { parseNumbers } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, randomArray, toItems } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'heap-sort',
  title: tr('堆積排序', 'Heap Sort'),
  code: [
    { text: 'sift_down(i, size):', label: 'sift' },
    { text: '    child ← 2i + 1;  ' + tr('若右子較大改用右子', 'use the right child if larger'), label: 'sift' },
    { text: '    if A[i] ≥ A[child]: return', label: 'stop' },
    { text: '    swap A[i], A[child];  i ← child', label: 'swap' },
    { text: tr('for i ← ⌊n/2⌋ − 1 down to 0: sift_down(i, n)   // 建堆', 'for i ← ⌊n/2⌋ − 1 down to 0: sift_down(i, n)   // build heap'), label: 'build' },
    { text: 'for end ← n − 1 down to 1:', label: 'extract' },
    { text: tr('    swap A[0], A[end]          // 最大值放到尾端', '    swap A[0], A[end]          // move the max to the end'), label: 'extract' },
    { text: '    sift_down(0, end)', label: 'extract' },
    { text: 'return A', label: 'end' },
  ],
  fields: [{ key: 'array', label: tr('要排序的數列', 'Numbers to sort'), hint: tr('2 到 12 個整數，可以重複', '2 to 12 integers, repeats allowed') }],
  defaultInput: { array: '4, 10, 3, 5, 1, 8, 7' },
  randomInput: (random = Math.random) => ({ array: randomArray(random) }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const C = tr('比較', 'Comparisons'), S = tr('交換', 'Swaps')
    const rec = new StepRecorder([C, S])
    const items = toItems(values)
    const n = items.length
    let size = n
    const levels = () => {
      const rows: string[] = []
      for (let start = 0, w = 1; start < size; start += w, w *= 2) rows.push(items.slice(start, Math.min(size, start + w)).map((x) => x.value).join('  '))
      return rows
    }
    const snap = (code: string, explanation: string, reason?: string, marks: Record<number, Mark> = {}, pointers: { index: number; label: string }[] = []) => {
      const all: Record<number, Mark> = {}
      for (let k = size; k < n; k++) all[k] = 'done'
      rec.record({
        code, explanation, reason,
        view: arrayView(items, { ...all, ...marks }, pointers, size > 0 ? [0, size - 1] : undefined),
        variables: { [tr('堆積大小', 'heap size')]: size },
        aside: { title: tr('堆積的每一層（根在最上面）', 'Heap levels (root on top)'), items: levels() },
      })
    }
    const sift = (start: number) => {
      let i = start
      for (;;) {
        let child = 2 * i + 1
        if (child >= size) {
          snap('stop', tr(`A[${i}] = ${items[i].value} 沒有子節點，停止下沉。`, `A[${i}] = ${items[i].value} has no children. Stop sinking.`), undefined, { [i]: 'pivot' }, [{ index: i, label: 'i' }])
          return
        }
        if (child + 1 < size) {
          rec.count(C)
          if (items[child + 1].value > items[child].value) child++
        }
        rec.count(C)
        snap('sift', tr(`A[${i}] = ${items[i].value} 與較大的子節點 A[${child}] = ${items[child].value} 比較。`, `Compare A[${i}] = ${items[i].value} with its larger child A[${child}] = ${items[child].value}.`), tr(`索引 i 的子節點在 2i + 1 與 2i + 2，不需要額外的指標。`, 'The children of index i are at 2i + 1 and 2i + 2, so no pointers are needed.'), { [i]: 'pivot', [child]: 'active' }, [{ index: i, label: 'i' }, { index: child, label: 'child' }])
        if (items[i].value >= items[child].value) {
          snap('stop', tr(`${items[i].value} 不比子節點小，這個子樹已經是最大堆積。`, `${items[i].value} is not smaller than its child, so this subtree is a max-heap.`), undefined, { [i]: 'pivot' }, [{ index: i, label: 'i' }])
          return
        }
        ;[items[i], items[child]] = [items[child], items[i]]
        rec.count(S)
        snap('swap', tr(`交換，讓較大的 ${items[i].value} 上浮、${items[child].value} 繼續往下沉。`, `Swap: the larger ${items[i].value} rises and ${items[child].value} keeps sinking.`), undefined, { [i]: 'changed', [child]: 'changed' }, [{ index: child, label: 'i' }])
        i = child
      }
    }
    snap('build', tr('先把陣列整理成最大堆積：每個父節點都不小於它的子節點。', 'First arrange the array into a max-heap: every parent is at least as large as its children.'), tr('從最後一個有子節點的位置往前，逐一讓它下沉。', 'Starting from the last node with children and moving left, sink each one.'))
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i)
    snap('build', tr(`建堆完成，最大值 ${items[0].value} 在根（索引 0）。`, `The heap is built. The maximum ${items[0].value} is at the root (index 0).`), tr('建堆總共只需要 O(n) 時間。', 'Building the heap takes only O(n) time in total.'), { 0: 'pivot' })
    for (let end = n - 1; end >= 1; end--) {
      ;[items[0], items[end]] = [items[end], items[0]]
      rec.count(S)
      size = end
      snap('extract', tr(`把最大值 ${items[end].value} 換到尾端索引 ${end}，堆積縮小一格。`, `Swap the maximum ${items[end].value} to the end at index ${end}. The heap shrinks by one.`), tr('換上來的元素可能太小，要讓它下沉來恢復堆積性質。', 'The element swapped to the root may be too small, so it must sink to restore the heap.'), { 0: 'changed' })
      sift(0)
    }
    size = 0
    snap('end', tr('堆積用完，陣列由小到大排好了。', 'The heap is empty and the array is sorted in ascending order.'), tr('每次取出最大值要 O(log n)，總共 O(n log n)，而且只用 O(1) 額外空間。', 'Each extraction costs O(log n), for O(n log n) in total, with O(1) extra space.'))
    return rec.steps
  },
})
