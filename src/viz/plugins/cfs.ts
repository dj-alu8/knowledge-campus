import { tr, plural } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView } from '../types'

interface Task { name: string; weight: number; slice: number }
interface Input { tasks: Task[]; latency: number }

const NICE_0 = 1024
/** 畫面上的格數；一格是一次時鐘中斷 */
const TICKS = 24
const show = (x: number) => String(Math.round(x * 100) / 100)

/** 等待最久的一段：所有工作從時間 0 起都想執行 */
function longestWait(line: number[], i: number) {
  let worst = 0, now = 0
  for (const x of line) worst = Math.max(worst, now = x === i ? 0 : now + 1)
  return worst
}

export default definePlugin<Input>({
  id: 'cfs',
  title: tr('CFS 與 EEVDF 的比較', 'CFS Compared with EEVDF'),
  code: [
    { text: tr('所有工作的 v = 0', 'v = 0 for every task'), label: 'start' },
    { text: 'CFS:', label: 'pick' },
    { text: tr('    選 v 最小的工作（樹的最左邊）', '    pick the smallest v (leftmost in the tree)'), label: 'pick' },
    { text: tr('    理想時間 = max(1, 週期 × 權重 ÷ 總權重)', '    ideal = max(1, period × weight ÷ total weight)'), label: 'run' },
    { text: tr('    每格：v += 1024 ÷ 權重', '    each tick: v += 1024 ÷ weight'), label: 'run' },
    { text: tr('    跑滿理想時間，或 v 領先最左邊太多 → 換人', '    ideal used up, or v too far ahead → change'), label: 'run' },
    { text: 'EEVDF:', label: 'eevdf' },
    { text: tr('    v ≤ 平均的工作中，選期限最早的', '    among tasks with v ≤ average, earliest deadline'), label: 'eevdf' },
    { text: tr('    執行它要求的時間片', '    run the slice it asked for'), label: 'eevdf' },
    { text: tr('比較兩者的份額與最長等待', 'compare shares and longest waits'), label: 'end' },
  ],
  fields: [
    { key: 'tasks', label: tr('工作', 'Tasks'), hint: tr('格式 名稱:權重:時間片，例如 A:1024:3；最多 4 個。只有 EEVDF 會用到時間片', 'Format name:weight:slice, such as A:1024:3. Up to 4 tasks. Only EEVDF uses the slice') },
    { key: 'latency', label: tr('CFS 的週期（格）', 'CFS period (ticks)'), hint: tr('4–12。預設 8 格，對應核心中 6 毫秒與 0.75 毫秒的比例', '4–12. The default of 8 matches the kernel’s ratio of 6 ms to 0.75 ms') },
  ],
  defaultInput: { tasks: 'A:1024:3, B:1024:3, C:1024:1', latency: '8' },
  randomInput(random = Math.random) {
    const weights = [335, 512, 1024, 1024, 2048]
    return {
      tasks: Array.from({ length: randomInt(random, 2, 4) }, (_, i) => `${'ABCD'[i]}:${weights[randomInt(random, 0, weights.length - 1)]}:${randomInt(random, 1, 4)}`).join(', '),
      latency: String(randomInt(random, 4, 12)),
    }
  },
  parse(raw) {
    const tasks = raw.tasks.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = /^([\p{L}\p{N}]{1,3})\s*[:：]\s*(\d{1,5})\s*[:：]\s*(\d{1,2})$/u.exec(s)
      if (!m) throw new Error(tr(`看不懂「${s}」，請使用像 A:1024:3 的格式`, `Cannot read “${s}”. Use a format like A:1024:3`))
      const weight = Number(m[2]), slice = Number(m[3])
      if (weight < 15 || weight > 88761) throw new Error(tr(`「${s}」的權重請介於 15（nice 19）到 88761（nice −20）`, `The weight in “${s}” must be between 15 (nice 19) and 88761 (nice −20)`))
      if (slice < 1 || slice > 12) throw new Error(tr(`「${s}」的時間片請介於 1 到 12`, `The slice in “${s}” must be between 1 and 12`))
      return { name: m[1], weight, slice }
    })
    if (tasks.length < 2) throw new Error(tr('至少需要兩個工作才能比較', 'At least two tasks are needed for a comparison'))
    if (tasks.length > 4) throw new Error(tr('最多 4 個工作，畫面才看得清楚', 'At most 4 tasks, so the picture stays readable'))
    if (new Set(tasks.map((t) => t.name)).size !== tasks.length) throw new Error(tr('工作名稱不可以重複', 'Task names must not repeat'))
    return { tasks, latency: parseWhole(raw.latency, tr('週期', 'The period'), 4, 12) }
  },
  run({ tasks, latency }) {
    const C = tr('CFS 切換', 'CFS switches'), E = tr('EEVDF 切換', 'EEVDF switches')
    const rec = new StepRecorder([C, E])
    const total = tasks.reduce((s, t) => s + t.weight, 0)
    const all = tasks.map((_, i) => i)
    const cfs: number[] = [], eevdf: number[] = []

    const rowsOf = (line: number[], from: number, live: boolean): GridView['cells'] => all.map((i) => Array.from({ length: TICKS }, (_, c) => {
      if (c >= line.length) return { text: '' }
      if (line[c] === i) return { text: '■', mark: live && c >= from ? 'changed' : 'done' }
      return { text: '·', mark: 'excluded' }
    }))
    const snap = (code: string, explanation: string, reason: string, v: (i: number) => number, from = TICKS, order: number[] = []) => {
      const second = eevdf.length > 0
      rec.record({
        code, explanation, reason,
        view: {
          kind: 'grid', dense: true, rowTitle: '', colTitle: tr('時間', 'Time'), cols: Array.from({ length: TICKS }, (_, c) => String(c)),
          rows: [...tasks.map((t) => `CFS ${t.name}`), ...tasks.map((t) => `EEVDF ${t.name}`)],
          cells: [...rowsOf(cfs, from, !second), ...rowsOf(eevdf, from, second)],
        },
        variables: Object.fromEntries(tasks.map((t, i) => [`v(${t.name})`, show(v(i))])),
        aside: order.length ? { title: tr('樹中的順序（v 由小到大）', 'Tree order (smallest v first)'), items: order.map((i) => tasks[i].name) } : undefined,
      })
    }

    // CFS：以時鐘中斷為單位，對應 check_preempt_tick
    const ran = all.map(() => 0)
    const v = (i: number) => (ran[i] * NICE_0) / tasks[i].weight
    /** 依 v 排序；相同時先放入的在左邊，與核心的紅黑樹一致 */
    let tree = [...all]
    snap('start', tr('所有工作同時開始，先看 CFS 怎麼排。', 'All tasks start together. First, how CFS orders them.'), tr('■ 代表正在執行，· 代表等待。', '■ means running; · means waiting.'), v, TICKS, tree)
    let previous = -1
    while (cfs.length < TICKS) {
      const now = tree.shift()!
      const { name, weight } = tasks[now]
      const ideal = Math.max(1, (latency * weight) / total)
      const from = cfs.length
      if (previous >= 0 && previous !== now) rec.count(C)
      const again = previous === now
      previous = now
      snap('pick', tr(`CFS 選 ${name}，v = ${show(v(now))}。`, `CFS picks ${name}, with v = ${show(v(now))}.`), again ? tr('它的 v 還是最小，所以繼續執行。', 'Its v is still the smallest, so it keeps running.') : tr('它在樹的最左邊，用掉的虛擬時間最少。', 'It is leftmost in the tree: it has used the least virtual time.'), v, from, [now, ...tree])
      let ahead = false
      while (cfs.length < TICKS) {
        ran[now]++
        cfs.push(now)
        if (cfs.length - from >= ideal) break
        if (v(now) - v(tree[0]) > ideal) { ahead = true; break }
      }
      const time = cfs.length - from
      const at = tree.findIndex((i) => v(i) > v(now))
      tree = at < 0 ? [...tree, now] : [...tree.slice(0, at), now, ...tree.slice(at)]
      snap('run', tr(`${name} 執行 ${time} 格，v 變成 ${show(v(now))}。`, `${name} runs for ${plural(time, 'tick')}; v becomes ${show(v(now))}.`),
        ahead ? tr(`它的 v 已領先最左邊超過 ${show(ideal)}，提早換人。`, `Its v is more than ${show(ideal)} ahead of the leftmost task, so it stops early.`)
          : time >= ideal ? tr(`理想時間是 ${show(ideal)} 格，時鐘中斷時才檢查，所以進位到整格。`, `Its ideal time is ${show(ideal)} ticks. The check happens at a tick, so it rounds up.`) : tr('畫面到此為止。', 'The picture ends here.'), v, from, tree)
    }

    // EEVDF：全部用整數比較，規則與 eevdf 外掛相同
    const used = all.map(() => 0)
    const ve = (i: number) => (used[i] * NICE_0) / tasks[i].weight
    previous = -1
    while (eevdf.length < TICKS) {
      const elapsed = used.reduce((a, b) => a + b, 0)
      const ready = all.filter((i) => used[i] * total <= elapsed * tasks[i].weight)
      const now = ready.reduce((a, b) => ((used[b] + tasks[b].slice) * tasks[a].weight < (used[a] + tasks[a].slice) * tasks[b].weight ? b : a))
      const { name, slice, weight } = tasks[now]
      const deadline = ((used[now] + slice) * NICE_0) / weight, from = eevdf.length
      if (previous >= 0 && previous !== now) rec.count(E)
      previous = now
      used[now] += slice
      for (let k = 0; k < slice && eevdf.length < TICKS; k++) eevdf.push(now)
      snap('eevdf', tr(`EEVDF 選 ${name}，執行 ${slice} 格。`, `EEVDF picks ${name} for ${plural(slice, 'tick')}.`),
        ready.length === 1 ? tr('只有它沒有用超前。', 'It is the only task that is not ahead of its share.') : tr(`合格的工作中，沒有比它的 ${show(deadline)} 更早的期限。`, `No eligible task has a deadline earlier than its ${show(deadline)}.`), ve, from)
    }

    const compare = tasks.map((t, i) => tr(`${t.name}：CFS ${longestWait(cfs, i)} 格、EEVDF ${longestWait(eevdf, i)} 格`, `${t.name}: CFS ${longestWait(cfs, i)}, EEVDF ${longestWait(eevdf, i)}`))
    const count = (line: number[], i: number) => line.filter((x) => x === i).length
    const shares = tasks.map((t, i) => tr(`${t.name} 得到 ${count(cfs, i)} 與 ${count(eevdf, i)} 格`, `${t.name} ran ${count(cfs, i)} and ${plural(count(eevdf, i), 'tick')}`))
    snap('end', tr(`最長等待：${compare.join('；')}。`, `Longest wait in ticks: ${compare.join('; ')}.`), tr(`這 ${TICKS} 格中，${shares.join('，')}。CFS 看不到時間片的要求，EEVDF 看得到。`, `In these ${TICKS} ticks ${shares.join(', ')} (CFS first). CFS cannot see the requested slice; EEVDF can.`), ve)
    return rec.steps
  },
})
