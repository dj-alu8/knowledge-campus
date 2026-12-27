import { locale, plural, tr } from '@/core/i18n'
import { Download, HardDrive } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast, toastError } from '@/app/ui'
import { useBackupReminder } from '@/app/BackupReminder'
import { OfflineSection } from '@/app/OfflineStatus'
import { isTraffic } from '@/core/schema'
import { useStore } from '@/data/store'
import { RepoExport } from './RepoExport'
import { StudioLayout } from './StudioLayout'

const today = () => new Date().toISOString().slice(0, 10)

export default function DataPage() {
  const { backup, knowledge, books, userData, account } = useStore()
  const reminder = useBackupReminder()
  const [space, setSpace] = useState<{ used: number; persisted: boolean }>()
  useEffect(() => {
    void Promise.all([navigator.storage?.estimate?.(), navigator.storage?.persisted?.()]).then(([e, p]) => setSpace({ used: e?.usage ?? 0, persisted: !!p }), () => {})
  }, [books, userData])
  const own = books.filter((b) => b.origin !== 'builtin')
  const run = (f: () => Promise<void>) => () => void f().catch(toastError)
  const saveBackup = run(async () => {
    const { downloadJson } = await import('@/data/transfer')
    downloadJson(`knowledge-campus-backup-${today()}.json`, await backup.exportBackup())
    await reminder.backedUp()
    toast(tr('備份檔已下載', 'Backup downloaded'))
  })
  const bundle = (ids: string[]) => run(async () => {
    const { downloadJson } = await import('@/data/transfer')
    downloadJson(`knowledge-campus-books-${today()}.json`, await knowledge.export(ids))
  })
  const markdown = (ids: string[]) => run(async () => {
    const { downloadMarkdownZip } = await import('@/data/transfer')
    downloadMarkdownZip((await knowledge.export(ids)).books)
  })
  const all = books.map((b) => b.id)
  const traffic = books.filter((b) => isTraffic(b.type)).map((b) => b.id)
  return (
    <StudioLayout title={tr('備份與匯出', 'Backup and export')}>
      <section className="flex gap-4 rounded-2xl bg-brass-soft p-5">
        <HardDrive className="mt-1 shrink-0 text-brass-ink" aria-hidden />
        <div><h2 className="text-lg">{account.user ? tr('你的資料存在帳號裡', 'Your data is kept in your account') : tr('你的資料只存在這個瀏覽器', 'Your data lives only in this browser')}</h2>
          <p className="mt-1 text-[0.95rem]">{account.user ? tr(`筆記、收藏、書籤、閱讀進度，以及自建與修改的書，都屬於帳號「${account.user.username}」並存在伺服器上，這個瀏覽器也保留一份書籍以便離線編輯。尚未發布的草稿只存在這台裝置。仍建議偶爾下載備份，以防誤刪。`, `Notes, favorites, bookmarks, reading progress and the books you write or edit belong to the account “${account.user.username}” and are kept on the server. This browser keeps a copy of the books so you can edit offline. Unpublished drafts exist only on this device. Download a backup now and then in case something is deleted by mistake.`) : tr('自建書籍、修改、筆記、收藏與進度都儲存在這台裝置的瀏覽器裡，不會自動上傳或同步到其他裝置。清除網站資料或使用無痕視窗時，內容可能會消失，請定期下載備份。', 'Books you wrote, your edits, notes, favorites and progress are stored in the browser on this device. Nothing is uploaded or synced to other devices. Clearing site data or using a private window can erase it, so download a backup regularly.')}</p>
          {space && <p className="mt-2 text-sm text-ink-2">{tr('目前約使用 ', 'Currently using about ')}{(space.used / 1048576).toFixed(1)}{tr(' MB。', ' MB. ')}{space.persisted ? tr('瀏覽器已允許持久保存。', 'The browser has granted persistent storage.') : <button type="button" className="underline underline-offset-4" onClick={run(async () => { const ok = await navigator.storage.persist(); setSpace({ ...space, persisted: ok }); toast(ok ? tr('瀏覽器會盡量保留這些資料', 'The browser will try to keep this data') : tr('瀏覽器暫時不允許持久保存，請以備份為主', 'The browser does not allow persistent storage for now. Rely on backups instead')) })}>{tr('請瀏覽器避免自動清除', 'Ask the browser not to clear it automatically')}</button>}</p>}</div>
      </section>
      <section className="mt-8"><h2 className="text-xl">{tr('完整備份', 'Full backup')}</h2><p className="mt-1 text-ink-2">{tr('包含自建與修改過的書、館藏、草稿、回收桶、筆記、收藏、書籤與閱讀進度。', 'Includes books you wrote or edited, collections, drafts, the trash, notes, favorites, bookmarks and reading progress.')}</p>
        <p className="mt-1 text-sm text-ink-3">{reminder.exportedAt ? tr(`上次在這個瀏覽器備份：${new Date(reminder.exportedAt).toLocaleString(locale)}`, `Last backup from this browser: ${new Date(reminder.exportedAt).toLocaleString(locale)}`) : tr('還沒有在這個瀏覽器備份過', 'No backup made from this browser yet')}{reminder.changes > 0 && tr(`，之後有 ${reminder.changes} 筆修改`, `, ${plural(reminder.changes, 'change')} since`)}</p>
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={saveBackup}><Download size={16} />{tr('下載備份', 'Download backup')}</button><Link to="/studio/import" className="btn">{tr('從備份還原', 'Restore from a backup')}</Link></div></section>
      <OfflineSection />
      <RepoExport />
      <section className="mt-8"><h2 className="text-xl">{tr('匯出書籍', 'Export books')}</h2><p className="mt-1 text-ink-2">{tr('只包含知識內容，適合分享。單本匯出在', 'Contains knowledge content only, good for sharing. To export a single book, use the ')}<Link className="underline" to="/studio">{tr('書籍列表', 'book list')}</Link>{tr('。', '.')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={markdown(all)}>{tr('全部書籍，Markdown（', 'All books, Markdown (')}{all.length}{tr('）', ')')}</button><button type="button" className="btn" onClick={bundle(all)}>{tr('全部書籍，JSON（', 'All books, JSON (')}{all.length}{tr('）', ')')}</button>
          <button type="button" className="btn" disabled={!own.length} onClick={bundle(own.map((b) => b.id))}>{tr('自建與修改過的，JSON（', 'Yours and edited, JSON (')}{own.length}{tr('）', ')')}</button>
        </div></section>
      <section className="mt-8"><h2 className="text-xl">{tr('交通資料', 'Traffic data')}</h2><p className="mt-1 text-ink-2">{tr('國家檔案、標誌、號誌、標線、規則、法規版本與測驗題放在同一個 JSON 檔。修改後從「匯入」載入，地圖、圖鑑與測驗會自動更新。', 'Country profiles, signs, signals, markings, rules, regulation versions and quiz questions in one JSON file. Edit it and load it from Import; the map, encyclopedia and quiz update by themselves.')}</p>
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn" onClick={bundle(traffic)}>{tr(`匯出全部交通資料，JSON（${traffic.length}）`, `Export all traffic data, JSON (${traffic.length})`)}</button><Link to="/studio/import" className="btn">{tr('匯入 JSON', 'Import JSON')}</Link></div></section>
    </StudioLayout>
  )
}
