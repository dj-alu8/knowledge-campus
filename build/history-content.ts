/**
 * 歷史資料產生器：content/history/*.yaml 的一筆資料就是一本書。
 * 中英文寫在同一筆，因此產生中文版 KnowledgeBook 的同時也產生英文版 BookTranslation。
 * 地區（regions.yaml）與歷史播放（tours.yaml）是地圖專用的設定，不是書。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { openSource, toEntry, wikidataUrl, wikipediaUrl, type GeneratedEntry, type GenerationError, type Pair } from './generator.ts'
import { HISTORY_COLLECTION, historyShelf, parseHistoryDate, regionSchema, tourSchema, type Region, type Tour } from '../src/core/history.ts'
import { FAMILIES } from '../src/core/families.ts'
import { type KnowledgeBook, type KnowledgeType, type RelationType } from '../src/core/schema.ts'

const TYPE_OF_FILE: Record<string, KnowledgeType> = {
  events: 'historical-event', people: 'historical-person', polities: 'historical-polity', periods: 'historical-period', places: 'historical-place', routes: 'historical-route',
}
/** 內建歷史資料整理的日期；內容更新時一併修改 */
const REVIEWED = '2026-12-29'

const ids = z.array(z.string()).default([])
const date = z.union([z.string(), z.number()])
const lineSchema = z.array(z.tuple([z.number(), z.number()]))
const relation = z.union([z.string(), z.strictObject({ to: z.string(), n: z.string().optional(), N: z.string().optional(), p: z.string().optional(), P: z.string().optional(), src: z.string().optional() })])

/** 小寫鍵為中文，對應的大寫鍵為英文 */
const entrySchema = z.strictObject({
  id: z.string(), t: z.string().optional(), zh: z.string(), en: z.string(),
  /** 英文維基百科條目名稱；verify.mjs 由此找到 Wikidata 項目並比對年代與座標 */
  wiki: z.string().optional(),
  d: z.array(date).min(1).max(2), p: z.string().optional(), u: z.string().optional(), U: z.string().optional(),
  in: ids, at: z.tuple([z.number(), z.number()]).optional(), pl: z.string().optional(), PL: z.string().optional(),
  pol: ids, civ: ids, who: ids, geo: ids,
  k: z.string().optional(), i: z.number().default(2), c: z.string().default('high'),
  s: z.string(), S: z.string(), b: z.string().optional(), B: z.string().optional(), h: z.string().optional(), H: z.string().optional(),
  r: z.string().optional(), R: z.string().optional(), v: z.string().optional(), V: z.string().optional(), dis: z.string().optional(), DIS: z.string().optional(),
  o: z.string().optional(), aka: ids, AKA: ids, path: lineSchema.optional(), br: z.array(lineSchema).default([]), rk: z.string().optional(),
  rel: z.record(z.string(), z.array(relation)).default({}),
  refs: z.array(z.record(z.string(), z.unknown())).default([]),
})
type Entry = z.infer<typeof entrySchema> & { type: KnowledgeType }

/** details.yaml：重要條目的歷史背景（b）、詳細歷程（h）、影響（r）與不同觀點（v），以 id 併入上面的條目；src 是 sources.yaml 的文獻 */
const detailSchema = z.strictObject({
  id: z.string(), b: z.string().optional(), B: z.string().optional(), h: z.string().optional(), H: z.string().optional(), r: z.string().optional(), R: z.string().optional(), v: z.string().optional(), V: z.string().optional(),
  src: z.array(z.string()).min(1).optional(),
})

/** sources.yaml：實際讀過的史料與研究。read 是 abstract 時只讀過摘要，會標示在參考資料上 */
const sourceSchema = z.strictObject({ id: z.string(), title: z.string(), authors: z.array(z.string()).optional(), year: z.number().int().optional(), source: z.string(), url: z.url(), read: z.enum(['text', 'abstract']) })
type Source = z.infer<typeof sourceSchema>
const citation = ({ title, authors, year, source, url, read }: Source): KnowledgeBook['references'][number] => ({ title, ...(authors ? { authors: authors.join(', ') } : {}), ...(year ? { year } : {}), source: read === 'abstract' ? `${source}（摘要 abstract）` : source, url, verified: true })

