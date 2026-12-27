/**
 * 未備份提醒。比較「上次完整備份時」與「現在」的項目清單，因此修改、新增、還原與永久刪除都算得到。
 * 只在有未備份的修改時提醒；沒有修改的人不會看到。
 */
import type { LocalItem } from './repository'
export type { LocalItem }

export interface BackupMark {
  /** 上次完整備份的時間；從未備份時沒有 */
  exportedAt?: string
  items: Record<string, string>
  /** 第一次看到未備份修改的時間，用在沒有修改時間的項目 */
  since?: string
  snoozedUntil?: string
}
export interface Reminder { changes: number; days: number; exportedAt?: string; due: boolean }

const DAY = 86_400_000
export const REMIND_AFTER_DAYS = 7
export const REMIND_AFTER_CHANGES = 5
export const EMPTY_MARK: BackupMark = { items: {} }

/** 同一本書的內容與刪除紀錄算同一筆 */
const subject = (key: string) => key.replace(/^(trash|override):/, 'book:')

export function evaluateReminder(items: LocalItem[], mark: BackupMark, now: number): Reminder {
  const changed = new Set<string>()
  const current = new Set<string>()
  let first = Infinity
  for (const i of items) {
    current.add(i.key)
    if (mark.items[i.key] === i.stamp) continue
    changed.add(subject(i.key))
    first = Math.min(first, Date.parse(i.at ?? mark.since ?? '') || Infinity)
  }
  for (const k of Object.keys(mark.items)) if (!current.has(k)) changed.add(subject(k))
  // 備份過就從上次備份起算；從未備份過則從最早的修改起算
  const from = mark.exportedAt ? Date.parse(mark.exportedAt) : Math.min(first, Date.parse(mark.since ?? '') || Infinity)
  const days = Number.isFinite(from) ? Math.max(0, Math.floor((now - from) / DAY)) : 0
  const snoozed = !!mark.snoozedUntil && now < Date.parse(mark.snoozedUntil)
  return { changes: changed.size, days, exportedAt: mark.exportedAt, due: !snoozed && changed.size > 0 && (days > REMIND_AFTER_DAYS || changed.size > REMIND_AFTER_CHANGES) }
}

export const markExported = (items: LocalItem[], now: number): BackupMark => ({ exportedAt: new Date(now).toISOString(), items: Object.fromEntries(items.map((i) => [i.key, i.stamp])) })
export const snooze = (mark: BackupMark, now: number): BackupMark => ({ ...mark, snoozedUntil: new Date(now + REMIND_AFTER_DAYS * DAY).toISOString() })

const storageKey = (scope: string) => `kc-backup-mark:${scope}`
export function readMark(scope: string): BackupMark {
  try {
    const m = JSON.parse(localStorage.getItem(storageKey(scope)) ?? 'null') as BackupMark | null
    return m && typeof m.items === 'object' && m.items ? m : EMPTY_MARK
  } catch {
    return EMPTY_MARK
  }
}
export function writeMark(scope: string, mark: BackupMark) {
  try {
    localStorage.setItem(storageKey(scope), JSON.stringify(mark))
  } catch { /* 存不下時只是會再提醒一次 */ }
}
