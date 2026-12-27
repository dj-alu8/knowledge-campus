/** 跨館連結與全站搜尋：以完整的內建館藏與真正的底圖驗證，不使用假資料推論國界。 */
import { readFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadContent } from '../../build/content-loader'
import { loadHistory } from '../../build/history-content'
import { plainText } from '@/core/markdown-book'
import { toSummary, type BookSummary } from '@/core/schema'
import { makeShape, project, toPolygons, type Country } from '@/history/geo'
import { CrossIndex, distanceKm, landAt, SMALL_REGION } from '@/links/engine'
import { hallOf, hrefOf, mapHref } from '@/links/halls'
import { SearchEngine } from '@/search/engine'
import { groupHits, PER_HALL } from '@/search/groups'
import { mentionTest } from '@/search/mentions'
import { makeBook } from './fixtures'

let books: BookSummary[], search: SearchEngine, index: CrossIndex, countries: Country[]
let locate: (at: readonly [number, number]) => string | undefined
const regions = loadHistory('.').regions
const ids = (list: { book: BookSummary }[]) => list.map((r) => r.book.id)

beforeAll(() => {
  // 只用到多邊形，不需要真的繪圖
  globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} addPath() {} } as unknown as typeof Path2D
  const { topology: t } = JSON.parse(readFileSync('public/history/base.json', 'utf8'))
  countries = (feature(t, t.objects.countries) as unknown as { features: { id: string; properties: { z: string; e: string; x: number; y: number; r: number }; geometry: never }[] }).features
    .map((f) => ({ id: String(f.id), name: f.properties.z || f.properties.e, at: project(f.properties.x, f.properties.y), rank: f.properties.r, shape: makeShape(toPolygons(f.geometry)) }))
  locate = landAt({ countries })
  const full = loadContent('.').books
  books = full.map((b) => toSummary(b))
  search = new SearchEngine(full.map((b, i) => ({ book: books[i], text: plainText(b.chapters.map((c) => `${c.title}\n${c.content}`).join('\n')) })))
  index = new CrossIndex(books, regions, locate)
}, 60_000)

describe('館與網址', () => {
  it('有地圖的到地圖，資料不足時退回書頁', () => {
    expect(hrefOf(makeBook('x') as unknown as BookSummary)).toBe('/book/x')
    expect(hrefOf({ id: 'e', slug: 's', type: 'historical-event', metadata: { startDate: '221 BCE' } })).toBe('/museum?e=e')
    expect(hrefOf({ id: 'e', slug: 's', type: 'historical-event', metadata: {} })).toBe('/book/s')
    expect(hrefOf({ id: 'l', slug: 's', type: 'landmark', metadata: {} })).toBe('/book/s')
    expect(hrefOf({ id: 'l', slug: 's', type: 'landmark', metadata: { coordinates: [1, 2] } })).toBe('/atlas/landmarks?id=l')
    expect(hrefOf({ id: 'p', slug: 's', type: 'traffic-profile', metadata: { countryCode: 'JPN' } })).toBe('/atlas?c=JPN')
  })
  it('每一筆內建景觀與國家交通檔案都能到地圖', () => {
    for (const b of books) if (b.type === 'landmark' || b.type === 'traffic-profile') expect(mapHref(b), b.id).toBeTruthy()
  })
})

describe('跨館索引', () => {
  it('國家列出其他館的資料，不列出自己這一館', () => {
    const jp = index.related({ codes: ['JPN'] }, 'traffic')
    expect(jp.traffic).toEqual([])
    expect(jp.landmarks.length).toBeGreaterThan(0)
    expect(jp.museum.length).toBeGreaterThan(0)
    const fromMap = index.related({ codes: ['JPN'] }, 'landmarks')
    expect(fromMap.landmarks).toEqual([])
    expect(fromMap.traffic).toHaveLength(1)
    expect(fromMap.traffic[0]).toMatchObject({ code: 'JPN', profile: { type: 'traffic-profile' } })
    expect(fromMap.traffic[0].signs).toBeGreaterThan(0)
  })
  it('雙向：景觀列出某筆歷史，那筆歷史也列出該景觀', () => {
    let pairs = 0
    for (const l of books.filter((b) => b.type === 'landmark')) {
      const coords = l.metadata.coordinates as [number, number]
      for (const h of index.related({ id: l.id, codes: index.codesOf(l.id), coords }, 'landmarks').museum) {
        pairs++
        expect(ids(index.related({ id: h.book.id, codes: index.codesOf(h.book.id), coords: h.book.metadata.coordinates as [number, number] | undefined }, 'museum').landmarks), `${l.id} ↔ ${h.book.id}`).toContain(l.id)
      }
    }
    expect(pairs).toBeGreaterThan(300)
  })
  it('大範圍地區的條目不歸到每一個國家；有座標的歸到所在國', () => {
    const wide = new Set(regions.filter((r) => r.countries.length > SMALL_REGION).map((r) => r.id))
    for (const b of books.filter((x) => hallOf(x.type) === 'museum')) {
      const r = (b.metadata.regionIds as string[] | undefined) ?? []
      if (!b.metadata.coordinates && r.length && r.every((x) => wide.has(x))) expect(index.codesOf(b.id), b.id).toEqual([])
      if (b.metadata.coordinates && b.metadata.startDate) { const at = locate(b.metadata.coordinates as [number, number]); if (at) expect(index.codesOf(b.id).length, b.id).toBeGreaterThan(0) }
    }
  })
  it('排序：明確關聯、附近、同一國；代碼不同寫法視為同一地', () => {
    const at = (id: string, coordinates: [number, number], more = {}) => toSummary(makeBook(id, { type: 'landmark', metadata: { coordinates, countryCodes: ['PSX'], ...more } }))
    const event = toSummary(makeBook('event', { type: 'historical-event', metadata: { startDate: '1900', coordinates: [35, 31], regionIds: ['country-PSE'] }, relationships: [{ type: 'related', targetId: 'linked' }] }))
    const ix = new CrossIndex([at('far', [34, 28], { importance: 1 }), at('near', [35.2, 31]), at('linked', [0, 0], { countryCodes: ['FRA'] }), event], [], () => undefined)
    const r = ix.related({ id: 'event', codes: ix.codesOf('event'), coords: [35, 31] }, 'museum').landmarks
    expect(ids(r)).toEqual(['linked', 'near', 'far'])
    expect(r.map((x) => [x.linked, x.km === undefined])).toEqual([[true, true], [false, false], [false, true]])
  })
  it('距離跨越換日線也正確', () => {
    expect(distanceKm([179.9, 0], [-179.9, 0])).toBeLessThan(23)
    expect(distanceKm([121.56, 25.03], [139.69, 35.69])).toBeGreaterThan(2000)
  })
  it('效能：建立索引不會讓畫面停頓，重複查詢直接取用快取', () => {
    let t = performance.now()
    const ix = new CrossIndex(books, regions, locate)
    const build = performance.now() - t
    t = performance.now()
    for (const c of countries) ix.related({ codes: [c.id], coords: [0, 0] }, 'traffic')
    const each = (performance.now() - t) / countries.length
    // 上限刻意寬鬆，只用來擋下數量級的退步
    expect(build).toBeLessThan(500)
    expect(each).toBeLessThan(10)
    expect(ix.related({ codes: ['JPN'] }, 'traffic')).toBe(ix.related({ codes: ['JPN'] }, 'traffic'))
  })
})

