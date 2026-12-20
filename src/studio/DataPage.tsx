import { Download, HardDrive } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast, toastError } from '@/app/ui'
import { useStore } from '@/data/store'
import { StudioLayout } from './StudioLayout'

const today = () => new Date().toISOString().slice(0, 10)

export default function DataPage() {
  const { backup, knowledge, books, userData } = useStore()
  const [space, setSpace] = useState<{ used: number; persisted: boolean }>()
  useEffect(() => {
    void Promise.all([navigator.storage?.estimate?.(), navigator.storage?.persisted?.()]).then(([e, p]) => setSpace({ used: e?.usage ?? 0, persisted: !!p }), () => {})
  }, [books, userData])
  const own = books.filter((b) => b.origin !== 'builtin')
  const run = (f: () => Promise<void>) => () => void f().catch(toastError)
  const saveBackup = run(async () => {
    const { downloadJson } = await import('@/data/transfer')
    downloadJson(`knowledge-campus-backup-${today()}.json`, await backup.exportBackup())
    toast('備份檔已下載')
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
  return (
    <StudioLayout title="備份與匯出">
      <section className="flex gap-4 rounded-2xl bg-brass-soft p-5">
        <HardDrive className="mt-1 shrink-0 text-brass-ink" aria-hidden />
        <div><h2 className="text-lg">你的資料只存在這個瀏覽器</h2>
          <p className="mt-1 text-[0.95rem]">自建書籍、修改、筆記、收藏與進度都儲存在這台裝置的瀏覽器裡，不會自動上傳或同步到其他裝置。清除網站資料或使用無痕視窗時，內容可能會消失，請定期下載備份。</p>
          {space && <p className="mt-2 text-sm text-ink-2">目前約使用 {(space.used / 1048576).toFixed(1)} MB。{space.persisted ? '瀏覽器已允許持久保存。' : <button type="button" className="underline underline-offset-4" onClick={run(async () => { const ok = await navigator.storage.persist(); setSpace({ ...space, persisted: ok }); toast(ok ? '瀏覽器會盡量保留這些資料' : '瀏覽器暫時不允許持久保存，請以備份為主') })}>請瀏覽器避免自動清除</button>}</p>}</div>
      </section>
      <section className="mt-8"><h2 className="text-xl">完整備份</h2><p className="mt-1 text-ink-2">包含自建與修改過的書、館藏、草稿、回收桶、筆記、收藏、書籤與閱讀進度。</p>
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={saveBackup}><Download size={16} />下載備份</button><Link to="/studio/import" className="btn">從備份還原</Link></div></section>
      <section className="mt-8"><h2 className="text-xl">匯出書籍</h2><p className="mt-1 text-ink-2">只包含知識內容，適合分享或加入專案的 content 目錄。單本匯出在<Link className="underline" to="/studio">書籍列表</Link>。</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={markdown(all)}>全部書籍，Markdown（{all.length}）</button><button type="button" className="btn" onClick={bundle(all)}>全部書籍，JSON（{all.length}）</button>
          <button type="button" className="btn" disabled={!own.length} onClick={markdown(own.map((b) => b.id))}>自建與修改過的，Markdown（{own.length}）</button><button type="button" className="btn" disabled={!own.length} onClick={bundle(own.map((b) => b.id))}>自建與修改過的，JSON（{own.length}）</button>
        </div></section>
    </StudioLayout>
  )
}
