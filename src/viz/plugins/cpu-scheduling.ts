import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView } from '../types'

type Method = 'fcfs' | 'sjf' | 'rr'
interface Job { name: string; arrival: number; burst: number }
interface Input { jobs: Job[]; method: Method; quantum: number }

const average = (values: number[]) => (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)

/** 全部做完的時間：三種方法都不會在有工作就緒時閒置，所以答案相同 */
function finishTime(jobs: Job[]) {
  let end = 0
  for (const j of [...jobs].sort((a, b) => a.arrival - b.arrival)) end = Math.max(end, j.arrival) + j.burst
  return end
}

export default definePlugin<Input>({
  id: 'cpu-scheduling',
  title: tr('CPU 排程', 'CPU Scheduling'),
  code: [
    { text: tr('while 還有工作沒做完:', 'while some job is unfinished:'), label: 'start' },
    { text: tr('    沒有就緒的工作 → 閒置', '    no job is ready → stay idle'), label: 'idle' },
    { text: tr('    依方法選出下一個工作:', '    choose the next job by the method:'), label: 'run' },
    { text: tr('        先到先服務：最早到達的', '        FCFS: the earliest arrival'), label: 'run' },
    { text: tr('        最短優先：需要時間最短的', '        SJF: the shortest burst'), label: 'run' },
    { text: tr('        輪轉：隊伍最前面，最多 q 單位', '        RR: front of the queue, at most q units'), label: 'run' },
    { text: tr('    沒做完 → 排回隊伍尾端', '    unfinished → back of the queue'), label: 'back' },
    { text: tr('    做完 → 離開', '    finished → leave'), label: 'done' },
    { text: tr('計算平均等待與回應時間', 'compute average waiting and response time'), label: 'end' },
  ],
  fields: [
    { key: 'jobs', label: tr('工作', 'Jobs'), hint: tr('格式 名稱:到達:需要，例如 P1:0:5；最多 6 個，總時間最多 24', 'Format name:arrival:burst, such as P1:0:5. Up to 6 jobs, ending within 24 units') },
    { key: 'method', label: tr('方法', 'Method'), options: [{ value: 'rr', label: tr('輪轉', 'Round robin') }, { value: 'fcfs', label: tr('先到先服務', 'First come, first served') }, { value: 'sjf', label: tr('最短工作優先（不可中斷）', 'Shortest job first (non-preemptive)') }] },
    { key: 'quantum', label: tr('時間片 q', 'Time slice q'), hint: tr('只用於輪轉', 'Used by round robin only') },
  ],
  defaultInput: { jobs: 'P1:0:5, P2:1:3, P3:2:1', method: 'rr', quantum: '2' },
  randomInput(random = Math.random) {
    const n = randomInt(random, 3, 5)
    return {
      jobs: Array.from({ length: n }, (_, i) => `P${i + 1}:${i ? randomInt(random, 0, 4) : 0}:${randomInt(random, 1, 4)}`).join(', '),
      method: (['rr', 'fcfs', 'sjf'] as const)[randomInt(random, 0, 2)], quantum: String(randomInt(random, 1, 3)),
    }
  },
  parse(raw) {
    const jobs = raw.jobs.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = /^([\p{L}\p{N}]{1,4})\s*[:：]\s*(\d{1,3})\s*[:：]\s*(\d{1,3})$/u.exec(s)
      if (!m) throw new Error(tr(`看不懂「${s}」，請使用像 P1:0:5 的格式`, `Cannot read “${s}”. Use a format like P1:0:5`))
      if (Number(m[3]) < 1) throw new Error(tr(`「${s}」需要的時間至少是 1`, `“${s}” needs a burst of at least 1`))
      return { name: m[1], arrival: Number(m[2]), burst: Number(m[3]) }
    })
    if (!jobs.length) throw new Error(tr('至少需要一個工作', 'At least one job is required'))
    if (jobs.length > 6) throw new Error(tr('最多 6 個工作，畫面才看得清楚', 'At most 6 jobs, so the picture stays readable'))
    if (new Set(jobs.map((j) => j.name)).size !== jobs.length) throw new Error(tr('工作名稱不可以重複', 'Job names must not repeat'))
    if (finishTime(jobs) > 24) throw new Error(tr('全部做完的時間請不要超過 24', 'All jobs must finish within 24 time units'))
    if (!['fcfs', 'sjf', 'rr'].includes(raw.method)) throw new Error(tr('請選擇排程方法', 'Please choose a method'))
    return { jobs, method: raw.method as Method, quantum: parseWhole(raw.quantum, tr('時間片', 'The time slice'), 1, 10) }
  },
  run({ jobs, method, quantum }) {
    const S = tr('切換工作', 'Switches between jobs')
    const rec = new StepRecorder([S])
    const cols = Array.from({ length: finishTime(jobs) }, (_, c) => c)
    const left = jobs.map((j) => j.burst), first = jobs.map(() => -1), finish = jobs.map(() => Infinity)
    /** timeline[t] 是時間 t 到 t+1 執行的工作，null 代表閒置 */
    const timeline: (number | null)[] = []
    const coming = jobs.map((_, i) => i).sort((a, b) => jobs[a].arrival - jobs[b].arrival || a - b)
    const ready: number[] = []
    let previous = -1
    const arrive = () => { while (coming.length && jobs[coming[0]].arrival <= timeline.length) ready.push(coming.shift()!) }

    const snap = (code: string, explanation: string, { reason, current = -1, from = 0, variables }: { reason?: string; current?: number; from?: number; variables?: Record<string, string | number> } = {}) => {
      const view: GridView = {
        kind: 'grid', rowTitle: '', colTitle: tr('時間', 'Time'), dense: true, rows: jobs.map((j) => j.name), cols: cols.map(String),
        cells: jobs.map((j, i) => cols.map((c) => {
          if (c >= timeline.length) return { text: '' }
          if (timeline[c] === i) return { text: '■', mark: i === current && c >= from ? 'changed' : 'done' }
          return c >= j.arrival && c < finish[i] ? { text: '·', mark: 'excluded' } : { text: '' }
        })),
      }
      rec.record({
        code, explanation, reason, view,
        variables: variables ?? { t: timeline.length, ...Object.fromEntries(jobs.map((j, i) => [tr(`${j.name} 剩餘`, `${j.name} left`), left[i]])) },
        aside: { title: tr('就緒的工作', 'Ready jobs'), items: ready.map((i) => jobs[i].name) },
      })
    }

    arrive()
    snap('start', tr('■ 代表正在執行，· 代表已到達但還在等待。', '■ means running; · means arrived but waiting.'), { reason: method === 'rr' ? tr(`每個工作一次最多執行 ${quantum} 單位。`, `Each job runs for at most ${quantum} unit${quantum === 1 ? '' : 's'} at a time.`) : tr('選到的工作會一直執行到做完。', 'A chosen job runs until it finishes.') })
    while (ready.length || coming.length) {
      if (!ready.length) {
        const until = jobs[coming[0]].arrival
        while (timeline.length < until) timeline.push(null)
        arrive()
        snap('idle', tr(`沒有工作就緒，處理器閒置到時間 ${until}。`, `No job is ready. The processor idles until time ${until}.`))
        continue
      }
      const at = method === 'sjf' ? ready.reduce((best, i, k) => (jobs[i].burst - jobs[ready[best]].burst || i - ready[best]) < 0 ? k : best, 0) : 0
      const [i] = ready.splice(at, 1)
      const { name, arrival, burst } = jobs[i]
      const from = timeline.length
      const run = method === 'rr' ? Math.min(quantum, left[i]) : left[i]
      if (first[i] < 0) first[i] = from
      if (previous >= 0 && previous !== i) rec.count(S)
      previous = i
      for (let k = 0; k < run; k++) timeline.push(i)
      left[i] -= run
      if (!left[i]) finish[i] = timeline.length
      arrive() // 新到的工作排在剛被換下的工作前面
      snap('run', tr(`時間 ${from} 到 ${from + run} 執行 ${name}。`, `Run ${name} from time ${from} to ${from + run}.`), {
        reason: method === 'fcfs' ? tr('就緒的工作中，它最早到達。', 'It arrived first among the ready jobs.') : method === 'sjf' ? tr('就緒的工作中，它需要的時間最短。', 'Among the ready jobs it needs the least time.') : tr('它排在隊伍最前面。', 'It is at the front of the queue.'),
        current: i, from,
      })
      if (left[i]) {
        ready.push(i)
        snap('back', tr(`${name} 還需要 ${left[i]} 單位，排回隊伍尾端。`, `${name} still needs ${left[i]} unit${left[i] === 1 ? '' : 's'} and goes to the back of the queue.`), { reason: tr('同一時刻新到的工作先排。', 'Jobs arriving at the same instant line up first.'), current: i, from })
      } else {
        const wait = finish[i] - arrival - burst
        snap('done', tr(`${name} 在時間 ${finish[i]} 完成，共等待 ${wait} 單位。`, `${name} finishes at time ${finish[i]} after waiting ${wait} unit${wait === 1 ? '' : 's'}.`), { current: i, from })
      }
    }
    const wait = average(jobs.map((j, i) => finish[i] - j.arrival - j.burst)), response = average(jobs.map((j, i) => first[i] - j.arrival))
    snap('end', tr(`平均等待 ${wait}，平均回應 ${response}。`, `Average waiting time ${wait}, average response time ${response}.`), {
      reason: tr('用同樣的工作換個方法試試，比較這兩個數字。', 'Try another method with the same jobs and compare these two numbers.'),
      variables: { ...Object.fromEntries(jobs.map((j, i) => [tr(`${j.name} 完成`, `${j.name} finish`), finish[i]])), [tr('平均等待', 'average wait')]: wait, [tr('平均回應', 'average response')]: response },
    })
    return rec.steps
  },
})