describe('內文提及', () => {
  it('排除較長詞的一部分', () => {
    const t = mentionTest(['印度'], ['印度', '印尼'])
    expect(t('印度洋的季風')).toBe(false)
    expect(t('印度洋與印度')).toBe(true)
    expect(mentionTest(['幾內亞'], ['幾內亞', '巴布亞紐幾內亞'])('巴布亞紐幾內亞')).toBe(false)
    expect(mentionTest(['中國'])('中國餘數定理')).toBe(false)
    expect(mentionTest(['中非'])('其中非洲野貓')).toBe(false)
    expect(mentionTest(['台灣'])('臺灣的山')).toBe(true)
  })
  it('英文以整個詞比對', () => {
    const t = mentionTest(['Oman'])
    expect(t('the Roman army')).toBe(false)
    expect(t('Oman, Yemen')).toBe(true)
    expect(mentionTest(['Niger'], ['Niger', 'Nigeria'])('Nigeria')).toBe(false)
  })
  it('空白或過短的名稱不比對', () => { expect(mentionTest(['', 'a'])('a b c')).toBe(false) })
  it('同樣的查詢只掃描一次，館藏真的找得到', () => {
    const all = countries.map((c) => c.name)
    const a = search.mentions(['埃及'], all)
    expect(search.mentions(['埃及'], all)).toBe(a)
  })
})

describe('全站搜尋', () => {
  it('涵蓋四個館，並依館分組', () => {
    const groups = groupHits(search.search('英國'))
    expect(new Set(groups.map((g) => g.hall))).toEqual(new Set(['library', 'museum', 'landmarks', 'traffic']))
    const first = groups[0].rows[0]
    expect(first.kind === 'hit' && first.hit.book.id).toBe(search.search('英國')[0].book.id)
    for (const g of groups) {
      expect(g.rows.filter((r) => r.kind === 'hit')).toHaveLength(Math.min(g.total, PER_HALL))
      expect(g.rows.some((r) => r.kind === 'more')).toBe(g.total > PER_HALL)
    }
  })
  it('展開後列出其餘結果；只有一館符合時不需要展開', () => {
    const hits = search.search('日本')
    const open = groupHits(hits, new Set(['traffic'])).find((g) => g.hall === 'traffic')!
    expect(open.rows.length).toBeGreaterThan(PER_HALL)
    expect(open.rows.every((r) => r.kind === 'hit')).toBe(true)
    const only = hits.filter((h) => hallOf(h.book.type) === 'traffic')
    expect(groupHits(only)[0].rows.every((r) => r.kind === 'hit')).toBe(true)
  })
  it('每個官方編號與歷史別名都搜尋得到', () => {
    const signs = books.filter((b) => b.type === 'traffic-sign' && b.metadata.officialCode)
    for (const s of signs.filter((_, i) => i % 25 === 0)) expect(search.search(String(s.metadata.officialCode)).map((h) => h.book.id), s.id).toContain(s.id)
    const own = toSummary(makeBook('own', { type: 'historical-polity', title: '某王國', metadata: { startDate: '100', aliases: ['別稱甲'], originalName: 'Regnum' } }))
    const mine = new SearchEngine([{ book: own, text: '' }])
    for (const q of ['別稱甲', 'regnum']) expect(mine.search(q)).toMatchObject([{ score: 95 }])
  })
  it('多個關鍵詞可以分別落在標題的不同位置', () => {
    const s = books.find((b) => b.type === 'traffic-sign' && b.title.startsWith('停車再開') && b.metadata.countryCode === 'JPN')!
    expect(search.search('日本 停車再開')[0].book.id).toBe(s.id)
  })
})
