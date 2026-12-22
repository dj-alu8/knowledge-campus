/**
 * 歷史資料產生器：content/history/*.yaml 的一筆資料就是一本書。
 * 中英文寫在同一筆，因此產生中文版 KnowledgeBook 的同時也產生英文版 BookTranslation。
 * 地區（regions.yaml）與歷史播放（tours.yaml）是地圖專用的設定，不是書。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { HISTORY_COLLECTION, historyShelf, parseHistoryDate, regionSchema, tourSchema, type Region, type Tour } from '../src/core/history.ts'
import { formatIssues, type KnowledgeBook, type KnowledgeType, type RelationType } from '../src/core/schema.ts'

const TYPE_OF_FILE: Record<string, KnowledgeType> = {
  events: 'historical-event', people: 'historical-person', polities: 'historical-polity', periods: 'historical-period', places: 'historical-place', routes: 'historical-route',
}
/** 內建歷史資料整理的日期；內容更新時一併修改 */
const REVIEWED = '2026-12-22'

const ids = z.array(z.string()).default([])
const date = z.union([z.string(), z.number()])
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
  o: z.string().optional(), aka: ids, AKA: ids, path: z.array(z.tuple([z.number(), z.number()])).optional(), rk: z.string().optional(),
  rel: z.record(z.string(), z.array(relation)).default({}),
  refs: z.array(z.record(z.string(), z.unknown())).default([]),
})
type Entry = z.infer<typeof entrySchema> & { type: KnowledgeType }

/** details.yaml：重要條目的歷史背景（b）、詳細歷程（h）與影響（r），以 id 併入上面的條目 */
const detailSchema = z.strictObject({ id: z.string(), b: z.string().optional(), B: z.string().optional(), h: z.string().optional(), H: z.string().optional(), r: z.string().optional(), R: z.string().optional() })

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
  entries: { book: KnowledgeBook; en: unknown }[]
  regions: Region[]
  tours: Tour[]
  errors: { where: string; message: string }[]
}

