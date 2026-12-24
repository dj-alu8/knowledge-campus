import { tr } from '@/core/i18n'
import { randomInt } from '../parse'
import { StepRecorder } from '../recorder'
import { parseWhole } from '../shared'
import { definePlugin, type GridView, type Mark } from '../types'

interface Input { data: number[]; noise: number[]; steps: number }

const T = 1000
const show = (x: number) => x.toFixed(2).replace(/^-(0\.00)$/, '$1').replace('-', '−')

function parseDecimals(raw: string, what: string, limit: number): number[] {
  const parts = raw.replace(/−/g, '-').split(/[\s,，、]+/).filter(Boolean)
  if (!parts.length) throw new Error(tr(`${what}至少需要一個數字`, `${what}: at least one number is required`))
  if (parts.length > 5) throw new Error(tr(`${what}最多 5 個，畫面才看得清楚`, `${what}: at most 5 numbers, so the picture stays readable`))
  return parts.map((s) => {
    const x = Number(s)
    if (!Number.isFinite(x)) throw new Error(tr(`「${s}」不是數字`, `“${s}” is not a number`))
    if (Math.abs(x) > limit) throw new Error(tr(`「${s}」請介於 −${limit} 到 ${limit}`, `“${s}” must be between −${limit} and ${limit}`))
    return x
  })
}

/** DDPM 的線性排程：每一步剩下的訊號比例 ᾱ */
function schedule() {
  let left = 1
  return Array.from({ length: T }, (_, t) => (left *= 1 - (1e-4 + ((0.02 - 1e-4) * t) / (T - 1))))
}

/** 資料只有幾個數字時，最佳的還原答案可以直接算出來，不需要神經網路 */
function estimate(x: number, left: number, data: number[]) {
  const logs = data.map((d) => -((x - Math.sqrt(left) * d) ** 2) / (2 * (1 - left)))
  const top = Math.max(...logs)
  const weights = logs.map((v) => Math.exp(v - top))
  return weights.reduce((sum, w, i) => sum + w * data[i], 0) / weights.reduce((a, b) => a + b, 0)
}

