import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { definePlugin, type GridView, type Mark } from '../types'

interface Input { text: string; pattern: string }

export default definePlugin<Input>({
  id: 'kmp',
  title: tr('KMP 字串搜尋', 'KMP String Search'),
  code: [
    { text: tr('π ← prefix_function(p)       // 每個前綴「既是前綴又是後綴」的最長長度', 'π ← prefix_function(p)       // longest border of each prefix'), label: 'prefix' },
    { text: tr('for i, c in text:           // 文字位置 i 不後退', 'for i, c in text:           // the text position never moves back'), label: 'char' },
    { text: '    while j > 0 and p[j] ≠ c: j ← π[j − 1]', label: 'fallback' },
    { text: '    if p[j] = c: j ← j + 1', label: 'match' },
    { text: '    if j = len(p):', label: 'found' },
    { text: tr('        記錄 i − len(p) + 1;  j ← π[j − 1]   // 允許重疊', '        record i − len(p) + 1;  j ← π[j − 1]   // allow overlaps'), label: 'found' },
    { text: 'return found', label: 'end' },
  ],
  fields: [
    { key: 'text', label: tr('文字', 'Text'), hint: tr('最多 24 個字元', 'Up to 24 characters') },
    { key: 'pattern', label: tr('要找的字串', 'Pattern'), hint: tr('1 到 8 個字元', '1 to 8 characters') },
  ],
  defaultInput: { text: 'ABABDABACDABABCABAB', pattern: 'ABAB' },
  randomInput(random = Math.random) {
    const pick = (n: number) => Array.from({ length: n }, () => 'AB'[randomInt(random, 0, 1)]).join('')
    const pattern = pick(randomInt(random, 2, 4))
    return { text: pick(randomInt(random, 12, 18)), pattern }
  },
  parse(raw) {
    const text = [...raw.text.trim()], pattern = [...raw.pattern.trim()]
    if (!text.length) throw new Error(tr('請輸入文字', 'Please enter the text'))
    if (text.length > 24) throw new Error(tr('文字最多 24 個字元，畫面才看得清楚', 'The text can have at most 24 characters, so the picture stays readable'))
    if (!pattern.length || pattern.length > 8) throw new Error(tr('要找的字串需要 1 到 8 個字元', 'The pattern needs 1 to 8 characters'))
    return { text: text.join(''), pattern: pattern.join('') }
  },
  run(input) {
    const C = tr('字元比較', 'Character comparisons')
    const rec = new StepRecorder([C])
    const t = [...input.text], p = [...input.pattern]
    const m = p.length
    // 先算前綴函數（與書中 prefix_function 相同），比較次數一併計入
    const pi = Array<number>(m).fill(0)
    for (let i = 1, j = 0; i < m; i++) {
      while (j > 0 && (rec.count(C), p[j] !== p[i])) j = pi[j - 1]
      rec.count(C)
      if (p[j] === p[i]) j++
      pi[i] = j
    }
    const found: number[] = []
    const view = (i: number, j: number, mark: Mark, hits: Set<number> = new Set()): GridView => {
      const start = i - j
      return {
        kind: 'grid', rowTitle: '', colTitle: 'i', dense: true,
        rows: [tr('文字', 'text'), tr('對齊', 'aligned'), 'π'],
        cols: t.map((_, k) => String(k)),
        cells: [
          t.map((c, k) => ({ text: c, mark: k === i ? mark : found.some((f) => k >= f && k < f + m) || hits.has(k) ? 'done' : k < start ? 'excluded' : undefined })),
          t.map((_, k) => {
            const q = k - start
            return { text: q >= 0 && q < m ? p[q] : '', mark: q >= 0 && q < m ? (q === j && k === i ? mark : q < j ? 'done' : undefined) : undefined }
          }),
          t.map((_, k) => {
            const q = k - start
            return { text: q >= 0 && q < m ? String(pi[q]) : '' }
          }),
        ],
      }
    }
    rec.record({ code: 'prefix', explanation: tr(`先算出 π = [${pi.join(', ')}]。π[q] 是 p[0..q] 最長的「相同前綴與後綴」長度。`, `First compute π = [${pi.join(', ')}]. π[q] is the length of the longest proper prefix of p[0..q] that is also its suffix.`), reason: tr('比對失敗時，已經對上的部分不必重來：π 告訴我們可以直接保留多少。', 'On a mismatch, the matched part need not be redone: π says how much of it can be kept.'), view: view(0, 0, 'pivot'), variables: { pattern: input.pattern, π: pi.join(' ') } })
    let j = 0
    t.forEach((c, i) => {
      while (j > 0) {
        rec.count(C)
        if (p[j] === c) break
        rec.record({ code: 'fallback', explanation: tr(`文字[${i}] = ${c} 與 p[${j}] = ${p[j]} 不同，j 退回 π[${j - 1}] = ${pi[j - 1]}。`, `text[${i}] = ${c} differs from p[${j}] = ${p[j]}, so j falls back to π[${j - 1}] = ${pi[j - 1]}.`), reason: tr('字串往右滑，但前面已知相同的部分保留下來，文字位置 i 不後退。', 'The pattern slides right while keeping the part already known to match. The text position i never moves back.'), view: view(i, j, 'excluded'), variables: { i, j } })
        j = pi[j - 1]
      }
      rec.count(C)
      if (p[j] === c) {
        j++
        rec.record({ code: 'match', explanation: tr(`文字[${i}] = ${c} 與 p[${j - 1}] 相同，j 變成 ${j}。`, `text[${i}] = ${c} matches p[${j - 1}], so j becomes ${j}.`), view: view(i, j - 1, 'changed'), variables: { i, j } })
      } else {
        rec.record({ code: 'char', explanation: tr(`文字[${i}] = ${c} 與 p[0] = ${p[0]} 不同，前進到下一個字元。`, `text[${i}] = ${c} differs from p[0] = ${p[0]}. Move on to the next character.`), view: view(i, 0, 'excluded'), variables: { i, j } })
      }
      if (j === m) {
        found.push(i - m + 1)
        rec.record({ code: 'found', explanation: tr(`完整對上！在位置 ${i - m + 1} 找到。j 退回 π[${m - 1}] = ${pi[m - 1]}，繼續找重疊的出現。`, `A full match at position ${i - m + 1}. j falls back to π[${m - 1}] = ${pi[m - 1]} to keep looking for overlapping matches.`), view: view(i, m - 1, 'done'), variables: { i, j: pi[m - 1], found: found.join(', ') } })
        j = pi[m - 1]
      }
    })
    rec.record({ code: 'end', explanation: found.length ? tr(`找到 ${found.length} 處：位置 ${found.join(', ')}。`, `Found ${found.length} match${found.length === 1 ? '' : 'es'} at position${found.length === 1 ? '' : 's'} ${found.join(', ')}.`) : tr('沒有找到。', 'No match found.'), reason: tr(`文字長 ${t.length}、字串長 ${m}：i 只前進不後退，j 每次退回都會減少，所以總比較次數是 O(${t.length} + ${m})。`, `Text length ${t.length}, pattern length ${m}: i only moves forward and every fallback lowers j, so the total number of comparisons is O(${t.length} + ${m}).`), view: view(t.length - 1, 0, 'done', new Set()), variables: { found: found.join(', ') || '—' } })
    return rec.steps
  },
})
