import { tr } from '@/core/i18n'
import { parseNumbers, randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

interface Input { keys: number[]; size: number; find: number }

export default definePlugin<Input>({
  id: 'hash-table',
  title: tr('雜湊表：線性探測', 'Hash Table with Linear Probing'),
  code: [
    { text: 'insert(k):', label: 'insert' },
    { text: '    i ← k mod m', label: 'hash' },
    { text: tr('    while 第 i 格有別的鍵:', '    while slot i holds another key:'), label: 'probe' },
    { text: '        i ← (i + 1) mod m', label: 'probe' },
    { text: '    table[i] ← k', label: 'place' },
    { text: 'find(k):', label: 'find' },
    { text: '    i ← k mod m', label: 'find' },
    { text: tr('    while 第 i 格不是空的:', '    while slot i is not empty:'), label: 'look' },
    { text: '        if table[i] = k: return i', label: 'found' },
    { text: '        i ← (i + 1) mod m', label: 'look' },
    { text: '    return not found', label: 'missing' },
  ],
  fields: [
    { key: 'keys', label: tr('要放入的鍵', 'Keys to insert'), hint: tr('0 到 999 的整數，以逗號分隔；數量要比格數少', 'Integers from 0 to 999, separated by commas; fewer than the number of slots') },
    { key: 'size', label: tr('格數 m', 'Slots m'), hint: tr('5 到 13', '5 to 13') },
    { key: 'find', label: tr('要查詢的鍵', 'Key to look up') },
  ],
  defaultInput: { keys: '10, 22, 31, 4', size: '7', find: '31' },
  randomInput(random = Math.random) {
    const size = [7, 11, 13][randomInt(random, 0, 2)]
    const keys = new Set<number>()
    while (keys.size < size - 2) keys.add(randomInt(random, 0, 99))
    const list = [...keys]
    return { keys: list.join(', '), size: String(size), find: String(random() < 0.7 ? list[randomInt(random, 0, list.length - 1)] : randomInt(random, 0, 99)) }
  },
  parse(raw) {
    const size = parseWhole(raw.size, tr('格數', 'The number of slots'), 5, 13)
    const keys = parseNumbers(raw.keys, { max: 12 })
    if (keys.some((k) => k < 0)) throw new Error(tr('鍵請介於 0 到 999', 'Keys must be between 0 and 999'))
    if (new Set(keys).size !== keys.length) throw new Error(tr('鍵不可以重複', 'Keys must not repeat'))
    if (keys.length >= size) throw new Error(tr(`${size} 格最多放 ${size - 1} 個鍵，才能留下空格讓查詢停下來`, `${size} slots hold at most ${size - 1} keys, so that an empty slot remains to stop a lookup`))
    return { keys, size, find: parseWhole(raw.find, tr('要查詢的鍵', 'The key to look up'), 0, 999) }
  },
  run({ keys, size, find }) {
    const C = tr('查看格子', 'Slots examined'), X = tr('碰撞', 'Collisions')
    const rec = new StepRecorder([C, X])
    const table = Array<number | null>(size).fill(null)
    const snap = (code: string, explanation: string, reason: string | undefined, k: number | null, i: number, mark?: Mark, trail: number[] = []) => {
      const view: GridView = {
        kind: 'grid', rowTitle: '', colTitle: tr('索引', 'Index'), dense: true, rows: [tr('鍵', 'key'), 'k mod m'], cols: table.map((_, c) => String(c)),
        cells: [
          table.map((v, c) => ({ text: v === null ? '' : String(v), mark: c === i ? mark : trail.includes(c) ? 'excluded' : undefined })),
          table.map((v) => ({ text: v === null ? '' : String(v % size) })),
        ],
      }
      rec.record({ code, explanation, reason, view, variables: { k: k ?? '—', i: i < 0 ? '—' : i, α: `${table.filter((v) => v !== null).length} / ${size}` } })
    }
    snap('insert', tr(`準備 ${size} 個空格，依序放入 ${keys.join('、')}。`, `Start with ${size} empty slots and insert ${keys.join(', ')} in order.`), undefined, null, -1)
    for (const k of keys) {
      let i = k % size
      const trail: number[] = []
      rec.count(C)
      snap('hash', tr(`${k} mod ${size} = ${i}，先看第 ${i} 格。`, `${k} mod ${size} = ${i}, so look at slot ${i} first.`), undefined, k, i, 'active')
      while (table[i] !== null) {
        const next = (i + 1) % size
        rec.count(X)
        snap('probe', tr(`第 ${i} 格已經有 ${table[i]}，改看第 ${next} 格。`, `Slot ${i} already holds ${table[i]}. Try slot ${next}.`), next === 0 ? tr('走到底就繞回開頭。', 'At the end, wrap around to the start.') : tr('碰撞無法避免，線性探測的做法是往後找最近的空格。', 'Collisions cannot be avoided. Linear probing takes the nearest free slot after it.'), k, i, 'pivot', trail)
        trail.push(i)
        i = next
        rec.count(C)
      }
      table[i] = k
      snap('place', tr(`第 ${i} 格是空的，放入 ${k}。`, `Slot ${i} is empty. Put ${k} there.`), undefined, k, i, 'changed', trail)
    }
    let i = find % size
    const trail: number[] = []
    snap('find', tr(`查詢 ${find}：${find} mod ${size} = ${i}，從第 ${i} 格開始。`, `Look up ${find}: ${find} mod ${size} = ${i}, so start at slot ${i}.`), tr('查詢必須走和放入時相同的路線。', 'A lookup must follow the same route as the insertion.'), find, i, 'active')
    for (;;) {
      rec.count(C)
      const v = table[i]
      if (v === find) {
        snap('found', tr(`第 ${i} 格就是 ${find}，找到了，共看了 ${trail.length + 1} 格。`, `Slot ${i} holds ${find}. Found after examining ${trail.length + 1} slot${trail.length ? 's' : ''}.`), undefined, find, i, 'done', trail)
        return rec.steps
      }
      if (v === null) {
        snap('missing', tr(`第 ${i} 格是空的，可以確定 ${find} 不在表中。`, `Slot ${i} is empty, so ${find} is certainly not in the table.`), tr('如果它曾經放入，一定會停在這個空格或更前面。這也是刪除時不能直接清空格子的原因。', 'Had it been inserted, it would have stopped at this empty slot or earlier. This is also why deletion cannot simply clear a slot.'), find, i, 'changed', trail)
        return rec.steps
      }
      snap('look', tr(`第 ${i} 格是 ${v}，不是 ${find}，繼續往後看。`, `Slot ${i} holds ${v}, not ${find}. Move on.`), undefined, find, i, 'active', trail)
      trail.push(i)
      i = (i + 1) % size
    }
  },
})
