import { describe, expect, it } from 'vitest'
import { loadContent } from '../../build/content-loader'
import { catBooks, dailyBook, factsOf, pickFact } from '@/cats/facts'
import { campusFur, MASCOTS } from '@/cats/mascots'
import { isScience, toSummary } from '@/core/schema'

const full = loadContent(process.cwd()).books
const books = full.map((b) => toSummary(b))
const cats = catBooks(books)
const day = (n: number) => dailyBook(books, new Date(2026, 0, 1 + n))!.id

describe('貓咪館藏', () => {
  it('36 本書都放在貓咪書架上，並具備五層內容、證據分級、審閱日期與參考資料', () => {
    expect(cats).toHaveLength(36)
    for (const b of cats) {
      expect(isScience(b.type), b.id).toBe(true)
      expect(b.categoryIds.some((c) => c.startsWith('cat/')), b.id).toBe(true)
      expect(full.find((x) => x.id === b.id)!.chapters.map((c) => c.level), b.id).toEqual([1, 2, 3, 4, 5])
      expect(b.evidence?.length, b.id).toBeGreaterThan(0)
      expect(b.lastReviewed, b.id).toMatch(/^\d{4}-\d\d-\d\d$/)
      expect(b.references.length, b.id).toBeGreaterThan(0)
      for (const r of b.references) expect(r.title && r.authors && r.url && (r.year || !r.url.includes('doi.org')), `${b.id}: ${r.title}`).toBeTruthy()
    }
  })
  it('標為迷思的說法都附上正確的說明', () => {
    for (const b of cats) for (const e of b.evidence ?? []) if (e.level === 'myth') expect(e.note, `${b.id}: ${e.claim}`).toBeTruthy()
  })
  it('健康、營養與照護的書都寫明何時該看獸醫', () => {
    for (const b of cats) if (['health-condition', 'nutrition', 'care-guide'].includes(b.type)) expect(b.metadata.seekVetWhen, b.id).toBeTruthy()
  })
})

describe('每日推薦與冷知識', () => {
  it('同一天固定，連續兩天不重複，一輪內每本各出現一次', () => {
    expect(day(0)).toBe(day(0))
    const run = Array.from({ length: 2000 }, (_, i) => day(i))
    run.forEach((id, i) => { if (i) expect(id, `第 ${i} 天`).not.toBe(run[i - 1]) })
    const start = Array.from({ length: 36 }, (_, i) => i).find((i) => new Set(run.slice(i, i + 36)).size === 36 && new Set(run.slice(i + 36, i + 72)).size === 36)
    expect(start).toBeDefined()
  })
  it('冷知識只取有充分證據的說法，迷思則說出正確內容', () => {
    const facts = factsOf(books)
    expect(facts.length).toBeGreaterThan(36)
    for (const f of facts) {
      const from = f.book.evidence!.find((e) => (f.myth ? e.note === f.text : e.claim === f.text))
      expect(from?.level).toBe(f.myth ? 'myth' : 'established')
    }
  })
  it('換一則不會拿到同一則，沒有書時不出錯', () => {
    const facts = factsOf(books)
    for (let i = 0; i < 200; i++) expect(pickFact(facts, facts[0])).not.toBe(facts[0])
    expect(pickFact([])).toBeUndefined()
    expect(dailyBook([], new Date())).toBeUndefined()
  })
})

it('導覽貓設定完整且 id 不重複', () => {
  expect(new Set(MASCOTS.map((m) => m.id)).size).toBe(MASCOTS.length)
  for (const m of MASCOTS) {
    expect(m.lines.length).toBeGreaterThan(0)
    expect(campusFur(m).fur).toMatch(/^#[0-9a-f]{6}$/i)
  }
})
