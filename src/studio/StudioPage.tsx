import { subtitle, tr } from '@/core/i18n'
import { Copy, Download, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { confirmDialog, Empty, formatDate, toast, toastError } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import { StudioLayout } from './StudioLayout'

const SCOPES = { all: tr('全部', 'All'), draft: tr('草稿', 'Drafts'), custom: tr('自己建立', 'Yours'), override: tr('改過的內建書', 'Edited built-ins'), builtin: tr('內建', 'Built-in') }
type Scope = keyof typeof SCOPES

export default function StudioPage() {
  const { books, drafts, knowledge, account } = useStore()
  const navigate = useNavigate()
  const [scope, setScope] = useState<Scope>('all')
  const [q, setQ] = useState('')
  const editing = new Set(drafts.map((d) => d.id))
  const inScope = (b: BookSummary, s: Scope) => s === 'all' || (s === 'draft' ? b.status === 'draft' || editing.has(b.id) : b.origin === s)
  const shown = books.filter((b) => inScope(b, scope) && `${b.title} ${b.englishTitle} ${b.tags.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  const remove = async (b: BookSummary) => {
    await knowledge.delete(b.id)
    toast(tr(`《${b.title}》已移到回收桶`, `“${b.title}” moved to the trash`), { action: { label: tr('復原', 'Undo'), run: () => void knowledge.restore(b.id).catch(toastError) } })
  }
  const reset = async (b: BookSummary) => {
    if (!(await confirmDialog({ title: tr(`還原《${b.title}》？`, `Restore “${b.title}”?`), body: tr('你對這本內建書籍的修改會被移除，恢復網站提供的原始內容。閱讀進度與筆記不受影響。', 'Your edits to this built-in book will be removed and the original content restored. Reading progress and notes are not affected.'), action: tr('還原內容', 'Restore content'), danger: true }))) return
    await knowledge.resetToBuiltin(b.id)
    toast(tr('已恢復原始內容', 'Original content restored'))
  }
  const exportOne = async (b: BookSummary) => {
    const full = await knowledge.getById(b.id)
    if (full) (await import('@/data/transfer')).downloadMarkdown(full)
  }
  const icon = 'btn btn-ghost btn-icon'
  return (
    <StudioLayout title={tr('內容工作室', 'Content Studio')} intro={account.user ? tr('在這裡寫書、整理與發布。內容會同步到你的帳號，離線時也能編輯。', 'Write, organize and publish books here. Your work syncs to your account, and you can keep editing offline.') : tr('在這裡寫書、整理與發布。內容儲存在你的瀏覽器裡，不需要帳號。', 'Write, organize and publish books here. Everything is stored in your browser, with no account needed.')} actions={<Link to="/studio/new" className="btn btn-primary"><Plus size={16} />{tr('新增書籍', 'New book')}</Link>}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-52 flex-1 sm:max-w-xs"><span className="sr-only">{tr('搜尋書籍', 'Search books')}</span><Search size={16} className="absolute left-3 top-3 text-ink-3" aria-hidden /><input className="input pl-9" placeholder={tr('搜尋書籍', 'Search books')} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {(Object.keys(SCOPES) as Scope[]).map((s) => <button key={s} type="button" className="btn" aria-pressed={scope === s} onClick={() => setScope(s)}>{SCOPES[s]} <span className="tabular-nums text-ink-3">{books.filter((b) => inScope(b, s)).length}</span></button>)}
      </div>
      {shown.length === 0 ? <Empty title={tr('沒有符合的書籍', 'No matching books')}><Link className="underline" to="/studio/new">{tr('建立一本新書', 'Create a new book')}</Link></Empty> : (
        <ul className="panel divide-y divide-line">
          {shown.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 72px' }}>
              <span className="w-10 shrink-0 overflow-hidden rounded-sm shadow-soft"><BookCover book={b} /></span>
              <div className="min-w-0 flex-1 basis-48">
                <Link to={`/studio/edit/${b.id}`} className="font-semibold hover:underline">{b.title}</Link>
                <p className="flex flex-wrap items-center gap-1.5 text-sm text-ink-3">{subtitle(b.title, b.englishTitle)}
                  {b.status === 'draft' && <span className="chip bg-brass-soft text-brass-ink">{tr('草稿', 'Draft')}</span>}
                  {editing.has(b.id) && <span className="chip bg-brass-soft text-brass-ink">{tr('有未發布的修改', 'Unpublished changes')}</span>}
                  {b.origin === 'custom' && <span className="chip">{tr('自建', 'Yours')}</span>}
                  {b.origin === 'override' && <span className="chip bg-moss-soft text-moss-ink">{tr('已修改', 'Edited')}</span>}
                  {b.upstreamChanged && <span className="chip" title={tr('網站更新了這本書的內建版本；你的修改仍被保留', 'The site updated the built-in version of this book. Your edits are still kept')}>{tr('內建版本有更新', 'Built-in version updated')}</span>}
                </p>
              </div>
              <span className="hidden text-sm text-ink-3 md:block">{formatDate(b.updatedAt)}</span>
              <div className="ml-auto flex">
                <Link to={`/studio/edit/${b.id}`} className={icon} aria-label={tr(`編輯 ${b.title}`, `Edit ${b.title}`)} title={tr('編輯', 'Edit')}><Pencil size={16} /></Link>
                <button type="button" className={icon} aria-label={tr(`複製 ${b.title}`, `Duplicate ${b.title}`)} title={tr('複製', 'Duplicate')} onClick={() => void knowledge.duplicate(b.id).then((n) => navigate(`/studio/edit/${n.id}`), toastError)}><Copy size={16} /></button>
                <button type="button" className={icon} aria-label={tr(`匯出 ${b.title}`, `Export ${b.title}`)} title={tr('匯出 Markdown', 'Export Markdown')} onClick={() => void exportOne(b).catch(toastError)}><Download size={16} /></button>
                {b.origin === 'override' && <button type="button" className={icon} aria-label={tr(`還原 ${b.title}`, `Restore ${b.title}`)} title={tr('還原內建內容', 'Restore built-in content')} onClick={() => void reset(b).catch(toastError)}><RotateCcw size={16} /></button>}
                <button type="button" className={icon} aria-label={tr(`刪除 ${b.title}`, `Delete ${b.title}`)} title={tr('刪除', 'Delete')} onClick={() => void remove(b).catch(toastError)}><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </StudioLayout>
  )
}
