import { Copy, Download, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { confirmDialog, Empty, formatDate, toast, toastError } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import { StudioLayout } from './StudioLayout'

const SCOPES = { all: '全部', draft: '草稿', custom: '自己建立', override: '改過的內建書', builtin: '內建' }
type Scope = keyof typeof SCOPES

export default function StudioPage() {
  const { books, drafts, knowledge } = useStore()
  const navigate = useNavigate()
  const [scope, setScope] = useState<Scope>('all')
  const [q, setQ] = useState('')
  const editing = new Set(drafts.map((d) => d.id))
  const inScope = (b: BookSummary, s: Scope) => s === 'all' || (s === 'draft' ? b.status === 'draft' || editing.has(b.id) : b.origin === s)
  const shown = books.filter((b) => inScope(b, scope) && `${b.title} ${b.englishTitle} ${b.tags.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  const remove = async (b: BookSummary) => {
    await knowledge.delete(b.id)
    toast(`《${b.title}》已移到回收桶`, { action: { label: '復原', run: () => void knowledge.restore(b.id).catch(toastError) } })
  }
  const reset = async (b: BookSummary) => {
    if (!(await confirmDialog({ title: `還原《${b.title}》？`, body: '你對這本內建書籍的修改會被移除，恢復網站提供的原始內容。閱讀進度與筆記不受影響。', action: '還原內容', danger: true }))) return
    await knowledge.resetToBuiltin(b.id)
    toast('已恢復原始內容')
  }
  const exportOne = async (b: BookSummary) => {
    const full = await knowledge.getById(b.id)
    if (full) (await import('@/data/transfer')).downloadMarkdown(full)
  }
  const icon = 'btn btn-ghost btn-icon'
  return (
    <StudioLayout title="內容工作室" intro="在這裡寫書、整理與發布。內容儲存在你的瀏覽器裡，不需要帳號。" actions={<Link to="/studio/new" className="btn btn-primary"><Plus size={16} />新增書籍</Link>}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-52 flex-1 sm:max-w-xs"><span className="sr-only">搜尋書籍</span><Search size={16} className="absolute left-3 top-3 text-ink-3" aria-hidden /><input className="input pl-9" placeholder="搜尋書籍" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {(Object.keys(SCOPES) as Scope[]).map((s) => <button key={s} type="button" className="btn" aria-pressed={scope === s} onClick={() => setScope(s)}>{SCOPES[s]} <span className="tabular-nums text-ink-3">{books.filter((b) => inScope(b, s)).length}</span></button>)}
      </div>
      {shown.length === 0 ? <Empty title="沒有符合的書籍"><Link className="underline" to="/studio/new">建立一本新書</Link></Empty> : (
        <ul className="panel divide-y divide-line">
          {shown.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 72px' }}>
              <span className="w-10 shrink-0 overflow-hidden rounded-sm shadow-soft"><BookCover book={b} /></span>
              <div className="min-w-0 flex-1 basis-48">
                <Link to={`/studio/edit/${b.id}`} className="font-semibold hover:underline">{b.title}</Link>
                <p className="flex flex-wrap items-center gap-1.5 text-sm text-ink-3">{b.englishTitle}
                  {b.status === 'draft' && <span className="chip bg-brass-soft text-brass-ink">草稿</span>}
                  {editing.has(b.id) && <span className="chip bg-brass-soft text-brass-ink">有未發布的修改</span>}
                  {b.origin === 'custom' && <span className="chip">自建</span>}
                  {b.origin === 'override' && <span className="chip bg-moss-soft text-moss-ink">已修改</span>}
                  {b.upstreamChanged && <span className="chip" title="網站更新了這本書的內建版本；你的修改仍被保留">內建版本有更新</span>}
                </p>
              </div>
              <span className="hidden text-sm text-ink-3 md:block">{formatDate(b.updatedAt)}</span>
              <div className="ml-auto flex">
                <Link to={`/studio/edit/${b.id}`} className={icon} aria-label={`編輯 ${b.title}`} title="編輯"><Pencil size={16} /></Link>
                <button type="button" className={icon} aria-label={`複製 ${b.title}`} title="複製" onClick={() => void knowledge.duplicate(b.id).then((n) => navigate(`/studio/edit/${n.id}`), toastError)}><Copy size={16} /></button>
                <button type="button" className={icon} aria-label={`匯出 ${b.title}`} title="匯出 Markdown" onClick={() => void exportOne(b).catch(toastError)}><Download size={16} /></button>
                {b.origin === 'override' && <button type="button" className={icon} aria-label={`還原 ${b.title}`} title="還原內建內容" onClick={() => void reset(b).catch(toastError)}><RotateCcw size={16} /></button>}
                <button type="button" className={icon} aria-label={`刪除 ${b.title}`} title="刪除" onClick={() => void remove(b).catch(toastError)}><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </StudioLayout>
  )
}
