import { readFile } from 'node:fs/promises'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { TrafficIndex } from '@/atlas/engine'
import { toLandmarks } from '@/atlas/landmarks'
import { QuizBank } from '@/atlas/quiz'
import { toSummary, type BookSummary } from '@/core/schema'
import { seeded } from '@/core/random'
import { BoundaryStore } from '@/history/boundaries'
import { HistoryIndex } from '@/history/engine'
import { boards, boundaryCards, findBorders, heritageCards, pick, scoreOf, sideCards, signCards, type Card } from '@/quiz/decks'
import { loadContent, type LoadedContent } from '../../build/content-loader'

let content: LoadedContent, books: BookSummary[], ix: TrafficIndex, boundary: Card[], heritage: Card[], side: Card[]
const store = new BoundaryStore()
beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(await readFile(`public/${url.slice(url.indexOf('history/'))}`)))
  content = loadContent(process.cwd())
  books = content.books.map((b) => toSummary(b))
  const { countries, world } = content.traffic
  ix = new TrafficIndex(books, { countries, world, markingKinds: new Map(), semantics: new Map() })
  await store.init()
  const history = new HistoryIndex(books, content.history.regions)
  boundary = boundaryCards(history.entities.filter((e) => ['dynasty', 'historical-polity', 'civilization'].includes(e.type)), store.names)
  heritage = heritageCards(toLandmarks(books))
  const base = JSON.parse(await readFile('public/history/base.json', 'utf8')) as { topology: { objects: { countries: { geometries: { id: string; properties: { z: string } }[] } } } }
  side = sideCards(ix, base.topology.objects.countries.geometries.map((g) => ({ id: g.id, name: g.properties.z })))
}, 60_000)

describe('題庫', () => {
  it('每種題型都有足夠的題目，代碼不重複', () => {
    const sign = signCards(new QuizBank(ix), ix)
    for (const [name, cards, least] of [['sign', sign, 200], ['side', side, 200], ['heritage', heritage, 40], ['boundary', boundary, 40]] as const) {
      expect(cards.length, name).toBeGreaterThanOrEqual(least)
      expect(new Set(cards.map((c) => c.key)).size, name).toBe(cards.length)
      // 伺服器接受的代碼長度
      expect(Math.max(...cards.map((c) => c.key.length)), name).toBeLessThan(500)
    }
  })

  it('行車方向與已知事實相符', () => {
    const of = (code: string) => ix.sideAt(side.find((c) => c.code === code)!.code!)!.side
    expect(['JPN', 'GBR', 'AUS', 'IND', 'THA', 'ZAF'].map(of)).toEqual(Array(6).fill('left'))
    expect(['TWN', 'USA', 'FRA', 'KOR', 'BRA', 'EGY'].map(of)).toEqual(Array(6).fill('right'))
  })

  it('疆界題的年份在資料集裡都有該政權的版本，且落在條目的年代內', async () => {
    const missing: string[] = []
    // 測試環境沒有 Path2D，只看有沒有對應的版本
    const rows = { at: async (y: number) => (await store.at(y)).map((r) => ({ key: r.key, shape: {} })) } as unknown as BoundaryStore
    for (const c of [...boundary].sort((a, b) => a.years![0] - b.years![0])) if (!(await findBorders(rows, c))) missing.push(`${c.key} ${c.years}`)
    expect(missing).toEqual([])
  }, 60_000)

  it('世界遺產題都有編號與照片', () => {
    const byId = new Map(books.map((b) => [b.id, b.metadata as { unescoId?: number; photo?: unknown }]))
    expect(heritage.every((c) => byId.get(c.bookId!)?.unescoId && byId.get(c.bookId!)?.photo)).toBe(true)
  })
})

describe('抽題', () => {
  const card = (n: number, groups = [`g${n}`]): Card => ({ key: `k${n}`, deck: 'side', name: `n${n}`, groups })
  const cards = Array.from({ length: 20 }, (_, i) => card(i))
  const record = (n: number, wrong: boolean, day: number) => ({ key: `k${n}`, seen: 1, correct: wrong ? 0 : 1, wrong, lastAt: `2026-01-${String(day).padStart(2, '0')}` })

  it('答錯的優先但最多占一半，其餘先出沒答過的', () => {
    const got = pick(cards, [0, 1, 2, 3, 4, 5].map((n) => record(n, true, 1)), 8, seeded('a')).map((c) => Number(c.key.slice(1)))
    expect(new Set(got).size).toBe(8)
    expect(got.filter((n) => n < 6)).toHaveLength(4)
  })

  it('全部答過後，先出最久沒答的；題目不足時不重複', () => {
    const records = cards.map((_, n) => record(n, false, 20 - n))
    expect(pick(cards, records, 3, seeded('b')).map((c) => c.key).sort()).toEqual(['k17', 'k18', 'k19'])
    expect(pick(cards.slice(0, 2), records, 5)).toHaveLength(2)
  })

  it('同一組配對沒有共用答案的題目，不足時補滿', () => {
    const twin = [card(1, ['same']), card(2, ['same']), card(3, ['same', 'x'])]
    const out = boards(twin, [...twin, ...cards.slice(4)], 4, seeded('c'))
    expect(out).toHaveLength(3)
    for (const b of out) {
      expect(b).toHaveLength(4)
      expect(b.filter((c) => c.groups.includes('same'))).toHaveLength(1)
    }
    expect(new Set(out.flat().map((c) => c.key)).size).toBe(12)
    expect(boards([card(1)], [card(1)], 4)).toEqual([])
    for (const list of [boundary, heritage]) for (const b of boards(pick(list, [], 12, seeded('d')), list, 4, seeded('e'))) expect(new Set(b.flatMap((c) => c.groups)).size).toBe(b.flatMap((c) => [...new Set(c.groups)]).length)
  })

  it('正確率與錯題集只計算這個題庫的紀錄', () => {
    const s = scoreOf(cards, new Map([record(1, true, 1), record(2, false, 1), { ...record(99, true, 1) }].map((r) => [r.key, r])))
    expect(s).toMatchObject({ seen: 2, correct: 1, answered: 2, wrong: [{ key: 'k1' }] })
  })
})
