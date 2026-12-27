/**
 * 還原備份的差異計算。預覽與實際寫入都用這一份結果，畫面上的數字就是會發生的事。
 * merge：同一筆以較新的為準，本機獨有的保留；replace：結果等於備份，本機獨有的移除。
 */
import { canonical } from '@/core/canonical'
import { mergeNewer, mergeUserData, USER_DATA_RULES } from '@/core/merge-user-data'
import type { Collection } from '@/core/schema'
import type { Backup } from './repository'

export type RestoreMode = 'merge' | 'replace'
export type RestoreAction = 'add' | 'overwrite' | 'keep' | 'same' | 'remove'
export type RestoreGroup = 'books' | 'collections' | 'notes' | 'reading' | 'drafts' | 'trash'
export interface RestoreChange { group: RestoreGroup; key: string; title: string; action: RestoreAction }
export interface RestorePlan { next: Backup; changes: RestoreChange[] }

/** 館藏沒有修改時間：保留本機的名稱與設定，補上缺少的書架，書才不會失去位置 */
export function mergeCollection(mine: Collection, theirs: Collection): Collection {
  const own = new Set(mine.shelves.map((s) => s.id))
  const extra = theirs.shelves.filter((s) => !own.has(s.id))
  return extra.length ? { ...mine, shelves: [...mine.shelves, ...extra] } : mine
}

export function planRestore(current: Backup, incoming: Backup, mode: RestoreMode): RestorePlan {
  const changes: RestoreChange[] = []
  /** 比較「目前、備份、結果」三份清單，得到每一筆會發生什麼事 */
  const compare = <T>(group: RestoreGroup, cur: T[], inc: T[], next: T[], key: (x: T) => string, title: (x: T) => string) => {
    const [a, b, n] = [cur, inc, next].map((list) => new Map(list.map((x) => [key(x), x])))
    for (const k of new Set([...a.keys(), ...b.keys()])) {
      const mine = a.get(k), theirs = b.get(k), result = n.get(k)
      if (mine === undefined && result === undefined) continue
      const same = (x?: T, y?: T) => canonical(x) === canonical(y)
      const action: RestoreAction | undefined = result === undefined ? 'remove' : mine === undefined ? 'add' : theirs === undefined ? undefined : same(mine, theirs) ? 'same' : same(mine, result) ? 'keep' : 'overwrite'
      if (action) changes.push({ group, key: k, title: title((result ?? mine)!), action })
    }
  }
  const pick = <T>(cur: T[], inc: T[], key: (x: T) => string, stamp: (x: T) => string) => (mode === 'replace' ? inc : mergeNewer(cur, inc, { key, stamp }))
  const byId = (x: { id: string }) => x.id

  const customBooks = pick(current.customBooks, incoming.customBooks, byId, (b) => b.updatedAt)
  const overrides = pick(current.overrides, incoming.overrides, byId, (o) => o.book.updatedAt)
  const drafts = pick(current.drafts, incoming.drafts, byId, (d) => d.updatedAt)
  const mine = new Map(current.collections.map((c) => [c.id, c]))
  const collections = mode === 'replace' ? incoming.collections : [
    ...current.collections.map((c) => { const t = incoming.collections.find((x) => x.id === c.id); return t ? mergeCollection(c, t) : c }),
    ...incoming.collections.filter((c) => !mine.has(c.id)),
  ]
  // 合併時，本機仍在使用的自建書與修改過的書不會因為備份裡的刪除紀錄而消失
  const active = new Set([...current.customBooks, ...current.overrides].map(byId))
  const deleted = mode === 'replace' ? incoming.deleted : [...current.deleted, ...incoming.deleted.filter((d) => !active.has(d.id) && !current.deleted.some((x) => x.id === d.id))]
  const userData = mode === 'replace' ? incoming.userData : mergeUserData(current.userData, incoming.userData)

  const names = new Map([...current.customBooks, ...current.overrides.map((o) => o.book), ...incoming.customBooks, ...incoming.overrides.map((o) => o.book)].map((b) => [b.id, b.title]))
  const nameOf = (id: string) => names.get(id) ?? id
  compare('books', current.customBooks, incoming.customBooks, customBooks, byId, (b) => b.title)
  compare('books', current.overrides, incoming.overrides, overrides, byId, (o) => o.book.title)
  compare('collections', current.collections, incoming.collections, collections, byId, (c) => c.name)
  compare('notes', current.userData.notes, incoming.userData.notes, userData.notes, byId, (n) => n.content.trim().split('\n')[0].slice(0, 60))
  for (const k of ['favorites', 'progress', 'bookmarks'] as const) {
    const key = USER_DATA_RULES[k].key as (x: { bookId: string }) => string
    compare<{ bookId: string }>('reading', current.userData[k], incoming.userData[k], userData[k], (x) => `${k}:${key(x)}`, (x) => nameOf(x.bookId))
  }
  compare('reading', current.userData.quiz, incoming.userData.quiz, userData.quiz, (q) => `quiz:${q.key}`, (q) => q.key)
  compare('drafts', current.drafts, incoming.drafts, drafts, byId, (d) => d.book.title)
  compare('trash', current.deleted, incoming.deleted, deleted, byId, (d) => nameOf(d.id))
  return { next: { ...incoming, customBooks, overrides, collections, deleted, drafts, userData }, changes }
}

export const countActions = (changes: RestoreChange[]): Record<RestoreAction, number> =>
  changes.reduce((n, c) => ({ ...n, [c.action]: n[c.action] + 1 }), { add: 0, overwrite: 0, keep: 0, same: 0, remove: 0 })
