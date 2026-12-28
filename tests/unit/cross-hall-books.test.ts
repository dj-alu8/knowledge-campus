// 快取、貝氏定理、大圓航線、行駛方向與 SIR 模型：執行書中的 JavaScript，並核對內文、圖表與本站資料的數字。
import { readFileSync } from 'node:fs'
import { neighbors } from 'topojson-client'
import { describe, expect, it } from 'vitest'
import { MAP_CODES } from '@/core/country-codes'
import { logTicks, parseLineChart, ticks } from '@/markdown/line-chart'
import { greatCircle, parseMapFigures } from '@/markdown/projections'
import { loader, seeded } from './book-code'

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const text = (book: string, file: string) => readFileSync(`content/books/${book}/${file}`, 'utf8').replace(/\r\n/g, '\n')
const blocks = (book: string, file: string, kind: string) => [...text(book, file).matchAll(new RegExp('^```' + kind + '\\n([\\s\\S]*?)^```', 'gm'))].map((m) => m[1])
const charts = (book: string, file: string) => blocks(book, file, 'line-chart').map(parseLineChart)
const FILES = ['book.md', 'book.en.md']
const LONDON: [number, number] = [-0.46, 51.47], TOKYO: [number, number] = [140.39, 35.77]

describe.each(FILES)('跨館書籍的範例與數字（%s）', (file) => {
  const load = loader(file)

  it('快取模擬：逐列、逐欄與裝得下的情況', () => {
    const { Cache, walk } = load('cpu-cache', ['Cache', 'walk']) as Record<string, any>
    expect(walk(new Cache(32768, 64, 8), 256, true)).toBe(4096)
    expect(walk(new Cache(32768, 64, 8), 256, false)).toBe(65536)
    expect(walk(new Cache(524288, 64, 8), 256, false)).toBe(4096)
    const small = new Cache(128, 64, 2)   // 一組兩路：用過的留下，最久沒用的淘汰
    expect([0, 64, 0, 128, 0, 64].map((a) => small.access(a))).toEqual([false, false, true, false, true, false])
  })

  it('貝氏定理：公式、連續更新與對數版本一致，圖表數字正確', () => {
    const { posterior, repeat, repeatLog } = load('bayes-theorem', ['posterior', 'repeat', 'repeatLog'])
    expect(posterior(0.01, 0.9, 0.09)).toBeCloseTo(0.0917, 4)
    expect(repeat(0.01, 0.9, 0.09, 2)).toBeCloseTo(0.503, 3)
    for (let n = 0; n <= 5; n++) {
      expect(repeat(2 / 3, 0.5, 1, n)).toBeCloseTo(2 / (2 + 2 ** n), 12)
      expect(repeatLog(2 / 3, 0.5, 1, n)).toBeCloseTo(2 / (2 + 2 ** n), 12)
    }
    const [chart] = charts('bayes-theorem', file)
    ;[0.09, 0.01].forEach((alarm, k) => chart.at.forEach((p, i) => expect(chart.series[k].values[i]).toBeCloseTo(100 * posterior(p / 100, 0.9, alarm), 0)))
  })

  it('大圓：距離、中途點與總長', () => {
    const { distance, along, length } = load('great-circle', ['distance', 'along', 'length'])
    expect(Math.round(distance(LONDON, TOKYO))).toBe(9591)
    expect(Math.round(distance([0, 60], [180, 60]))).toBe(6672)
    const middle = along(LONDON, TOKYO, 0.5)
    expect(middle[0]).toBeCloseTo(90.2, 1)
    expect(middle[1]).toBeCloseTo(69.45, 1)
    expect(length([LONDON, middle, TOKYO])).toBeCloseTo(distance(LONDON, TOKYO), 6)
    const drawn = greatCircle(LONDON, TOKYO)   // 插圖使用的大圓與書中的函式一致
    drawn.forEach((p, i) => along(LONDON, TOKYO, i / 60).forEach((v: number, k: number) => expect(p[k]).toBeCloseTo(v, 6)))
    const route = readFileSync('content/history/routes.yaml', 'utf8').match(/id: magellan-route,.*?path: (\[\[.*?\]\])/)!
    expect(Math.round(length(JSON.parse(route[1])) / 100)).toBe(586)
  })

  it('行駛方向：四國範例，隨機地圖一定會停且不一致只減不增', () => {
    const { tippingPoint, conflicts, settle } = load('driving-side', ['tippingPoint', 'conflicts', 'settle'])
    expect([tippingPoint(1, 1), tippingPoint(1, 3), tippingPoint(1, 9)]).toEqual([0.5, 0.25, 0.1])
    const four = { A: ['B', 'C', 'D'], B: ['A', 'C'], C: ['A', 'B'], D: ['A'] }
    const start = { A: 'left', B: 'right', C: 'right', D: 'right' }
    expect(conflicts(four, start)).toBe(3)
    expect(settle(four, start)).toEqual([{ A: 'right', B: 'right', C: 'right', D: 'right' }, 1])
    const { rand } = seeded(20261228)
    for (let r = 0; r < 100; r++) {
      const map: Record<number, number[]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, []]))
      for (let a = 0; a < 12; a++) for (let b = 0; b < a; b++) if (rand(0, 3) === 0) { map[a].push(b); map[b].push(a) }
      const side = Object.fromEntries(Object.keys(map).map((k) => [k, rand(0, 1) ? 'left' : 'right']))
      const [end, switches] = settle(map, side)
      expect(switches).toBeLessThanOrEqual(conflicts(map, side) - conflicts(map, end))
    }
  })

  it('行駛方向：內文的統計由本站交通資料與底圖算出', () => {
    const world = json('content/traffic/world.json')
    const shapes = json('public/history/base.json').topology.objects.countries.geometries as { id: string }[]
    const near = neighbors(shapes as never)
    const side = shapes.map(({ id }) => (world[id] ?? world[(MAP_CODES as Record<string, string>)[id]])?.side as string | undefined)
    let borders = 0, mixed = 0
    near.forEach((list, a) => list.forEach((b) => { if (b > a && side[a] && side[b]) { borders++; if (side[a] !== side[b]) mixed++ } }))
    const left = side.flatMap((s, i) => (s === 'left' ? [i] : []))
    const pressed = side.filter((s, i) => { const list = near[i].filter((j) => side[j]); return s && list.filter((j) => side[j] !== s).length * 2 > list.length })
    const numbers = [borders, mixed, left.length, left.filter((i) => !near[i].length).length]
    expect(numbers).toEqual([320, 29, 73, 43])
    expect(pressed).toHaveLength(9)
    for (const n of numbers) expect(text('driving-side', file)).toMatch(new RegExp(`\\| ${n}( [條個])? \\|`))
  })

  it('SIR：總和為 1、兩種算法一致，圖表與模擬相符', () => {
    const { simulate, finalSize } = load('epidemic-sir', ['simulate', 'finalSize'])
    const run = simulate(0.2, 0.1, 400) as number[][]
    for (const day of run) expect(day[0] + day[1] + day[2]).toBeCloseTo(1, 9)
    const peak = run.reduce((best, d, i) => (d[1] > run[best][1] ? i : best), 0)
    expect(peak).toBe(91)
    expect(run[peak][1]).toBeCloseTo(0.153, 3)
    expect(run[400][2]).toBeCloseTo(finalSize(2), 3)
    expect(finalSize(0.9)).toBeCloseTo(0, 9)
    ;[[1.5, 58], [2, 80], [3, 94]].forEach(([r0, percent]) => expect(Math.round(finalSize(r0) * 100)).toBe(percent))
    const [groups, compare] = charts('epidemic-sir', file)
    groups.series.forEach((s, k) => groups.at.forEach((d, i) => expect(Math.abs(s.values[i] - 100 * run[d][k])).toBeLessThan(0.051)))
    ;[1.5, 2, 3].forEach((r0, k) => { const r = simulate(r0 / 10, 0.1, 240) as number[][]; compare.at.forEach((d, i) => expect(Math.abs(compare.series[k].values[i] - 100 * r[d][1])).toBeLessThan(0.051)) })
  })

  it('加深的三本：探測次數、四層頁表與分類評分', () => {
    const [probes] = charts('hash-table', file)
    probes.at.forEach((a, i) => {
      expect(Math.abs(probes.series[0].values[i] - (1 + 1 / (1 - a) ** 2) / 2)).toBeLessThan(0.006)
      expect(probes.series[1].values[i]).toBeCloseTo(1 + a, 9)
    })
    const { levelIndexes } = load('virtual-memory', ['levelIndexes'])
    expect(levelIndexes(0x7f3a12345abc)).toEqual([254, 232, 145, 325])
    const { score } = load('overfitting', ['score'])
    const rows = text('overfitting', file).split('\n').filter((l) => /^\| (低|中|高|Low|Middle|High) \| \d/.test(l))
    expect(rows).toHaveLength(3)
    for (const row of rows) {
      const [tp, fp, precision, recall, f1, accuracy] = row.split('|').slice(2, -1).map((c) => parseFloat(c))
      const [p, r, f] = score(tp, fp, 100 - tp)
      expect([p * 100, r * 100].map((v) => Number(v.toFixed(1)))).toEqual([precision, recall])
      expect(Number(f.toFixed(2))).toBeCloseTo(f1, 1)
      expect(Number(((100 * (10000 - fp - 100 + tp)) / 10000).toFixed(1))).toBe(accuracy)
    }
    expect(score(0, 0, 5)).toEqual([0, 0, 0])
  })
})

