import { tr } from '@/core/i18n'
import { parseNumbers } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, randomArray, toItems } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'insertion-sort',
  title: tr('插入排序', 'Insertion Sort'),
  code: [
    { text: 'for i ← 1 to n − 1:', label: 'pick' },
    { text: '    key ← A[i];  j ← i − 1', label: 'pick' },
    { text: '    while j ≥ 0 and A[j] > key:', label: 'compare' },
    { text: tr('        A[j + 1] ← A[j];  j ← j − 1     // 右移', '        A[j + 1] ← A[j];  j ← j − 1     // shift right'), label: 'shift' },
    { text: '    A[j + 1] ← key', label: 'insert' },
    { text: 'return A', label: 'end' },
  ],
  fields: [{ key: 'array', label: tr('要排序的數列', 'Numbers to sort'), hint: tr('2 到 12 個整數，可以重複', '2 to 12 integers, repeats allowed') }],
  defaultInput: { array: '12, 11, 13, 5, 6, 7' },
  randomInput: (random = Math.random) => ({ array: randomArray(random) }),
  parse: (raw) => parseNumbers(raw.array, { min: 2, max: 12 }),
  run(values) {
    const C = tr('比較', 'Comparisons'), M = tr('移動', 'Moves')
    const rec = new StepRecorder([C, M])
    const items = toItems(values)
    const n = items.length
    let sortedTo = 0
    const snap = (code: string, explanation: string, reason: string | undefined, marks: Record<number, Mark> = {}, vars: { i?: number; j?: number; key?: number } = {}) => {
      const all: Record<number, Mark> = {}
      for (let k = 0; k <= sortedTo; k++) all[k] = 'done'
      rec.record({
        code, explanation, reason,
        view: arrayView(items, { ...all, ...marks }, [...(vars.i === undefined ? [] : [{ index: vars.i, label: 'i' }]), ...(vars.j === undefined ? [] : [{ index: vars.j, label: 'j' }])]),
        variables: { i: vars.i ?? '—', j: vars.j ?? '—', key: vars.key ?? '—' },
      })
    }
    snap('pick', tr('最左邊的一個元素自己就是排好的。接下來把右邊的元素一個一個插進左邊。', 'The leftmost element alone is already sorted. Now insert the elements on the right into it, one by one.'), tr('像整理手上的撲克牌：每拿到一張，就插到正確位置。', 'Like sorting playing cards in your hand: put each new card where it belongs.'))
    for (let i = 1; i < n; i++) {
      const key = items[i]
      let j = i - 1
      snap('pick', tr(`拿起 A[${i}] = ${key.value}，要把它插進左邊已排好的 ${i} 個元素裡。`, `Pick up A[${i}] = ${key.value} and insert it into the ${i} sorted elements on its left.`), undefined, { [i]: 'pivot' }, { i, j, key: key.value })
      while (j >= 0) {
        rec.count(C)
        const bigger = items[j].value > key.value
        snap('compare', tr(`比較 A[${j}] = ${items[j].value} 與 key = ${key.value}。`, `Compare A[${j}] = ${items[j].value} with key = ${key.value}.`), bigger ? tr('它比 key 大，要往右讓出位置。', 'It is larger than the key, so it moves right to make room.') : tr('它不比 key 大，key 就該放在它的右邊。用 > 而不是 ≥，相等的元素不會互換順序。', 'It is not larger than the key, so the key goes just to its right. Using > rather than ≥ keeps equal elements in order.'), { [j]: 'active', [j + 1]: 'pivot' }, { i, j, key: key.value })
        if (!bigger) break
        ;[items[j + 1], items[j]] = [items[j], items[j + 1]]
        rec.count(M)
        snap('shift', tr(`${items[j + 1].value} 右移一格。`, `${items[j + 1].value} shifts one place right.`), undefined, { [j + 1]: 'changed', [j]: 'pivot' }, { i, j, key: key.value })
        j--
      }
      sortedTo = i
      snap('insert', tr(`把 ${key.value} 放在索引 ${j + 1}。現在 A[0..${i}] 已排好。`, `Place ${key.value} at index ${j + 1}. A[0..${i}] is now sorted.`), j + 1 === i ? tr('它本來就比左邊的都不小，完全不用移動；這就是插入排序在幾乎排好時很快的原因。', 'It was already no smaller than everything on its left, so nothing moved. This is why insertion sort is fast on nearly sorted data.') : undefined, { [j + 1]: 'changed' }, { i, key: key.value })
    }
    snap('end', tr('所有元素都插入完畢，排序完成。', 'Every element has been inserted. Sorting is complete.'), undefined)
    return rec.steps
  },
})
