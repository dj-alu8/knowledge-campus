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
    if (!(await confirmDialog({ title: `永久刪除《${b.title}》？`, body: '書籍內容、筆記、書籤與閱讀進度都會刪除，無法復原。', action: '永久刪除', danger: true }))) return
    await knowledge.purge(b.id)
    toast('已永久刪除')
  }
  return (
    <StudioLayout title="回收桶" intro="刪除的書會留在這裡，直到你復原或永久刪除。內建書籍只會被隱藏，隨時可以找回。">
      {items?.length === 0 && <Empty title="回收桶是空的" />}
      {!!items?.length && <ul className="panel divide-y divide-line">{items.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-2 px-4 py-3"><div className="min-w-0 flex-1"><p className="font-semibold">{b.title}</p><p className="text-sm text-ink-3">{formatDate(b.deletedAt)} 刪除{b.origin === 'builtin' && '，內建書籍'}</p></div>
          <button type="button" className="btn" onClick={() => void knowledge.restore(b.id).then(() => toast(`《${b.title}》已復原`), toastError)}>復原</button>
          {b.origin === 'custom' && <button type="button" className="btn btn-danger" onClick={() => void purge(b).catch(toastError)}>永久刪除</button>}</li>
      ))}</ul>}
    </StudioLayout>
  )
}
