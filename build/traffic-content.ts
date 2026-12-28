/**
 * 交通資料產生器：content/traffic/ 的一筆資料就是一本書，中英文寫在同一筆。
 * 標誌是否「已查證」只看 signs-checked.json（由 scripts/traffic/verify.mjs 對照官方條文產生），
 * 不能在 YAML 裡直接宣稱已查證。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { labelOf, openSource, toEntry, type GeneratedEntry, type GenerationError, type Pair } from './generator.ts'
import { FAMILIES } from '../src/core/families.ts'
import { type KnowledgeBook, type KnowledgeType } from '../src/core/schema.ts'
import { BUOYAGE_REGIONS, QUIZ_LEVELS, RAIL_SIDES, RULE_TOPICS, SIGN_CATEGORIES, TRAFFIC_COLLECTION, TRAITS, trafficShelf, type CountryInfo, type SignCategory, type Trait, type WorldEntry } from '../src/core/traffic.ts'

/** 內建交通資料對照官方條文的日期；重新執行 verify.mjs 後一併修改 */
const VERIFIED_ON = '2026-12-23'
/** 鐵道與海運資料的查證日期 */
const RAIL_MARITIME_ON = '2026-12-28'

const pair = z.tuple([z.string().min(1), z.string().min(1)])
const semanticSchema = z.tuple([z.enum(SIGN_CATEGORIES), z.string(), z.string(), z.string(), z.string(), z.string(), z.string(), z.array(z.string())])
const status = z.literal('pending').optional()
const signFile = z.strictObject({
  country: z.string(), prefix: z.string(), defaults: z.record(z.string(), z.tuple([z.string(), z.string()])).default({}),
  signs: z.array(z.tuple([z.coerce.string(), z.coerce.string(), z.string()]).rest(z.unknown())),
})
const signOptions = z.strictObject({
  zh: z.string().optional(), en: z.string().optional(), cat: z.enum(SIGN_CATEGORIES).optional(), shape: z.string().optional(), colors: z.string().optional(),
  meaning: pair.optional(), action: pair.optional(), exceptions: pair.optional(), status, localDisplay: z.string().optional(), slug: z.string().optional(), jur: z.string().optional(), local: z.boolean().optional(),
})
const source = z.tuple([z.string(), z.string()])
const countrySchema = z.strictObject({
  code: z.string().length(3), iso2: z.string().length(2), zh: z.string(), en: z.string(), native: z.string(), langs: z.tuple([z.array(z.string()), z.array(z.string())]), continent: z.string(),
  /** 與 VERIFIED_ON 不同時填寫 */
  checked: z.iso.date().optional(),
  unit: z.string(), standard: z.string(), std: pair.optional(), traits: z.record(z.string(), z.string()).default({}), level: z.string(), sources: z.array(z.string()).default([]),
  limits: z.array(z.array(z.union([z.string(), z.number(), z.null()])).min(4).max(7)).default([]), note: pair.optional(), s: pair,
})
/** [值, 來源鍵, 條文]；沒有來源鍵的一律標示待查證 */
const item = <T extends z.ZodType>(value: T) => z.union([z.tuple([value]), z.tuple([value, z.string()]), z.tuple([value, z.string(), z.string()])])
const railMaritimeSchema = z.strictObject({
  gauge: item(z.array(z.number().int()).min(1)).optional(), side: item(z.enum(RAIL_SIDES)).optional(), rail: pair.optional(),
  buoy: item(z.enum(BUOYAGE_REGIONS)).optional(), sea: pair.optional(),
})
const markingSchema = z.strictObject({
  c: z.string(), key: z.string(), kind: z.string().optional(), zh: z.string(), en: z.string(), local: z.string().optional(), l: z.string(), x: z.string(), k: z.string(), src: source, m: pair,
  p: z.string().optional(), xn: pair.optional(), kn: pair.optional(), status,
})
const phase = z.tuple([z.string(), z.number(), z.string(), z.string(), z.string(), z.string(), z.string(), z.string()])
const signalSchema = z.strictObject({
  c: z.string(), key: z.string(), kind: z.string(), zh: z.string(), en: z.string(), layout: z.string(), lamps: z.string(), src: source, timing: pair.optional(), phases: z.array(phase).min(1), status,
})
const ruleOptions = z.strictObject({ jur: z.string().optional(), ex: pair.optional(), status })
const regulationSchema = z.strictObject({
  id: z.string(), c: z.string(), src: z.string(), zh: z.string(), en: z.string(), version: z.string().optional(), from: z.string().optional(), to: z.string().optional(), scope: pair, changes: z.array(pair).default([]), loc: z.string().optional(),
})
const quizSchema = z.strictObject({ id: z.string(), c: z.string(), l: z.enum(QUIZ_LEVELS), src: z.string(), q: pair, o: z.array(pair).min(2).max(6) })

