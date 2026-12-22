import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type GridView, type Mark } from '../types'

/** 與書中三個函式相同的迴圈，真的跑一次並數步數 */
const linear = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s++; return s }
const pairs = (n: number) => { let s = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) s++; return s }
const halving = (n: number) => { let s = 0; while (n > 0) { n = Math.floor(n / 2); s++ } return s }

export default definePlugin<number[]>({
  id: 'big-o-notation',
  title: tr('Big-O：數一數步數', 'Big-O: Counting Steps'),
  code: [
    { text: tr('linear_steps(n):  一層迴圈           // n', 'linear_steps(n):  one loop             // n'), label: 'linear' },
    { text: tr('pair_steps(n):    每一對 i < j       // n(n−1)/2', 'pair_steps(n):    every pair i < j     // n(n−1)/2'), label: 'pairs' },
    { text: tr('halving_steps(n): 每次砍半          // ⌊log₂ n⌋ + 1', 'halving_steps(n): halve each time     // ⌊log₂ n⌋ + 1'), label: 'halving' },
    { text: tr('比較 n 變大時，哪一欄長得最快', 'compare which column grows fastest as n grows'), label: 'end' },
  ],
  fields: [{ key: 'ns', label: tr('要測試的 n', 'Values of n'), hint: tr('1 到 6 個正整數，每個不超過 999', '1 to 6 positive integers, each at most 999') }],
  defaultInput: { ns: '1, 4, 16, 64, 256, 999' },
  randomInput: (random = Math.random) => ({ ns: Array.from({ length: 5 }, (_, i) => randomInt(random, 2 ** (2 * i), 2 ** (2 * i + 1))).join(', ') }),
  parse(raw) {
    const ns = parseNumbers(raw.ns, { min: 1, max: 6 })
    if (ns.some((n) => n < 1 || n > 999)) throw new Error(tr('n 請介於 1 到 999', 'n must be between 1 and 999'))
    return [...new Set(ns)].sort((a, b) => a - b)
  },
  run(ns) {
    const S = tr('迴圈總步數', 'Total loop steps')
    const rec = new StepRecorder([S])
    const fns = [linear, pairs, halving]
    const labels = ['linear', 'pairs', 'halving']
    const cells = ns.map(() => ['', '', ''])
    const view = (mark: Record<string, Mark> = {}): GridView => ({
      kind: 'grid', rowTitle: 'n', colTitle: tr('實際數到的步數', 'Steps actually counted'),
      rows: ns.map(String), cols: ['linear_steps', 'pair_steps', 'halving_steps'],
      cells: cells.map((row, i) => row.map((text, j) => ({ text, mark: mark[`${i},${j}`] }))),
    })
    const names = [tr('一層迴圈', 'one loop'), tr('兩層迴圈', 'two nested loops'), tr('砍半迴圈', 'a halving loop')]
    const why = [
      tr('迴圈跑 n 次，n 變 4 倍，步數也變 4 倍：O(n)。', 'The loop runs n times. Four times the n means four times the steps: O(n).'),
      tr('每一對都要看一次，n 變 4 倍，步數約變 16 倍：O(n²)。', 'Every pair is visited once. Four times the n means about sixteen times the steps: O(n²).'),
      tr('每次 n 減半，n 變 4 倍只多 2 步：O(log n)。', 'n halves every time. Four times the n adds only 2 steps: O(log n).'),
    ]
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < ns.length; i++) {
        const steps = fns[j](ns[i])
        rec.count(S, steps)
        cells[i][j] = steps.toLocaleString('en-US')
        rec.record({ code: labels[j], explanation: tr(`n = ${ns[i]} 時，${names[j]}實際跑了 ${cells[i][j]} 步。`, `With n = ${ns[i]}, ${names[j]} actually ran ${cells[i][j]} steps.`), reason: i === ns.length - 1 ? why[j] : undefined, view: view({ [`${i},${j}`]: 'changed' }), variables: { n: ns[i], steps } })
      }
    }
    rec.record({ code: 'end', explanation: tr('三欄放在一起：n 越大，差距越懸殊。', 'All three columns side by side: the larger n gets, the wider the gap.'), reason: tr('Big-O 只看成長的趨勢，忽略常數倍與較小的項。', 'Big-O describes only the growth trend; it ignores constant factors and smaller terms.'), view: view(Object.fromEntries(ns.map((_, i) => [`${i},1`, 'pivot']))), variables: {} })
    return rec.steps
  },
})
