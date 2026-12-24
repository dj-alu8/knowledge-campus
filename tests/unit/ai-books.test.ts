// 模型架構書籍：執行書中的 JavaScript 範例，並以不同的算法驗證幾個關鍵性質。
import { describe, expect, it } from 'vitest'
import { loader, seeded } from './book-code'

/** [書籍, 呼叫書中函式的運算式, 預期結果（JSON，誤差 0.0001 以內）] */
const CASES = [
  ['word-embedding', String.raw`analogy({"man": [0,0,1], "woman": [0,1,1], "king": [1,0,1], "queen": [1,1,1], "apple": [0,0,-1]}, "man", "king", "woman")`, String.raw`"queen"`],
  ['word-embedding', String.raw`[update([1, 0], [0.5, 0], 1, 0.1), cosine([1, 0], [3, 3])]`, String.raw`[[[1.0189, 0], [0.5378, 0]], 0.7071]`],
  ['recurrent-neural-network', String.raw`rnn([1, 0, 0, 0])`, String.raw`[0.7616, 0.3633, 0.1797, 0.0896]`],
  ['recurrent-neural-network', String.raw`lstm([1, 0, 0, 0], [0, 0, 10], [20, 0, -10], [0, 0, 10], [20, 0, -10])`, String.raw`[0.7615, 0.7615, 0.7615, 0.7615]`],
  ['bert', String.raw`((c) => [fill(c, "hot"), fill(c, "hot", "foam"), fill(c, "cold")])(["hot tea now", "hot tea please", "hot coffee foam"])`, String.raw`["tea", "coffee", null]`],
  ['bert', String.raw`((it) => maskTokens(["my", "dog", "is", "hairy"], ["a", "b"], () => it.shift()))([0.1, 0.5, 0.9, 0.1, 0.85, 0.6, 0.1, 0.95])`, String.raw`[["[MASK]", "dog", "b", "hairy"], {"0": "my", "2": "is", "3": "hairy"}]`],
  ['gpt', String.raw`[probabilities([2, 1, 0]), probabilities([2, 1, 0], 0.5), probabilities([2, 1, 0], 1, 2)]`, String.raw`[[0.6652, 0.2447, 0.09], [0.8668, 0.1173, 0.0159], [0.7311, 0.2689, 0]]`],
  ['gpt', String.raw`((m) => [generate(m, "the", 5), generate(m, "the", 6, () => 0.99)])(train("the cat sat on the cat mat"))`, String.raw`["the cat sat on the", "the cat mat"]`],
  ['mixture-of-experts', String.raw`[route([2, 1, 0, -1], 2), forward(10, [2, 1, 0], [(x) => x, (x) => 2 * x, null], 2)]`, String.raw`[[[0, 0.7311], [1, 0.2689]], 12.6894]`],
  ['mixture-of-experts', String.raw`[dispatch([0, 0, 0, 1], 2, 1.0), dispatch([0, 0, 0, 1], 2, 1.5)]`, String.raw`[[[[0, 1], [3]], [2]], [[[0, 1, 2], [3]], []]]`],
  ['state-space-model', String.raw`[scan([1, 0, 0], Array(3).fill(Math.log(2))), convolve([1, 0, 0], Math.log(2)), scan([5, 9, 9], [30, 0, 0])]`, String.raw`[[0.5, 0.25, 0.125], [0.5, 0.25, 0.125], [5, 5, 5]]`],
  ['state-space-model', String.raw`[merge(merge([0.5, 1], [0.2, 3]), [0.1, 2]), merge([0.5, 1], merge([0.2, 3], [0.1, 2]))]`, String.raw`[[0.01, 2.32], [0.01, 2.32]]`],
  ['residual-network', String.raw`[network(0.7, Array(5).fill(0), true), network(1, Array(20).fill(0.5), false)[1] < 1e-6, network(1, Array(20).fill(0.5), true)[1] > 1]`, String.raw`[[0.7, 1], true, true]`],
  ['residual-network', String.raw`[network(0, Array(10).fill(0.1), false)[1] * 1e10, network(0, Array(10).fill(0.1), true)[1]]`, String.raw`[1, 2.5937]`],
  ['vision-transformer', String.raw`[patches([[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16]], 2), tokens(224, 16), tokens(384, 16)]`, String.raw`[[[1,2,5,6],[3,4,7,8],[9,10,13,14],[11,12,15,16]], 197, 577]`],
  ['clip', String.raw`[loss([[2, 0], [0, 3]], [[1, 0], [0, 1]], 1), loss([[2, 0], [0, 3]], [[1, 0], [0, 1]]), classify([1, 2], [[5, 0], [0, 1]])]`, String.raw`[0.3133, 0, 1]`],
  ['generative-adversarial-network', String.raw`[objective([0.5, 0.5], [0.5, 0.5]), objective([1, 0], [0, 1]), bestDiscriminator([0.8, 0.2], [0.2, 0.2]), generatorGradients(-5)]`, String.raw`[-1.3863, 0, [0.8, 0.5], [0.0067, 0.9933]]`],
  ['variational-autoencoder', String.raw`[sample([1], [Math.log(4)], [0.5]), kl([0], [0]), kl([1], [0]), kl([0], [Math.log(4)]), loss([1, 2], [1, 1], [1], [0])]`, String.raw`[[2], 0, 0.5, 0.8069, 1.5]`],
  ['diffusion-model', String.raw`[addNoise(1, 0, 0.64), addNoise(0, 1, 0.64), schedule()[0], schedule().at(-1) < 1e-4, generate(0.3, [-1, 1]), generate(-0.3, [-1, 1])]`, String.raw`[0.8, 0.6, 0.9999, true, 1, -1]`],
]
/** 走訪結果中的每個數字，誤差不超過 0.0001 */
const same = (actual: any, expected: any, at = ''): void => {
  if (typeof expected === 'number') expect(Math.abs(actual - expected), `${at}：${actual} 與 ${expected}`).toBeLessThan(1.01e-4)
  else if (expected && typeof expected === 'object') {
    expect(Object.keys(actual)).toEqual(Object.keys(expected))
    for (const k of Object.keys(expected)) same(actual[k], expected[k], `${at}/${k}`)
  } else expect(actual).toBe(expected)
}
const close = (a: number, b: number) => expect(Math.abs(a - b), `${a} 與 ${b}`).toBeLessThan(1e-6 * Math.max(1, Math.abs(b)))