export function loadHistory(root: string): HistoryContent {
  const dir = join(root, 'content/history')
  const errors: HistoryContent['errors'] = []
  if (!existsSync(dir)) return { entries: [], regions: [], tours: [], errors }
  const read = (name: string): unknown[] => {
    const file = join(dir, `${name}.yaml`)
    if (!existsSync(file)) return []
    try {
      return (parse(readFileSync(file, 'utf8')) as unknown[] | null) ?? []
    } catch (e) {
      errors.push({ where: `history/${name}.yaml`, message: e instanceof Error ? e.message : String(e) })
      return []
    }
  }
  const list = <T>(name: string, schema: z.ZodType<T>): T[] =>
    read(name).flatMap((raw) => {
      const r = schema.safeParse(raw)
      if (r.success) return [r.data]
      formatIssues(r.error).forEach((m) => errors.push({ where: `history/${name}.yaml#${(raw as { id?: string }).id ?? '?'}`, message: m }))
      return []
    })

  const regions = list('regions', regionSchema as z.ZodType<Region>)
  const tours = list('tours', tourSchema as z.ZodType<Tour>)
  const known = new Set(['regions', 'tours', 'details', 'stages', ...Object.keys(TYPE_OF_FILE)])
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.yaml'))) if (!known.has(f.slice(0, -5))) errors.push({ where: `history/${f}`, message: `不認得的檔名；可用：${[...known].join('、')}` })

  const all: Entry[] = Object.keys(TYPE_OF_FILE).flatMap((name) => list(name, entrySchema as unknown as z.ZodType<z.infer<typeof entrySchema>>).map((e) => ({ ...e, type: (e.t as KnowledgeType) ?? TYPE_OF_FILE[name] })))
  const byId = new Map(all.map((e) => [e.id, e]))
  for (const { id, ...detail } of list('details', detailSchema)) {
    const target = byId.get(id)
    const taken = target && Object.keys(detail).filter((k) => target[k as keyof typeof detail])
    if (!target || taken!.length) errors.push({ where: `history/details.yaml#${id}`, message: target ? `欄位已經寫在原本的條目：${taken!.join('、')}` : '找不到這個條目' })
    else Object.assign(target, detail)
  }
  const stagesFile = join(dir, 'stages.yaml')
  const parsedStages = stagesSchema.safeParse(existsSync(stagesFile) ? (parse(readFileSync(stagesFile, 'utf8')) ?? {}) : {})
  const stages = parsedStages.success ? parsedStages.data : {}
  if (!parsedStages.success) formatIssues(parsedStages.error).forEach((message) => errors.push({ where: 'history/stages.yaml', message }))
  for (const [id, rows] of Object.entries(stages)) {
    const where = `history/stages.yaml#${id}`
    if (byId.get(id)?.type !== 'historical-place') errors.push({ where, message: '找不到這個地點' })
    let last = -Infinity
    for (const [from, to] of rows) {
      const a = parseHistoryDate(from)?.year, b = to === null ? Infinity : parseHistoryDate(to)?.year
      if (a === undefined || b === undefined) errors.push({ where, message: `年代格式不正確：${from}–${to}` })
      else if (a < last || b < a) errors.push({ where, message: `沿革必須依時間排序且不重疊：${from}–${to}` })
      last = b ?? last
    }
  }
  if (errors.some((e) => e.where.startsWith('history/stages.yaml'))) for (const id of Object.keys(stages)) delete stages[id]
  const verifiedFile = join(dir, 'verified.json')
  const verified: Record<string, Verified> = existsSync(verifiedFile) ? JSON.parse(readFileSync(verifiedFile, 'utf8')) : {}
  const indexFile = join(root, 'public/history/boundaries/index.json')
  const boundaryNames = new Set<string>(existsSync(indexFile) ? (JSON.parse(readFileSync(indexFile, 'utf8')) as { names: { n: string }[] }).names.map((n) => n.n) : [])
  const regionIds = new Set(regions.map((r) => r.id))

  for (const r of regions) for (const x of [...r.neighbors, ...(r.parent ? [r.parent] : [])]) if (!regionIds.has(x)) errors.push({ where: `history/regions.yaml#${r.id}`, message: `地區不存在：${x}` })
  for (const t of tours) {
    for (const x of t.highlight) if (!boundaryNames.has(x)) errors.push({ where: `history/tours.yaml#${t.id}`, message: `疆界資料沒有這個名稱：${x}` })
    for (const c of t.captions) if (c.entity && !byId.has(c.entity)) errors.push({ where: `history/tours.yaml#${t.id}`, message: `找不到歷史資料：${c.entity}` })
  }

  const entries = all.map((e) => {
    const where = `history#${e.id}`
    const need = (ok: boolean, message: string) => ok || errors.push({ where, message })
    for (const x of e.in) need(regionIds.has(x) || x.startsWith('country-'), `地區不存在：${x}`)
    for (const x of e.geo) need(boundaryNames.has(x), `疆界資料沒有這個名稱：${x}`)
    for (const x of [...e.pol, ...e.civ, ...e.who]) need(byId.has(x), `找不到歷史資料：${x}`)
    for (const [a, b] of [['u', 'U'], ['b', 'B'], ['h', 'H'], ['r', 'R'], ['v', 'V'], ['dis', 'DIS'], ['pl', 'PL']] as const) need(!e[a] === !e[b], `${a} 與 ${b} 必須同時提供中文與英文`)
    need(e.type !== 'historical-route' || !!e.path, '歷史路線需要 path')
    return build(e, verified[e.id], byId, regions, stages[e.id])
  })
  return { entries, regions, tours, errors }
}

