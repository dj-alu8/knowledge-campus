import { useState } from 'react'
import { Link } from 'react-router'
import { confirmDialog, Empty, toast, toastError } from '@/app/ui'
import { useStore } from '@/data/store'
import { StudioLayout } from './StudioLayout'

export default function TagsPage() {
  const { books, knowledge } = useStore()
  const [editing, setEditing] = useState<{ tag: string; name: string }>()
  const [busy, setBusy] = useState(false)
  const counts = new Map<string, number>()
  for (const b of books) for (const t of b.tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  const tags = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))

  /** next 為 null 代表移除；改成既有名稱等於合併 */
  const apply = async (tag: string, next: string | null) => {
    const hit = books.filter((b) => b.tags.includes(tag))
    const ok = await confirmDialog({ title: next ? `將「${tag}」改為「${next}」？` : `移除標籤「${tag}」？`, body: `會更新 ${hit.length} 本書${next && counts.has(next) ? `，並與現有的「${next}」合併` : ''}。內建書籍會以本機修改的方式保存。`, action: next ? '更新標籤' : '移除標籤', danger: !next })
    if (!ok) return
    setBusy(true)
    try {
      for (const b of hit) await knowledge.update(b.id, { tags: [...new Set(b.tags.flatMap((t) => (t === tag ? (next ? [next] : []) : [t])))] })
      toast(`已更新 ${hit.length} 本書`)
      setEditing(undefined)
    } catch (e) { toastError(e) } finally { setBusy(false) }
  }
  return (
    <StudioLayout title="標籤" intro="重新命名會同步更新所有書籍；改成已存在的名稱就會合併。">
      {tags.length === 0 ? <Empty title="還沒有標籤">編輯書籍時就可以加上標籤。</Empty> : (
        <ul className="panel divide-y divide-line">
          {tags.map(([tag, n]) => (
            <li key={tag} className="flex min-h-14 flex-wrap items-center gap-2 px-4 py-2">
              {editing?.tag === tag ? (
                <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); const v = editing.name.trim(); if (v && v !== tag) void apply(tag, v); else setEditing(undefined) }}>
                  <input autoFocus aria-label={`重新命名 ${tag}`} maxLength={60} className="input max-w-xs" value={editing.name} onChange={(e) => setEditing({ tag, name: e.target.value })} /><button className="btn btn-primary" disabled={busy}>儲存</button><button type="button" className="btn btn-ghost" onClick={() => setEditing(undefined)}>取消</button>
                </form>
              ) : <><Link to={`/library?tag=${encodeURIComponent(tag)}`} className="font-medium hover:underline">{tag}</Link><span className="text-sm text-ink-3">{n} 本</span><span className="ml-auto flex gap-1"><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setEditing({ tag, name: tag })}>重新命名</button><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void apply(tag, null)}>移除</button></span></>}
            </li>
          ))}
        </ul>
      )}
    </StudioLayout>
  )
}
