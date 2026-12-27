import { readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { countKinds, filterLandmarks, formatLonLat, toLandmarks } from '@/atlas/landmarks'
import { ATLAS_LAYERS } from '@/atlas/layers'
import { KIND_INFO, LANDMARK_COLLECTION, LANDMARK_CONTINENTS, LANDMARK_KINDS, landmarkMetadata, type LandmarkMetadata } from '@/core/landmark'
import { parseBook } from '@/core/migrate'
import { toSummary } from '@/core/schema'
import { MOTIFS, motifFor } from '@/covers/generate'
import { cluster } from '@/history/markers'
import { loadLandmarks } from '../../build/landmark-content'
import { infobox } from '../../scripts/lib/wikitext'

const { entries, errors } = loadLandmarks(process.cwd())
const collection = JSON.parse(readFileSync(`content/collections/${LANDMARK_COLLECTION}.json`, 'utf8')) as { shelves: { id: string }[] }
const books = entries.map((e) => e.book)
const all = toLandmarks(books.map((b) => toSummary(b)))
const countries = new Set((JSON.parse(readFileSync('public/history/base.json', 'utf8')) as { topology: { objects: { countries: { geometries: { id: string }[] } } } }).topology.objects.countries.geometries.map((c) => c.id))

describe('世界景觀資料', () => {
  it('可以載入，每一筆都有座標、國家、中英文與來源', () => {
    expect(errors).toEqual([])
    expect(books.length).toBeGreaterThanOrEqual(162)
    for (const { book, en } of entries) {
      const m = book.metadata as LandmarkMetadata
      expect(m.coordinates, book.id).toHaveLength(2)
      expect(m.countryCodes?.length, book.id).toBeGreaterThan(0)
      for (const c of m.countryCodes!) expect(countries.has(c), `${book.id} ${c}`).toBe(true)
      expect(m.formed, book.id).toBeTruthy()
      expect((en as { chapters: unknown[] }).chapters.length, book.id).toBe(book.chapters.length)
      expect(book.chapters.slice(0, 3).map((c) => c.id)).toEqual(['overview', 'origin', 'highlights'])
      expect(book.references.some((r) => r.verified && r.url?.includes('en.wikipedia.org')), book.id).toBe(true)
      expect(JSON.stringify(en), book.id).not.toMatch(/\p{Script=Han}/u)
    }
  })
  it('超級工程與科學設施有中英文規格、一句話看點與專屬圖示', () => {
    const special = entries.filter(({ book }) => ['mega-engineering', 'science-facility'].includes((book.metadata as LandmarkMetadata).kind!))
    expect(special.length).toBeGreaterThanOrEqual(15)
    for (const { book, en } of special) {
      const m = landmarkMetadata.parse(book.metadata), t = landmarkMetadata.parse((en as { metadata: unknown }).metadata)
      expect(m.specs!.length, book.id).toBeGreaterThanOrEqual(3)
      expect(t.specs, book.id).toHaveLength(m.specs!.length)
      for (const s of [...m.specs!, ...t.specs!]) expect(s.label && s.value, book.id).toBeTruthy()
      expect(m.highlight, book.id).toMatch(/^[^。]+。$/)
      expect(t.highlight, book.id).toMatch(/\.$/)
      expect(m.formed, book.id).toMatch(/\d{4}/)
    }
    // 運河沿用原本的 ID，只換類型，原來的書架仍找得到
    for (const id of ['panama-canal', 'suez-canal']) {
      const found = books.filter((b) => b.id === id)
      expect(found).toHaveLength(1)
      expect(found[0].categoryIds).toEqual(expect.arrayContaining([`${LANDMARK_COLLECTION}/mega-engineering`, `${LANDMARK_COLLECTION}/engineering`]))
    }
    const glyphs = LANDMARK_KINDS.flatMap((k) => KIND_INFO[k].glyph ?? [])
    expect(new Set(glyphs).size).toBe(2)
    expect(new Set(LANDMARK_KINDS.map((k) => KIND_INFO[k].color)).size).toBe(LANDMARK_KINDS.length)
    for (const l of all) expect(l.pin.glyph, l.id).toBe(KIND_INFO[l.kind!].glyph)
  })
  it('資訊框的數字：去掉註腳與註解，巢狀樣板完整保留', () => {
    expect(infobox('{{Short|x}}\n{{Infobox dam\n| h = {{convert|726.4|ft}}<ref name="a">1999</ref> <!-- 5 -->\n}}\ntext 42')).toBe('{{Infobox dam\n| h = {{convert|726.4|ft}} \n}}')
    expect(infobox('沒有資訊框 42')).toBe('')
  })
  it('世界遺產編號不是官方名錄上的，不會標成已確認', () => {
    for (const b of books) {
      const id = (b.metadata as LandmarkMetadata).unescoId
      const ref = b.references.find((r) => r.url?.includes('whc.unesco.org'))
      expect(!!ref, b.id).toBe(!!id)
      if (ref) expect(ref.title, b.id).not.toContain('World Heritage List (')
    }
  })
  it('每個景點都決定過照片；照片有檔案、作者、自由授權與出處', () => {
    const picks = JSON.parse(readFileSync('scripts/landmarks/photo-picks.json', 'utf8')) as Record<string, { file: string } | null>
    const photos = JSON.parse(readFileSync('content/landmarks/photos.json', 'utf8')) as Record<string, { file: string; title: string }>
    expect(Object.keys(picks).sort()).toEqual(books.map((b) => b.id).sort())
    for (const { book, en } of entries) {
      const { photo, photoCaption } = landmarkMetadata.parse(book.metadata)
      expect(photos[book.id]?.title, book.id).toBe(picks[book.id]?.file)
      expect(!!photo, book.id).toBe(!!picks[book.id])
      if (!photo) continue
      expect(photo.licence, book.id).toMatch(/^(public domain|cc0|cc by(-sa)? \d|no restrictions)/i)
      expect(photo.source, book.id).toMatch(/^https:\/\/commons\.wikimedia\.org\//)
      const size = statSync(`public/${photo.src}`).size
      expect(size > 5_000 && size < 500_000, `${book.id} ${size}`).toBe(true)
      expect(!!(en as { metadata: LandmarkMetadata }).metadata.photoCaption, book.id).toBe(!!photoCaption)
    }
    expect(readdirSync('public/landmarks/photos').sort()).toEqual(Object.values(photos).map((p) => p.file).sort())
  })
  it('照片只接受專案內的檔案', () => {
    const ok = { src: 'landmarks/photos/x.webp', width: 1, height: 1, author: 'A', licence: 'CC0', source: 'https://example.org/' }
    expect(landmarkMetadata.safeParse({ photo: ok }).success).toBe(true)
    for (const bad of [{ src: 'https://example.org/x.webp' }, { src: 'landmarks/photos/../../x.webp' }, { source: 'javascript:alert(1)' }]) expect(landmarkMetadata.safeParse({ photo: { ...ok, ...bad } }).success).toBe(false)
  })
  it('館藏的每個書架都有書', () => {
    const shelves = collection.shelves.map((s) => (s.id.includes('/') ? s.id : `${LANDMARK_COLLECTION}/${s.id}`))
    expect(shelves).toHaveLength(LANDMARK_KINDS.length + LANDMARK_CONTINENTS.length)
    for (const s of shelves) expect(books.some((b) => b.categoryIds.includes(s)), s).toBe(true)
  })
  it('座標大致落在標示的洲', () => {
    const box = { asia: [25, -12, 150, 60], europe: [-25, 34, 60, 81], africa: [-20, -36, 52, 38], americas: [-170, -56, -30, 72], oceania: [110, -50, 180, 10] }
    // 這些島嶼位在換日線以東
    for (const l of all.filter((x) => !['kilauea', 'moai', 'haamonga-a-maui', 'taputapuatea', 'bora-bora'].includes(x.id))) {
      const [a, b, c, d] = box[l.continent!], [x, y] = l.coords!
      expect(x >= a && x <= c && y >= b && y <= d, `${l.id} ${l.continent} ${x},${y}`).toBe(true)
    }
  })
})

describe('景觀地圖', () => {
  it('依關鍵字、類型、洲與世界遺產篩選', () => {
    expect(filterLandmarks(all, {})).toHaveLength(all.length)
    expect(filterLandmarks(all, { q: '大峽谷' }).map((l) => l.id)).toContain('grand-canyon')
    expect(filterLandmarks(all, { q: 'GRAND canyon' }).map((l) => l.id)).toContain('grand-canyon')
    expect(filterLandmarks(all, { q: '日本' }).every((l) => l.country.includes('日本'))).toBe(true)
    const volcano = filterLandmarks(all, { kinds: new Set(['volcano']), continent: 'africa' })
    expect(volcano.length).toBeGreaterThan(0)
    expect(volcano.every((l) => l.kind === 'volcano' && l.continent === 'africa')).toBe(true)
    expect(filterLandmarks(all, { heritage: true }).every((l) => l.unescoId)).toBe(true)
    expect([...countKinds(all).values()].reduce((a, b) => a + b, 0)).toBe(all.length)
  })
  it('自建景點缺少欄位也能列出，沒有座標就不畫在地圖上', () => {
    const r = parseBook({ id: 'mine', slug: 'mine', title: '我的秘境', type: 'landmark', status: 'published', schemaVersion: 1, createdAt: '2026-01-01', updatedAt: '2026-01-01' })
    if (!r.ok) throw new Error(r.errors.join())
    const [l] = toLandmarks([toSummary(r.book, 'custom')])
    const half = toLandmarks([toSummary({ ...r.book, metadata: { kind: 'science-facility', specs: [{ label: '口徑', value: '' }, { label: '', value: '10 公尺' }] } }, 'custom')])[0]
    expect([half.kind, half.specs]).toEqual(['science-facility', [{ label: '', value: '10 公尺' }]])
    expect([l.kind, l.coords, l.pin.note]).toEqual([undefined, undefined, ''])
    expect(cluster([l], { k: 1, x: 0, y: 0, w: 1000, h: 600 })).toEqual([])
    expect(motifFor(toSummary(r.book, 'custom'))).toBe('landmark/landform')
  })
  it('座標以南北緯與東西經顯示', () => {
    expect(formatLonLat([-72.545, -13.1631])).toBe('13.16° S, 72.55° W')
    expect(formatLonLat([121.5, 25.03])).toBe('25.03° N, 121.50° E')
  })
  it('圖層已開放，封面圖樣與類型一致', () => {
    expect(ATLAS_LAYERS.find((l) => l.id === 'landmarks')).toMatchObject({ status: 'open', route: '/atlas/landmarks' })
    for (const k of LANDMARK_KINDS) expect(Object.hasOwn(MOTIFS, `landmark/${k}`), k).toBe(true)
    for (const b of books) expect(motifFor(toSummary(b)), b.id).toBe(`landmark/${(b.metadata as LandmarkMetadata).kind}`)
  })
})
