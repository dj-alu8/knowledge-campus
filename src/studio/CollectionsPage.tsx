import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { confirmDialog, Dialog, DialogHeader, toast, toastError } from '@/app/ui'
import { createUserId, slugify, uniqueId } from '@/core/ids'
import type { Collection, Shelf } from '@/core/schema'
import type { CollectionView } from '@/data/repository'
import { useStore } from '@/data/store'
import { Field } from './fields'
import { StudioLayout } from './StudioLayout'

const blank = (order: number): Collection => ({ id: '', name: '', englishName: '', icon: '📚', description: '', color: '#3f7058', domain: '', order, shelves: [] })

export default function CollectionsPage() {
  const { collections, books, knowledge } = useStore()
  const [editing, setEditing] = useState<Collection>()
  const remove = async (c: CollectionView) => {
    const custom = c.origin === 'custom'
    if (!(await confirmDialog({ title: custom ? `刪除館藏「${c.name}」？` : `將「${c.name}」還原為預設？`, body: custom ? '只有空的館藏可以刪除，書籍不會一併刪除。' : '你新增的書架與名稱修改會被移除，書籍內容不受影響。', action: custom ? '刪除館藏' : '還原', danger: true }))) return
    await knowledge.removeCollection(c.id)
    toast(custom ? '館藏已刪除' : '已還原為預設')
  }
  return (
    <StudioLayout title="館藏與書架" intro="館藏是一個知識領域，書架是其中的分類。同一本書可以放在多個書架上。" actions={<button type="button" className="btn btn-primary" onClick={() => setEditing(blank(Math.max(0, ...collections.map((c) => c.order)) + 10))}><Plus size={16} />新增館藏</button>}>
      <ul className="space-y-3">
        {collections.map((c) => (
          <li key={c.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span aria-hidden className="grid size-11 place-items-center rounded-lg text-xl" style={{ background: `color-mix(in srgb, ${c.color} 22%, var(--surface))` }}>{c.icon}</span>
              <div className="min-w-0 flex-1"><Link to={`/library/${c.id}`} className="font-display text-lg font-bold hover:underline">{c.name}</Link><p className="text-sm text-ink-3">{[c.englishName, c.domain, `${books.filter((b) => b.collectionIds.includes(c.id)).length} 本書`].filter(Boolean).join('，')}</p></div>
              <button type="button" className="btn" onClick={() => setEditing(c)}><Pencil size={15} />編輯</button>
              {c.origin !== 'builtin' && <button type="button" className="btn btn-danger" onClick={() => void remove(c).catch(toastError)}>{c.origin === 'custom' ? '刪除' : '還原預設'}</button>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{c.shelves.map((s) => <span key={s.id} className="chip">{s.name}</span>)}{c.shelves.length === 0 && <span className="text-sm text-ink-3">還沒有書架</span>}</div>
          </li>
        ))}
      </ul>
      {editing && <CollectionDialog initial={editing} onClose={() => setEditing(undefined)} />}
    </StudioLayout>
  )
}

function CollectionDialog({ initial, onClose }: { initial: Collection; onClose: () => void }) {
  const { knowledge, collections, books } = useStore()
  const isNew = !initial.id
  const [c, setC] = useState<Collection>(() => ({ ...initial, id: initial.id || createUserId('', 'collection') }))
  const [shelf, setShelf] = useState('')
  const set = (p: Partial<Collection>) => setC((x) => ({ ...x, ...p }))
  const addShelf = () => {
    const name = shelf.trim()
    if (!name) return
    const key = uniqueId(slugify(name) || 'shelf', c.shelves.map((s) => s.id.split('/')[1]))
    set({ shelves: [...c.shelves, { id: `${c.id}/${key}`, name, englishName: '', description: '' }] })
    setShelf('')
  }
  const setShelfAt = (i: number, p: Partial<Shelf>) => set({ shelves: c.shelves.map((s, j) => (j === i ? { ...s, ...p } : s)) })
  const swap = (i: number, j: number) => { const s = [...c.shelves]; [s[i], s[j]] = [s[j], s[i]]; set({ shelves: s }) }
  const removeShelf = (s: Shelf) => {
    const used = books.filter((b) => b.categoryIds.includes(s.id)).length
    if (used) toast(`「${s.name}」上還有 ${used} 本書，請先移走`, { tone: 'error' })
    else set({ shelves: c.shelves.filter((x) => x.id !== s.id) })
  }
  const save = async () => {
    const { origin: _o, ...data } = c as CollectionView
    await knowledge.saveCollection(data)
    toast(isNew ? `館藏「${c.name}」已建立` : '館藏已更新')
    onClose()
  }
  return (
    <Dialog label={isNew ? '新增館藏' : '編輯館藏'} onClose={onClose} className="w-[min(94vw,40rem)]">
      <DialogHeader title={isNew ? '新增館藏' : `編輯「${initial.name}」`} onClose={onClose} />
      <form className="space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void save().catch(toastError) }}>
        <div className="grid grid-cols-[5rem_1fr_4rem] gap-3">
          <Field label="圖示"><input className="input text-center text-lg" maxLength={16} required value={c.icon} onChange={(e) => set({ icon: e.target.value })} /></Field>
          <Field label="名稱（必填）"><input className="input" required autoFocus maxLength={100} value={c.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="顏色"><input type="color" className="input h-10 p-1" value={c.color} onChange={(e) => set({ color: e.target.value })} /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="英文名稱"><input className="input" maxLength={100} value={c.englishName} onChange={(e) => set({ englishName: e.target.value })} /></Field>
          <Field label="所屬領域"><input className="input" maxLength={60} list="domains" value={c.domain} onChange={(e) => set({ domain: e.target.value })} /><datalist id="domains">{[...new Set(collections.map((x) => x.domain))].filter(Boolean).map((d) => <option key={d} value={d} />)}</datalist></Field>
        </div>
        <Field label="描述"><textarea className="input min-h-16" maxLength={1000} value={c.description} onChange={(e) => set({ description: e.target.value })} /></Field>
        <fieldset>
          <legend className="label">書架</legend>
          <ul className="space-y-1.5">{c.shelves.map((s, i) => (
            <li key={s.id} className="flex gap-1"><input aria-label="書架名稱" className="input" required maxLength={100} value={s.name} onChange={(e) => setShelfAt(i, { name: e.target.value })} />
              <button type="button" className="btn btn-ghost btn-icon shrink-0" disabled={!i} aria-label={`上移 ${s.name}`} onClick={() => swap(i, i - 1)}><ArrowUp size={15} /></button>
              <button type="button" className="btn btn-ghost btn-icon shrink-0" disabled={i === c.shelves.length - 1} aria-label={`下移 ${s.name}`} onClick={() => swap(i, i + 1)}><ArrowDown size={15} /></button>
              <button type="button" className="btn btn-ghost btn-icon shrink-0" aria-label={`移除 ${s.name}`} onClick={() => removeShelf(s)}><Trash2 size={15} /></button></li>
          ))}</ul>
          <div className="mt-2 flex gap-2"><input aria-label="新書架名稱" className="input" placeholder="新書架名稱" maxLength={100} value={shelf} onChange={(e) => setShelf(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addShelf() } }} /><button type="button" className="btn" disabled={!shelf.trim()} onClick={addShelf}><Plus size={15} />加入書架</button></div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn" onClick={onClose}>取消</button><button className="btn btn-primary">{isNew ? '建立館藏' : '儲存'}</button></div>
      </form>
    </Dialog>
  )
}