/** stages.yaml：地點各時期的沿革 [開始, 結束或 null, 中文, 英文] */
const stagesSchema = z.record(z.string(), z.array(z.tuple([date, date.nullable(), z.string().min(1), z.string().min(1)])).min(1))
type Stages = z.infer<typeof stagesSchema>[string]
const stageMeta = (list: Stages, text: 2 | 3) => list.map((x) => ({ startDate: x[0], ...(x[1] === null ? {} : { endDate: x[1] }), text: x[text] }))
const yearZh = (d: string | number) => { const y = parseHistoryDate(d)!.year; return y <= 0 ? `西元前 ${1 - y} 年` : y < 1000 ? `西元 ${y} 年` : `${y} 年` }
const yearEn = (d: string | number) => { const y = parseHistoryDate(d)!.year; return y <= 0 ? `${1 - y} BCE` : y < 1000 ? `${y} CE` : String(y) }

/** verify.mjs 的輸出：Wikidata 項目，以及哪些欄位已比對相符 */
interface Verified { q: string; enwiki?: string; zhwiki?: string; dates?: boolean; text?: boolean; place?: boolean }

export const REGION_SHELVES = ['taiwan', 'china', 'japan', 'korea', 'mongolia', 'europe', 'greece', 'rome', 'middle-east', 'egypt', 'africa', 'south-asia', 'southeast-asia', 'central-asia', 'russia', 'americas', 'oceania']

const TAGS: Partial<Record<KnowledgeType, [string, string]>> = {
  'historical-event': ['歷史事件', 'historical event'], 'historical-person': ['歷史人物', 'historical person'], 'historical-polity': ['政權', 'polity'], dynasty: ['朝代', 'dynasty'],
  civilization: ['文明', 'civilization'], 'historical-period': ['歷史時期', 'historical period'], 'historical-place': ['歷史地點', 'historical place'], 'historical-route': ['歷史路線', 'historical route'],
}

/** 書名與核心理念取摘要的第一句 */
const firstSentence = (s: string, stop: RegExp) => s.split(stop)[0]

export interface HistoryContent {
  entries: GeneratedEntry[]
  regions: Region[]
  tours: Tour[]
  errors: GenerationError[]
}

export function loadHistory(root: string): HistoryContent {
  const source = openSource(root, 'history')
  const { errors, fail } = source
  if (!source.exists) return { entries: [], regions: [], tours: [], errors }
  const list = <T>(name: string, schema: z.ZodType<T>): T[] => source.list(`${name}.yaml`, schema)

  const regions = list('regions', regionSchema as z.ZodType<Region>)
  const tours = list('tours', tourSchema as z.ZodType<Tour>)
  const known = new Set(['regions', 'tours', 'details', 'sources', 'stages', ...Object.keys(TYPE_OF_FILE)])
  for (const f of source.files()) if (!known.has(f.slice(0, -5))) fail(f, `不認得的檔名；可用：${[...known].join('、')}`)

  const all: Entry[] = Object.keys(TYPE_OF_FILE).flatMap((name) => list(name, entrySchema as unknown as z.ZodType<z.infer<typeof entrySchema>>).map((e) => ({ ...e, type: (e.t as KnowledgeType) ?? TYPE_OF_FILE[name] })))
  const byId = new Map(all.map((e) => [e.id, e]))
  const sources = new Map(list('sources', sourceSchema).map((x) => [x.id, x]))
  const cited = new Set<string>()
  for (const { id, src = [], ...detail } of list('details', detailSchema)) {
    const target = byId.get(id)
    const taken = target && Object.keys(detail).filter((k) => target[k as keyof typeof detail])
    if (!target || taken!.length) fail(`details.yaml#${id}`, target ? `欄位已經寫在原本的條目：${taken!.join('、')}` : '找不到這個條目')
    else Object.assign(target, detail)
    for (const key of src) {
      cited.add(key)
      const found = sources.get(key)
      if (!found) fail(`details.yaml#${id}`, `sources.yaml 沒有這份文獻：${key}`)
      else target?.refs.push(citation(found))
    }
  }
  for (const key of sources.keys()) if (!cited.has(key)) fail(`sources.yaml#${key}`, '沒有任何條目引用這份文獻')
  const stages = source.check(stagesSchema, source.read('stages.yaml') ?? {}, 'stages.yaml') ?? {}
  for (const [id, rows] of Object.entries(stages)) {
    const where = `stages.yaml#${id}`
    if (byId.get(id)?.type !== 'historical-place') fail(where, '找不到這個地點')
    let last = -Infinity
    for (const [from, to] of rows) {
      const a = parseHistoryDate(from)?.year, b = to === null ? Infinity : parseHistoryDate(to)?.year
      if (a === undefined || b === undefined) fail(where, `年代格式不正確：${from}–${to}`)
      else if (a < last || b < a) fail(where, `沿革必須依時間排序且不重疊：${from}–${to}`)
      last = b ?? last
    }
  }
  if (errors.some((e) => e.where.startsWith('history/stages.yaml'))) for (const id of Object.keys(stages)) delete stages[id]
  const verified = (source.read('verified.json') ?? {}) as Record<string, Verified>
  const indexFile = join(root, 'public/history/boundaries/index.json')
  const boundaryNames = new Set<string>(existsSync(indexFile) ? (JSON.parse(readFileSync(indexFile, 'utf8')) as { names: { n: string }[] }).names.map((n) => n.n) : [])
  const regionIds = new Set(regions.map((r) => r.id))

  for (const r of regions) for (const x of [...r.neighbors, ...(r.parent ? [r.parent] : [])]) if (!regionIds.has(x)) fail(`regions.yaml#${r.id}`, `地區不存在：${x}`)
  for (const t of tours) {
    for (const x of t.highlight) if (!boundaryNames.has(x)) fail(`tours.yaml#${t.id}`, `疆界資料沒有這個名稱：${x}`)
    for (const c of t.captions) if (c.entity && !byId.has(c.entity)) fail(`tours.yaml#${t.id}`, `找不到歷史資料：${c.entity}`)
  }

  const entries = all.map((e) => {
    const need = (ok: boolean, message: string) => ok || fail(`#${e.id}`, message)
    for (const x of e.in) need(regionIds.has(x) || x.startsWith('country-'), `地區不存在：${x}`)
    for (const x of e.geo) need(boundaryNames.has(x), `疆界資料沒有這個名稱：${x}`)
    for (const x of [...e.pol, ...e.civ, ...e.who]) need(byId.has(x), `找不到歷史資料：${x}`)
    for (const [a, b] of [['u', 'U'], ['b', 'B'], ['h', 'H'], ['r', 'R'], ['v', 'V'], ['dis', 'DIS'], ['pl', 'PL']] as const) need(!e[a] === !e[b], `${a} 與 ${b} 必須同時提供中文與英文`)
    need(e.type !== 'historical-route' || !!e.path, '歷史路線需要 path')
    return build(e, verified[e.id], byId, regions, stages[e.id])
  })
  return { entries, regions, tours, errors }
}