export interface TrafficContent {
  entries: GeneratedEntry[]
  countries: (CountryInfo & { englishName: string })[]
  /** id → [分類, 中文名, 英文名, 中文含義, 英文含義, 相似語意] */
  semantics: Record<string, [SignCategory, string, string, string, string, string[]]>
  /** 標線的共用鍵 → [中文名, 英文名] */
  markingKinds: Record<string, Pair>
  world: Record<string, WorldEntry>
  errors: GenerationError[]
}

/** 官方規範本身就不涵蓋全國的情形 */
const SCOPE: Record<string, Pair> = { GBR: ['英格蘭、威爾斯與蘇格蘭（北愛爾蘭另有規定）', 'England, Wales and Scotland (Northern Ireland has its own rules)'] }

/** 官方編號 → 永久 ID 的一部分；各國編號的首字轉成拉丁字母 */
const LETTERS: Record<string, string> = { 警: 'w', 遵: 'r', 禁: 'p', 限: 'l', 指: 'g', 輔: 'a', 示: 'm', 路: 'g', บ: 'r', ต: 'w' }
const slugOf = (code: string) => [...code].map((c) => LETTERS[c] ?? c).join('').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** 各國標誌依據的官方規範；沒有列出的國家以《維也納公約》為準 */
const SIGN_SOURCE: Record<string, string> = { TWN: 'tw-sign', JPN: 'jp-sign', KOR: 'kr-sign', GBR: 'gb-sign', USA: 'us-sign', DEU: 'de-rule' }

/** 「第 206、212 條」→「Art. 206, 212」；其他寫法（例如第十一条）是官方原文，保留不譯 */
const articleEn = (s: string) => s.replace(/第 ([\d、.-]+) 條/g, (_, n: string) => `Art. ${n.replaceAll('、', ', ')}`)