function build(e: Entry, v: Verified | undefined, byId: Map<string, Entry>, regions: Region[], stages?: Stages): { book: KnowledgeBook; en: unknown } {
  const relationships: KnowledgeBook['relationships'] = []
  const relEn: Record<string, { note?: string }> = {}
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

  const chapters: { id: string; level: number; zh: [string, string]; en: [string, string] }[] = []
  const add = (id: string, level: number, zhTitle: string, enTitle: string, zh: string, en: string) => zh.trim() && chapters.push({ id, level, zh: [zhTitle, zh.trim()], en: [enTitle, en.trim()] })
  add('thirty-seconds', 1, '30 秒認識', '30-Second Overview', e.s, e.S)
  add('background', 2, '歷史背景', 'Background', e.b ?? '', e.B ?? '')
  add('course', 3, '詳細歷程', 'What Happened', e.h ?? '', e.H ?? '')
  if (stages) add('stages', 3, '各時期沿革', 'Through the Ages',
    stages.map((x) => `- **${yearZh(x[0])}${x[1] === null ? '至今' : `至${yearZh(x[1])}`}**：${x[2]}`).join('\n'),
    stages.map((x) => `- **${yearEn(x[0])} – ${x[1] === null ? 'present' : yearEn(x[1])}**: ${x[3]}`).join('\n'))
  const parts = (['r', 'v', 'dis', 'u'] as const).filter((k) => e[k])
  const HEAD = { r: ['影響', 'Impact'], v: ['不同觀點', 'Different views'], dis: ['爭議', 'Disputes'], u: ['年代說明', 'About the dates'] } as const
  const UP = { r: 'R', v: 'V', dis: 'DIS', u: 'U' } as const
  const end = (s: string, dot: string) => (/[。.!！?？]$/.test(s) ? s : s + dot)
  add('analysis', 4, '深入分析', 'Analysis', parts.map((k) => `### ${HEAD[k][0]}\n\n${end(e[k]!, '。')}`).join('\n\n'), parts.map((k) => `### ${HEAD[k][1]}\n\n${end(e[UP[k]]!, '.')}`).join('\n\n'))
  const links = [...new Set([...relationships.map((r) => r.targetId!), ...e.pol, ...e.civ])].filter((x) => byId.has(x))
  add('explore', 5, '延伸探索', 'Explore Further', links.map((x) => `- [[${x}|${byId.get(x)!.zh}]]`).join('\n'), links.map((x) => `- [[${x}|${byId.get(x)!.en}]]`).join('\n'))

  const [start, finish] = e.d
  const metadata: Record<string, unknown> = {
    startDate: start, ...(finish !== undefined ? { endDate: finish } : {}),
    datePrecision: e.p ?? (/-\d+-\d+$/.test(String(start)) ? 'day' : /-\d+$/.test(String(start)) ? 'month' : 'year'),
    regionIds: e.in, importance: e.i, confidence: e.c,
    ...(e.u ? { dateUncertainty: e.u } : {}), ...(e.pol.length ? { polityIds: e.pol } : {}), ...(e.civ.length ? { civilizationIds: e.civ } : {}),
    ...(e.at ? { coordinates: e.at } : {}), ...(e.pl ? { placeName: e.pl } : {}), ...(e.geo.length ? { geometryRefs: e.geo } : {}), ...(e.k ? { kind: e.k } : {}),
    ...(stages ? { stages: stageMeta(stages, 2) } : {}), ...(e.dis ? { disputed: e.dis } : {}), ...(e.path ? { path: e.path } : {}), ...(e.rk ? { routeKind: e.rk } : {}), ...(e.o ? { originalName: e.o } : {}), ...(e.aka.length ? { aliases: e.aka } : {}),
  }
  const metadataEn = { ...(stages ? { stages: stageMeta(stages, 3) } : {}), ...(e.U ? { dateUncertainty: e.U } : {}), ...(e.PL ? { placeName: e.PL } : {}), ...(e.DIS ? { disputed: e.DIS } : {}), ...(e.aka.length ? { aliases: e.AKA } : {}) }

  const references: KnowledgeBook['references'] = [...(e.refs as KnowledgeBook['references'])]
  // verified 只代表「條目確實存在，且年代與 Wikidata 或維基百科條目內文相符」，不代表逐句查核
  const ok = !!(v?.dates || v?.text)
  if (v) references.push({ title: `${e.en} (${v.q})`, source: 'Wikidata (CC0)', url: `https://www.wikidata.org/wiki/${v.q}`, verified: ok })
  const page = v?.enwiki ?? e.wiki
  if (page) references.push({ title: page, source: 'Wikipedia (CC BY-SA 4.0)', url: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.replaceAll(' ', '_'))}`, verified: ok })
  if (v?.zhwiki) references.push({ title: `維基百科：${v.zhwiki}`, source: 'Wikipedia (CC BY-SA 4.0)', url: `https://zh.wikipedia.org/wiki/${encodeURIComponent(v.zhwiki.replaceAll(' ', '_'))}`, verified: ok })

  const [tagZh, tagEn] = TAGS[e.type] ?? ['歷史', 'history']
  const mine = regions.filter((r) => e.in.includes(r.id))
  const book: KnowledgeBook = {
    id: e.id, slug: e.id, title: e.zh, englishTitle: e.en, type: e.type,
    collectionIds: [HISTORY_COLLECTION],
    categoryIds: [historyShelf(e.type)!, ...e.in.filter((x) => REGION_SHELVES.includes(x)).map((x) => `${HISTORY_COLLECTION}/${x}`)],
    tags: [tagZh, ...mine.slice(0, 5).map((r) => r.name)], difficulty: 'beginner', summary: e.s, coreIdea: `${firstSentence(e.s, /[。]/)}。`, cover: {},
    chapters: chapters.map((c) => ({ id: c.id, level: c.level, title: c.zh[0], content: c.zh[1] })),
    metadata, relationships, references, lastReviewed: REVIEWED, status: 'published', createdAt: REVIEWED, updatedAt: REVIEWED, schemaVersion: 1,
  }
  const en = {
    id: e.id, title: e.en, summary: e.S, coreIdea: /[.!?]$/.test(firstSentence(e.S, /(?<=[.!?]) /)) ? firstSentence(e.S, /(?<=[.!?]) /) : `${e.S}`,
    tags: [tagEn, ...mine.slice(0, 5).map((r) => r.englishName)], metadata: metadataEn, relationships: relEn,
    chapters: chapters.map((c) => ({ id: c.id, level: c.level, title: c.en[0], content: c.en[1] })),
  }
  return { book, en }
}
