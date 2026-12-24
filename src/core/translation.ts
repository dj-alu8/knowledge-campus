/**
 * 內建內容的英文版。book.en.md 只寫「隨語言改變」的欄位，
 * ID、分類、關聯對象、參考資料與日期一律沿用 book.md，因此一本書仍然只有一份資料。
 */
import { z } from 'zod'
import { chapterSchema, collectionSchema, formatIssues, isLandmark, isTraffic, type Collection, type KnowledgeBook } from './schema.ts'
import { LANDMARK_VERBATIM } from './landmark.ts'
import { VERBATIM_KEYS } from './traffic.ts'

const HAN = /[\u3400-\u9fff]/
const text = z.string().max(4000).optional()

export const bookTranslationSchema = z.strictObject({
  id: z.string(),
  /** 省略時使用 englishTitle */
  title: z.string().min(1).max(200).optional(),
  summary: z.string().min(1).max(2000),
  coreIdea: z.string().min(1).max(1000),
  tags: z.array(z.string().min(1).max(60)).max(50).default([]),
  /** 覆蓋同名欄位；複雜度等與語言無關的欄位不必重寫 */
  metadata: z.record(z.string(), z.unknown()).default({}),
  /** key 為 targetId，或尚未收錄時的中文 label */
  relationships: z.record(z.string(), z.strictObject({ label: z.string().min(1).max(120).optional(), note: text, perspective: z.string().max(300).optional() })).default({}),
  /** 與 book.md 的 evidence 依序對應；可信程度沿用原書 */
  evidence: z.array(z.strictObject({ claim: z.string().min(1).max(600), note: z.string().max(1000).optional() })).optional(),
  chapters: z.array(chapterSchema).min(1),
})
export type BookTranslation = z.infer<typeof bookTranslationSchema>

export const collectionTranslationSchema = z.strictObject({
  description: z.string().max(1000).optional(),
  domain: z.string().max(60).optional(),
  /** key 為書架 ID，值為英文說明；名稱使用 englishName */
  shelves: z.record(z.string(), z.string().max(500)).default({}),
})
export type CollectionTranslation = z.infer<typeof collectionTranslationSchema>

const fences = (s: string) => [...s.matchAll(/^ {0,3}```([\w-]+)/gm)].map((m) => m[1]).join(',')

/** 檢查英文版與原書的結構是否一致；回傳錯誤訊息 */
export function checkTranslation(book: KnowledgeBook, raw: unknown): { translation?: BookTranslation; errors: string[]; warnings: string[] } {
  const r = bookTranslationSchema.safeParse(raw)
  if (!r.success) return { errors: formatIssues(r.error), warnings: [] }
  const t = r.data
  const errors: string[] = []
  const warnings: string[] = []
  if (t.id !== book.id) errors.push(`id 必須是 ${book.id}`)
  const shape = (cs: { id: string; level?: number }[]) => cs.map((c) => `${c.id}:${c.level ?? '-'}`).join(' ')
  if (shape(t.chapters) !== shape(book.chapters)) errors.push(`章節 ID、層次與順序必須與 book.md 相同：${shape(book.chapters)}`)
  for (const c of t.chapters) {
    const base = book.chapters.find((x) => x.id === c.id)
    if (base && fences(base.content) !== fences(c.content)) warnings.push(`#${c.id} 的程式碼與圖表區塊與中文版不同（${fences(base.content)} → ${fences(c.content)}）`)
    if (HAN.test(c.title + c.content)) warnings.push(`#${c.id} 仍有中文：${(c.title + c.content).match(/.{0,12}[\u3400-\u9fff]+/)?.[0]}`)
  }
  if ((t.evidence?.length ?? 0) !== (book.evidence?.length ?? 0)) errors.push(`evidence 的筆數必須與 book.md 相同：${book.evidence?.length ?? 0}`)
  const keys = new Set(book.relationships.map((x) => x.targetId ?? x.label))
  for (const k of Object.keys(t.relationships)) if (!keys.has(k)) errors.push(`relationships 的「${k}」不在 book.md 中`)
  // 交通資料的官方編號、原文名稱與法規名稱，以及照片的作者與授權，在兩種語言下都保留原文
  const verbatim = isTraffic(book.type) ? VERBATIM_KEYS : isLandmark(book.type) ? LANDMARK_VERBATIM : []
  const { chapters: _, relationships: rel, ...front } = t
  const rest = { ...front, metadata: Object.fromEntries(Object.entries(t.metadata).filter(([k]) => !verbatim.includes(k))) }
  if (HAN.test(JSON.stringify([rest, Object.values(rel)]))) warnings.push('Front Matter 仍有中文')
  for (const x of book.relationships) {
    const mine = rel[x.targetId ?? x.label!]
    if ((x.label && !x.targetId && HAN.test(x.label) && !mine?.label) || (x.note && !mine?.note) || (x.perspective && !mine?.perspective)) warnings.push(`關聯「${x.targetId ?? x.label}」尚未翻譯`)
  }
  for (const k of Object.keys(book.metadata)) if (!verbatim.includes(k) && HAN.test(JSON.stringify(book.metadata[k])) && !(k in t.metadata)) warnings.push(`metadata.${k} 尚未翻譯`)
  return { translation: t, errors, warnings }
}

export function localizeBook(book: KnowledgeBook, t: BookTranslation | undefined): KnowledgeBook {
  const title = t?.title ?? (book.englishTitle || book.title)
  if (!t) return { ...book, title }
  return {
    ...book, title, summary: t.summary, coreIdea: t.coreIdea, tags: t.tags, chapters: t.chapters,
    metadata: { ...book.metadata, ...t.metadata },
    ...(book.evidence && t.evidence ? { evidence: book.evidence.map((e, i) => ({ level: e.level, ...t.evidence![i] })) } : {}),
    relationships: book.relationships.map((r) => ({ ...r, ...t.relationships[r.targetId ?? r.label!] })),
  }
}

export function localizeCollection(c: Collection, t: CollectionTranslation | undefined): Collection {
  return collectionSchema.parse({
    ...c, name: c.englishName || c.name, description: t?.description ?? '', domain: t?.domain ?? c.domain,
    shelves: c.shelves.map((s) => ({ ...s, name: s.englishName || s.name, description: t?.shelves[s.id] ?? '' })),
  })
}
