import { tr, plural } from '@/core/i18n'
import { HardDrive, X } from 'lucide-react'
import { useMemo, useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router'
import { evaluateReminder, markExported, readMark, snooze, writeMark, type BackupMark, type LocalItem, type Reminder } from '@/data/backup-reminder'
import type { Note } from '@/data/repository'
import { useStore } from '@/data/store'

/** 上次備份的紀錄依資料庫分開存放；導覽列、工作室與備份頁共用同一份狀態 */
const marks = new Map<string, BackupMark>()
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))
const markOf = (scope: string) => {
  if (!marks.has(scope)) marks.set(scope, readMark(scope))
  return marks.get(scope)!
}
const setMark = (scope: string, mark: BackupMark) => {
  marks.set(scope, mark)
  writeMark(scope, mark)
  listeners.forEach((l) => l())
}

const noteItems = (notes: Note[]): LocalItem[] => notes.map((n) => ({ key: `note:${n.id}`, stamp: n.updatedAt, at: n.updatedAt }))

export function useBackupReminder(): Reminder & { backedUp(): Promise<void>; later(): void } {
  const { localItems, userData, account, scope, sync, knowledge, user } = useStore()
  const mark = useSyncExternalStore(subscribe, () => markOf(scope))
  const state = useSyncExternalStore(sync?.subscribe ?? subscribe, () => sync?.getState())
  // 登入時筆記已經存在伺服器
  const signedIn = !!account.user
  const all = useMemo(() => [...localItems, ...(signedIn ? [] : noteItems(userData.notes))], [localItems, userData, signedIn])
  // 重新讀取：剛還原完備份時，畫面上的資料還沒更新
  const backedUp = async () => setMark(scope, markExported([...(await knowledge.listLocalItems()), ...(signedIn ? [] : noteItems((await user.getAll()).notes))], Date.now()))
  const reminder = useMemo(() => {
    if (!state) return evaluateReminder(all, mark, Date.now())
    // 已經存進帳號的不必提醒，只看還沒上傳的
    const pending = new Set(state.pending)
    return evaluateReminder(all.filter((i) => pending.has(i.key)), { ...mark, items: Object.fromEntries(Object.entries(mark.items).filter(([k]) => pending.has(k))) }, Date.now())
  }, [all, mark, state])
  return { ...reminder, backedUp, later: () => setMark(scope, snooze(mark, Date.now())) }
}

export function BackupBanner() {
  const r = useBackupReminder()
  const { pathname } = useLocation()
  // 備份頁本身已經寫出上次備份的時間與修改數
  if (!r.due || pathname === '/studio/data') return null
  return (
    <aside aria-label={tr('備份提醒', 'Backup reminder')} className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-brass-soft px-4 py-3 text-sm text-brass-ink">
      <HardDrive size={18} aria-hidden className="shrink-0" />
      <p className="min-w-52 flex-1">
        {tr(`有 ${r.changes} 筆修改還沒有備份`, `${plural(r.changes, 'change')} not backed up yet`)}
        {r.exportedAt ? r.days === 0 ? tr('，上次備份是在一天內。', '. Your last backup was less than a day ago.') : tr(`，上次備份是 ${r.days} 天前。`, `. Your last backup was ${plural(r.days, 'day')} ago.`) : tr('，這些內容只存在這個瀏覽器。', '. This content exists only in this browser.')}
      </p>
      <Link to="/studio/data" className="btn">{tr('前往備份', 'Back up')}</Link>
      <button type="button" className="btn btn-ghost btn-icon" onClick={r.later} aria-label={tr('7 天後再提醒', 'Remind me in 7 days')} title={tr('7 天後再提醒', 'Remind me in 7 days')}><X size={16} /></button>
    </aside>
  )
}

/** 導覽列上的小圓點 */
export function BackupDot() {
  return useBackupReminder().due ? <span role="img" aria-label={tr('有修改還沒有備份', 'Changes not backed up')} className="size-2 rounded-full bg-brass" /> : null
}
