import { tr } from '@/core/i18n'
import { useEffect, useState } from 'react'
import { confirmDialog, Empty, formatDate, toast, toastError } from '@/app/ui'
import type { DeletedBook } from '@/data/repository'
import { useStore } from '@/data/store'
import { StudioLayout } from './StudioLayout'

export default function TrashPage() {
  const { knowledge, books } = useStore()
  const [items, setItems] = useState<DeletedBook[]>()
  useEffect(() => {
    let alive = true
    void knowledge.listDeleted().then((x) => alive && setItems(x), toastError)
    return () => { alive = false }
  }, [knowledge, books])
  const purge = async (b: DeletedBook) => {
    if (!(await confirmDialog({ title: tr(`永久刪除《${b.title}》？`, `Permanently delete “${b.title}”?`), body: tr('書籍內容、筆記、書籤與閱讀進度都會刪除，無法復原。', 'The book, its notes, bookmarks and reading progress will all be deleted. This cannot be undone.'), action: tr('永久刪除', 'Delete permanently'), danger: true }))) return
    await knowledge.purge(b.id)
    toast(tr('已永久刪除', 'Permanently deleted'))
  }
  return (
    <StudioLayout title={tr('回收桶', 'Trash')} intro={tr('刪除的書會留在這裡，直到你復原或永久刪除。內建書籍只會被隱藏，隨時可以找回。', 'Deleted books stay here until you restore them or delete them permanently. Built-in books are only hidden and can always be brought back.')}>
      {items?.length === 0 && <Empty title={tr('回收桶是空的', 'The trash is empty')} />}
      {!!items?.length && <ul className="panel divide-y divide-line">{items.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-2 px-4 py-3"><div className="min-w-0 flex-1"><p className="font-semibold">{b.title}</p><p className="text-sm text-ink-3">{formatDate(b.deletedAt)}{tr(' 刪除', ' deleted')}{b.origin === 'builtin' && tr('，內建書籍', ', built-in book')}</p></div>
          <button type="button" className="btn" onClick={() => void knowledge.restore(b.id).then(() => toast(tr(`《${b.title}》已復原`, `“${b.title}” restored`)), toastError)}>{tr('復原', 'Restore')}</button>
          {b.origin === 'custom' && <button type="button" className="btn btn-danger" onClick={() => void purge(b).catch(toastError)}>{tr('永久刪除', 'Delete permanently')}</button>}</li>
      ))}</ul>}
    </StudioLayout>
  )
}
