import { isLandmark, isTraffic } from '@/core/schema'
import { VERBATIM_KEYS } from '@/core/traffic'
import { LANDMARK_VERBATIM } from '@/core/landmark'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadContent } from '../../build/content-loader'
import { isChinese, plural, tr } from '@/core/i18n'
import { checkTranslation, localizeBook } from '@/core/translation'
import { makeBook } from './fixtures'

const HAN = /[\u3400-\u9fff]/

/** 以指定語言重新載入模組，等同瀏覽器切換語言後重新載入頁面 */
async function inLanguage<T>(saved: string, load: () => Promise<T>): Promise<T> {
  vi.resetModules()
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem() {} })
  return load()
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

describe('介面語言', () => {
  it('預設中文，設定為 en 時使用英文，設定損毀時回到中文', async () => {
    expect(tr('中', 'En')).toBe('中')
    const load = () => import('@/core/i18n')
    expect((await inLanguage('{"language":"en"}', load)).tr('中', 'En')).toBe('En')
    expect((await inLanguage('{"language":"fr"}', load)).tr('中', 'En')).toBe('中')
    expect((await inLanguage('{壞掉', load)).tr('中', 'En')).toBe('中')
  })
  it('單複數與中文判斷', () => {
    expect([plural(1, 'book'), plural(0, 'book'), plural(2, 'shelf', 'shelves')]).toEqual(['1 book', '0 books', '2 shelves'])
    expect(isChinese('從中間開始找，每次排除一半')).toBe(true)
    expect(isChinese('Halve the range. Known in Chinese as 二分搜尋.')).toBe(false)
  })
  it('英文模式下，所有動畫的文字都沒有中文，計數器名稱也一致', async () => {
    const { loadPlugin, pluginIds } = await inLanguage('{"language":"en"}', () => import('@/viz/registry'))
    for (const id of pluginIds) {
      const p = (await loadPlugin(id))!
      let seed = 7
      const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
      const steps = p.run(p.parse(p.randomInput(random)))
      expect(JSON.stringify([p, steps]).match(/.{0,20}[\u3400-\u9fff]+/)?.[0], id).toBeUndefined()
      const names = Object.keys(steps[0].operations)
      for (const s of steps) {
        expect(Object.keys(s.operations), id).toEqual(names)
        expect(Object.values(s.operations).every(Number.isFinite), id).toBe(true)
      }
    }
  })
})

describe('英文版書籍', () => {
  const { books, collections, en } = loadContent(process.cwd())
  it('每本內建書與館藏都有英文版，只覆蓋文字', () => {
    expect([...en.translated].sort()).toEqual(books.map((b) => b.id).sort())
    for (const b of books) {
      const e = en.books.find((x) => x.id === b.id)!
      // 官方編號、當地名稱、條文出處與照片作者保留原文
      const metadata = Object.fromEntries(Object.entries(e.metadata).filter(([k]) => !(isTraffic(b.type) ? VERBATIM_KEYS : isLandmark(b.type) ? LANDMARK_VERBATIM : []).includes(k)))
      expect(HAN.test(JSON.stringify([e.title, e.summary, e.coreIdea, e.tags, metadata, e.chapters, e.relationships, e.evidence])), b.id).toBe(false)
      expect({ ...e, title: 0, summary: 0, coreIdea: 0, tags: 0, metadata: 0, chapters: 0, relationships: 0, evidence: 0 })
        .toEqual({ ...b, title: 0, summary: 0, coreIdea: 0, tags: 0, metadata: 0, chapters: 0, relationships: 0, evidence: 0 })
      expect(e.relationships.map((r) => [r.type, r.targetId])).toEqual(b.relationships.map((r) => [r.type, r.targetId]))
      expect(e.evidence?.map((x) => x.level), b.id).toEqual(b.evidence?.map((x) => x.level))
      // 複雜度等不含文字的資料必須與中文版相同
      for (const [k, v] of Object.entries(b.metadata)) if (k !== 'officialSource' && !HAN.test(JSON.stringify(v))) expect(e.metadata[k], `${b.id}.${k}`).toEqual(v)
    }
    expect(en.collections.map((c) => c.id)).toEqual(collections.map((c) => c.id))
    for (const c of en.collections) expect(HAN.test(JSON.stringify([c.name, c.description, c.domain, c.shelves.map((s) => [s.name, s.description])])), c.id).toBe(false)
  })

  const base = makeBook('demo', {
    title: '示範', englishTitle: 'Demo', summary: '摘要', chapters: [{ id: 'a', title: '甲', level: 1, content: '```js\n1\n```' }],
    relationships: [{ type: 'related', label: '雜湊表' }],
  })
  const text = { id: 'demo', summary: 'Summary', coreIdea: 'Idea', tags: [], metadata: {}, relationships: { 雜湊表: { label: 'Hash table' } }, chapters: [{ id: 'a', title: 'A', level: 1, content: '```js\n1\n```' }] }
  it('沒有英文版時保留中文內容，只換成英文書名', () => {
    expect(localizeBook(base, undefined)).toEqual({ ...base, title: 'Demo' })
  })
  it('檢查章節結構、未知關聯、程式碼區塊與殘留中文', () => {
    const ok = checkTranslation(base, text)
    expect([ok.errors, ok.warnings]).toEqual([[], []])
    expect(localizeBook(base, ok.translation)).toMatchObject({ title: 'Demo', summary: 'Summary', relationships: [{ type: 'related', label: 'Hash table' }] })
    expect(checkTranslation(base, { ...text, chapters: [] }).errors).toHaveLength(1)
    expect(checkTranslation(base, { ...text, relationships: { ...text.relationships, x: { note: 'n' } } }).errors).toHaveLength(1)
    expect(checkTranslation(base, { ...text, difficulty: 'advanced' }).errors).toHaveLength(1)
    expect(checkTranslation(base, { ...text, chapters: [{ id: 'a', title: 'A', level: 1, content: '還沒翻' }] }).warnings).toHaveLength(2)
  })
})
