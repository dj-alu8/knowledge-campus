import { existsSync, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { loadContent } from '../../build/content-loader'
import { formatYear, historyMetadata, parseHistoryDate, parseYearInput, routeBounds, routeLines, stageAt, stepYear, toAstronomical, toHistorical, toNumber } from '../../src/core/history'
import { parseBook } from '../../src/core/migrate'
import { isHistory, type BookSummary, type KnowledgeBook } from '../../src/core/schema'
import { parseImportText } from '../../src/data/transfer'
import { BoundaryStore, datasetYear, visibleBoundaries, type Boundary } from '../../src/history/boundaries'
import { flows, HistoryIndex, lanes, type HistoryEntity } from '../../src/history/engine'
import { contains, project, unproject } from '../../src/history/geo'
import { cluster } from '../../src/history/markers'
import { routeNear, routeShape } from '../../src/history/routes'

const { books, history } = loadContent(process.cwd())
const own = books.filter((b) => isHistory(b.type))
const index = new HistoryIndex(books as unknown as BookSummary[], history.regions, 2026)
const ids = (list: HistoryEntity[]) => list.map((e) => e.id)

describe('歷史紀年', () => {
  it('沒有西元 0 年，前後可互相換算', () => {
    expect(parseHistoryDate('1 BCE')?.year).toBe(0)
    expect(parseHistoryDate('前221')).toEqual(parseHistoryDate('221 BCE'))
    expect(parseHistoryDate(-221)?.year).toBe(-220)
    expect(parseHistoryDate(0)).toBeNull()
    expect(parseHistoryDate('0')).toBeNull()
    for (const y of [-3000, -1, 1, 1945]) expect(toHistorical(toAstronomical(y))).toBe(y)
    expect(formatYear(0)).toBe('西元前 1 年')
  })
  it('拒絕不存在的日期', () => {
    for (const bad of ['1945-13', '1945-02-30', '不詳', '', '19e3', null]) expect(parseHistoryDate(bad)).toBeNull()
  })
  it('逐格移動會跨過紀元且落在整數年份', () => {
    expect(stepYear(0, 1, 1)).toBe(1)
    expect(stepYear(1, 1, -1)).toBe(0)
    expect(stepYear(parseYearInput('100 BCE')!, 100, 1)).toBe(1)
    expect(stepYear(1, 100, 1)).toBe(100)
    expect(stepYear(1, 100, -1)).toBe(parseYearInput('100 BCE'))
    expect(stepYear(1453, 100, 1)).toBe(1500)
    expect(stepYear(1453, 100, -1)).toBe(1400)
    // 由史前走到現代，每一步都前進，而且會結束
    for (const step of [7, 50, 1000]) {
      let y = -29999, n = 0
      while (y < 2026 && n++ < 6000) {
        const next = stepYear(y, step, 1)
        expect(next).toBeGreaterThan(y)
        y = next
      }
      expect(y).toBeGreaterThanOrEqual(2026)
    }
  })
  it('metadata 檢查年代順序與座標', () => {
    expect(historyMetadata.safeParse({ startDate: '100 BCE', endDate: '200 BCE' }).success).toBe(false)
    expect(historyMetadata.safeParse({ startDate: '200 BCE', endDate: '100 BCE' }).success).toBe(true)
    expect(historyMetadata.safeParse({ endDate: '1900' }).success).toBe(false)
    expect(historyMetadata.safeParse({ startDate: '1900', coordinates: [200, 10] }).success).toBe(false)
  })
})

describe('內建歷史資料', () => {
  it('達到第一階段的數量', () => {
    const count = (...t: string[]) => own.filter((b) => t.includes(b.type)).length
    expect(count('historical-event')).toBeGreaterThanOrEqual(100)
    expect(count('historical-polity', 'dynasty', 'civilization')).toBeGreaterThanOrEqual(30)
    expect(count('historical-person')).toBeGreaterThanOrEqual(30)
    expect(history.regions.filter((r) => index.getHistoryByRegion(r.id).timeline.length >= 3).length).toBeGreaterThanOrEqual(10)
    expect(history.tours.filter((t) => t.evidence === 'boundaries').length).toBeGreaterThanOrEqual(3)
  })
  it('每一筆都有年代、參考資料，且結束不早於開始', () => {
    for (const b of own) {
      const e = index.byId.get(b.id)
      expect(e, b.id).toBeDefined()
      expect(e!.end, b.id).toBeGreaterThanOrEqual(e!.start)
      expect(b.references.length, b.id).toBeGreaterThan(0)
    }
  })
  it('一百個以上事件的年代已核對，未核對的標示為待確認', () => {
    const events = own.filter((b) => b.type === 'historical-event')
    expect(events.filter((b) => b.references.some((r) => r.verified)).length).toBeGreaterThanOrEqual(100)
    const verified = JSON.parse(readFileSync('content/history/verified.json', 'utf8')) as Record<string, { dates?: boolean; text?: boolean }>
    for (const b of own) if (!verified[b.id]?.dates && !verified[b.id]?.text) expect(b.references.filter((r) => /wikidata\.org|wikipedia\.org/.test(r.url ?? '')).every((r) => !r.verified), b.id).toBe(true)
  })
  it('每個地點都有各時期沿革，且落在存在期間內', () => {
    for (const e of index.entities.filter((x) => x.type === 'historical-place')) {
      expect(e.meta.stages?.length, e.id).toBeGreaterThanOrEqual(2)
      for (const s of e.meta.stages!) expect(parseHistoryDate(s.startDate)!.year, `${e.id} ${s.startDate}`).toBeGreaterThanOrEqual(e.startYear)
    }
    const stages = index.byId.get('luoyang-city')!.meta.stages
    expect(stageAt(stages, 1800)?.text).toContain('清代')
    expect(stageAt(stages, 400)).toBeUndefined()
  })
  it('每個地區都有城市、政權與事件', () => {
    for (const r of history.regions) for (const type of ['historical-place', 'historical-event'] as const) {
      expect(index.entities.some((e) => e.type === type && e.regionIds.includes(r.id)), `${r.id} ${type}`).toBe(true)
    }
  })
  it('因果關係的方向不違反時間：結果不會早於原因開始', () => {
    for (const e of index.edges) {
      if (!['causes', 'contributes-to'].includes(e.type)) continue
      const a = index.byId.get(e.from), b = index.byId.get(e.to)
      if (a && b) expect(b.end, `${e.from} → ${e.to}`).toBeGreaterThanOrEqual(a.start)
    }
  })
  it('疆界名稱、導覽說明都指向存在的資料', () => {
    const names = new Set((JSON.parse(readFileSync('public/history/boundaries/index.json', 'utf8')) as { names: { n: string }[] }).names.map((n) => n.n))
    for (const b of own) for (const n of (b.metadata.geometryRefs as string[] | undefined) ?? []) expect(names.has(n), `${b.id}: ${n}`).toBe(true)
    for (const t of history.tours) for (const c of t.captions) {
      const y = parseHistoryDate(c.year)!.year
      expect(y >= parseHistoryDate(t.from)!.year && y <= parseHistoryDate(t.to)!.year, `${t.id} ${c.year}`).toBe(true)
    }
  })
})

describe('Temporal Query Engine', () => {
  it('getEntitiesAtYear 與逐筆比對一致', () => {
    for (const y of [-12000, -2999, -220, 0, 1, 476, 1279, 1600, 1945, 2020]) {
      expect(new Set(ids(index.getEntitiesAtYear(y)))).toEqual(new Set(ids(index.entities.filter((e) => e.startYear <= y && e.endYear >= y))))
    }
  })
  it('getEventsInRange 包含跨越範圍起點的長事件', () => {
    for (const [a, b] of [[-500, -400], [1340, 1350], [1939, 1945], [1100, 1100]]) expect(ids(index.getEventsInRange(a, b)).sort()).toEqual(ids(index.events.filter((e) => e.startYear <= b && e.endYear >= a)).sort())
    expect(ids(index.getEventsInRange(1943, 1943))).toContain('the-holocaust')
  })
  it('地區查詢、同時期與相關文明', () => {
    const japan = index.getHistoryByRegion('japan')
    expect(ids(japan.periods)).toContain('sengoku-period')
    expect(japan.events.every((e) => e.regionIds.includes('japan'))).toBe(true)
    const same = index.getContemporaryEvents('battle-of-sekigahara')
    expect(same.every((e) => !e.regionIds.includes('japan') && Math.abs(e.start - 1600) < 20)).toBe(true)
    expect(ids(index.getRelatedCivilizations('egypt'))).toContain('ancient-egypt')
  })
  it('地區時間線允許時期重疊', () => {
    const p = index.getHistoryByRegion('japan').periods
    expect(p.some((a) => p.some((b) => a !== b && a.start < b.end && b.start < a.end))).toBe(true)
  })
  it('事件密度的總和等於範圍內開始的事件', () => {
    const [a, b] = [-3000, 2027]
    expect(index.density(a, b, 60).reduce((x, y) => x + y, 0)).toBe(index.events.filter((e) => e.start >= a && e.start < b).length)
  })
  it('因果圖只使用明確記錄的關聯', () => {
    const f = flows(index, 'world-war-i')
    expect(f.before.length).toBeGreaterThan(0)
    for (const x of [...f.before, ...f.after]) expect(index.edgesOf('world-war-i')).toContain(x.edge)
  })
  it('平行歷史分軌後，同一軌不重疊', () => {
    for (const lane of lanes(index.getHistoryByRegion('china').timeline)) for (let i = 1; i < lane.length; i++) expect(lane[i].start).toBeGreaterThanOrEqual(lane[i - 1].end - 1)
  })
  it('使用者新增的事件自動進入索引，移除後消失', () => {
    const mine = { ...own[0], id: 'u-mine', type: 'historical-event', relationships: [{ type: 'causes', targetId: 'black-death' }], metadata: { startDate: '1300', regionIds: ['europe'], coordinates: [2, 48] } } as unknown as BookSummary
    const next = new HistoryIndex([...(books as unknown as BookSummary[]), mine], history.regions, 2026)
    expect(ids(next.getEventsInRange(1300, 1300, 'europe'))).toContain('u-mine')
    expect(ids(next.near([2, 48], 1))).toContain('u-mine')
    expect(flows(next, 'black-death').before.map((x) => x.other.id)).toContain('u-mine')
    expect(index.byId.has('u-mine')).toBe(false)
  })
})

describe('地圖', () => {
  it('投影可以還原', () => {
    for (const [lon, lat] of [[121.5, 25], [-74, 40.7], [18.4, -33.9], [0, 0]]) {
      const [a, b] = unproject(...project(lon, lat))
      expect(a).toBeCloseTo(lon, 6)
      expect(b).toBeCloseTo(lat, 6)
    }
  })
  it('標記聚合不遺漏也不重複，放大後分開', () => {
    const events = index.events.filter((e) => e.coords)
    const all = cluster(events, { k: 1.4, x: 0, y: 0, w: 1400, h: 800 })
    expect(all.flatMap((m) => ids(m.items)).sort()).toEqual(ids(events).sort())
    const [x, y] = project(139.7, 35.7), k = 60
    const near = cluster(events, { k, x: 700 - x * k, y: 400 - y * k, w: 1400, h: 800 })
    expect(near.flatMap((m) => m.items).length).toBeLessThan(events.length)
  })
})

describe('歷史路線', () => {
  const routes = index.entities.filter((e) => e.type === 'historical-route')
  const at = (year: number) => new Set(index.getEntitiesAtYear(year, ['historical-route']).map((e) => e.id))
  it('跨越換日線的線段切成兩段，兩段在 ±180° 的緯度相同', () => {
    const lines = routeLines({ path: [[170, 10], [-170, 20], [-160, 20]], branches: [[[-175, 0], [175, 0]]] })
    expect(lines).toEqual([[[170, 10], [180, 15]], [[-180, 15], [-170, 20], [-160, 20]], [[-175, 0], [-180, 0]], [[180, 0], [175, 0]]])
    expect(routeLines({ path: [[180, 0], [-170, 10]] })).toEqual([[[180, 0], [180, 0]], [[-180, 0], [-170, 10]]])
    expect(routeBounds({})).toBeNull()
    expect(routeBounds({ path: [[10, 0], [20, 30]], branches: [[[20, 30], [-5, 40]]] })).toEqual([-5, 0, 20, 40])
    // 跨越換日線時只看最寬的一段
    expect(routeBounds({ path: [[120, 10], [170, 10], [-170, 10]] })).toEqual([120, 10, 180, 10])
  })
  it('有支線就必須有主線，支線至少兩點', () => {
    expect(historyMetadata.safeParse({ branches: [[[0, 0], [1, 1]]] }).success).toBe(false)
    expect(historyMetadata.safeParse({ path: [[0, 0], [1, 1]], branches: [[[0, 0]]] }).success).toBe(false)
    expect(historyMetadata.safeParse({ path: [[0, 0], [1, 1]], branches: [[[0, 0], [1, 1]]], routeKind: 'culture' }).success).toBe(true)
  })
  it('內建路線都有起訖年代與類型，沒有線段橫跨整張地圖', () => {
    expect(routes.length).toBeGreaterThanOrEqual(18)
    for (const e of routes) {
      expect(e.meta.startDate && e.meta.endDate && e.meta.routeKind, e.id).toBeTruthy()
      for (const l of routeLines(e.meta)) l.forEach((p, i) => i && expect(Math.abs(p[0] - l[i - 1][0]), e.id).toBeLessThan(100))
    }
  })
  it('依年份出現與消失', () => {
    expect(at(1564).has('manila-galleon-route')).toBe(false)
    expect(at(1565).has('manila-galleon-route')).toBe(true)
    expect(at(1815).has('manila-galleon-route')).toBe(true)
    expect(at(1816).has('manila-galleon-route')).toBe(false)
    expect(at(640).has('xuanzang-journey')).toBe(true)
  })
  it('點選時找到最近的路線，太遠則沒有', () => {
    const x = (lon: number, lat: number) => project(lon, lat)
    const [amber, silk] = [index.byId.get('amber-road')!, index.byId.get('silk-road')!]
    expect(routeNear([silk, amber], ...x(16.9, 48.1), 5)).toBe(amber)
    expect(routeNear([silk, amber], ...x(108.9, 34.2), 5)).toBe(silk)
    expect(routeNear([silk, amber], ...x(-60, -30), 5)).toBeUndefined()
    expect(routeShape(amber.meta)).toBe(routeShape(amber.meta))
  })
})

describe('歷史疆界', () => {
  const store = new BoundaryStore()
  beforeAll(() => {
    vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} })
    vi.stubGlobal('fetch', (url: string) => {
      const file = `public/${url.slice(url.indexOf('history/'))}`
      return Promise.resolve(existsSync(file) ? new Response(readFileSync(file)) : new Response('', { status: 404 }))
    })
  })
  afterAll(() => vi.unstubAllGlobals())

  const holder = async (year: string, lon: number, lat: number) => (await store.at(parseYearInput(year)!)).filter((b) => contains(b.shape, ...project(lon, lat))).map((b) => b.key)
  it('資料集年份換算：0 視為西元前 1 年', () => {
    expect([datasetYear(-1), datasetYear(0), datasetYear(1), datasetYear(-221)]).toEqual([0, 0, 1, -220])
  })
  it('只回傳該年份有效的版本', async () => {
    for (const y of ['221 BCE', '117', '1270', '1900']) {
      const year = parseYearInput(y)!, rows = await store.at(year)
      expect(rows.length).toBeGreaterThan(5)
      expect(rows.every((b) => b.from <= year && b.to >= year)).toBe(true)
    }
    expect(await store.at(-20000)).toEqual([])
  })
  it('已知地點屬於正確的政權', async () => {
    expect((await holder('117', 12.5, 41.9)).join()).toMatch(/Roman/)
    expect((await holder('1270', 104, 47)).join()).toMatch(/Mongol|Yuan/)
    expect((await holder('1750', 116.4, 39.9)).join()).toMatch(/Qing/)
  })
  it('遠看顯示組合、近看顯示成員，同一筆不會同時出現', () => {
    const b = (key: string, parents: string[] = []) => ({ id: key, key, composite: key.startsWith('('), parents }) as unknown as Boundary
    const rows = [b('(Empire)'), b('A', ['(Empire)']), b('B', ['(Empire)']), b('C')]
    expect(visibleBoundaries(rows, false).map((r) => r.key)).toEqual(['(Empire)', 'C'])
    expect(visibleBoundaries(rows, true).map((r) => r.key)).toEqual(['A', 'B', 'C'])
  })
})

