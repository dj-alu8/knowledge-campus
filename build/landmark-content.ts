/**
 * 世界景觀產生器：content/landmarks/*.yaml 的一筆資料就是一本書，中英文寫在同一筆。
 * 照片與授權由 scripts/landmarks/photos.mjs 寫入 photos.json。
 * 座標、世界遺產編號與維基百科條目由 scripts/landmarks/verify.mjs 寫入 verified.json，不手動填寫。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { KIND_INFO, LANDMARK_COLLECTION, LANDMARK_CONTINENTS, LANDMARK_KINDS } from '../src/core/landmark.ts'
import { formatIssues, RELATION_TYPES, type KnowledgeBook, type RelationType } from '../src/core/schema.ts'

/** 內建景觀資料整理的日期；內容更新時一併修改 */
const REVIEWED = '2026-12-24'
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
  /** 世界遺產名錄登記在另一個維基百科條目（例如所屬的國家公園）時，填該條目名稱或 QID；none 表示不在名錄內 */
  un: z.string().optional(),
  /** 只有 Wikidata 沒有座標時才填 */
  at: z.tuple([z.number(), z.number()]).optional(),
  rel: z.partialRecord(z.enum(RELATION_TYPES), z.array(z.string())).default({}),
})
type Entry = z.infer<typeof entrySchema>

/** verify.mjs 的輸出；text 代表英文內文的數字都能在條目中找到 */
interface Verified { q: string; enwiki: string; zhwiki?: string; at?: [number, number]; unesco?: number; site?: string; text?: boolean }

/** photos.mjs 的輸出 */
interface Photo { file: string; title: string; width: number; height: number; author: string; licence: string; licenceUrl?: string; source: string; checked: string; zh?: string; en?: string }

export interface LandmarkContent {
  entries: { book: KnowledgeBook; en: unknown }[]
  errors: { where: string; message: string }[]
}

export function loadLandmarks(root: string): LandmarkContent {
  const dir = join(root, 'content/landmarks')
  const errors: LandmarkContent['errors'] = []
  if (!existsSync(dir)) return { entries: [], errors }
  const all: Entry[] = []
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort()) {
    try {
      for (const raw of (parse(readFileSync(join(dir, file), 'utf8')) as unknown[] | null) ?? []) {
        const r = entrySchema.safeParse(raw)
        if (r.success) all.push(r.data)
        else formatIssues(r.error).forEach((message) => errors.push({ where: `landmarks/${file}#${(raw as { id?: string } | null)?.id ?? '?'}`, message }))
      }
    } catch (e) {
      errors.push({ where: `landmarks/${file}`, message: e instanceof Error ? e.message : String(e) })
    }
  }
  const verifiedFile = join(dir, 'verified.json')
  const verified: Record<string, Verified> = existsSync(verifiedFile) ? JSON.parse(readFileSync(verifiedFile, 'utf8')) : {}
  const photosFile = join(dir, 'photos.json')
  const photos: Record<string, Photo> = existsSync(photosFile) ? JSON.parse(readFileSync(photosFile, 'utf8')) : {}
  const byId = new Map(all.map((e) => [e.id, e]))
  const entries = all.map((e) => {
    if (!e.n !== !e.N) errors.push({ where: `landmarks#${e.id}`, message: 'n 與 N 必須同時提供中文與英文' })
    if (!verified[e.id]?.at && !e.at) errors.push({ where: `landmarks#${e.id}`, message: '沒有座標；請先執行 node scripts/landmarks/verify.mjs' })
    return build(e, verified[e.id], photos[e.id], byId)
  })
  for (const id of Object.keys(photos)) if (!byId.has(id)) errors.push({ where: `landmarks/photos.json#${id}`, message: '沒有這個景點' })
  return { entries, errors }
}

