import { locale, tr, plural } from '@/core/i18n'
import { useEffect, useState } from 'react'
import { confirmDialog, toast, toastError } from '@/app/ui'
import { useBackupReminder } from '@/app/BackupReminder'
import { useSync } from '@/app/SyncStatus'
import type { Backup } from '@/data/repository'
import { countActions, planRestore, type RestoreAction, type RestoreGroup, type RestoreMode, type RestorePlan } from '@/data/restore-plan'
import { useStore } from '@/data/store'
import { downloadJson } from '@/data/transfer'

const GROUPS: Record<RestoreGroup, string> = {
  books: tr('書籍', 'Books'), collections: tr('館藏設定', 'Collection settings'), notes: tr('筆記', 'Notes'), reading: tr('收藏、進度、書籤與測驗', 'Favorites, progress, bookmarks and quizzes'), drafts: tr('草稿', 'Drafts'), trash: tr('回收桶', 'Trash'),
}
const ACTIONS: Record<RestoreAction, string> = { add: tr('新增', 'Add'), overwrite: tr('覆蓋', 'Overwrite'), remove: tr('刪除', 'Delete'), keep: tr('保留較新的本機版本', 'Keep newer local version'), same: tr('內容相同', 'Identical') }
const ORDER: RestoreAction[] = ['add', 'overwrite', 'remove', 'keep', 'same']
const MODES: Record<RestoreMode, { name: string; hint: string }> = {
  merge: { name: tr('合併', 'Merge'), hint: tr('同一筆以較新的為準，目前獨有的內容都保留。', 'The newer version of each item wins, and everything only you have is kept.') },
  replace: { name: tr('完整覆蓋', 'Overwrite'), hint: tr('結果和備份完全相同，備份裡沒有的內容會刪除。', 'The result matches the backup exactly. Anything not in the backup is deleted.') },
}

export function RestorePreview({ incoming, onDone }: { incoming: Backup; onDone(): void }) {
  const { backup, account, books, collections, drafts, userData } = useStore()
  const { backedUp } = useBackupReminder()
  const synced = useSync()?.syncedAt
  const [mode, setMode] = useState<RestoreMode>('merge')
  const [current, setCurrent] = useState<Backup>()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    void backup.exportBackup().then((b) => alive && setCurrent(b), toastError)
    return () => { alive = false }
    // 目前的資料有變動時（包含其他裝置同步過來）重新計算
  }, [backup, books, collections, drafts, userData, synced])
  if (!current) return null
  const plan: RestorePlan = planRestore(current, incoming, mode)
  const total = countActions(plan.changes)
  const nothing = !total.add && !total.overwrite && !total.remove

  const run = async () => {
    if (mode === 'replace') {
      const name = `knowledge-campus-before-restore-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '')}.json`
      downloadJson(name, await backup.exportBackup())
      if (!(await confirmDialog({
        title: tr(`覆蓋 ${total.overwrite} 筆、刪除 ${total.remove} 筆？`, `Overwrite ${total.overwrite} and delete ${total.remove}?`),
        body: tr(`已先下載目前的資料：${name}。請確認檔案存好後再繼續。`, `Your current data was downloaded first: ${name}. Make sure the file was saved before you continue.`) + (account.user ? tr(`\n\n這會改變帳號「${account.user.username}」的內容，其他裝置也會跟著改變。`, `\n\nThis changes the account “${account.user.username}”, so your other devices will change too.`) : ''),
        action: tr('完整覆蓋', 'Overwrite'), danger: true,
      }))) return
    }
    setBusy(true)
    try {
      await backup.restoreBackup(incoming, mode)
      // 結果和備份檔相同時，等於已經有一份備份
      if (mode === 'replace') await backedUp()
      toast(tr('備份已還原', 'Backup restored'))
      onDone()
    } finally { setBusy(false) }
  }

  return (
    <section className="panel mt-7 p-5" aria-label={tr('備份內容', 'Backup contents')}>
      <h2 className="text-xl">{tr('這是一份完整備份', 'This is a full backup')}</h2>
      <p className="mt-1 text-ink-2">{tr('建立於 ', 'Created ')}{new Date(incoming.exportedAt).toLocaleString(locale)}{tr('。確認以下差異後再還原。', '. Check the differences below before restoring.')}</p>
      <fieldset className="mt-4 grid gap-2 sm:grid-cols-2"><legend className="sr-only">{tr('還原方式', 'How to restore')}</legend>
        {(Object.keys(MODES) as RestoreMode[]).map((m) => (
          <label key={m} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${mode === m ? 'border-moss bg-moss-soft' : 'border-line'}`}>
            <input type="radio" name="restore-mode" className="mt-1" checked={mode === m} onChange={() => setMode(m)} />
            <span><span className="font-semibold">{MODES[m].name}</span><span className="block text-sm text-ink-2">{MODES[m].hint}</span></span>
          </label>
        ))}
      </fieldset>
      <p className="mt-4 font-medium" role="status" data-testid="restore-summary">{tr(`新增 ${total.add} 筆、覆蓋 ${total.overwrite} 筆、刪除 ${total.remove} 筆`, `${total.add} to add, ${total.overwrite} to overwrite, ${total.remove} to delete`)}<span className="font-normal text-ink-2">{tr(`；保留較新的本機版本 ${total.keep} 筆，內容相同 ${total.same} 筆`, `; ${total.keep} newer local kept, ${total.same} identical`)}</span></p>
      <div className="mt-3 divide-y divide-line border-y border-line">
        {(Object.keys(GROUPS) as RestoreGroup[]).map((g) => {
          const list = plan.changes.filter((c) => c.group === g)
          if (!list.length) return null
          const n = countActions(list)
          return (
            <details key={g} className="py-2"><summary className="cursor-pointer"><span className="font-medium">{GROUPS[g]}</span><span className="ml-3 text-sm text-ink-2">{ORDER.filter((a) => n[a]).map((a) => `${ACTIONS[a]} ${n[a]}`).join(tr('、', ', '))}</span></summary>
              {ORDER.filter((a) => n[a]).map((a) => {
                const titles = list.filter((c) => c.action === a).map((c) => c.title || tr('（空白）', '(empty)'))
                return <p key={a} className={`mt-2 pl-4 text-sm ${a === 'remove' ? 'text-coral-ink' : 'text-ink-2'}`}><span className="font-semibold">{ACTIONS[a]}</span>{tr('：', ': ')}{titles.slice(0, 50).join(tr('、', ', '))}{titles.length > 50 && tr(`，另有 ${titles.length - 50} 筆`, `, and ${plural(titles.length - 50, 'more', 'more')}`)}</p>
              })}
            </details>
          )
        })}
      </div>
      {nothing && <p className="mt-3 text-sm text-ink-2">{tr('目前的資料已經包含這份備份的內容，不需要還原。', 'Your data already contains everything in this backup. There is nothing to restore.')}</p>}
      <button type="button" className={`btn mt-4 ${mode === 'replace' ? 'btn-danger' : 'btn-primary'}`} disabled={busy || nothing} onClick={() => void run().catch(toastError)}>{mode === 'replace' ? tr('下載目前資料並完整覆蓋', 'Download current data and overwrite') : tr('合併到目前資料', 'Merge into current data')}</button>
    </section>
  )
}
