import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

interface Frame { n: number; result?: number }

export default definePlugin<number>({
  id: 'recursion',
  title: tr('遞迴：階乘的呼叫堆疊', 'Recursion: the Factorial Call Stack'),
  code: [
    { text: 'factorial(n):', label: 'call' },
    { text: tr('    if n = 0: return 1           // 基底情況', '    if n = 0: return 1           // base case'), label: 'base' },
    { text: tr('    return n × factorial(n − 1)  // 縮小問題', '    return n × factorial(n − 1)  // smaller problem'), label: 'recurse' },
    { text: tr('    （拿到結果，乘上 n 後回傳）', '    (got the result; multiply by n and return)'), label: 'return' },
  ],
  fields: [{ key: 'n', label: 'n', hint: tr('0 到 8 的整數', 'An integer from 0 to 8') }],
  defaultInput: { n: '4' },
  randomInput: (random = Math.random) => ({ n: String(randomInt(random, 2, 7)) }),
  parse: (raw) => parseWhole(raw.n, 'n', 0, 8),
  run(n) {
    const Calls = tr('呼叫', 'Calls'), M = tr('乘法', 'Multiplications')
    const rec = new StepRecorder([Calls, M])
    const frames: Frame[] = []
    const stack: Frame[] = []
    const view = (mark: Record<number, Mark>): GridView => ({
      kind: 'grid', rowTitle: tr('呼叫', 'call'), colTitle: '',
      rows: frames.map((f) => `factorial(${f.n})`),
      cols: [tr('狀態', 'state'), tr('回傳值', 'returns')],
      cells: frames.map((f, i) => [
        { text: f.result !== undefined ? tr('已回傳', 'returned') : f.n === 0 ? tr('基底', 'base') : tr(`等 factorial(${f.n - 1})`, `waits for factorial(${f.n - 1})`), mark: mark[i] ?? (f.result !== undefined ? 'done' : 'active') },
        { text: f.result !== undefined ? String(f.result) : '', mark: mark[i] ?? (f.result !== undefined ? 'done' : undefined) },
      ]),
    })
    const snap = (code: string, explanation: string, reason: string | undefined, at: number) => rec.record({
      code, explanation, reason, view: view({ [at]: code === 'return' || code === 'base' ? 'changed' : 'pivot' }),
      variables: { n: frames[at].n, [tr('堆疊深度', 'stack depth')]: stack.length },
      aside: { title: tr('呼叫堆疊（上層在前）', 'Call stack (top first)'), items: [...stack].reverse().map((f) => `factorial(${f.n})`) },
    })
    const factorial = (k: number): number => {
      const frame: Frame = { n: k }
      const at = frames.push(frame) - 1
      stack.push(frame)
      rec.count(Calls)
      snap('call', tr(`呼叫 factorial(${k})，堆疊多了一層。`, `Call factorial(${k}). The stack grows by one frame.`), at === 0 ? tr('每一層呼叫都有自己的 n，彼此不會互相覆蓋。', 'Each call has its own n, so the calls do not overwrite each other.') : undefined, at)
      if (k === 0) {
        frame.result = 1
        snap('base', tr('n = 0 是基底情況，直接回傳 1，不再往下呼叫。', 'n = 0 is the base case. Return 1 directly without calling further.'), tr('沒有基底情況，遞迴就不會停止，最後堆疊溢位。', 'Without a base case the recursion never stops and the stack overflows.'), at)
        stack.pop()
        return 1
      }
      snap('recurse', tr(`${k} 不是 0，要先算出 factorial(${k - 1})，這一層暫停等待。`, `${k} is not 0, so factorial(${k - 1}) is needed first. This call pauses and waits.`), undefined, at)
      const sub = factorial(k - 1)
      frame.result = k * sub
      rec.count(M)
      snap('return', tr(`拿到 factorial(${k - 1}) = ${sub}，回傳 ${k} × ${sub} = ${frame.result}。`, `Got factorial(${k - 1}) = ${sub}; return ${k} × ${sub} = ${frame.result}.`), tr('結果由最深的一層往回傳，一層一層組合起來。', 'Results travel back up from the deepest call and are combined one level at a time.'), at)
      stack.pop()
      return frame.result
    }
    factorial(n)
    return rec.steps
  },
})
