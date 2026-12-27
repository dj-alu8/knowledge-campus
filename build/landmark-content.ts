/**
 * 世界景觀產生器：content/landmarks/*.yaml 的一筆資料就是一本書，中英文寫在同一筆。
 * 照片與授權由 scripts/landmarks/photos.mjs 寫入 photos.json。
 * 座標、世界遺產編號與維基百科條目由 scripts/landmarks/verify.mjs 寫入 verified.json，不手動填寫。
 */
import { z } from 'zod'
import { openSource, toEntry, wikidataUrl, wikipediaUrl, type GeneratedEntry, type GenerationError, type Pair } from './generator.ts'
import { FAMILIES, type Level } from '../src/core/families.ts'
import { isNatural, KIND_INFO, LANDMARK_COLLECTION, LANDMARK_CONTINENTS, LANDMARK_KINDS, type LandmarkKind } from '../src/core/landmark.ts'
import { RELATION_TYPES, type KnowledgeBook, type RelationType } from '../src/core/schema.ts'

/** 內建景觀資料整理的日期；內容更新時一併修改 */
const REVIEWED = '2026-12-28'
const text = z.string().min(1)

/** 小寫鍵為中文，對應的大寫鍵為英文 */
const entrySchema = z.strictObject({
  id: z.string(), zh: text, en: text,
  /** 英文維基百科條目名稱 */
  wiki: text,
  k: z.enum(LANDMARK_KINDS), cont: z.enum(LANDMARK_CONTINENTS), cc: z.array(z.string()).min(1),
  /** 國家的顯示名稱 */
  c: text, C: text,
  /** 同時放上其他類型的書架 */
  also: z.array(z.enum(LANDMARK_KINDS)).default([]),
  i: z.number().int().min(1).max(3).default(2),
  /** 形成或建造時間 */
  d: text, D: text,
  s: text, S: text, o: text, O: text, l: text, L: text, n: z.string().optional(), N: z.string().optional(),
  /** 核心規格：[中文名稱, 英文名稱, 中文數值, 英文數值]；超級工程與科學設施必填 */
  sp: z.array(z.tuple([text, text, text, text])).min(1).max(8).optional(),
  /** 世界遺產名錄登記在另一個維基百科條目（例如所屬的國家公園）時，填該條目名稱或 QID；none 表示不在名錄內 */
  un: z.string().optional(),
  /** 只有 Wikidata 沒有座標時才填 */
  at: z.tuple([z.number(), z.number()]).optional(),
  rel: z.partialRecord(z.enum(RELATION_TYPES), z.array(z.string())).default({}),
})
type Entry = z.infer<typeof entrySchema>

/** verify.mjs 的輸出；text 代表英文內文與規格的數字都能在條目中找到 */
interface Verified { q: string; enwiki: string; zhwiki?: string; at?: [number, number]; unesco?: number; site?: string; text?: boolean }

/** photos.mjs 的輸出 */
interface Photo { file: string; title: string; width: number; height: number; author: string; licence: string; licenceUrl?: string; source: string; checked: string; zh?: string; en?: string }

export interface LandmarkContent {
  entries: GeneratedEntry[]
  errors: GenerationError[]
}

export function loadLandmarks(root: string): LandmarkContent {
  const source = openSource(root, 'landmarks')
  const { errors, fail } = source
  if (!source.exists) return { entries: [], errors }
  const all = source.files().flatMap((file) => source.list(file, entrySchema as unknown as z.ZodType<Entry>))
  const verified = (source.read('verified.json') ?? {}) as Record<string, Verified>
  const photos = (source.read('photos.json') ?? {}) as Record<string, Photo>
  const byId = new Map(all.map((e) => [e.id, e]))
  const entries = all.map((e) => {
    if (e.c.split('、').length !== e.C.split(', ').length) fail(`#${e.id}`, 'c 與 C 的國家數量必須相同')
    if (!e.n !== !e.N) fail(`#${e.id}`, 'n 與 N 必須同時提供中文與英文')
    if (SPEC_KINDS.has(e.k) && !e.sp) fail(`#${e.id}`, '超級工程與科學設施必須提供核心規格 sp')
    if (!verified[e.id]?.at && !e.at) fail(`#${e.id}`, '沒有座標；請先執行 node scripts/landmarks/verify.mjs')
    return build(e, verified[e.id], photos[e.id], byId)
  })
  for (const id of Object.keys(photos)) if (!byId.has(id)) fail(`photos.json#${id}`, '沒有這個景點')
  return { entries, errors }
}

