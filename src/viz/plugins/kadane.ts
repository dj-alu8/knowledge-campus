import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { arrayView, toItems } from '../shared'
import { definePlugin, type Mark } from '../types'

export default definePlugin<number[]>({
  id: 'kadane',
  title: tr('Kadane 最大子陣列', 'Kadane’s Maximum Subarray'),
  code: [
    { text: 'current ← A[0];  start ← 0;  best ← (A[0], 0, 0)', label: 'init' },
    { text: 'for i ← 1 to n − 1:', label: 'step' },
    { text: tr('    if current < 0:            // 前面是負擔', '    if current < 0:            // the past is a burden'), label: 'restart' },
    { text: '        current ← A[i];  start ← i', label: 'restart' },
    { text: '    else: current ← current + A[i]', label: 'extend' },
    { text: '    if current > best.sum: best ← (current, start, i)', label: 'best' },
    { text: 'return best', label: 'end' },
  ],
  fields: [{ key: 'array', label: tr('數列（可以有負數）', 'Numbers (negatives allowed)'), hint: tr('1 到 12 個整數', '1 to 12 integers') }],
  defaultInput: { array: '-2, 1, -3, 4, -1, 2, 1, -5, 4' },
  randomInput: (random = Math.random) => ({ array: Array.from({ length: randomInt(random, 7, 10) }, () => randomInt(random, -9, 9)).join(', ') }),
  parse: (raw) => parseNumbers(raw.array, { min: 1, max: 12 }),
  run(values) {
    const A = tr('加法', 'Additions')
    const rec = new StepRecorder([A])
    const items = toItems(values)
    let current = values[0], start = 0
    let best = { sum: values[0], from: 0, to: 0 }
    const snap = (code: string, i: number, explanation: string, reason?: string, changed = false) => {
      const marks: Record<number, Mark> = {}
      for (let k = best.from; k <= best.to; k++) marks[k] = 'done'
      for (let k = start; k <= i; k++) marks[k] = marks[k] === 'done' ? 'pivot' : 'active'
      if (changed) marks[i] = 'changed'
      rec.record({
        code, explanation, reason,
        view: arrayView(items, marks, [{ index: start, label: 'start' }, { index: i, label: 'i' }], [start, i], 'cells'),
        variables: { i, current, start, [tr('最佳', 'best')]: `${best.sum}  [${best.from}..${best.to}]` },
        aside: { title: tr('目前的區段 / 最佳區段', 'Current run / best run'), items: [`[${start}..${i}] = ${current}`, `[${best.from}..${best.to}] = ${best.sum}`] },
      })
    }
    snap('init', 0, tr(`從 A[0] = ${values[0]} 開始，它同時是目前區段與最佳區段。`, `Start with A[0] = ${values[0]}. It is both the current run and the best run.`), tr('current 是「以 i 結尾」的最大總和；best 是到目前為止看過的最大值。', 'current is the largest sum of a run ending at i; best is the largest sum seen so far.'))
    for (let i = 1; i < values.length; i++) {
      if (current < 0) {
        const old = current
        current = values[i]
        start = i
        snap('restart', i, tr(`前面的總和是 ${old}，是負的。丟掉它，從 A[${i}] = ${values[i]} 重新開始。`, `The running sum is ${old}, which is negative. Drop it and restart at A[${i}] = ${values[i]}.`), tr('負的前綴只會把後面的總和拉低，帶著它不如不帶。', 'A negative prefix can only drag later sums down, so it is better left behind.'), true)
      } else {
        rec.count(A)
        current += values[i]
        snap('extend', i, tr(`前面的總和不是負的，接上 A[${i}] = ${values[i]}，current = ${current}。`, `The running sum is not negative, so extend with A[${i}] = ${values[i]}: current = ${current}.`), tr('不是負的前綴不會讓總和變小，值得保留。', 'A prefix that is not negative never lowers the sum, so keep it.'), true)
      }
      if (current > best.sum) {
        best = { sum: current, from: start, to: i }
        snap('best', i, tr(`${current} 比之前的最佳值大，更新最佳區段為 [${start}..${i}]。`, `${current} beats the previous best. The best run is now [${start}..${i}].`))
      }
    }
    snap('end', values.length - 1, tr(`看完一遍。最大子陣列是 A[${best.from}..${best.to}]，總和 ${best.sum}。`, `One pass is done. The maximum subarray is A[${best.from}..${best.to}] with sum ${best.sum}.`), tr('只掃描一次，時間 O(n)，額外空間 O(1)。', 'A single scan: O(n) time and O(1) extra space.'))
    return rec.steps
  },
})
