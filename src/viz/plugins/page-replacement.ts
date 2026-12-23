import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView } from '../types'

type Method = 'fifo' | 'lru' | 'opt'
interface Input { pages: number[]; frames: number; method: Method }

export default definePlugin<Input>({
  id: 'page-replacement',
  title: tr('頁面置換', 'Page Replacement'),
  code: [
    { text: tr('for 每次存取的頁 p:', 'for each accessed page p:'), label: 'start' },
    { text: tr('    if p 在記憶體: 命中', '    if p is in memory: hit'), label: 'hit' },
    { text: tr('    else 缺頁:', '    else page fault:'), label: 'load' },
    { text: tr('        有空框 → 直接放入', '        a free frame → put it there'), label: 'load' },
    { text: tr('        沒有空框 → 換出一頁:', '        none free → evict a page:'), label: 'evict' },
    { text: tr('            FIFO：最早進來的', '            FIFO: the one that came in first'), label: 'evict' },
    { text: tr('            LRU：最久沒用到的', '            LRU: the least recently used'), label: 'evict' },
    { text: tr('            OPT：未來最晚才用到的', '            OPT: the one used furthest in the future'), label: 'evict' },
    { text: tr('return 缺頁次數', 'return number of faults'), label: 'end' },
  ],
  fields: [
    { key: 'pages', label: tr('存取順序', 'Access sequence'), hint: tr('0 到 99 的頁號，最多 20 次', 'Page numbers from 0 to 99, up to 20 accesses') },
    { key: 'frames', label: tr('頁框數', 'Frames'), hint: tr('1 到 6。預設的順序用 FIFO 時，4 框比 3 框缺頁更多', '1 to 6. With the default sequence, FIFO faults more with 4 frames than with 3') },
    { key: 'method', label: tr('方法', 'Method'), options: [{ value: 'fifo', label: 'FIFO' }, { value: 'lru', label: 'LRU' }, { value: 'opt', label: 'OPT' }] },
  ],
  defaultInput: { pages: '1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5', frames: '3', method: 'fifo' },
  randomInput(random = Math.random) {
    return {
      pages: Array.from({ length: randomInt(random, 10, 16) }, () => randomInt(random, 1, 6)).join(', '),
      frames: String(randomInt(random, 2, 4)), method: (['fifo', 'lru', 'opt'] as const)[randomInt(random, 0, 2)],
    }
  },
  parse(raw) {
    const pages = parseNumbers(raw.pages, { max: 20 })
    if (pages.some((p) => p < 0 || p > 99)) throw new Error(tr('頁號請介於 0 到 99', 'Page numbers must be between 0 and 99'))
    if (!['fifo', 'lru', 'opt'].includes(raw.method)) throw new Error(tr('請選擇置換方法', 'Please choose a method'))
    return { pages, frames: parseWhole(raw.frames, tr('頁框數', 'The number of frames'), 1, 6), method: raw.method as Method }
  },
  run({ pages, frames, method }) {
    const F = tr('缺頁', 'Page faults'), H = tr('命中', 'Hits')
    const rec = new StepRecorder([F, H])
    const memory: number[] = []
    const entered = new Map<number, number>(), used = new Map<number, number>()
    /** 每次存取後的記憶體內容，以及用到的頁框與是否缺頁 */
    const history: { memory: number[]; slot: number; fault: boolean }[] = []
    const nextUse = (p: number, t: number) => {
      const i = pages.indexOf(p, t + 1)
      return i < 0 ? Infinity : i
    }
    const snap = (code: string, explanation: string, reason?: string) => {
      const now = history.length - 1, faults = history.filter((x) => x.fault).length
      const view: GridView = {
        kind: 'grid', rowTitle: '', colTitle: tr('存取的頁', 'Accessed page'), dense: true,
        rows: [...Array.from({ length: frames }, (_, i) => tr(`框 ${i + 1}`, `Frame ${i + 1}`)), tr('缺頁', 'Fault')], cols: pages.map(String),
        cells: [
          ...Array.from({ length: frames }, (_, r) => pages.map((_, c): GridView['cells'][number][number] => {
            const h = history[c]
            return { text: h?.memory[r] === undefined ? '' : String(h.memory[r]), mark: !h || h.slot !== r ? undefined : c === now ? (h.fault ? 'changed' : 'active') : h.fault ? 'done' : undefined }
          })),
          pages.map((_, c) => ({ text: history[c]?.fault ? '✕' : '' })),
        ],
      }
      rec.record({ code, explanation, reason, view, variables: { p: now < 0 ? '—' : pages[now], [F]: faults, [H]: history.length - faults } })
    }
    snap('start', tr(`${frames} 個頁框都是空的，方法是 ${method.toUpperCase()}。每一欄是一次存取之後的記憶體內容。`, `${frames === 1 ? 'The only frame is' : `All ${frames} frames are`} empty; the method is ${method.toUpperCase()}. Each column shows memory after one access.`))
    pages.forEach((p, t) => {
      let slot = memory.indexOf(p)
      const fault = slot < 0
      let code: string, explanation: string, reason: string | undefined
      if (!fault) {
        rec.count(H)
        code = 'hit'
        explanation = tr(`頁 ${p} 已經在第 ${slot + 1} 框，命中。`, `Page ${p} is already in frame ${slot + 1}. A hit.`)
        if (method === 'lru') reason = tr('LRU 要記住它剛剛被用過。', 'LRU must remember that it was just used.')
        if (method === 'fifo') reason = tr('FIFO 只看進來的時間，命中不會改變它的順位。', 'FIFO looks only at arrival, so a hit does not change its position.')
      } else {
        rec.count(F)
        if (memory.length < frames) {
          slot = memory.length
          code = 'load'
          explanation = tr(`頁 ${p} 不在記憶體，放進空的第 ${slot + 1} 框。`, `Page ${p} is not in memory. Put it in the empty frame ${slot + 1}.`)
        } else {
          const score = (x: number) => (method === 'fifo' ? entered.get(x)! : method === 'lru' ? used.get(x)! : -nextUse(x, t))
          const victim = memory.reduce((a, b) => (score(b) < score(a) ? b : a))
          const next = nextUse(victim, t)
          slot = memory.indexOf(victim)
          code = 'evict'
          explanation = tr(`頁 ${p} 不在記憶體而且沒有空框，換出頁 ${victim}。`, `Page ${p} is not in memory and no frame is free. Evict page ${victim}.`)
          reason = method === 'fifo' ? tr(`${victim} 是最早進來的（第 ${entered.get(victim)! + 1} 次存取）。`, `${victim} came in first (access ${entered.get(victim)! + 1}).`)
            : method === 'lru' ? tr(`${victim} 上次使用是第 ${used.get(victim)! + 1} 次存取，距今最久。`, `${victim} was last used at access ${used.get(victim)! + 1}, the longest ago.`)
              : next === Infinity ? tr(`${victim} 之後不會再用到。`, `${victim} is never used again.`) : tr(`${victim} 要到第 ${next + 1} 次存取才會再用到，是最晚的。`, `${victim} is not needed until access ${next + 1}, the latest of all.`)
        }
        memory[slot] = p
        entered.set(p, t)
      }
      used.set(p, t)
      history.push({ memory: [...memory], slot, fault })
      snap(code, explanation, reason)
    })
    const faults = history.filter((x) => x.fault).length
    snap('end', tr(`${pages.length} 次存取中缺頁 ${faults} 次。`, `${faults} page fault${faults === 1 ? '' : 's'} in ${pages.length} access${pages.length === 1 ? '' : 'es'}.`), tr('換個方法或頁框數再試一次，比較缺頁次數。', 'Try another method or number of frames and compare.'))
    return rec.steps
  },
})
