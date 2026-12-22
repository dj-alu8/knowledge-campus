import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseCatFigures } from '@/markdown/CatFigures'

const root = join(__dirname, '../../content/books')
const blocks = readdirSync(root).flatMap((id) => ['book.md', 'book.en.md'].flatMap((f) => {
  let text = ''
  try { text = readFileSync(join(root, id, f), 'utf8') } catch { return [] }
  return [...text.matchAll(/```cat-figure\r?\n([\s\S]*?)```/g)].map((m) => ({ where: `${id}/${f}`, code: m[1] }))
}))

describe('cat-figure 插圖', () => {
  it('館藏書籍中有插圖', () => expect(blocks.length).toBeGreaterThan(10))
  it.each(blocks)('$where 的插圖都能解析', ({ code }) => {
    const cats = parseCatFigures(code)
    expect(cats.length).toBeGreaterThan(0)
  })
  it('拒絕未知的外觀與選項', () => {
    expect(() => parseCatFigures('unicorn | x')).toThrow()
    expect(() => parseCatFigures('orange fly | x')).toThrow()
    expect(() => parseCatFigures('__proto__ | x')).toThrow()
  })
})
