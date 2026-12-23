import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildSchemaFiles } from '../../build/schema-files'
import { loadContent } from '../../build/content-loader'
import { classifyComplexity } from '@/core/labels'
import { escapeTableLinks, extractWikiLinks, parseChapters, parseMarkdownBook, serializeMarkdownBook } from '@/core/markdown-book'
import { parseBook } from '@/core/migrate'
import { collectRelated, findPrerequisiteCycle } from '@/core/relationships'
import type { KnowledgeBook } from '@/core/schema'
import { validateLibrary } from '@/core/validate'
import { makeBook } from './fixtures'

describe('Markdown 書籍格式', () => {
  it('匯出再匯入後內容完全一致', () => {
    const book = makeBook('roundtrip', {
      title: '冒號: "引號" # 井號',
      chapters: [
        { id: 'a', title: '第一章', level: 1, content: '公式 $O(n)$\n\n```python\n# 這是註解不是標題\nprint(1)\n```' },
        { id: 'b', title: '附錄', content: '# 章節內的 H1\n\n文字' },
      ],
    })
    const parsed = parseBook(parseMarkdownBook(serializeMarkdownBook(book)))
    expect(parsed).toEqual({ ok: true, book })
  })
  it('沒有標記時以 H1 切分並保留前言，支援 CRLF', () => {
    const c = parseChapters('前言\r\n\r\n# Intro\r\n文字\r\n# Intro\r\n第二')
    expect(c.map((x) => [x.id, x.content])).toEqual([['intro-3', '前言'], ['intro', '文字'], ['intro-2', '第二']])
  })
  it('程式碼中的 [[...]] 不視為內部連結', () => {
    expect(extractWikiLinks('見 [[a-b]] 與 [[c|標題]]，`[[x]]`\n```\nm[[y]]\n```')).toEqual(['a-b', 'c'])
  })
  it('表格中的內部連結不會被欄位分隔線切開', () => {
    const md = '| [[a|甲]] | [[b]] |\n文字 [[c|丙]]\n```\n| [[d|丁]] |\n```'
    const escaped = escapeTableLinks(md)
    expect(escaped).toBe('| [[a\\|甲]] | [[b]] |\n文字 [[c|丙]]\n```\n| [[d|丁]] |\n```')
    expect(escapeTableLinks(escaped)).toBe(escaped)
    expect(extractWikiLinks(escaped)).toEqual(['a', 'b', 'c'])
  })
})

describe('Schema 與遷移', () => {
  it('v0 資料可遷移', () => {
    const r = parseBook({ id: 'old', title: '舊', type: 'concept', chapters: '單一內容' })
    expect(r.ok && r.book.schemaVersion).toBe(1)
    expect(r.ok && r.book.chapters[0].content).toBe('單一內容')
  })
  it('拒絕較新版本、錯誤 metadata 與危險封面／網址', () => {
    expect(parseBook({ ...makeBook('a'), schemaVersion: 99 }).ok).toBe(false)
    expect(parseBook({ ...makeBook('a'), metadata: { timeComplexity: 'O(n)' } }).ok).toBe(false)
    expect(parseBook({ ...makeBook('a'), cover: { image: 'data:image/svg+xml;base64,AAAA' } }).ok).toBe(false)
    expect(parseBook({ ...makeBook('a'), references: [{ title: 'x', url: 'javascript:alert(1)' }] }).ok).toBe(false)
  })
  it('content/schema 的檔案與 Zod 定義同步（過期請執行 npm run schema）', () => {
    for (const [path, text] of Object.entries(buildSchemaFiles())) {
      expect(readFileSync(path, 'utf8').replace(/\r\n/g, '\n')).toBe(text)
    }
  })
})

describe('關聯與驗證', () => {
  const link = (id: string, to: string, type: 'prerequisite' | 'related' = 'prerequisite'): KnowledgeBook =>
    makeBook(id, { relationships: [{ type, targetId: to }] })
  it('只有 prerequisite 會檢查循環', () => {
    expect(findPrerequisiteCycle([link('a', 'b'), link('b', 'c'), link('c', 'b')])).toEqual(['b', 'c', 'b'])
    expect(findPrerequisiteCycle([link('a', 'b', 'related'), link('b', 'a', 'related')])).toBeNull()
  })
  it('反向關聯自動推導', () => {
    const r = collectRelated('b', [link('a', 'b'), makeBook('b')])
    expect(r).toMatchObject([{ direction: 'in', label: '後續學習', book: { id: 'a' } }])
  })
  it('偵測重複 ID、失效參照與缺漏內容', () => {
    const codes = validateLibrary([link('a', 'nope'), makeBook('a')], []).map((i) => i.code)
    expect(codes).toEqual(expect.arrayContaining(['duplicate-id', 'duplicate-slug', 'broken-reference', 'missing-content']))
  })
  it('複雜度分級', () => {
    expect(['O(n log n)', 'O(n^2)', 'O(V³)', 'O((V + E) log V)', 'O(1)', 'O(n + m)', 'O(2^n)'].map(classifyComplexity))
      .toEqual(['O(n log n)', 'O(n²)', 'O(n³)', '圖論 V/E', 'O(1)', 'O(n)', '其他'])
  })
})

describe('內建館藏', () => {
  const { books, issues } = loadContent(process.cwd())
  it('全部通過驗證且沒有警告', () => {
    expect(issues).toEqual([])
    expect(books.length).toBeGreaterThanOrEqual(20)
  })
  it('每本演算法都有完整六個層次與三種語言實作', () => {
    for (const b of books.filter((x) => x.type === 'algorithm')) {
      const code = b.chapters.map((c) => c.content).join('\n')
      for (const lang of ['cpp', 'python', 'javascript']) expect(code, b.id).toContain(`\`\`\`${lang}`)
    }
  })
})