const wikiUrl = (lang: string, page: string) => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(page.replaceAll(' ', '_'))}`

function build(e: Entry, v: Verified | undefined, p: Photo | undefined, byId: Map<string, Entry>): { book: KnowledgeBook; en: unknown } {
  const natural = ['landform', 'volcano', 'water', 'coast', 'karst', 'ecosystem'].includes(e.k)
  const relationships = Object.entries(e.rel).flatMap(([type, ids]) => ids!.map((targetId) => ({ type: type as RelationType, targetId })))
  const chapters: { id: string; level: number; zh: [string, string]; en: [string, string] }[] = [
    { id: 'overview', level: 1, zh: ['30 秒認識', e.s], en: ['30-Second Overview', e.S] },
    { id: 'origin', level: 2, zh: [natural ? '怎麼形成的' : '歷史', e.o], en: [natural ? 'How It Formed' : 'History', e.O] },
    { id: 'highlights', level: 3, zh: ['值得看什麼', e.l], en: ['What to Look For', e.L] },
  ]
  if (e.n && e.N) chapters.push({ id: 'notes', level: 4, zh: ['補充與爭議', e.n], en: ['Notes and Debates', e.N] })
  if (relationships.length) {
    // 不在景觀資料裡的對象（例如歷史條目）由閱讀器顯示書名
    const link = (lang: 'zh' | 'en') => relationships.map((r) => { const t = byId.get(r.targetId); return t ? `- [[${r.targetId}|${t[lang]}]]` : `- [[${r.targetId}]]` }).join('\n')
    chapters.push({ id: 'explore', level: 5, zh: ['延伸探索', link('zh')], en: ['Explore Further', link('en')] })
  }

  const ok = !!v?.text
  const references: KnowledgeBook['references'] = []
  if (v) {
    references.push({ title: v.enwiki, source: 'Wikipedia (CC BY-SA 4.0)', url: wikiUrl('en', v.enwiki), verified: ok })
    if (v.zhwiki) references.push({ title: `維基百科：${v.zhwiki}`, source: 'Wikipedia (CC BY-SA 4.0)', url: wikiUrl('zh', v.zhwiki), verified: false })
    references.push({ title: `${e.en} (${v.q})`, source: 'Wikidata (CC0)', url: `https://www.wikidata.org/wiki/${v.q}`, verified: !!v.at })
    if (v.unesco) references.push({ title: `${v.site ?? 'UNESCO World Heritage List'} (No. ${v.unesco})`, source: 'UNESCO World Heritage Centre', url: `https://whc.unesco.org/en/list/${v.unesco}`, verified: !!v.site })
  }

  const shelves = [e.k, ...e.also, e.cont].map((x) => `${LANDMARK_COLLECTION}/${x}`)
  const KIND_EN: Record<string, string> = { landform: 'landform', volcano: 'volcano', water: 'water', coast: 'coast', karst: 'karst', ecosystem: 'ecosystem', ancient: 'ancient site', palace: 'palace', sacred: 'religious building', modern: 'modern landmark', engineering: 'cultural landscape' }
  const heritage = v?.unesco ? (['世界遺產', 'World Heritage'] as const) : undefined
  const book: KnowledgeBook = {
    id: e.id, slug: e.id, title: e.zh, englishTitle: e.en, type: 'landmark',
    collectionIds: [LANDMARK_COLLECTION], categoryIds: shelves,
    tags: [natural ? '自然景觀' : '人文景觀', KIND_INFO[e.k].name, ...e.c.split('、'), ...(heritage ? [heritage[0]] : [])],
    difficulty: 'beginner', summary: e.s, coreIdea: `${e.s.split('。')[0]}。`, cover: {},
    chapters: chapters.map((c) => ({ id: c.id, level: c.level, title: c.zh[0], content: c.zh[1] })),
    metadata: {
      kind: e.k, continent: e.cont, coordinates: v?.at ?? e.at, countryCodes: e.cc, country: e.c, formed: e.d, importance: e.i,
      ...(v?.unesco ? { unescoId: v.unesco } : {}),
      ...(p ? { photo: { src: `landmarks/photos/${p.file}`, width: p.width, height: p.height, author: p.author, licence: p.licence, ...(p.licenceUrl ? { licenceUrl: p.licenceUrl } : {}), source: p.source } } : {}),
      ...(p?.zh ? { photoCaption: p.zh } : {}),
    },
    relationships, references, lastReviewed: REVIEWED, status: 'published', createdAt: REVIEWED, updatedAt: REVIEWED, schemaVersion: 1,
  }
  const en = {
    id: e.id, title: e.en, summary: e.S, coreIdea: e.S.split(/(?<=[a-z0-9)”’]{2}[.!?]) (?=[A-Z])/)[0],
    tags: [natural ? 'nature' : 'culture', KIND_EN[e.k], ...e.C.split(', '), ...(heritage ? [heritage[1]] : [])],
    metadata: { country: e.C, formed: e.D, ...(p?.en ? { photoCaption: p.en } : {}) }, relationships: {},
    chapters: chapters.map((c) => ({ id: c.id, level: c.level, title: c.en[0], content: c.en[1] })),
  }
  return { book, en }
}
