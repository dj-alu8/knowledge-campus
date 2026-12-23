import { tr, plural } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type GridView, type Mark } from '../types'

/** size 為 0 代表歸還 */
interface Operation { name: string; size: number }
interface Input { operations: Operation[] }
interface Block { start: number; order: number }

const MAX_ORDER = 4
const PAGES = 1 << MAX_ORDER

export default definePlugin<Input>({
  id: 'buddy-allocator',
  title: tr('夥伴系統', 'Buddy System'),
  code: [
    { text: tr('alloc(階):', 'alloc(order):'), label: 'alloc' },
    { text: tr('    從這一階往上，找第一個空閒區塊', '    from this order up, find the first free block'), label: 'alloc' },
    { text: tr('    太大 → 對半切，後半放回低一階', '    too large → halve it, back half goes one order down'), label: 'split' },
    { text: tr('    大小剛好 → 給出', '    right size → hand it out'), label: 'give' },
    { text: tr('    都沒有 → 失敗', '    none at all → fail'), label: 'fail' },
    { text: tr('free(起點, 階):', 'free(start, order):'), label: 'free' },
    { text: tr('    夥伴 = 起點 XOR 2^階', '    buddy = start XOR 2^order'), label: 'check' },
    { text: tr('    夥伴在同一階空閒 → 合併，階 + 1，再試', '    buddy free at the same order → merge, order + 1, retry'), label: 'merge' },
    { text: tr('    否則放進這一階的清單', '    otherwise put it on this order’s list'), label: 'put' },
    { text: tr('完成', 'finished'), label: 'end' },
  ],
  fields: [{ key: 'operations', label: tr('依序執行的操作', 'Operations, in order'), hint: tr(`共 ${PAGES} 頁。「A:3」代表 A 要 3 頁，「-A」代表 A 歸還；最多 12 個操作`, `There are ${PAGES} pages. “A:3” means A asks for 3 pages, and “-A” means A returns them. Up to 12 operations`) }],
  defaultInput: { operations: 'A:1, B:4, C:2, -A, -C, -B' },
  randomInput(random = Math.random) {
    const live: string[] = [], list: string[] = []
    for (let k = 0, next = 0; k < 9; k++) {
      if (live.length && (random() < 0.4 || next === 8)) list.push(`-${live.splice(randomInt(random, 0, live.length - 1), 1)[0]}`)
      else {
        const name = 'ABCDEFGHI'[next++]
        live.push(name)
        list.push(`${name}:${randomInt(random, 1, 5)}`)
      }
    }
    return { operations: list.join(', ') }
  },
  parse(raw) {
    const live = new Set<string>()
    const operations = raw.operations.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const back = /^[-−–]\s*([\p{L}\p{N}]{1,2})$/u.exec(s)
      if (back) {
        if (!live.delete(back[1])) throw new Error(tr(`「${s}」：${back[1]} 目前沒有記憶體可以歸還`, `“${s}”: ${back[1]} has no memory to return`))
        return { name: back[1], size: 0 }
      }
      const m = /^([\p{L}\p{N}]{1,2})\s*[:：]\s*(\d{1,3})$/u.exec(s)
      if (!m) throw new Error(tr(`看不懂「${s}」，請使用像 A:3 或 -A 的格式`, `Cannot read “${s}”. Use a format like A:3 or -A`))
      const size = Number(m[2])
      if (size < 1 || size > PAGES) throw new Error(tr(`「${s}」的頁數請介於 1 到 ${PAGES}`, `“${s}” must ask for 1 to ${PAGES} pages`))
      if (live.has(m[1])) throw new Error(tr(`${m[1]} 還沒歸還，不能重複使用這個名稱`, `${m[1]} has not been returned yet, so the name cannot be used again`))
      live.add(m[1])
      return { name: m[1], size }
    })
    if (!operations.length) throw new Error(tr('至少需要一個操作', 'At least one operation is required'))
    if (operations.length > 12) throw new Error(tr('最多 12 個操作', 'At most 12 operations'))
    return { operations }
  },
  run({ operations }) {
    const S = tr('切開', 'Splits'), M = tr('合併', 'Merges')
    const rec = new StepRecorder([S, M])
    const free = Array.from({ length: MAX_ORDER + 1 }, () => new Set<number>())
    free[MAX_ORDER].add(0)
    const held = new Map<string, Block & { size: number }>()
    const rows = [...free.keys()].reverse()
    const idle = () => free.reduce((s, list, o) => s + list.size * 2 ** o, 0)
    const inside = (c: number, b?: Block) => b !== undefined && c >= b.start && c < b.start + 2 ** b.order
    const span = ({ start, order }: Block) => (order ? `${start}–${start + 2 ** order - 1}` : String(start))
    const block = (b: Block) => tr(`第 ${span(b)} 頁`, `${b.order ? 'pages' : 'page'} ${span(b)}`)

    /** spot 是目前拿在手上、還不屬於任何清單的區塊；near 是清單中的夥伴 */
    const snap = (code: string, explanation: string, { reason, spot, mark = 'active', near }: { reason?: string; spot?: Block; mark?: Mark; near?: Block } = {}) => {
      const view: GridView = {
        kind: 'grid', dense: true, rowTitle: '', colTitle: tr('頁', 'Page'),
        rows: [...rows.map((o) => tr(`階 ${o}`, `Order ${o}`)), tr('使用者', 'Owner')],
        cols: Array.from({ length: PAGES }, (_, c) => String(c)),
        cells: [
          ...rows.map((o) => Array.from({ length: PAGES }, (_, c) => {
            const start = c - (c % 2 ** o)
            const holding = spot?.order === o && inside(c, spot)
            if (!holding && !free[o].has(start)) return { text: '' }
            return { text: c === start ? '■' : '─', mark: holding ? mark : near?.order === o && inside(c, near) ? 'pivot' as Mark : undefined }
          })),
          Array.from({ length: PAGES }, (_, c) => {
            const owner = [...held].find(([, b]) => inside(c, b))
            return owner ? { text: owner[0], mark: 'done' as Mark } : { text: '' }
          }),
        ],
      }
      rec.record({
        code, explanation, reason, view,
        variables: { [tr('清單中的空閒頁', 'free pages on lists')]: idle(), [tr('進位多給的頁', 'extra pages from rounding')]: [...held.values()].reduce((s, b) => s + 2 ** b.order - b.size, 0) },
        aside: { title: tr('使用中', 'In use'), items: [...held].map(([n, b]) => `${n}: ${span(b)}`) },
      })
    }

    snap('alloc', tr(`一開始只有一個 ${PAGES} 頁的空閒區塊。`, `At first there is a single free block of ${PAGES} pages.`), { reason: tr('階 k 的區塊有 2 的 k 次方頁。■ 是起點，─ 是同一塊的其餘頁。', 'A block of order k has 2^k pages. ■ marks its start and ─ the rest of the same block.') })
    for (const { name, size } of operations) {
      if (size) {
        const want = Math.ceil(Math.log2(size))
        let order = want
        while (order <= MAX_ORDER && !free[order].size) order++
        const asks = tr(`${name} 要 ${size} 頁`, `${name} asks for ${plural(size, 'page')}`)
        if (order > MAX_ORDER) {
          snap('fail', tr(`${asks}，但沒有夠大的空閒區塊。`, `${asks}, but no free block is large enough.`), {
            reason: idle() >= 2 ** want ? tr(`空閒的頁共有 ${idle()} 個，卻分散在各處，這就是外部碎片。`, `There are ${idle()} free pages, but they are scattered. This is external fragmentation.`)
              : tr(`需要 ${2 ** want} 頁，空閒的只剩 ${idle()} 頁。`, `It needs ${plural(2 ** want, 'page')}, and only ${idle()} remain free.`),
          })
          continue
        }
        const start = Math.min(...free[order])
        snap('alloc', tr(`${asks}，在階 ${order} 找到${block({ start, order })}。`, `${asks} and finds ${block({ start, order })} at order ${order}.`), {
          reason: 2 ** want === size ? tr(`正好是階 ${want}。`, `That is exactly order ${want}.`) : tr(`進位到 ${2 ** want} 頁，也就是階 ${want}。`, `Rounded up to ${2 ** want} pages, which is order ${want}.`),
          spot: { start, order },
        })
        free[order].delete(start)
        while (order > want) {
          order--
          const back = { start: start + 2 ** order, order }
          free[order].add(back.start)
          rec.count(S)
          snap('split', tr(`對半切：後半（${block(back)}）放回階 ${order}。`, `Halve it: the back half (${block(back)}) goes to order ${order}.`), { spot: { start, order }, near: back })
        }
        held.set(name, { start, order, size })
        snap('give', tr(`${name} 得到${block({ start, order })}。`, `${name} receives ${block({ start, order })}.`))
        continue
      }
      const mine = held.get(name)
      if (!mine) {
        snap('free', tr(`${name} 先前沒有拿到記憶體，不必歸還。`, `${name} never received any memory, so there is nothing to return.`))
        continue
      }
      held.delete(name)
      let { start, order } = mine
      snap('free', tr(`${name} 歸還${block(mine)}。`, `${name} returns ${block(mine)}.`), { spot: { start, order } })
      while (order < MAX_ORDER) {
        const buddy = start ^ (1 << order)
        if (!free[order].has(buddy)) break
        snap('check', tr(`夥伴是 ${start} XOR ${1 << order} = ${buddy}，在階 ${order} 空閒。`, `The buddy is ${start} XOR ${1 << order} = ${buddy}, and it is free at order ${order}.`), { spot: { start, order }, near: { start: buddy, order } })
        free[order].delete(buddy)
        start &= buddy
        order++
        rec.count(M)
        snap('merge', tr(`合併成${block({ start, order })}，升到階 ${order}。`, `Merge into ${block({ start, order })}, now order ${order}.`), { spot: { start, order }, mark: 'changed' })
      }
      free[order].add(start)
      snap('put', tr(`把${block({ start, order })}放進階 ${order} 的清單。`, `Put ${block({ start, order })} on the order ${order} list.`), {
        spot: { start, order }, mark: 'changed',
        reason: order === MAX_ORDER ? tr('已經是最高階，不能再合併。', 'This is the highest order, so it cannot merge further.')
          : tr(`夥伴從第 ${start ^ (1 << order)} 頁開始，沒有以同一階空閒，所以不能合併。`, `Its buddy starts at page ${start ^ (1 << order)} and is not free at the same order, so they cannot merge.`),
      })
    }
    snap('end', free[MAX_ORDER].size ? tr('所有頁都合併回一整塊。', 'All pages have merged back into one block.') : tr('操作完成。', 'All operations are finished.'), { reason: tr('相鄰的空閒區塊若不是夥伴，就不會合併。', 'Neighbouring free blocks that are not buddies never merge.') })
    return rec.steps
  },
})