/** 以規格為主要看點的類型 */
const SPEC_KINDS: ReadonlySet<LandmarkKind> = new Set(['mega-engineering', 'science-facility'])
/** 英文標籤；KIND_INFO 只有目前語言的名稱，而且用的是書架的複數名稱 */
const KIND_TAG: Record<LandmarkKind, string> = { landform: 'landform', volcano: 'volcano', water: 'water', coast: 'coast', karst: 'karst', ecosystem: 'ecosystem', ancient: 'ancient site', palace: 'palace', sacred: 'religious building', modern: 'modern landmark', engineering: 'cultural landscape', 'mega-engineering': 'mega-engineering', 'science-facility': 'science facility' }
const firstZh = (s: string) => `${s.split('。')[0]}。`
const firstEn = (s: string) => s.split(/(?<=[a-z0-9)”’]{2}[.!?]) (?=[A-Z])/)[0]

function build(e: Entry, v: Verified | undefined, p: Photo | undefined, byId: Map<string, Entry>): GeneratedEntry {
  const natural = isNatural(e.k)
  const relationships = Object.entries(e.rel).flatMap(([type, ids]) => ids!.map((targetId) => ({ type: type as RelationType, targetId })))
  const [overview, origin, highlights, notes, explore] = FAMILIES.landmark.levels
  const chapter = (l: Level, zh: string, en: string, title: Pair = [l.zh, l.en]) => ({ id: l.id, level: l.level, title, text: [zh, en] as Pair })
  const chapters = [
    chapter(overview, e.s, e.S),
    chapter(origin, e.o, e.O, natural ? ['怎麼形成的', 'How It Formed'] : ['歷史', 'History']),
    chapter(highlights, e.l, e.L),
  ]
  if (e.n && e.N) chapters.push(chapter(notes, e.n, e.N))
  if (relationships.length) {
    // 不在景觀資料裡的對象（例如歷史條目）由閱讀器顯示書名
    const link = (lang: 'zh' | 'en') => relationships.map((r) => { const t = byId.get(r.targetId); return t ? `- [[${r.targetId}|${t[lang]}]]` : `- [[${r.targetId}]]` }).join('\n')
    chapters.push(chapter(explore, link('zh'), link('en')))
  }

  const ok = !!v?.text
  const references: KnowledgeBook['references'] = []
  if (v) {
    references.push({ title: v.enwiki, source: 'Wikipedia (CC BY-SA 4.0)', url: wikipediaUrl('en', v.enwiki), verified: ok })
    if (v.zhwiki) references.push({ title: `維基百科：${v.zhwiki}`, source: 'Wikipedia (CC BY-SA 4.0)', url: wikipediaUrl('zh', v.zhwiki), verified: false })
    references.push({ title: `${e.en} (${v.q})`, source: 'Wikidata (CC0)', url: wikidataUrl(v.q), verified: !!v.at })
    if (v.unesco) references.push({ title: `${v.site ?? 'UNESCO World Heritage List'} (No. ${v.unesco})`, source: 'UNESCO World Heritage Centre', url: `https://whc.unesco.org/en/list/${v.unesco}`, verified: !!v.site })
  }

  const countriesEn = e.C.split(', ')
  return toEntry({
    id: e.id, type: 'landmark', title: [e.zh, e.en], summary: [e.s, e.S], core: [firstZh(e.s), firstEn(e.S)],
    tags: [natural ? ['自然景觀', 'nature'] : ['人文景觀', 'culture'], [KIND_INFO[e.k].name, KIND_TAG[e.k]], ...e.c.split('、').map((zh, i): Pair => [zh, countriesEn[i]]), ...(v?.unesco ? [['世界遺產', 'World Heritage'] as Pair] : [])], collection: LANDMARK_COLLECTION, shelves: [e.k, ...e.also, e.cont].map((x) => `${LANDMARK_COLLECTION}/${x}`), chapters,
    metadata: {
      kind: e.k, continent: e.cont, coordinates: v?.at ?? e.at, countryCodes: e.cc, country: e.c, formed: e.d, importance: e.i,
      // 其他類型的「值得看什麼」就在書裡；有規格的類型在地圖面板上直接列出
      ...(e.sp ? { specs: e.sp.map(([label, , value]) => ({ label, value })), highlight: firstZh(e.l) } : {}),
      ...(v?.unesco ? { unescoId: v.unesco } : {}),
      ...(p ? { photo: { src: `landmarks/photos/${p.file}`, width: p.width, height: p.height, author: p.author, licence: p.licence, ...(p.licenceUrl ? { licenceUrl: p.licenceUrl } : {}), source: p.source } } : {}),
      ...(p?.zh ? { photoCaption: p.zh } : {}),
    },
    metadataEn: { country: e.C, formed: e.D, ...(e.sp ? { specs: e.sp.map(([, label, , value]) => ({ label, value })), highlight: firstEn(e.L) } : {}), ...(p?.en ? { photoCaption: p.en } : {}) },
    relationships, references, date: REVIEWED,
  })
}