describe('折線圖與新的地圖插圖', () => {
  it('解析格式並拒絕錯誤的寫法', () => {
    const ok = parseLineChart('x log: 大小 | 1 10 100\ny: 時間\nR0 = 2: 1 2 3\nnote: 說明: 可以有冒號')
    expect(ok).toEqual({ x: '大小', y: '時間', log: true, logY: false, at: [1, 10, 100], series: [{ name: 'R0 = 2', values: [1, 2, 3] }], note: '說明: 可以有冒號' })
    for (const bad of ['', 'x: a | 1 2\ny: b', 'x: a | 2 1\nk: 1 2', 'x: a | 1 2\nk: 1', 'x: a | 1 2\nk: 1 z', 'x log: a | 0 1\nk: 1 2', 'x: a | 1 2\na: 1 2\nb: 1 2\nc: 1 2\nd: 1 2']) expect(() => parseLineChart(bad), bad).toThrow()
  })
  it('刻度涵蓋最大值', () => {
    expect(logTicks(1.3, 114)).toEqual([1, 2, 5, 10, 20, 50, 100, 200])
    expect(() => parseLineChart('x: a | 1 2\ny log: b\nk: 0 1')).toThrow()
    expect(ticks(100)).toEqual([0, 50, 100])
    for (const max of [0.6, 1.9, 7, 50.5, 114]) { const t = ticks(max); expect(t.at(-1)!).toBeGreaterThanOrEqual(max); expect(t.length).toBeLessThanOrEqual(6) }
  })
  it('航線與行駛方向', () => {
    expect(parseMapFigures('path -0.46,51.47 140.39,35.77 | a')).toEqual([{ kind: 'path', from: LONDON, to: TOKYO, caption: 'a' }])
    expect(parseMapFigures('driving | b')).toEqual([{ kind: 'driving', caption: 'b' }])
    for (const bad of ['path 0,0', 'path 0,0 1', 'path 0,85 10,0', 'path -100,0 100,0', 'path 5,0 5,10', 'path a,b 1,2', 'driving left']) expect(() => parseMapFigures(bad), bad).toThrow()
    for (const file of FILES) expect([...blocks('great-circle', file, 'map-figure'), ...blocks('driving-side', file, 'map-figure')].flatMap(parseMapFigures)).toHaveLength(2)
  })
})