export default definePlugin<Input>({
  id: 'diffusion',
  title: tr('擴散模型去噪', 'Diffusion Denoising'),
  code: [
    { text: tr('x = 純雜訊', 'x = pure noise'), label: 'start' },
    { text: tr('由雜訊多到雜訊少:', 'from much noise to little:'), label: 'estimate' },
    { text: tr('    x̂₀ = 猜測的原值', '    x̂₀ = guess of the original'), label: 'estimate' },
    { text: '    ε̂ = (x − √ᾱ · x̂₀) ÷ √(1 − ᾱ)', label: 'mix' },
    { text: '    x = √ᾱ′ · x̂₀ + √(1 − ᾱ′) · ε̂', label: 'mix' },
    { text: tr('最後一步：x = x̂₀', 'last step: x = x̂₀'), label: 'end' },
  ],
  fields: [
    { key: 'data', label: tr('真實資料', 'Real data'), hint: tr('以數字代替圖片，最多 5 個，介於 −3 到 3', 'Numbers in place of images: up to 5, between −3 and 3') },
    { key: 'noise', label: tr('起始雜訊', 'Starting noise'), hint: tr('每個數字各自產生一筆結果，最多 5 個，介於 −4 到 4', 'Each number produces one result: up to 5, between −4 and 4') },
    { key: 'steps', label: tr('去噪步數', 'Denoising steps'), hint: '2–10' },
  ],
  defaultInput: { data: '-1, 1', noise: '0.3, -0.3, 1.4, -0.9', steps: '6' },
  randomInput(random = Math.random) {
    const normal = () => Math.max(-4, Math.min(4, Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())))
    const data = ['-1, 1', '-2, 0, 2', '-1.5, 0.5, 1.5', '0, 2']
    return {
      data: data[randomInt(random, 0, data.length - 1)],
      noise: Array.from({ length: 4 }, () => normal().toFixed(2)).join(', '),
      steps: String(randomInt(random, 4, 10)),
    }
  },
  parse(raw) {
    return {
      data: parseDecimals(raw.data, tr('真實資料', 'Real data'), 3),
      noise: parseDecimals(raw.noise, tr('起始雜訊', 'Starting noise'), 4),
      steps: parseWhole(raw.steps, tr('去噪步數', 'The number of denoising steps'), 2, 10),
    }
  },
  run({ data, noise, steps }) {
    const C = tr('猜測次數', 'Guesses')
    const rec = new StepRecorder([C])
    const all = schedule()
    const levels = Array.from({ length: steps }, (_, i) => all[i * Math.floor(T / steps)])
    const names = noise.map((_, i) => 'ABCDE'[i])
    /** 每筆結果到目前為止的值，第 0 格是起始雜訊 */
    const history = noise.map((x) => [x])

    const snap = (code: string, explanation: string, reason: string, left: number | null, guesses?: number[]) => {
      const at = history[0].length - 1
      const mark: Mark = code === 'end' ? 'done' : code === 'mix' ? 'changed' : 'active'
      const view: GridView = {
        kind: 'grid', rowTitle: tr('結果', 'Result'), colTitle: tr('去噪步數', 'Step'), rows: names,
        cols: Array.from({ length: steps + 1 }, (_, i) => (i ? String(i) : tr('雜訊', 'noise'))),
        cells: history.map((h) => Array.from({ length: steps + 1 }, (_, i) => ({ text: i < h.length ? show(h[i]) : '', mark: i === at ? mark : undefined }))),
      }
      rec.record({
        code, explanation, reason, view,
        variables: left === null ? {} : { [tr('ᾱ（剩下的訊號）', 'ᾱ (signal left)')]: left.toFixed(4) },
        aside: guesses ? { title: tr('猜測的原值 x̂₀', 'Guessed original x̂₀'), items: guesses.map((g, i) => `${names[i]}: ${show(g)}`) } : { title: tr('真實資料', 'Real data'), items: data.map(show) },
      })
    }

    snap('start', tr(`從 ${noise.length} 個雜訊開始，它們與資料無關。`, `Start from ${noise.length} noise value${noise.length === 1 ? '' : 's'} unrelated to the data.`),
      tr('真正的模型以整張圖片進行同樣的計算，每個像素都是一個數字。', 'A real model does the same with whole images, where every pixel is a number.'), levels[steps - 1])
    for (let i = steps - 1; i >= 0; i--) {
      const left = levels[i]
      const guesses = history.map((h) => estimate(h.at(-1)!, left, data))
      rec.count(C, guesses.length)
      snap('estimate', tr(`訊號比例 ${left.toFixed(4)}，猜測每一筆的原值。`, `With signal share ${left.toFixed(4)}, guess the original of each.`),
        left < 0.1 ? tr('雜訊很多，任何資料都有可能，所以猜測偏向所有資料的平均。', 'There is a lot of noise and any data point is possible, so guesses lean toward the average of them all.')
          : left < 0.9 ? tr('雜訊變少，比較不像的資料權重下降，猜測開始靠向其中一個。', 'With less noise, unlikely data points lose weight and guesses move toward one of them.')
            : tr('幾乎沒有雜訊，猜測多半已經落在某一筆資料上。', 'Hardly any noise is left, so guesses mostly sit on one data point.'), left, guesses)
      const next = i ? levels[i - 1] : 1
      history.forEach((h, k) => {
        const e = (h.at(-1)! - Math.sqrt(left) * guesses[k]) / Math.sqrt(1 - left)
        h.push(Math.sqrt(next) * guesses[k] + Math.sqrt(1 - next) * e)
      })
      if (i) snap('mix', tr(`重新混合，訊號比例升到 ${next.toFixed(4)}。`, `Mix again, raising the signal share to ${next.toFixed(4)}.`), tr('只前進一小步，下一步還能依新的位置修正猜測。', 'It moves only a little, so the next step can correct the guess from the new position.'), next, guesses)
    }
    const finals = history.map((h) => h.at(-1)!)
    const near = finals.every((x) => data.some((d) => Math.abs(x - d) < 0.05))
    snap('end', tr(`完成：${finals.map((x, i) => `${names[i]} = ${show(x)}`).join('、')}。`, `Done: ${finals.map((x, i) => `${names[i]} = ${show(x)}`).join(', ')}.`),
      near ? tr('每一筆都走到某個真實資料。這裡的猜測是精確答案，所以只會重現資料；神經網路學到的是一般規律，才會產生新的圖片。', 'Every result reached a real data point. The guesses here are exact, so they only reproduce the data. A neural network learns general patterns, which is how new images arise.')
        : tr('有些結果停在資料之間。增加步數，或避開正中間的起點，通常會更接近真實資料。', 'Some results stopped between data points. More steps, or a start away from the exact middle, usually bring them closer to real data.'), null)
    return rec.steps
  },
})
