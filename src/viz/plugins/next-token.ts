import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

interface Input { tokens: string[]; start: string; temperature: number; length: number; seed: number }

/** 中文一個字、其他文字一個單字、一個標點，各算一個詞元 */
const tokenize = (text: string): string[] => text.toLowerCase().match(/\p{Script=Han}|[^\s\p{P}\p{S}\p{Script=Han}]+(?:['’][^\s\p{P}\p{S}\p{Script=Han}]+)*|[\p{P}\p{S}]/gu) ?? []
const wide = /[\p{Script=Han}，。！？、；：]/u
const join = (tokens: string[]) => tokens.reduce((out, t, i) => out + (i && !(wide.test(t) || wide.test(tokens[i - 1]) || /^[.,!?;:]$/.test(t)) ? ' ' : '') + t, '')
const percent = (p: number) => `${(100 * p).toFixed(1)}%`
const fixed = (x: number) => x.toFixed(2)

/** 固定種子的亂數（mulberry32），同樣的輸入永遠得到同樣的結果 */
function drawer(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** 二元語法模型：只看前一個詞元。GPT 以 Transformer 看完整段前文，但機率與抽樣的步驟相同 */
export default definePlugin<Input>({
  id: 'next-token',
  title: tr('逐一產生詞元', 'Generating Token by Token'),
  code: [
    { text: tr('數出每個詞元後面接過什麼', 'count what has followed each token'), label: 'count' },
    { text: tr('重複:', 'repeat:'), label: 'look' },
    { text: tr('    看最後一個詞元，取得候選', '    look at the last token, get candidates'), label: 'look' },
    { text: tr('    分數 = ln(次數)', '    score = ln(count)'), label: 'look' },
    { text: tr('    機率 = softmax(分數 ÷ 溫度)', '    probability = softmax(score ÷ temperature)'), label: 'softmax' },
    { text: tr('    依機率選一個，接到後面', '    pick one by probability and append it'), label: 'pick' },
    { text: tr('長度足夠或沒有候選時停止', 'stop when long enough or no candidate is left'), label: 'end' },
  ],
  fields: [
    { key: 'text', label: tr('訓練文字', 'Training text'), multiline: true, hint: tr('最多 60 個詞元、16 種；中文每個字算一個', 'Up to 60 tokens of 16 kinds. Each word or punctuation mark is one token') },
    { key: 'start', label: tr('開頭', 'First token'), hint: tr('必須在訓練文字中出現過', 'Must appear in the training text') },
    { key: 'temperature', label: tr('溫度', 'Temperature'), hint: tr('0 到 5；0 代表永遠選第一名', '0 to 5. With 0 the top choice always wins') },
    { key: 'length', label: tr('總長度', 'Total length'), hint: '2–20' },
    { key: 'seed', label: tr('亂數種子', 'Random seed'), hint: tr('換一個數字，會抽到不同的結果', 'A different number gives different draws') },
  ],
  defaultInput: {
    text: tr('貓坐在墊子上。狗坐在椅子上。貓看著狗。', 'The cat sat on the mat. The dog sat on the chair. The cat saw the dog.'),
    start: tr('貓', 'the'), temperature: '1', length: '8', seed: '7',
  },
  randomInput(random = Math.random) {
    const texts = tr('貓坐在墊子上。狗坐在椅子上。貓看著狗。|我愛吃魚。貓愛吃魚。我愛貓。|天亮了，鳥叫了。天黑了，貓叫了。',
      'The cat sat on the mat. The dog sat on the chair. The cat saw the dog.|I like fish. The cat likes fish. I like the cat.|One cat naps, one cat plays, and one dog naps.').split('|')
    const text = texts[randomInt(random, 0, texts.length - 1)]
    return {
      text, start: tokenize(text)[0], temperature: ['0', '0.5', '1', '1', '2'][randomInt(random, 0, 4)],
      length: String(randomInt(random, 6, 12)), seed: String(randomInt(random, 1, 999)),
    }
  },
  parse(raw) {
    const tokens = tokenize(raw.text)
    if (tokens.length < 2) throw new Error(tr('訓練文字至少需要 2 個詞元', 'The training text needs at least 2 tokens'))
    if (tokens.length > 60) throw new Error(tr(`訓練文字有 ${tokens.length} 個詞元，最多 60 個`, `The training text has ${tokens.length} tokens; at most 60 are allowed`))
    if (new Set(tokens).size > 16) throw new Error(tr('最多 16 種不同的詞元，畫面才看得清楚', 'At most 16 different tokens, so the picture stays readable'))
    const start = raw.start.trim().toLowerCase()
    if (!tokens.includes(start)) throw new Error(tr(`訓練文字中沒有詞元「${start}」`, `“${start}” is not a token of the training text`))
    const temperature = Number(raw.temperature)
    if (raw.temperature.trim() === '' || !(temperature >= 0 && temperature <= 5)) throw new Error(tr('溫度請介於 0 到 5', 'The temperature must be between 0 and 5'))
    if (temperature > 0 && temperature < 0.05) throw new Error(tr('溫度請用 0，或至少 0.05', 'Use a temperature of 0, or at least 0.05'))
    return {
      tokens, start, temperature,
      length: parseWhole(raw.length, tr('總長度', 'The total length'), 2, 20),
      seed: parseWhole(raw.seed, tr('亂數種子', 'The random seed'), 0, 999999),
    }
  },
  run({ tokens, start, temperature, length, seed }) {
    const D = tr('產生的詞元', 'Tokens generated')
    const rec = new StepRecorder([D])
    const kinds = [...new Set(tokens)]
    const counts = new Map(kinds.map((k) => [k, new Map<string, number>()]))
    tokens.slice(1).forEach((next, i) => {
      const row = counts.get(tokens[i])!
      row.set(next, (row.get(next) ?? 0) + 1)
    })
    const out = [start]
    const draw = drawer(seed)

    const record = (code: string, view: GridView, explanation: string, reason: string, variables: Record<string, string | number> = {}) =>
      rec.record({ code, view, explanation, reason, variables: { [tr('溫度', 'temperature')]: temperature, ...variables }, aside: { title: tr('目前的文字', 'Text so far'), items: [join(out)] } })

    const table: GridView = {
      kind: 'grid', rowTitle: tr('目前', 'Current'), colTitle: tr('下一個', 'Next'), rows: kinds, cols: kinds, dense: true,
      cells: kinds.map((a) => kinds.map((b) => ({ text: String(counts.get(a)!.get(b) ?? '') }))),
    }
    record('count', table, tr(`讀完 ${tokens.length} 個詞元，數出每個詞元後面接過什麼。`, `Read ${tokens.length} tokens and count what followed each one.`),
      tr('這就是全部的訓練。GPT 則以梯度下降調整大量參數，而且能看整段前文。', 'This is all the training. GPT instead adjusts a huge number of parameters by gradient descent and reads all the earlier text.'))

    while (out.length < length) {
      const now = out.at(-1)!
      const next = [...counts.get(now)!]
      if (!next.length) break
      const scores = next.map(([, n]) => Math.log(n))
      const top = Math.max(...scores)
      const best = scores.indexOf(top)
      const exps = scores.map((s) => Math.exp((s - top) / (temperature || 1)))
      const total = exps.reduce((a, b) => a + b, 0)
      const p = exps.map((e, i) => (temperature ? e / total : Number(i === best)))
      const upTo = p.map((_, i) => p.slice(0, i + 1).reduce((a, b) => a + b, 0))
      const view = (stage: number, chosen = -1): GridView => ({
        kind: 'grid', rowTitle: tr('候選', 'Candidate'), colTitle: '', rows: next.map(([t]) => t),
        cols: [tr('次數', 'count'), tr('分數', 'score'), tr('機率', 'probability'), tr('抽籤範圍', 'draw range')],
        cells: next.map(([, n], i) => {
          const mark: Mark | undefined = i === chosen ? 'done' : undefined
          return [
            { text: String(n), mark }, { text: fixed(scores[i]), mark },
            { text: stage ? percent(p[i]) : '', mark: mark ?? (stage === 1 ? 'changed' : undefined) },
            { text: stage && temperature ? `${fixed(i ? upTo[i - 1] : 0)}–${fixed(i === p.length - 1 ? 1 : upTo[i])}` : '', mark },
          ]
        }),
      })
      record('look', view(0), tr(`最後一個詞元是「${now}」，後面接過 ${next.length} 種。`, `The last token is “${now}”, which has been followed by ${next.length} kind${next.length === 1 ? '' : 's'} of token.`),
        tr('這個模型只看前一個詞元，所以更早的內容不會影響結果。', 'This model looks only at the previous token, so earlier text has no effect.'))
      record('softmax', view(1), temperature ? tr('把分數除以溫度，再換算成總和為 100% 的機率。', 'Divide the scores by the temperature and turn them into probabilities that add up to 100%.') : tr('溫度是 0，機率全部給第一名。', 'The temperature is 0, so the top choice gets all the probability.'),
        next.length === 1 ? tr('只有一個候選，溫度沒有影響。', 'There is only one candidate, so the temperature has no effect.')
          : !temperature ? tr('分數相同時，取先出現的那一個。', 'When scores are equal, the one seen first is taken.')
            : new Set(scores).size === 1 ? tr('候選的分數相同，溫度不會改變機率。', 'The candidates have equal scores, so the temperature changes nothing.')
              : temperature < 1 ? tr('溫度低於 1，差距被放大，更偏向第一名。', 'Below 1 the gaps widen, favouring the top choice.')
                : temperature > 1 ? tr('溫度高於 1，差距被縮小，冷門的更有機會。', 'Above 1 the gaps shrink, giving rare choices more of a chance.')
                  : tr('溫度是 1，機率就是次數的比例。', 'At 1 the probabilities equal the shares of the counts.'))
      let pick = best
      const r = temperature ? draw() : 0
      if (temperature) {
        pick = 0
        while (pick < p.length - 1 && r >= upTo[pick]) pick++
      }
      const token = next[pick][0]
      out.push(token)
      rec.count(D)
      record('pick', view(2, pick), temperature ? tr(`抽到 ${r.toFixed(3)}，落在「${token}」的範圍。`, `The draw is ${r.toFixed(3)}, within the range of “${token}”.`) : tr(`選擇第一名「${token}」。`, `Take the top choice, “${token}”.`),
        tr('接上去之後就不能更改，它會成為下一步的依據。', 'Once appended it cannot be changed, and it becomes the basis of the next step.'), temperature ? { [tr('抽到的數', 'draw')]: r.toFixed(3) } : {})
    }
    record('end', table, tr(`完成：${join(out)}`, `Done: ${join(out)}`),
      out.length < length ? tr(`「${out.at(-1)}」後面從來沒有接過別的詞元，只好停下來。`, `Nothing ever followed “${out.at(-1)}”, so generation has to stop.`)
        : tr('每一對相鄰的詞元都出現過，但整句話可能是全新的，也不保證合理。', 'Every adjacent pair has been seen before, yet the whole sentence may be new, and it need not make sense.'))
    return rec.steps
  },
})
