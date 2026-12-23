import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

interface Task { name: string; weight: number; slice: number }
interface Input { tasks: Task[]; picks: number }

/** nice 0 的權重；虛擬時間以它為單位 */
const NICE_0 = 1024
const show = (x: number) => String(Math.round(x * 100) / 100)

/**
 * 每次都執行完整個時間片，所以 vruntime 就是「次數 × 時間片 ÷ 權重」。
 * 比較時全部改用整數交叉相乘，不受小數誤差影響。
 */
export default definePlugin<Input>({
  id: 'eevdf',
  title: tr('EEVDF 排程', 'EEVDF Scheduling'),
  code: [
    { text: tr('v = 0；d = 時間片 × 1024 ÷ 權重', 'v = 0;  d = slice × 1024 ÷ weight'), label: 'start' },
    { text: tr('重複:', 'repeat:'), label: 'average' },
    { text: tr('    V = 所有 v 的加權平均', '    V = weighted average of every v'), label: 'average' },
    { text: tr('    合格的工作：v ≤ V', '    eligible tasks: v ≤ V'), label: 'average' },
    { text: tr('    選出合格者中 d 最小的', '    pick the eligible task with the smallest d'), label: 'pick' },
    { text: tr('    執行一個時間片', '    run it for one slice'), label: 'charge' },
    { text: tr('    v += 時間片 × 1024 ÷ 權重', '    v += slice × 1024 ÷ weight'), label: 'charge' },
    { text: tr('    d = v + 時間片 × 1024 ÷ 權重', '    d = v + slice × 1024 ÷ weight'), label: 'charge' },
    { text: tr('比較實際份額與權重', 'compare actual shares with the weights'), label: 'end' },
  ],
  fields: [
    { key: 'tasks', label: tr('工作', 'Tasks'), hint: tr('格式 名稱:權重:時間片，例如 A:1024:3；最多 5 個。nice 0 的權重是 1024，nice 5 是 335', 'Format name:weight:slice, such as A:1024:3. Up to 5 tasks. Nice 0 has weight 1024 and nice 5 has 335') },
    { key: 'picks', label: tr('挑選次數', 'Number of picks'), hint: '1–20' },
  ],
  defaultInput: { tasks: 'A:1024:3, B:1024:1', picks: '8' },
  randomInput(random = Math.random) {
    const weights = [335, 512, 820, 1024, 1277, 2048]
    return {
      tasks: Array.from({ length: randomInt(random, 2, 4) }, (_, i) => `${'ABCD'[i]}:${weights[randomInt(random, 0, weights.length - 1)]}:${randomInt(random, 1, 4)}`).join(', '),
      picks: String(randomInt(random, 6, 12)),
    }
  },
  parse(raw) {
    const tasks = raw.tasks.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = /^([\p{L}\p{N}]{1,4})\s*[:：]\s*(\d{1,5})\s*[:：]\s*(\d{1,3})$/u.exec(s)
      if (!m) throw new Error(tr(`看不懂「${s}」，請使用像 A:1024:3 的格式`, `Cannot read “${s}”. Use a format like A:1024:3`))
      const weight = Number(m[2]), slice = Number(m[3])
      if (weight < 15 || weight > 88761) throw new Error(tr(`「${s}」的權重請介於 15（nice 19）到 88761（nice −20）`, `The weight in “${s}” must be between 15 (nice 19) and 88761 (nice −20)`))
      if (slice < 1) throw new Error(tr(`「${s}」的時間片至少是 1`, `“${s}” needs a slice of at least 1`))
      return { name: m[1], weight, slice }
    })
    if (!tasks.length) throw new Error(tr('至少需要一個工作', 'At least one task is required'))
    if (tasks.length > 5) throw new Error(tr('最多 5 個工作，畫面才看得清楚', 'At most 5 tasks, so the picture stays readable'))
    if (new Set(tasks.map((t) => t.name)).size !== tasks.length) throw new Error(tr('工作名稱不可以重複', 'Task names must not repeat'))
    return { tasks, picks: parseWhole(raw.picks, tr('挑選次數', 'The number of picks'), 1, 20) }
  },
  run({ tasks, picks }) {
    const P = tr('挑選', 'Picks'), S = tr('切換工作', 'Task switches')
    const rec = new StepRecorder([P, S])
    const runs = tasks.map(() => 0)
    const order: number[] = []
    const total = tasks.reduce((s, t) => s + t.weight, 0)
    const used = (i: number) => runs[i] * tasks[i].slice
    const v = (i: number) => (used(i) * NICE_0) / tasks[i].weight
    const d = (i: number) => ((used(i) + tasks[i].slice) * NICE_0) / tasks[i].weight
    /** 權重 × v 就是用掉的時間，所以加權平均是總時間 ÷ 總權重 */
    const elapsed = () => tasks.reduce((s, _, i) => s + used(i), 0)
    const eligible = (i: number) => used(i) * total <= elapsed() * tasks[i].weight
    const earlier = (a: number, b: number) => (used(a) + tasks[a].slice) * tasks[b].weight < (used(b) + tasks[b].slice) * tasks[a].weight

    const snap = (code: string, explanation: string, { reason, chosen = -1, check = false, mark = 'active' }: { reason?: string; chosen?: number; check?: boolean; mark?: Mark } = {}) => {
      const view: GridView = {
        kind: 'grid', rowTitle: tr('工作', 'Task'), colTitle: '',
        rows: tasks.map((t) => t.name),
        cols: [tr('權重', 'weight'), tr('時間片', 'slice'), 'v', tr('期限 d', 'deadline d'), tr('合格', 'eligible')],
        cells: tasks.map((t, i) => {
          const out: Mark | undefined = check && !eligible(i) ? 'excluded' : undefined
          const m = i === chosen ? mark : out
          return [
            { text: String(t.weight), mark: out }, { text: String(t.slice), mark: out }, { text: show(v(i)), mark: m }, { text: show(d(i)), mark: m },
            { text: check ? (eligible(i) ? '✓' : '✗') : '', mark: out },
          ]
        }),
      }
      rec.record({
        code, explanation, reason, view,
        variables: { V: show((elapsed() * NICE_0) / total), [tr('經過時間', 'time elapsed')]: elapsed() },
        aside: { title: tr('執行順序', 'Run order'), items: order.map((i) => tasks[i].name) },
      })
    }

    snap('start', tr('所有工作同時開始，v 都是 0。', 'All tasks start together with v = 0.'), { reason: tr('時間片越短或權重越高，第一個期限就越早。', 'A shorter slice or a higher weight gives an earlier first deadline.') })
    for (let k = 0; k < picks; k++) {
      const ready = tasks.map((_, i) => i).filter(eligible)
      const names = ready.map((i) => tasks[i].name)
      const V = show((elapsed() * NICE_0) / total)
      snap('average', tr(`V = ${V}，合格的是 ${names.join('、')}。`, `V = ${V}. Eligible: ${names.join(', ')}.`), { check: true, reason: tr('v 大於 V 的工作用超前了，這一輪先等。', 'A task with v above V has run ahead of its share, so it waits this round.') })
      const best = ready.reduce((a, b) => (earlier(b, a) ? b : a))
      const { name, slice, weight } = tasks[best]
      rec.count(P)
      if (order.length && order.at(-1) !== best) rec.count(S)
      snap('pick', tr(`選 ${name}，期限 ${show(d(best))}。`, `Pick ${name}, with deadline ${show(d(best))}.`), {
        chosen: best, check: true,
        reason: ready.length === 1 ? tr('只有它合格。', 'It is the only eligible task.') : tr('合格的工作中，沒有比它更早的期限。', 'No eligible task has an earlier deadline.'),
      })
      runs[best]++
      order.push(best)
      const growth = show((slice * NICE_0) / weight)
      snap('charge', tr(`${name} 執行 ${slice} 單位，v 增加 ${growth}。`, `${name} runs for ${slice} unit${slice === 1 ? '' : 's'}; v grows by ${growth}.`), {
        chosen: best, mark: 'changed',
        reason: weight === NICE_0 ? tr('權重 1024 是基準，帳以標準速度增加。', 'Weight 1024 is the baseline, so v grows at the standard rate.')
          : weight > NICE_0 ? tr('權重高，帳記得比較慢。', 'A high weight makes the account grow slowly.') : tr('權重低，帳記得比較快。', 'A low weight makes the account grow quickly.'),
      })
    }
    const percent = (x: number) => `${Math.round(100 * x)}%`
    const shares = tasks.map((t, i) => tr(`${t.name} 得到 ${percent(used(i) / elapsed())}（應得 ${percent(t.weight / total)}）`, `${t.name} got ${percent(used(i) / elapsed())} (fair share ${percent(t.weight / total)})`))
    snap('end', tr(`${shares.join('；')}。`, `${shares.join('; ')}.`), { reason: tr('挑選次數越多，實際份額越接近權重的比例；時間片只影響多快輪到。', 'With more picks the shares approach the weight ratio. The slice only affects how soon a task gets its turn.') })
    return rec.steps
  },
})