describe.each(['book.md', 'book.en.md'])('模型架構書籍（%s）', (file) => {
  const load = loader(file) as (book: string, names: string[]) => Record<string, any>

  it.each(CASES)('%s：%s', (book, expression, expected) => {
    same(load(book, [`answer: ${expression}`]).answer, JSON.parse(expected))
  })

  it('殘差網路：導數與數值微分相同', () => {
    const { network } = load('residual-network', ['network'])
    const { rand } = seeded(2015)
    for (let r = 0; r < 100; r++) {
      const weights = Array.from({ length: rand(1, 8) }, () => rand(-15, 15) / 10), x = rand(-20, 20) / 10, h = 1e-6
      for (const shortcut of [false, true]) {
        const numeric = (network(x + h, weights, shortcut)[0] - network(x - h, weights, shortcut)[0]) / (2 * h)
        expect(Math.abs(network(x, weights, shortcut)[1] - numeric)).toBeLessThan(1e-4 * Math.max(1, Math.abs(numeric)))
      }
    }
  })

  it('狀態空間模型：逐步、卷積與平行合併得到相同的結果', () => {
    const { scan, convolve, discretize, merge } = load('state-space-model', ['scan', 'convolve', 'discretize', 'merge'])
    const { rand, array } = seeded(2023)
    const tree = (s: number[][]): number[] => (s.length === 1 ? s[0] : merge(tree(s.slice(0, s.length >> 1)), tree(s.slice(s.length >> 1))))
    for (let r = 0; r < 100; r++) {
      const xs = array(rand(1, 12)), delta = rand(1, 30) / 10, a = -rand(1, 30) / 10
      const line: number[] = scan(xs, xs.map(() => delta), a), conv = convolve(xs, delta, a)
      line.forEach((y, i) => close(y, conv[i]))
      const [keep, write] = discretize(a, 1, delta)
      close(tree(xs.map((x) => [keep, write * x]))[1], line.at(-1)!)
    }
  })

  it('GAN：書中的鑑別器確實是最佳的', () => {
    const { bestDiscriminator } = load('generative-adversarial-network', ['bestDiscriminator'])
    for (const p of [0.1, 0.5, 0.9]) for (const q of [0.2, 0.6]) {
      const value = (d: number) => p * Math.log(d) + q * Math.log(1 - d)
      const [best] = bestDiscriminator([p], [q])
      for (let i = 1; i < 100; i++) expect(value(i / 100)).toBeLessThanOrEqual(value(best) + 1e-12)
    }
  })

  it('VAE：KL 與數值積分相同', () => {
    const { kl } = load('variational-autoencoder', ['kl'])
    for (const mean of [-1, 0, 2]) for (const logVariance of [-1, 0, 1]) {
      const s = Math.exp(logVariance / 2), h = 0.001
      let total = 0
      for (let z = mean - 10 * s; z < mean + 10 * s; z += h) {
        const logQ = -((z - mean) ** 2) / (2 * s * s) - Math.log(s) - Math.log(2 * Math.PI) / 2
        total += Math.exp(logQ) * (logQ + (z * z) / 2 + Math.log(2 * Math.PI) / 2) * h
      }
      expect(Math.abs(kl([mean], [logVariance]) - total)).toBeLessThan(1e-3)
    }
  })

  it('ViT：圖塊不重疊也不遺漏', () => {
    const { patches } = load('vision-transformer', ['patches'])
    const image = Array.from({ length: 8 }, (_, r) => Array.from({ length: 12 }, (_, c) => r * 12 + c))
    const out: number[][] = patches(image, 4)
    expect(out).toHaveLength(6)
    expect(out.flat().sort((a, b) => a - b)).toEqual(image.flat())
    expect(() => patches(image, 5)).toThrow()
  })
})
