/**
 * 內建資料產生器共用的部分：讀取 content/<folder>/、回報錯誤，以及把一筆中英對照的資料組成書籍與英文版。
 * 各領域的 YAML 寫法與欄位對應留在自己的產生器（history-content、traffic-content、landmark-content）。
 * 內容有錯時一律記錄並略過，不丟出例外，才能一次看到所有問題。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { z } from 'zod'
import { formatIssues, type KnowledgeBook, type KnowledgeType } from '../src/core/schema.ts'

export type Pair = [zh: string, en: string]
/** 英文版只有會隨語言改變的部分；由 checkTranslation 驗證 */
export interface EnglishText {
  id: string; title: string; summary: string; coreIdea: string; tags: string[]
  metadata: Record<string, unknown>
  relationships: Record<string, { note?: string; perspective?: string }>
  chapters: { id: string; level: number; title: string; content: string }[]
}
export interface GeneratedEntry { book: KnowledgeBook; en: EnglishText }
export interface GenerationError { where: string; message: string }

/** 錯誤訊息用的識別；資料可能根本不是物件 */
export const labelOf = (raw: unknown, ...keys: string[]): string => keys.map((k) => String((raw as Record<string, unknown> | null | undefined)?.[k] ?? '?')).join('-')

export interface Source {
  exists: boolean
  errors: GenerationError[]
  /** at 是 content/<folder>/ 內的檔名；以 # 開頭則指某一筆資料 */
  fail(at: string, message: string): void
  files(sub?: string): string[]
  /** 檔案不存在或無法解析時回傳 undefined；後者會記錄錯誤 */
  read(name: string): unknown
  check<T>(schema: z.ZodType<T>, raw: unknown, at: string): T | undefined
  /** 整個檔案是一份清單；不合格式的項目略過 */
  list<T>(name: string, schema: z.ZodType<T>): T[]
}
export function openSource(root: string, folder: string): Source {
  const dir = join(root, 'content', folder)
  const errors: GenerationError[] = []
  const fail = (at: string, message: string) => void errors.push({ where: at.startsWith('#') ? folder + at : `${folder}/${at}`, message })
  const read = (name: string): unknown => {
    const file = join(dir, name)
    if (!existsSync(file)) return undefined
    try {
      const text = readFileSync(file, 'utf8')
      return (name.endsWith('.json') ? JSON.parse(text) : parse(text)) ?? undefined
    } catch (e) {
      return fail(name, e instanceof Error ? e.message : String(e))
    }
  }
  const check = <T,>(schema: z.ZodType<T>, raw: unknown, at: string): T | undefined => {
    const r = schema.safeParse(raw)
    if (r.success) return r.data
    formatIssues(r.error).slice(0, 5).forEach((m) => fail(at, m))
    return undefined
  }
  return {
    exists: existsSync(dir), errors, fail, read, check,
    files: (sub = '') => (existsSync(join(dir, sub)) ? readdirSync(join(dir, sub)).filter((f) => f.endsWith('.yaml')).sort() : []),
    list(name, schema) {
      const raw = read(name) ?? []
      if (!Array.isArray(raw)) { fail(name, '檔案內容必須是清單'); return [] }
      return raw.flatMap((x) => check(schema, x, `${name}#${labelOf(x, 'id')}`) ?? [])
    },
  }
}

interface Draft {
  id: string
  type: KnowledgeType
  title: Pair
  summary: Pair
  core: Pair
  tags: Pair[]
  collection: string
  shelves: string[]
  chapters: { id: string; level: number; title: Pair; text: Pair }[]
  metadata: Record<string, unknown>
  /** 只放會隨語言改變的欄位 */
  metadataEn: Record<string, unknown>
  relationships?: KnowledgeBook['relationships']
  relationshipsEn?: EnglishText['relationships']
  references: KnowledgeBook['references']
  difficulty?: KnowledgeBook['difficulty']
  /** 這批資料整理的日期 */
  date: string
  /** 沒有查核過的資料不標審閱日期 */
  reviewed?: boolean
}
const defined = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))
export function toEntry(d: Draft): GeneratedEntry {
  const half = (k: 0 | 1) => ({ summary: d.summary[k], coreIdea: d.core[k], tags: d.tags.map((t) => t[k]), chapters: d.chapters.map((c) => ({ id: c.id, level: c.level, title: c.title[k], content: c.text[k] })) })
  return {
    book: {
      id: d.id, slug: d.id, title: d.title[0], englishTitle: d.title[1], type: d.type, collectionIds: [d.collection], categoryIds: d.shelves, difficulty: d.difficulty ?? 'beginner', cover: {},
      ...half(0), metadata: defined(d.metadata), relationships: d.relationships ?? [], references: d.references, ...(d.reviewed === false ? {} : { lastReviewed: d.date }),
      status: 'published', createdAt: d.date, updatedAt: d.date, schemaVersion: 1,
    },
    en: { id: d.id, title: d.title[1], ...half(1), metadata: defined(d.metadataEn), relationships: d.relationshipsEn ?? {} },
  }
}

export const wikipediaUrl = (lang: 'zh' | 'en', page: string): string => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(page.replaceAll(' ', '_'))}`
export const wikidataUrl = (q: string): string => `https://www.wikidata.org/wiki/${q}`