describe('歷史資料匯入', () => {
  const square = { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] }
  const feature = (properties: object, geometry: object) => ({ type: 'Feature', properties, geometry })
  it('GeoJSON 依幾何類型轉成疆界、路線、地點與事件', () => {
    const r = parseImportText('a.geojson', JSON.stringify({ type: 'FeatureCollection', features: [
      feature({ name: '測試疆界', validFrom: -221, validTo: '206 BCE', source: '測試來源' }, square),
      feature({ name: '測試路線', startDate: 700 }, { type: 'LineString', coordinates: [[0, 0, 5], [1, 1, 5]] }),
      feature({ name: '測試城', startDate: '100' }, { type: 'Point', coordinates: [10, 10] }),
      feature({ name: '測試戰役', startDate: '1200', kind: 'battle' }, { type: 'Point', coordinates: [10, 10] }),
    ] }))
    expect(r.candidates.flatMap((c) => c.errors)).toEqual([])
    expect(r.candidates.map((c) => c.book!.type)).toEqual(['historical-boundary', 'historical-route', 'historical-place', 'historical-event'])
    expect(new Set(r.candidates.map((c) => c.book!.id)).size).toBe(4)
    expect(r.candidates[0].book).toMatchObject({ collectionIds: ['world-history'], categoryIds: ['world-history/boundaries'], references: [{ title: '測試來源', verified: false }] })
    const user = new HistoryIndex(r.candidates.map((c) => c.book!) as unknown as BookSummary[], [], 2026)
    expect(user.getBoundariesAtYear(-210)).toHaveLength(1)
    expect(user.getBoundariesAtYear(-100)).toHaveLength(0)
  })
  it('MultiLineString 的第一段是主線，其餘是支線；只有一段時沒有支線', () => {
    const r = parseImportText('m.geojson', JSON.stringify({ type: 'FeatureCollection', features: [
      feature({ name: '兩段', startDate: 700 }, { type: 'MultiLineString', coordinates: [[[0, 0, 9], [1, 1]], [[1, 1], [2, 0]]] }),
      feature({ name: '一段', startDate: 700 }, { type: 'MultiLineString', coordinates: [[[0, 0], [1, 1]]] }),
      feature({ name: '空的', startDate: 700 }, { type: 'MultiLineString', coordinates: [] }),
    ] }))
    expect(r.candidates.map((c) => c.errors.length > 0)).toEqual([false, false, true])
    expect(r.candidates[0].book).toMatchObject({ type: 'historical-route', metadata: { path: [[0, 0], [1, 1]], branches: [[[1, 1], [2, 0]]] } })
    expect(r.candidates[1].book!.metadata).not.toHaveProperty('branches')
  })
  it('缺年代、名稱、超出範圍或不支援的幾何會說明原因，不影響其他筆', () => {
    const r = parseImportText('b.geojson', JSON.stringify({ type: 'FeatureCollection', features: [
      feature({ name: '沒有年代' }, square), feature({ startDate: 100 }, square), feature({ name: '零年', startDate: 0 }, square),
      feature({ name: '投影座標', startDate: 100 }, { type: 'Point', coordinates: [250000, 2700000] }), feature({ name: 'x', startDate: 1 }, { type: 'GeometryCollection' }), feature({ name: '好', startDate: 100 }, square), null,
    ] }))
    expect(r.candidates.map((c) => c.errors.length > 0)).toEqual([true, true, true, true, true, false, true])
  })
  it('沒有指定書架的歷史 JSON 會放進世界歷史館藏', () => {
    const r = parseImportText('c.json', JSON.stringify([{ id: 'u-x', type: 'historical-person', title: '某人', metadata: { startDate: '1900' } }]))
    expect(r.candidates[0].errors).toEqual([])
    expect(r.candidates[0].book!.categoryIds).toEqual(['world-history/people'])
  })
  it('年代錯誤的書無法通過 schema', () => {
    const bad = { ...(own[0] as KnowledgeBook), metadata: { startDate: '0' } }
    expect(parseBook(bad).ok).toBe(false)
    expect(toNumber({ year: 1945, month: 8, day: 15 })).toBeGreaterThan(1945.5)
  })
})
