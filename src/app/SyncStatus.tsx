import { locale, tr, plural } from '@/core/i18n'
import { CloudAlert, CloudCheck, CloudOff, RefreshCw } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router'
import type { SyncIssue, SyncState } from '@/data/library-sync'
import type { GuestSummary } from '@/data/index'
import { useStore } from '@/data/store'
import { toast, toastError } from './ui'

const none = () => () => {}
export function useSync(): SyncState | undefined {
  const { sync } = useStore()
  return useSyncExternalStore(sync?.subscribe ?? none, () => sync?.getState())
}

const REASON: Record<SyncIssue['reason'], string> = {
  'too-large': tr('超過單本 7 MB 上限，請縮小或移除圖片', 'larger than the 7 MB limit per book. Shrink or remove its images'),
  full: tr('帳號的書庫空間已滿', 'the account library is full'),
  invalid: tr('內容格式不正確', 'invalid content'),
  unreadable: tr('由較新版本的網站寫入，請重新整理頁面', 'written by a newer version of the site. Reload the page'),
}

/** 書庫同步狀態；訪客與靜態網站不顯示 */
export function SyncStatus() {
  const { sync } = useStore()
  const s = useSync()
  if (!sync || !s) return null
  const waiting = s.pending.length
  const [Icon, text] = s.phase === 'syncing' ? [RefreshCw, tr('正在同步書籍…', 'Syncing books…')] as const
    : s.phase === 'signed-out' ? [CloudAlert, tr('登入已失效，書籍暫時只存在這個瀏覽器。請重新登入。', 'Your session has expired. Books stay in this browser until you sign in again.')] as const
    : s.phase !== 'idle' ? [CloudOff, tr(`連不上伺服器，${waiting} 筆修改會在連線後自動上傳。`, `Cannot reach the server. ${plural(waiting, 'change')} will upload when you are back online.`)] as const
    : waiting ? [CloudAlert, tr(`${waiting} 筆修改還沒有上傳。`, `${plural(waiting, 'change')} not uploaded yet.`)] as const
    : [CloudCheck, tr(`書籍已同步到帳號${s.syncedAt ? `（${new Date(s.syncedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}）` : ''}`, `Books synced to your account${s.syncedAt ? ` (${new Date(s.syncedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })})` : ''}`)] as const
  return (
    <section aria-label={tr('書籍同步', 'Book sync')} className="text-sm text-ink-2" data-testid="sync-status" data-phase={s.phase} data-pending={waiting}>
      <p className="flex flex-wrap items-center gap-2"><Icon size={16} aria-hidden />{text}{s.phase !== 'syncing' && s.phase !== 'signed-out' && <button type="button" className="underline underline-offset-4" onClick={() => void sync.run()}>{tr('立即同步', 'Sync now')}</button>}</p>
      {s.issues.length > 0 && <ul role="alert" className="mt-1 list-disc pl-6 text-coral-ink">{s.issues.map((i) => <li key={i.key}>{tr(`「${i.title}」沒有同步：${REASON[i.reason]}`, `“${i.title}” was not synced: ${REASON[i.reason]}`)}</li>)}</ul>}
      {s.conflicts.length > 0 && <ul className="mt-1 list-disc pl-6 text-brass-ink">{s.conflicts.map((c) => <li key={c.id}>{tr(`《${c.title}》在兩台裝置上都改過，較舊的版本已另存成`, `“${c.title}” was edited on two devices. The older version was saved as a `)}<Link className="underline" to={`/studio/edit/${c.id}`}>{tr('衝突副本', 'conflict copy')}</Link></li>)}</ul>}
    </section>
  )
}

/** 衝突不常發生但不能沒看到，因此在任何頁面都提示一次 */
export function SyncNotices() {
  const { scope, guestData } = useStore()
  const s = useSync()
  const navigate = useNavigate()
  const [seen, setSeen] = useState(0)
  const count = s?.conflicts.length ?? 0
  useEffect(() => {
    if (count > seen) {
      setSeen(count)
      const c = s!.conflicts.at(-1)!
      toast(tr(`《${c.title}》在兩台裝置上都改過，較舊的版本已存成衝突副本`, `“${c.title}” was edited on two devices. The older version was kept as a conflict copy`), { action: { label: tr('查看', 'View'), run: () => { void navigate(`/studio/edit/${c.id}`) } } })
    }
  }, [count, seen, s, navigate])
  return guestData ? <GuestBooks key={scope} /> : null
}

const dismissedKey = (scope: string) => `kc-guest-offer:${scope}`
/** 訪客資料庫裡的書不會自動搬進帳號，由使用者決定 */
function GuestBooks() {
  const { scope, guestData, account } = useStore()
  const [guest, setGuest] = useState<GuestSummary>()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!localStorage.getItem(dismissedKey(scope))) void guestData!.summary().then(setGuest, () => {})
  }, [scope, guestData])
  const close = () => { localStorage.setItem(dismissedKey(scope), '1'); setGuest(undefined) }
  if (!guest?.books) return null
  const adopt = async () => {
    setBusy(true)
    try {
      await guestData!.adopt()
      close()
      toast(tr('已併入帳號', 'Added to the account'))
    } catch (e) { toastError(e) } finally { setBusy(false) }
  }
  return (
    <aside aria-label={tr('訪客書籍', 'Guest books')} className="no-print flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-moss-soft px-4 py-3 text-sm text-moss-ink sm:px-6">
      <p className="min-w-52 flex-1">{tr(`這個瀏覽器有 ${guest.books} 本登入前建立或修改的書，還不在帳號「${account.user!.username}」裡。`, `This browser has ${plural(guest.books, 'book')} written or edited before you signed in. They are not in the account “${account.user!.username}” yet.`)}</p>
      <button type="button" className="btn" disabled={busy} onClick={() => void adopt()}>{tr('併入帳號', 'Add to the account')}</button>
      <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>{tr('不用', 'No thanks')}</button>
    </aside>
  )
}