export function loadTraffic(root: string): TrafficContent {
  const source = openSource(root, 'traffic')
  const { read, check, fail: bad } = source
  const out: TrafficContent = { entries: [], countries: [], semantics: {}, markingKinds: {}, world: {}, errors: source.errors }
  if (!source.exists) return out

  out.world = (read('world.json') ?? {}) as Record<string, WorldEntry>
  const checked = (read('signs-checked.json') ?? {}) as Record<string, Record<string, string>>
  const assetFile = join(root, 'public/traffic/assets.json')
  const assets = existsSync(assetFile) ? (JSON.parse(readFileSync(assetFile, 'utf8')) as { assets: Record<string, { country: string; code: string }> }).assets : {}
  const imageOf = new Map(Object.entries(assets).map(([file, a]) => [`${a.country}|${a.code}`, file]))

  const base = (read('countries.yaml') ?? {}) as { sources?: Record<string, [string, string, string]>; countries?: unknown[] }
  const sources = base.sources ?? {}
  const countries = new Map((base.countries ?? []).flatMap((c, i) => { const r = check(countrySchema, c, `countries.yaml#${i}`); return r ? [[r.code, r] as const] : [] }))
  const officialSource = (key: string, where: string, locator?: string | null) => {
    const s = sources[key]
    if (!s) return void bad(where, `沒有這個來源：${key}`)
    return { zh: { title: s[0], url: s[2], ...(locator ? { locator } : {}) }, en: { title: s[1], url: s[2], ...(locator ? { locator: articleEn(locator) } : {}) }, ref: { title: s[0] === s[1] ? s[0] : `${s[0]}（${s[1]}）`, url: s[2], verified: true } }
  }

  /** 這個國家的資料對照官方條文的日期 */
  const checkedOn = (code: unknown) => countries.get(code as string)?.checked ?? VERIFIED_ON

  const seen = new Set<string>()
  const push = (b: { id: string; type: KnowledgeType; title: Pair; summary: Pair; core: Pair; tags: Pair[]; metadata: Record<string, unknown>; metadataEn?: Record<string, unknown>; chapters: (Pair | undefined)[]; refs?: { title: string; url: string; verified: boolean }[]; related?: string[]; level?: KnowledgeBook['difficulty']; verified: boolean }) => {
    if (seen.has(b.id)) bad(b.id, 'ID 重複')
    seen.add(b.id)
    out.entries.push(toEntry({
      id: b.id, type: b.type, title: b.title, summary: b.summary, core: b.core, tags: b.tags, collection: TRAFFIC_COLLECTION, shelves: [trafficShelf(b.type)!], difficulty: b.level,
      chapters: b.chapters.flatMap((text, i) => { const l = FAMILIES.traffic.levels[i]; return text ? [{ id: l.id, level: l.level, title: [l.zh, l.en] as Pair, text }] : [] }),
      metadata: { ...b.metadata, verification: b.verified ? 'verified' : 'pending', ...(b.verified ? { lastVerified: checkedOn(b.metadata.countryCode) } : {}) }, metadataEn: b.metadataEn ?? {},
      relationships: (b.related ?? []).map((targetId) => ({ type: 'related' as const, targetId })), references: b.refs ?? [], date: checkedOn(b.metadata.countryCode), reviewed: b.verified,
    }))
  }
  const checkedText = (code: string, verified: boolean, src: ReturnType<typeof officialSource>): Pair => (verified && src
    ? [`已在 ${checkedOn(code)} 對照《${src.zh.title}》${src.zh.locator ? `（${src.zh.locator}）` : ''}。法規可能再修訂，上路前請確認最新版本。`, `Checked on ${checkedOn(code)} against ${src.en.title}. The law may change again, so check the latest version before you drive.`]
    : ['這筆資料還沒有逐條對照官方文件，標示為待查證，也不會用來出駕駛判斷題。', 'This entry has not been checked against the official text line by line. It is marked as unverified and is not used in questions about driving decisions.'])

  /* ---------- 語意 ---------- */
  const semantics = new Map<string, z.infer<typeof semanticSchema>>()
  for (const [id, raw] of Object.entries((read('semantics.yaml') ?? {}) as Record<string, unknown>)) {
    const s = check(semanticSchema, raw, `semantics.yaml#${id}`)
    if (s) semantics.set(id, s)
  }
  for (const [id, s] of semantics) {
    out.semantics[id] = [s[0], s[1], s[2], s[3], s[4], s[7]]
    for (const x of s[7]) if (!semantics.has(x)) bad(`semantics.yaml#${id}`, `相似語意不存在：${x}`)
  }

  /* ---------- 標誌 ---------- */
  for (const f of source.files('signs')) {
    const raw = read(`signs/${f}`)
    for (const doc of Array.isArray(raw) ? raw : [raw]) {
      const file = check(signFile, doc, `signs/${f}`)
      if (!file) continue
      const country = countries.get(file.country)
      if (!country) { bad(`signs/${f}`, `countries.yaml 沒有這個國家：${file.country}`); continue }
      const iso = country.iso2.toLowerCase()
      const rows = file.signs.map(([code, , semantic, local, opts]) => ({ code, semantic, local: (local ?? undefined) as string | undefined, o: check(signOptions, opts ?? {}, `signs/${f}#${code}`) ?? {} }))
      const idOf = (r: (typeof rows)[number]) => `sign-${iso}-${r.o.slug ?? slugOf(r.code)}`
      const titles = new Map<string, string>()
      const src = officialSource(SIGN_SOURCE[file.country] ?? 'un-sign', `signs/${f}`)
      if (!src) continue
      for (const r of rows) {
        const where = `signs/${f}#${r.code}`
        const s = semantics.get(r.semantic)
        if (!s) { bad(where, `沒有這個語意：${r.semantic}`); continue }
        const [cat, zh, en, mz, me, az, ae, similar] = s
        const category = r.o.cat ?? cat
        const look = file.defaults[category] ?? file.defaults[cat]
        const shape = r.o.shape ?? look?.[0], colors = (r.o.colors ?? look?.[1])?.split(' ')
        if (!shape || !colors) { bad(where, `分類 ${category} 沒有預設樣式，需要 shape 與 colors`); continue }
        const name: Pair = [r.o.zh ?? (file.country === 'TWN' && r.local ? r.local : zh), r.o.en ?? en]
        for (const t of name) { const k = titles.get(t); if (k) bad(where, `名稱與 ${k} 重複：${t}；請覆寫 zh 或 en`); titles.set(t, r.code) }
        const locator = r.o.status === 'pending' ? undefined : checked[file.country]?.[r.code]
        const official = locator ? officialSource(SIGN_SOURCE[file.country], where, locator) : undefined
        const meaning: Pair = r.o.meaning ?? [mz, me], action: Pair = r.o.action ?? [az, ae]
        const nearby = new Set(similar)
        push({
          id: idOf(r), type: 'traffic-sign', title: [`${name[0]}（${country.zh}）`, `${name[1]} (${country.en})`], summary: meaning, core: action,
          tags: [[country.zh, country.en], ['交通標誌', 'traffic sign'], [zh, en]],
          metadata: {
            countryCode: file.country, jurisdiction: r.o.jur ?? SCOPE[file.country]?.[0], semanticId: r.semantic, officialCode: r.o.slug ? undefined : r.code, localName: r.o.localDisplay ?? r.local, category, shape, colors: [...new Set(colors)], image: imageOf.get(`${file.country}|${r.code}`),
            exceptions: r.o.exceptions && [r.o.exceptions[0]], similarSigns: rows.filter((x) => x !== r && (nearby.has(x.semantic) || x.semantic === r.semantic)).map(idOf).slice(0, 12), officialSource: official?.zh,
          },
          metadataEn: { ...(!r.o.jur && file.country in SCOPE ? { jurisdiction: SCOPE[file.country][1] } : {}), exceptions: r.o.exceptions && [r.o.exceptions[1]], officialSource: official?.en },
          chapters: [meaning, action, r.o.exceptions && [`**例外**：${r.o.exceptions[0]}`, `**Exceptions**: ${r.o.exceptions[1]}`], undefined, checkedText(file.country, !!official, official)],
          refs: official ? [official.ref] : [{ ...src.ref, verified: false }].filter(() => src.zh.title !== undefined && file.country in checked), verified: !!official,
        })
      }
    }
  }

  /* ---------- 鐵道與海運 ---------- */
  const railMaritime = new Map<string, z.infer<typeof railMaritimeSchema>>()
  for (const [code, raw] of Object.entries((read('rail-maritime.yaml') ?? {}) as Record<string, unknown>)) {
    const where = `rail-maritime.yaml#${code}`
    const r = check(railMaritimeSchema, raw, where)
    if (!countries.has(code)) bad(where, `countries.yaml 沒有這個國家：${code}`)
    else if (r) railMaritime.set(code, r)
  }
  const railMaritimeOf = (code: string) => {
    const where = `rail-maritime.yaml#${code}`
    const r = railMaritime.get(code)
    const from = ([, key, locator]: readonly unknown[]) => (key ? officialSource(key as string, where, locator as string | undefined) : undefined)
    const provenance = (s: ReturnType<typeof officialSource>, l: 'zh' | 'en') => (s ? { officialSource: s[l], verification: 'verified', lastVerified: RAIL_MARITIME_ON } : { verification: 'pending' })
    const gauge = r?.gauge && from(r.gauge), side = r?.side && from(r.side), buoy = r?.buoy && from(r.buoy)
    const of = (k: 0 | 1) => {
      const l = k ? 'en' : 'zh'
      return {
        ...(r?.gauge || r?.side || r?.rail ? { rail: { ...(r.gauge ? { gauges: r.gauge[0], gaugeSource: provenance(gauge, l) } : {}), ...(r.side ? { side: r.side[0], sideSource: provenance(side, l) } : {}), ...(r.rail ? { note: r.rail[k] } : {}) } } : {}),
        // 內陸國沒有浮標制度可查證，不附來源
        ...(r?.buoy ? { maritime: { buoyage: r.buoy[0], ...(r.buoy[0] === 'none' ? {} : { source: provenance(buoy, l) }), ...(r.sea ? { note: r.sea[k] } : {}) } } : {}),
      }
    }
    return { zh: of(0), en: of(1), refs: [gauge, side, buoy].flatMap((s) => s?.ref ?? []) }
  }

  /* ---------- 國家檔案 ---------- */
  for (const c of countries.values()) {
    const where = `countries.yaml#${c.code}`
    const id = `traffic-${c.iso2.toLowerCase()}`
    const w = out.world[c.code] ?? {}
    if (!w.side) bad(where, 'world.json 沒有行駛方向')
    for (const [k, v] of Object.entries(c.traits)) if (!(k in TRAITS) || !(v in TRAITS[k as Trait].values)) bad(where, `特徵不存在：${k}=${v}`)
    const flag = imageOf.get(`${c.code}|flag`)
    out.countries.push({ code: c.code, iso2: c.iso2, name: c.zh, englishName: c.en, continent: c.continent, profile: id, ...(flag ? { flag } : {}) })
    const limits = c.limits.map(([road, value, zh, en, src, loc, jur]) => {
      const s = src ? officialSource(String(src), where, loc as string | null) : undefined
      const row = (note: unknown) => ({ road, ...(value === null ? {} : { value }), unit: c.unit, note, ...(jur ? { jurisdiction: jur } : {}), verification: s ? 'verified' : 'pending' })
      return { zh: row(zh), en: row(en) }
    })
    const refs = c.sources.flatMap((k) => officialSource(k, where)?.ref ?? [])
    const extra = railMaritimeOf(c.code)
    const vienna: Pair = w.vienna ? [`${c.zh}在 ${w.vienna.slice(0, 4)} 年成為《維也納道路標誌公約》的締約方。`, `${c.en} became a party to the Vienna Convention on Road Signs and Signals in ${w.vienna.slice(0, 4)}.`]
      : w.signed ? [`${c.zh}簽署了《維也納道路標誌公約》，但尚未批准。`, `${c.en} has signed the Vienna Convention on Road Signs and Signals but not ratified it.`]
        : ['聯合國的《維也納道路標誌公約》締約方名單沒有列出這個國家或地區。', 'It is not listed among the parties to the Vienna Convention on Road Signs and Signals in the UN Treaty Collection.']
    const std: Pair = c.std ?? vienna
    const main = refs.length > 0
    const first = c.sources[0] ? officialSource(c.sources[0], where) : undefined
    push({
      id, type: 'traffic-profile', title: [`${c.zh}交通檔案`, `Traffic in ${c.en === 'United States' || c.en === 'United Kingdom' || c.en === 'Netherlands' ? `the ${c.en}` : c.en}`], summary: c.s, core: [`${w.side === 'left' ? '靠左' : '靠右'}行駛，速度單位是 ${c.unit}。`, `Traffic keeps ${w.side}, and speed is in ${c.unit}.`],
      tags: [[c.zh, c.en], ['國家交通檔案', 'traffic profile']],
      metadata: { countryCode: c.code, nativeName: c.native, languages: c.langs[0], drivingSide: w.side, speedUnit: c.unit, signStandard: c.standard, signStandardNote: std[0], speedLimits: limits.map((x) => x.zh), traits: Object.keys(c.traits).length ? c.traits : undefined, completeness: c.level, notes: c.note?.[0], officialSource: first?.zh, ...extra.zh },
      metadataEn: { languages: c.langs[1], signStandardNote: std[1], speedLimits: limits.map((x) => x.en), notes: c.note?.[1], officialSource: first?.en, ...extra.en },
      chapters: [c.s, undefined, c.note, vienna, main ? [`行駛方向來自 Wikidata（CC0），公約狀態來自聯合國條約集，速限與規則逐項標示來源。沒有列出來源的項目都是待查證。`, 'The driving side comes from Wikidata (CC0) and the treaty status from the UN Treaty Collection. Each limit and rule shows its own source, and anything without one is unverified.'] : ['行駛方向來自 Wikidata（CC0），公約狀態來自聯合國條約集。速限與交通規則還沒有找到可以對照的官方條文，因此標示為待查證。', 'The driving side comes from Wikidata (CC0) and the treaty status from the UN Treaty Collection. No official text has been checked for speed limits and rules yet, so they are marked as unverified.']],
      refs: [...new Map([...refs, ...['un-sign', 'wikidata'].flatMap((k) => officialSource(k, where)?.ref ?? []), ...extra.refs].map((x) => [x.url, x])).values()], related: ['driving-side'], verified: main,
    })
  }

  /* ---------- 號誌 ---------- */
  const place = (code: string, where: string) => countries.get(code) ?? void bad(where, `countries.yaml 沒有這個國家：${code}`)
  for (const raw of ((read('signals.yaml') ?? {}) as { signals?: unknown[] }).signals ?? []) {
    const where = `signals.yaml#${labelOf(raw, 'c', 'key')}`
    const s = check(signalSchema, raw, where), c = s && place(s.c, where)
    if (!s || !c) continue
    const src = officialSource(s.src[0], where, s.src[1])
    if (!src) continue
    const lamps = s.lamps.split(' ').map((x) => { const [id, color, shape] = x.split(':'); return { id, color, shape: shape ?? 'circle' } })
    const phases = (k: 0 | 1) => s.phases.map(([lit, seconds, ...t]) => {
      const on = lit.split(' ').filter(Boolean)
      const flash = on.filter((x) => x.startsWith('~')).map((x) => x.slice(1))
      return { lit: on.map((x) => x.replace('~', '')), ...(flash.length ? { flash } : {}), ...(flash.length > 1 ? { alternate: true } : {}), seconds, label: t[k], meaning: t[2 + k], action: t[4 + k] }
    })
    const list = (k: 0 | 1) => phases(k).map((p) => `- **${p.label}**${k ? ': ' : '：'}${p.meaning}`).join('\n')
    push({
      id: `signal-${c.iso2.toLowerCase()}-${s.key}`, type: 'traffic-signal', title: [`${s.zh}（${c.zh}）`, `${s.en} (${c.en})`],
      summary: [`${c.zh}的${s.zh}：${s.phases.map((p) => p[2]).join('、')}。`, `${s.en} in ${c.en}: ${s.phases.map((p) => p[3]).join(', ')}.`], core: [s.phases.at(-1)![6], s.phases.at(-1)![7]],
      tags: [[c.zh, c.en], ['交通號誌', 'traffic signal']],
      metadata: { countryCode: s.c, jurisdiction: SCOPE[s.c]?.[0], kind: s.kind, layout: s.layout, lamps, phases: phases(0), timingNote: s.timing?.[0], officialSource: src.zh },
      metadataEn: { jurisdiction: SCOPE[s.c]?.[1], phases: phases(1), timingNote: s.timing?.[1], officialSource: src.en },
      chapters: [[list(0), list(1)], [s.phases.map((p) => `- **${p[2]}**：${p[6]}`).join('\n'), s.phases.map((p) => `- **${p[3]}**: ${p[7]}`).join('\n')], s.timing, undefined, checkedText(s.c, !s.status, src)],
      refs: [{ ...src.ref, verified: !s.status }], verified: !s.status,
    })
  }

  /* ---------- 標線 ---------- */
  const markings = (read('markings.yaml') ?? {}) as { kinds?: Record<string, [string, string, string, string]>; markings?: unknown[] }
  for (const [k, v] of Object.entries(markings.kinds ?? {})) out.markingKinds[k] = [v[2], v[3]]
  for (const raw of markings.markings ?? []) {
    const where = `markings.yaml#${labelOf(raw, 'c', 'key')}`
    const m = check(markingSchema, raw, where), c = m && place(m.c, where)
    if (!m || !c) continue
    const kindKey = m.kind ?? m.key, kind = markings.kinds?.[kindKey]
    if (!kind) { bad(where, `沒有這種標線：${kindKey}`); continue }
    const src = officialSource(m.src[0], where, m.src[1])
    if (!src) continue
    const ask = (v: string, k: 0 | 1) => ({ yes: ['可以。', 'Yes.'], no: ['不可以。', 'No.'], conditional: ['有條件。', 'With conditions.'], 'n/a': ['不適用。', 'Not applicable.'] } as Record<string, string[]>)[v]?.[k] ?? v
    const todo = (k: 0 | 1) => [`- **${k ? 'May you cross it?' : '可以跨越嗎？'}** ${ask(m.x, k)}${m.xn ? (k ? ' ' : '') + m.xn[k] : ''}`, `- **${k ? 'May you park?' : '可以停車嗎？'}** ${ask(m.k, k)}${m.kn ? (k ? ' ' : '') + m.kn[k] : ''}`].join('\n')
    push({
      id: `marking-${c.iso2.toLowerCase()}-${m.key}`, type: 'road-marking', title: [`${m.zh}（${c.zh}）`, `${m.en} (${c.en})`], summary: m.m, core: m.xn ?? m.kn ?? m.m, tags: [[c.zh, c.en], ['道路標線', 'road marking'], [kind[2], kind[3]]],
      metadata: { countryCode: m.c, jurisdiction: SCOPE[m.c]?.[0], semanticId: kindKey, localName: m.local, group: kind[0], pattern: m.p ?? kind[1], lines: m.l.split(',').map((x) => { const [color, style] = x.trim().split(' '); return { color, style } }), crossing: m.x, crossingNote: m.xn?.[0], parking: m.k, parkingNote: m.kn?.[0], officialSource: src.zh },
      metadataEn: { jurisdiction: SCOPE[m.c]?.[1], crossingNote: m.xn?.[1], parkingNote: m.kn?.[1], officialSource: src.en },
      chapters: [m.m, [todo(0), todo(1)], undefined, undefined, checkedText(m.c, !m.status, src)], refs: [{ ...src.ref, verified: !m.status }], verified: !m.status,
    })
  }

  /* ---------- 規則 ---------- */
  for (const [code, rows] of Object.entries((read('rules.yaml') ?? {}) as Record<string, unknown[][]>)) {
    const c = place(code, `rules.yaml#${code}`)
    if (!c) continue
    for (const [topic, zh, en, rz, re, az, ae, srcKey, loc, raw] of rows as string[][]) {
      const where = `rules.yaml#${code}-${topic}`
      if (!(RULE_TOPICS as readonly string[]).includes(topic)) { bad(where, `沒有這個主題：${topic}`); continue }
      const o = check(ruleOptions, raw ?? {}, where) ?? {}
      const src = officialSource(srcKey, where, loc)
      if (!src) continue
      push({
        id: `rule-${c.iso2.toLowerCase()}-${topic}`, type: 'traffic-rule', title: [`${zh}（${c.zh}）`, `${en} (${c.en})`], summary: [rz, re], core: [az, ae], tags: [[c.zh, c.en], ['交通規則', 'traffic rule']],
        metadata: { countryCode: code, jurisdiction: o.jur ?? SCOPE[code]?.[0], topic, exceptions: o.ex && [o.ex[0]], officialSource: src.zh }, metadataEn: { ...(!o.jur && code in SCOPE ? { jurisdiction: SCOPE[code][1] } : {}), exceptions: o.ex && [o.ex[1]], officialSource: src.en },
        chapters: [[rz, re], [az, ae], o.ex && [`**例外**：${o.ex[0]}`, `**Exceptions**: ${o.ex[1]}`], undefined, checkedText(code, !o.status, src)], refs: [{ ...src.ref, verified: !o.status }], verified: !o.status, level: 'intermediate',
      })
    }
  }

  /* ---------- 法規版本 ---------- */
  for (const raw of (read('regulations.yaml') ?? []) as unknown[]) {
    const where = `regulations.yaml#${labelOf(raw, 'id')}`
    const r = check(regulationSchema, raw, where), c = r && place(r.c, where)
    if (!r || !c) continue
    const src = officialSource(r.src, where, r.loc)
    if (!src) continue
    push({
      id: `regulation-${r.id}`, type: 'traffic-regulation', title: [`${r.zh}（${c.zh}）`, `${r.en} (${c.en})`], summary: r.scope, core: r.changes[0] ?? r.scope, tags: [[c.zh, c.en], ['法規版本', 'regulation']],
      metadata: { countryCode: r.c, version: r.version, validFrom: r.from, validTo: r.to, scope: r.scope[0], changes: r.changes.length ? r.changes.map((x) => x[0]) : undefined, officialSource: src.zh },
      metadataEn: { ...(r.version && /[\u3400-\u9fff]/.test(r.version) ? { version: r.en } : {}), scope: r.scope[1], changes: r.changes.length ? r.changes.map((x) => x[1]) : undefined, officialSource: src.en },
      chapters: [r.scope, r.changes.length ? [r.changes.map((x) => `- ${x[0]}`).join('\n'), r.changes.map((x) => `- ${x[1]}`).join('\n')] : undefined, undefined, undefined, checkedText(r.c, true, src)], refs: [src.ref], verified: true, level: 'advanced',
    })
  }

  /* ---------- 情境題 ---------- */
  const byId = new Map(out.entries.map((e) => [e.book.id, e]))
  for (const [i, raw] of ((read('quiz.yaml') ?? []) as unknown[]).entries()) {
    const where = `quiz.yaml#${labelOf(raw, 'id')}`
    const q = check(quizSchema, raw, where), c = q && place(q.c, where)
    if (!q || !c) continue
    const from = byId.get(q.src)
    if (!from) { bad(where, `找不到依據：${q.src}`); continue }
    if (from.book.metadata.verification !== 'verified') bad(where, `依據還沒有查證，不能出題：${q.src}`)
    const answer = i % q.o.length
    const options = (k: 0 | 1) => { const [right, ...rest] = q.o.map((x) => x[k]); return [...rest.slice(0, answer), right, ...rest.slice(answer)] }
    const why: Pair = [from.book.summary, from.en.summary]
    push({
      id: `quiz-${q.id}`, type: 'quiz-question', title: [`${c.zh}情境題：${from.book.title.replace(/（.*$/, '')}`, `${c.en} scenario: ${from.book.englishTitle.replace(/ \([^(]*\)$/, '')}`], summary: q.q, core: why, tags: [[c.zh, c.en], ['交通情境', 'traffic scenario']],
      metadata: { countryCode: q.c, mode: 'scenario', level: q.l, category: from.book.type, prompt: q.q[0], options: options(0), answer, explanation: why[0], relatedIds: [q.src], officialSource: from.book.metadata.officialSource },
      metadataEn: { prompt: q.q[1], options: options(1), explanation: why[1], officialSource: from.en.metadata.officialSource },
      chapters: [why], refs: from.book.references as { title: string; url: string; verified: boolean }[], related: [q.src], verified: true, level: q.l,
    })
  }
  return out
}