function build(e: Entry, v: Verified | undefined, byId: Map<string, Entry>, regions: Region[], stages?: Stages): GeneratedEntry {
  const relationships: KnowledgeBook['relationships'] = []
  const relEn: Record<string, { note?: string; perspective?: string }> = {}
  const seen = new Set<string>()
  const relate = (type: string, x: z.infer<typeof relation>) => {
    const r = typeof x === 'string' ? { to: x } : x
    if (seen.has(`${type}>${r.to}`)) return
    seen.add(`${type}>${r.to}`)
    relationships.push({ type: type as RelationType, targetId: r.to, ...(r.n ? { note: r.n } : {}), ...(r.p ? { perspective: r.p } : {}), ...(r.src ? { source: r.src } : {}) })
    if (r.N || r.P) relEn[r.to] = { ...relEn[r.to], ...(r.N ? { note: r.N } : {}), ...(r.P ? { perspective: r.P } : {}) }
  }
  for (const [type, targets] of Object.entries(e.rel)) targets.forEach((x) => relate(type, x))
  // 已有更明確關聯（創立者、統治者等）的人物不再重複列為「相關」
  for (const x of e.who) if (!relationships.some((r) => r.targetId === x)) relate('related', x)

  const chapters: { id: string; level: number; title: Pair; text: Pair }[] = []
  const add = (id: string, level: number, zhTitle: string, enTitle: string, zh: string, en: string) => zh.trim() && chapters.push({ id, level, title: [zhTitle, enTitle], text: [zh.trim(), en.trim()] })
  const [glance, background, course, analysis, explore] = FAMILIES.history.levels.map((l) => (zh: string, en: string) => add(l.id, l.level, l.zh, l.en, zh, en))
  glance(e.s, e.S)
  background(e.b ?? '', e.B ?? '')
  course(e.h ?? '', e.H ?? '')
  if (stages) add('stages', 3, '各時期沿革', 'Through the Ages',
    stages.map((x) => `- **${yearZh(x[0])}${x[1] === null ? '至今' : `至${yearZh(x[1])}`}**：${x[2]}`).join('\n'),
    stages.map((x) => `- **${yearEn(x[0])} – ${x[1] === null ? 'present' : yearEn(x[1])}**: ${x[3]}`).join('\n'))
  const parts = (['r', 'v', 'dis', 'u'] as const).filter((k) => e[k])
  const HEAD = { r: ['影響', 'Impact'], v: ['不同觀點', 'Different views'], dis: ['爭議', 'Disputes'], u: ['年代說明', 'About the dates'] } as const
  const UP = { r: 'R', v: 'V', dis: 'DIS', u: 'U' } as const
  const end = (s: string, dot: string) => (/[。.!！?？]$/.test(s) ? s : s + dot)
  analysis(parts.map((k) => `### ${HEAD[k][0]}\n\n${end(e[k]!, '。')}`).join('\n\n'), parts.map((k) => `### ${HEAD[k][1]}\n\n${end(e[UP[k]]!, '.')}`).join('\n\n'))
  const links = [...new Set([...relationships.map((r) => r.targetId!), ...e.pol, ...e.civ])].filter((x) => byId.has(x))
  explore(links.map((x) => `- [[${x}|${byId.get(x)!.zh}]]`).join('\n'), links.map((x) => `- [[${x}|${byId.get(x)!.en}]]`).join('\n'))

  const [start, finish] = e.d
  const metadata: Record<string, unknown> = {
    startDate: start, ...(finish !== undefined ? { endDate: finish } : {}),
    datePrecision: e.p ?? (/-\d+-\d+$/.test(String(start)) ? 'day' : /-\d+$/.test(String(start)) ? 'month' : 'year'),
    regionIds: e.in, importance: e.i, confidence: e.c,
    ...(e.u ? { dateUncertainty: e.u } : {}), ...(e.pol.length ? { polityIds: e.pol } : {}), ...(e.civ.length ? { civilizationIds: e.civ } : {}),
    ...(e.at ? { coordinates: e.at } : {}), ...(e.pl ? { placeName: e.pl } : {}), ...(e.geo.length ? { geometryRefs: e.geo } : {}), ...(e.k ? { kind: e.k } : {}),
    ...(stages ? { stages: stageMeta(stages, 2) } : {}), ...(e.dis ? { disputed: e.dis } : {}), ...(e.path ? { path: e.path } : {}), ...(e.br.length ? { branches: e.br } : {}), ...(e.rk ? { routeKind: e.rk } : {}), ...(e.o ? { originalName: e.o } : {}), ...(e.aka.length ? { aliases: e.aka } : {}),
  }
  const metadataEn = { ...(stages ? { stages: stageMeta(stages, 3) } : {}), ...(e.U ? { dateUncertainty: e.U } : {}), ...(e.PL ? { placeName: e.PL } : {}), ...(e.DIS ? { disputed: e.DIS } : {}), ...(e.aka.length ? { aliases: e.AKA } : {}) }

  const references: KnowledgeBook['references'] = [...(e.refs as KnowledgeBook['references'])]
  // verified 只代表「條目確實存在，且年代與 Wikidata 或維基百科條目內文相符」，不代表逐句查核
  const ok = !!(v?.dates || v?.text)
  if (v) references.push({ title: `${e.en} (${v.q})`, source: 'Wikidata (CC0)', url: wikidataUrl(v.q), verified: ok })
  const page = v?.enwiki ?? e.wiki
  if (page) references.push({ title: page, source: 'Wikipedia (CC BY-SA 4.0)', url: wikipediaUrl('en', page), verified: ok })
  if (v?.zhwiki) references.push({ title: `維基百科：${v.zhwiki}`, source: 'Wikipedia (CC BY-SA 4.0)', url: wikipediaUrl('zh', v.zhwiki), verified: ok })

  const coreEn = firstSentence(e.S, /(?<=[.!?]) /)
  const mine = regions.filter((r) => e.in.includes(r.id))
  return toEntry({
    id: e.id, type: e.type, title: [e.zh, e.en], summary: [e.s, e.S], core: [`${firstSentence(e.s, /[。]/)}。`, /[.!?]$/.test(coreEn) ? coreEn : e.S],
    tags: [TAGS[e.type] ?? ['歷史', 'history'], ...mine.slice(0, 5).map((r): Pair => [r.name, r.englishName])],
    collection: HISTORY_COLLECTION, shelves: [historyShelf(e.type)!, ...e.in.filter((x) => REGION_SHELVES.includes(x)).map((x) => `${HISTORY_COLLECTION}/${x}`)],
    chapters, metadata, metadataEn, relationships, relationshipsEn: relEn, references, date: REVIEWED,
  })
}
