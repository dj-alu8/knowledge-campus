import { describe, expect, it } from 'vitest'
import { loadContent } from '../../build/content-loader'
import { BUILDINGS } from '@/campus/buildings'
import { depthSort, inFront, iso, type Footprint } from '@/campus/iso'
import { isFree, plantTrees } from '@/campus/layout'
import { generateCover, MOTIFS, wrapTitle } from '@/covers/generate'

const books = loadContent('.').books

describe('封面產生器', () => {
  it('同一本書永遠得到同一張封面', () => {
    for (const b of books) expect(generateCover(b)).toEqual(generateCover(structuredClone(b)))
  })
  it('內建書籍的封面彼此不同', () => {
    const art = books.map((b) => JSON.stringify(generateCover(b)))
    expect(new Set(art).size).toBe(books.length)
  })
  it('同主題、不同 ID 也會有不同變化', () => {
    const base = books[0]
    const covers = Array.from({ length: 20 }, (_, i) => JSON.stringify(generateCover({ ...base, id: `x-${i}` })))
    expect(new Set(covers).size).toBeGreaterThan(15)
  })
  it('所有圖樣都能畫出有限座標', () => {
    for (const motif of Object.keys(MOTIFS)) {
      const c = generateCover({ ...books[0], cover: { motif } })
      expect(c.art.length, motif).toBeGreaterThan(0)
      expect(JSON.stringify(c.art), motif).not.toMatch(/null|NaN/)
    }
  })
  it('原型鏈上的名稱不會被當成圖樣', () => {
    expect(() => generateCover({ ...books[0], cover: { motif: 'constructor', palette: 'toString' } })).not.toThrow()
  })
  it('長書名最多三行', () => {
    expect(wrapTitle('一個非常非常非常長的演算法名稱用來測試封面的換行是否正確運作而且不會超出').lines.length).toBeLessThanOrEqual(3)
    expect(wrapTitle('二分搜尋').lines).toEqual(['二分搜尋'])
  })
})

describe('等角投影與校園配置', () => {
  it('投影是 2:1，z 往上', () => {
    expect(iso(1, 0)).toEqual({ x: 32, y: 16 })
    expect(iso(0, 1)).toEqual({ x: -32, y: 16 })
    expect(iso(0, 0, 1).y).toBeLessThan(0)
  })
  it('深度排序：靠近觀者的一律後畫', () => {
    const items: Footprint[] = [...BUILDINGS.map((b) => b.footprint), ...plantTrees().map((t) => ({ x0: t.x - 0.3, y0: t.y - 0.3, x1: t.x + 0.3, y1: t.y + 0.3 }))]
    const sorted = depthSort([...items].reverse())
    expect(sorted).toHaveLength(items.length)
    let wrong = 0
    sorted.forEach((a, i) => sorted.slice(i + 1).forEach((b) => { if (inFront(a, b) && !inFront(b, a)) wrong++ }))
    expect(wrong).toBe(0)
  })
  it('建築互不重疊，樹木不長在路上', () => {
    const f = BUILDINGS.map((b) => b.footprint)
    f.forEach((a, i) => f.slice(i + 1).forEach((b) => expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0).toBe(true)))
    expect(plantTrees().every((t) => isFree(t.x, t.y, 0.5))).toBe(true)
  })
})
