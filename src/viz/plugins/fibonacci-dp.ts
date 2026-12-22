import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

export default definePlugin<number>({
  id: 'fibonacci-dp',
  title: tr('費氏數列：由下往上', 'Fibonacci: Bottom-Up'),
  code: [
    { text: 'fib(n):', label: 'init' },
    { text: '    a, b ← 0, 1              // F(0), F(1)', label: 'init' },
    { text: '    repeat n times:', label: 'step' },
    { text: tr('        a, b ← b, a + b      // 右側先全部算好再指派', '        a, b ← b, a + b      // the right side is computed first'), label: 'step' },
    { text: '    return a', label: 'end' },
  ],
  fields: [{ key: 'n', label: 'n', hint: tr('0 到 15 的整數', 'An integer from 0 to 15') }],
  defaultInput: { n: '8' },
  randomInput: (random = Math.random) => ({ n: String(randomInt(random, 4, 12)) }),
  parse: (raw) => parseWhole(raw.n, 'n', 0, 15),
  run(n) {
    const A = tr('加法', 'Additions')
    const rec = new StepRecorder([A])
    const table: (number | undefined)[] = Array.from({ length: Math.max(n, 1) + 1 })
    let a = 0, b = 1, t = 0
    table[0] = 0
    table[1] = 1
    const view = (marks: Record<number, Mark>): GridView => ({
      kind: 'grid', rowTitle: '', colTitle: 'i', dense: true,
      rows: ['F(i)'], cols: table.map((_, i) => String(i)),
      cells: [table.map((v, i) => ({ text: v === undefined ? '' : String(v), mark: marks[i] ?? (i === t ? 'pivot' : undefined) }))],
    })
    rec.record({ code: 'init', explanation: tr('從最小的兩項開始：F(0) = 0、F(1) = 1。', 'Start from the two smallest terms: F(0) = 0 and F(1) = 1.'), reason: tr('由下往上：先填好小的答案，大的答案只要查表相加。', 'Bottom-up: fill in small answers first, so each larger one is just a lookup and an addition.'), view: view({ 0: 'changed', 1: 'changed' }), variables: { a, b } })
    for (t = 1; t <= n; t++) {
      ;[a, b] = [b, a + b]
      rec.count(A)
      table[t + 1] = b
      rec.record({
        code: 'step',
        explanation: tr(`第 ${t} 次：a 變成 F(${t}) = ${a}，b 變成 F(${t - 1}) + F(${t}) = ${b} = F(${t + 1})。`, `Iteration ${t}: a becomes F(${t}) = ${a}, and b becomes F(${t - 1}) + F(${t}) = ${b} = F(${t + 1}).`),
        reason: t === 1 ? tr('只需要記住最後兩項，所以額外空間是 O(1)；表格只是為了讓你看見算過的值。', 'Only the last two terms are kept, so extra space is O(1). The table only shows the values computed so far.') : undefined,
        view: view({ [t - 1]: 'active', [t]: 'active', [t + 1]: 'changed' }),
        variables: { a, b },
      })
    }
    t = n
    rec.record({ code: 'end', explanation: tr(`做了 ${n} 次加法，回傳 a = F(${n}) = ${a}。`, `After ${n} addition${n === 1 ? '' : 's'}, return a = F(${n}) = ${a}.`), reason: tr('時間 O(n)。單純的遞迴會重複計算同樣的項，次數呈指數成長。', 'O(n) time. Plain recursion recomputes the same terms, and its call count grows exponentially.'), view: view({ [n]: 'done' }), variables: { a, b } })
    return rec.steps
  },
})
