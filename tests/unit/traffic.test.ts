import { existsSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { bareName, filterSigns, TrafficIndex, type TrafficBase } from '@/atlas/engine'
import { QuizBank, quotable, LEVELS_OF } from '@/atlas/quiz'
import { TRAFFIC_THEMES } from '@/atlas/themes'
import { rng } from '@/campus/iso'
import { parseBook } from '@/core/migrate'
import { recordAnswer } from '@/core/quiz-record'
import { toSummary, type BookSummary } from '@/core/schema'
import { shelfForType } from '@/core/families'
import { gaugeClass, isVerified, profileMetadata, signalMetadata, trafficImageSchema, type SignMetadata } from '@/core/traffic'
import { parseImportText } from '@/data/transfer'
import { loadTraffic, type TrafficContent } from '../../build/traffic-content'

let content: TrafficContent, books: BookSummary[], base: TrafficBase, ix: TrafficIndex
beforeAll(() => {
  content = loadTraffic(process.cwd())
  books = content.entries.map((e) => toSummary(e.book))
  base = {
    countries: content.countries, world: content.world, markingKinds: new Map(Object.entries(content.markingKinds).map(([k, v]) => [k, v[0]])),
    semantics: new Map(Object.entries(content.semantics).map(([k, s]) => [k, { category: s[0], name: s[1], meaning: s[3], similar: s[5] }])),
  }
  ix = new TrafficIndex(books, base)
})
const own = (type: string, id: string, title: string, metadata: Record<string, unknown>) => {
  const r = parseBook({ id, slug: id, title, type, status: 'published', schemaVersion: 1, createdAt: '2026-01-01', updatedAt: '2026-01-01', ...shelfForType(type as 'traffic-sign'), metadata })
  if (!r.ok) throw new Error(r.errors.join())
  return toSummary(r.book, 'custom')
}

describe('交通資料', () => {
  it('可以載入，五個完整支援的國家各有 50 個以上的標誌、號誌與標線', () => {
    expect(content.errors).toEqual([])
    expect(ix.countries.length).toBe(28)
    for (const code of ['TWN', 'JPN', 'KOR', 'USA', 'GBR']) {
      const c = ix.coverage(code)
      expect(c.verifiedSigns, code).toBeGreaterThanOrEqual(50)
      expect(c.signals.length, code).toBeGreaterThan(2)
      expect(c.markings.length, code).toBeGreaterThan(8)
      expect(c.rules.length, code).toBeGreaterThan(2)
    }
  })
  it('標為已查證的資料都有官方來源與日期；待查證的不會宣稱有官方來源', () => {
    for (const e of ix.byId.values()) {
      const m = e.meta as SignMetadata
      if (m.verification === 'verified') {
        // 俄羅斯官方法規資料庫只有 HTTP
        expect(m.officialSource?.url, e.id).toMatch(e.code === 'RUS' ? /^http:\/\/ips\.pravo\.gov\.ru\// : /^https:/)
        expect(m.lastVerified, e.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      } else if (e.book.type === 'traffic-sign') expect(m.officialSource, e.id).toBeUndefined()
    }
  })
  it('中英文的燈號與選項數量一致，答案位置相同', () => {
    for (const { book, en } of content.entries) {
      const a = book.metadata as { phases?: unknown[]; options?: unknown[] }, b = (en as { metadata: typeof a }).metadata
      if (a.phases) expect(b.phases?.length, book.id).toBe(a.phases.length)
      if (a.options) expect(b.options?.length, book.id).toBe(a.options.length)
    }
  })
  // 逐一讀取數百個檔案，磁碟忙碌時會超過預設的 5 秒
  it('圖檔都有登記作者、授權與來源，授權可自由使用，而且不含可執行內容', () => {
    const { assets } = JSON.parse(readFileSync('public/traffic/assets.json', 'utf8')) as { assets: Record<string, Record<string, string>> }
    expect(Object.keys(assets).length).toBeGreaterThan(20)
    for (const [file, a] of Object.entries(assets)) {
      expect(existsSync(`public/traffic/signs/${file}`), file).toBe(true)
      expect(a.author && a.source.startsWith('https://commons.wikimedia.org/') && a.country && a.code && a.checked, file).toBeTruthy()
      expect(a.licence, file).toMatch(/public domain|^pd|cc0|cc[ -]by|attribution|ogl|open government|copyrighted free use|fal|kogl|gfdl|mit|no restrictions/i)
      expect(a.licence, file).not.toMatch(/\b(nc|nd)\b/i)
      const svg = readFileSync(`public/traffic/signs/${file}`, 'utf8')
      expect(/<script|\son[a-z]+\s*=|javascript:/i.test(svg), file).toBe(false)
    }
    const used = books.flatMap((b) => (b.metadata.image as string | undefined) ?? [])
    for (const f of used) expect(f in assets, f).toBe(true)
  }, 30_000)
})

describe('地圖主題', () => {
  it('每個值都有對應的圖例；沒有資料的國家不上色', () => {
    for (const t of TRAFFIC_THEMES) {
      const ids = new Set(t.buckets.map((b) => b.id))
      const seen = new Set<string>()
      for (const code of Object.keys(base.world)) for (const year of t.timeline ? [undefined, t.timeline.from, 1970, 2000] : [undefined]) {
        const v = t.value(ix, code, year)
        if (v) { expect(ids.has(v.bucket), `${t.id} ${code} ${v.bucket}`).toBe(true); seen.add(v.bucket) }
      }
      expect(seen.size, t.id).toBeGreaterThan(1)
      expect(t.value(ix, 'ATA'), t.id).toBeUndefined()
    }
  })
  it('行駛方向的歷史只在有日期的國家視為確定', () => {
    expect(ix.sideAt('SWE', 1960)).toMatchObject({ side: 'left', certain: true })
    expect(ix.sideAt('SWE', 1967)).toMatchObject({ side: 'right', certain: true })
    expect(ix.sideAt('TWN', 1930)).toMatchObject({ side: 'right', certain: false })
    expect(ix.sideAt('TWN')).toMatchObject({ side: 'right', certain: true })
  })
  it('由標誌推得的主題符合已知事實', () => {
    const of = (id: string, code: string) => TRAFFIC_THEMES.find((t) => t.id === id)!.value(ix, code)?.bucket
    expect(of('stop', 'JPN')).toBe('triangle-down')
    expect(of('stop', 'TWN')).toBe('octagon')
    expect(of('warning', 'USA')).toBe('diamond-yellow')
    expect(of('warning', 'GBR')).toBe('triangle-white')
    expect(of('unit', 'GBR')).toBe('mph')
    expect(of('standard', 'DEU')).toBe('vienna')
    expect(of('unit', 'FIN')).toBeUndefined()
  })
})

describe('鐵道與海運', () => {
  const profile = (code: string) => ix.countryByCode.get(code)!.profile!.meta
  const theme = (id: string, code: string, index = ix) => TRAFFIC_THEMES.find((t) => t.id === id)!.value(index, code)
  it('28 個國家都有軌距與浮標分區；沒有官方來源的不會當作已查證', () => {
    for (const { code } of ix.countries) {
      const { rail, maritime } = profile(code)
      expect(rail?.gauges?.length, code).toBeGreaterThan(0)
      expect(maritime?.buoyage, code).toBeDefined()
      for (const s of [rail?.gaugeSource, rail?.sideSource, maritime?.source]) {
        if (!s) continue
        expect(isVerified(s), code).toBe(!!s.officialSource)
        if (isVerified(s)) { expect(s.officialSource!.url, code).toMatch(/^https:/); expect(s.lastVerified, code).toMatch(/^\d{4}-\d{2}-\d{2}$/) }
      }
    }
  })
  it('英文版只有來源名稱與備註不同，數值相同', () => {
    for (const { book, en } of content.entries) if (book.type === 'traffic-profile') {
      const a = profileMetadata.parse(book.metadata), b = profileMetadata.parse((en as { metadata: unknown }).metadata)
      expect([b.rail?.gauges, b.rail?.side, b.maritime?.buoyage], book.id).toEqual([a.rail?.gauges, a.rail?.side, a.maritime?.buoyage])
      expect(!!b.rail?.note, book.id).toBe(!!a.rail?.note)
    }
  })
  it('比對出火車與汽車方向相反的國家；依路線而異或沒有資料時不判斷', () => {
    for (const code of ['TWN', 'FRA', 'CHE', 'SWE', 'ITA']) expect(ix.railOpposite(code), code).toBe(true)
    for (const code of ['DEU', 'JPN', 'GBR', 'USA']) expect(ix.railOpposite(code), code).toBe(false)
    for (const code of ['ESP', 'BRA', 'VNM', 'FIN']) expect(ix.railOpposite(code), code).toBeUndefined()
    expect(theme('rail-opposite', 'ESP')?.bucket).toBe('mixed')
  })
  it('軌距與浮標分區的主題；待查證與否逐項判斷', () => {
    expect([1435, 1520, 1524, 1668, 1067, 1000].map(gaugeClass)).toEqual(['standard', 'russian', 'russian', 'broad', 'narrow', 'narrow'])
    expect(theme('gauge', 'TWN')).toMatchObject({ bucket: 'narrow', pending: false })
    expect(theme('gauge', 'JPN')).toMatchObject({ bucket: 'narrow', pending: true })
    // 義大利的軌距已查證，火車方向還沒有
    expect(theme('gauge', 'ITA')?.pending).toBe(false)
    expect(theme('rail-side', 'ITA')?.pending).toBe(true)
    for (const [code, bucket] of [['TWN', 'B'], ['JPN', 'B'], ['KOR', 'B'], ['USA', 'B'], ['CHN', 'A'], ['HKG', 'A'], ['GBR', 'A'], ['AUS', 'A'], ['CHE', 'none']]) expect(theme('buoyage', code), code).toMatchObject({ bucket, pending: false })
  })
  it('欄位都是選填：舊資料照常通過，標為已查證但沒有來源仍是待查證', () => {
    expect(profileMetadata.safeParse({ countryCode: 'FIN', drivingSide: 'right' }).success).toBe(true)
    expect(profileMetadata.safeParse({ rail: { side: 'up' } }).success).toBe(false)
    expect(profileMetadata.safeParse({ rail: { gauges: [] } }).success).toBe(false)
    expect(profileMetadata.safeParse({ maritime: { buoyage: 'C' } }).success).toBe(false)
    const mine = new TrafficIndex([own('traffic-profile', 'u-fi', '芬蘭交通檔案', { countryCode: 'FIN', drivingSide: 'right', rail: { side: 'left', sideSource: { verification: 'verified' } } })], base)
    expect(theme('rail-opposite', 'FIN', mine)).toMatchObject({ bucket: 'opposite', pending: true })
  })
})

describe('查詢', () => {
  it('名稱會去掉國名，篩選條件可以疊加', () => {
    expect(bareName('停車再開（臺灣）')).toBe('停車再開')
    expect(bareName('Stop (Taiwan)')).toBe('Stop')
    expect(bareName('Stop')).toBe('Stop')
    const list = filterSigns(ix, { country: 'JPN', category: 'warning', status: 'verified' })
    expect(list.length).toBeGreaterThan(5)
    expect(list.every((s) => s.code === 'JPN' && s.meta.category === 'warning' && s.verified)).toBe(true)
    expect(filterSigns(ix, { q: '일시정지' }).map((s) => s.code)).toEqual(['KOR'])
  })
  it('使用者新增的國家與標誌自動出現在索引、地圖主題與同義標誌', () => {
    const mine = new TrafficIndex([...books, own('traffic-profile', 'u-traffic-fi', '芬蘭交通檔案', { countryCode: 'FIN', drivingSide: 'right', speedUnit: 'km/h' }), own('traffic-sign', 'u-fi-stop', '停車（芬蘭）', { countryCode: 'FIN', semanticId: 'stop', shape: 'octagon', colors: ['red', 'white'] })], base)
    expect(mine.countryByCode.get('FIN')?.name).toBe('芬蘭')
    expect(TRAFFIC_THEMES.find((t) => t.id === 'unit')!.value(mine, 'FIN')?.bucket).toBe('km/h')
    expect(mine.signsBySemantic.get('stop')!.some((s) => s.id === 'u-fi-stop')).toBe(true)
    // 沒有查證過就不出題
    expect(new QuizBank(mine).candidates.some((c) => c.code === 'FIN')).toBe(false)
  })
  it('批次匯入 JSON 時自動放進交通館藏', () => {
    const r = parseImportText('x.json', JSON.stringify([{ id: 'u-rule-x', title: '測試規則', type: 'traffic-rule', metadata: { countryCode: 'FIN', topic: 'parking' } }, { id: 'u-bad', title: '壞資料', type: 'traffic-sign', metadata: { countryCode: 'Finland' } }]))
    expect(r.candidates[0].book?.categoryIds).toEqual(['world-traffic/rules'])
    expect(r.candidates[1].errors.length).toBeGreaterThan(0)
  })
})

describe('測驗', () => {
  // 圖檔可能還沒下載完，測試時補上假圖檔，確保所有已查證標誌都經過檢查
  const full = () => new TrafficIndex(books.map((b) => (b.type === 'traffic-sign' && b.metadata.verification === 'verified' ? { ...b, metadata: { ...b.metadata, image: 'twn-0.svg' } } : b)), base)
  const look = (m: SignMetadata) => `${m.shape}|${[...m.colors!].sort().join()}`
  it('每一題都有唯一正解，只用已查證資料，猜國家時選項的樣式確實不同', () => {
    const index = full(), bank = new QuizBank(index)
    const modes = new Set(bank.candidates.map((c) => c.mode))
    expect(modes.size).toBe(7)
    const random = rng(7)
    for (const c of bank.candidates) for (const level of LEVELS_OF[c.mode]) {
      const q = bank.build(c.key, level, random)
      if (!q) continue
      const e = index.byId.get(c.key.split(':')[1].split('#')[0])!
      expect(e.verified, c.key).toBe(true)
      expect(q.options.length, c.key).toBeGreaterThanOrEqual(2)
      const texts = q.options.map((o) => o.text ?? o.sign)
      expect(new Set(texts).size, c.key).toBe(texts.length)
      expect(q.options[q.answer], c.key).toBeDefined()
      if (c.mode === 'sign-country') {
        const s = index.signs.find((x) => x.id === e.id)!
        for (const id of q.links.slice(1)) {
          const other = index.signs.find((x) => x.id === id)!
          const twins = index.signsBySemantic.get(s.meta.semanticId!)!.filter((x) => x.code === other.code)
          expect(twins.some((x) => look(x.meta) === look(s.meta)), `${c.key} ${other.code}`).toBe(false)
        }
      }
      if (c.mode === 'sign-meaning') expect(q.options[q.answer].text).toBe(e.summary)
    }
  }, 60_000)
  it('示意圖與待查證的標誌不出題', () => {
    const s = ix.signs.find((x) => x.verified)!
    expect(quotable({ ...s, meta: { ...s.meta, image: undefined } })).toBe(false)
    expect(quotable({ ...s, meta: { ...s.meta, image: 'a.svg', illustration: true } })).toBe(false)
    expect(quotable({ ...s, verified: false, meta: { ...s.meta, image: 'a.svg' } })).toBe(false)
  })
  it('依國家、地區與題型抽題，題目不重複', () => {
    const bank = new QuizBank(full())
    const q = bank.draw({ country: 'JPN' }, 10, rng(3))
    expect(q).toHaveLength(10)
    expect(q.every((x) => x.code === 'JPN')).toBe(true)
    expect(new Set(q.map((x) => x.key)).size).toBe(10)
    expect(bank.draw({ region: 'europe', mode: 'scenario' }, 5, rng(3)).every((x) => x.mode === 'scenario' && ['GBR', 'DEU'].includes(x.code))).toBe(true)
    expect(bank.build('sign-meaning:gone')).toBeNull()
  })
  it('作答紀錄累計次數，答對後離開錯題本', () => {
    const a = recordAnswer(undefined, 'k', false, 't1'), b = recordAnswer(a, 'k', true, 't2')
    expect(a).toEqual({ key: 'k', seen: 1, correct: 0, wrong: true, lastAt: 't1' })
    expect(b).toEqual({ key: 'k', seen: 2, correct: 1, wrong: false, lastAt: 't2' })
  })
})

describe('交通 metadata 格式', () => {
  it('燈號不可引用不存在的燈，圖片只接受安全的來源', () => {
    const phase = { seconds: 2, label: '紅', meaning: '停' }
    expect(signalMetadata.safeParse({ lamps: [{ id: 'r', color: 'red' }], phases: [{ ...phase, lit: ['r'] }] }).success).toBe(true)
    expect(signalMetadata.safeParse({ lamps: [{ id: 'r', color: 'red' }], phases: [{ ...phase, lit: ['g'] }] }).success).toBe(false)
    for (const bad of ['javascript:alert(1)', 'http://x.test/a.svg', '../secret.svg', 'data:text/html;base64,AAAA']) expect(trafficImageSchema.safeParse(bad).success, bad).toBe(false)
  })
})
