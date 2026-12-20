import { subtitle, tr, plural } from '@/core/i18n'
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
    if (!(await confirmDialog({ title: custom ? tr(`刪除館藏「${c.name}」？`, `Delete the collection “${c.name}”?`) : tr(`將「${c.name}」還原為預設？`, `Restore “${c.name}” to its default?`), body: custom ? tr('只有空的館藏可以刪除，書籍不會一併刪除。', 'Only empty collections can be deleted. Books are not deleted with them.') : tr('你新增的書架與名稱修改會被移除，書籍內容不受影響。', 'Shelves you added and names you changed will be removed. Book content is not affected.'), action: custom ? tr('刪除館藏', 'Delete collection') : tr('還原', 'Restore'), danger: true }))) return
    await knowledge.removeCollection(c.id)
    toast(custom ? tr('館藏已刪除', 'Collection deleted') : tr('已還原為預設', 'Restored to default'))
  }
  return (
    <StudioLayout title={tr('館藏與書架', 'Collections and shelves')} intro={tr('館藏是一個知識領域，書架是其中的分類。同一本書可以放在多個書架上。', 'A collection is a field of knowledge, and shelves are the categories inside it. One book can sit on several shelves.')} actions={<button type="button" className="btn btn-primary" onClick={() => setEditing(blank(Math.max(0, ...collections.map((c) => c.order)) + 10))}><Plus size={16} />{tr('新增館藏', 'New collection')}</button>}>
      <ul className="space-y-3">
        {collections.map((c) => (
          <li key={c.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span aria-hidden className="grid size-11 place-items-center rounded-lg text-xl" style={{ background: `color-mix(in srgb, ${c.color} 22%, var(--surface))` }}>{c.icon}</span>
              <div className="min-w-0 flex-1"><Link to={`/library/${c.id}`} className="font-display text-lg font-bold hover:underline">{c.name}</Link><p className="text-sm text-ink-3">{[subtitle(c.name, c.englishName), c.domain, tr(`${books.filter((b) => b.collectionIds.includes(c.id)).length} 本書`, `${plural(books.filter((b) => b.collectionIds.includes(c.id)).length, 'book')}`)].filter(Boolean).join(tr('，', ', '))}</p></div>
              <button type="button" className="btn" onClick={() => setEditing(c)}><Pencil size={15} />{tr('編輯', 'Edit')}</button>
              {c.origin !== 'builtin' && <button type="button" className="btn btn-danger" onClick={() => void remove(c).catch(toastError)}>{c.origin === 'custom' ? tr('刪除', 'Delete') : tr('還原預設', 'Restore default')}</button>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{c.shelves.map((s) => <span key={s.id} className="chip">{s.name}</span>)}{c.shelves.length === 0 && <span className="text-sm text-ink-3">{tr('還沒有書架', 'No shelves yet')}</span>}</div>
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
    if (used) toast(tr(`「${s.name}」上還有 ${used} 本書，請先移走`, `“${s.name}” still holds ${plural(used, 'book')}. Move them first`), { tone: 'error' })
    else set({ shelves: c.shelves.filter((x) => x.id !== s.id) })
  }
  const save = async () => {
    const { origin: _o, ...data } = c as CollectionView
    await knowledge.saveCollection(data)
    toast(isNew ? tr(`館藏「${c.name}」已建立`, `Collection “${c.name}” created`) : tr('館藏已更新', 'Collection updated'))
    onClose()
  }
  return (
    <Dialog label={isNew ? tr('新增館藏', 'New collection') : tr('編輯館藏', 'Edit collection')} onClose={onClose} className="w-[min(94vw,40rem)]">
      <DialogHeader title={isNew ? tr('新增館藏', 'New collection') : tr(`編輯「${initial.name}」`, `Edit “${initial.name}”`)} onClose={onClose} />
      <form className="space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void save().catch(toastError) }}>
        <div className="grid grid-cols-[5rem_1fr_4rem] gap-3">
          <Field label={tr('圖示', 'Icon')}><input className="input text-center text-lg" maxLength={16} required value={c.icon} onChange={(e) => set({ icon: e.target.value })} /></Field>
          <Field label={tr('名稱（必填）', 'Name (required)')}><input className="input" required autoFocus maxLength={100} value={c.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label={tr('顏色', 'Color')}><input type="color" className="input h-10 p-1" value={c.color} onChange={(e) => set({ color: e.target.value })} /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={tr('英文名稱', 'English name')}><input className="input" maxLength={100} value={c.englishName} onChange={(e) => set({ englishName: e.target.value })} /></Field>
          <Field label={tr('所屬領域', 'Domain')}><input className="input" maxLength={60} list="domains" value={c.domain} onChange={(e) => set({ domain: e.target.value })} /><datalist id="domains">{[...new Set(collections.map((x) => x.domain))].filter(Boolean).map((d) => <option key={d} value={d} />)}</datalist></Field>
        </div>
        <Field label={tr('描述', 'Description')}><textarea className="input min-h-16" maxLength={1000} value={c.description} onChange={(e) => set({ description: e.target.value })} /></Field>
        <fieldset>
          <legend className="label">{tr('書架', 'Shelves')}</legend>
          <ul className="space-y-1.5">{c.shelves.map((s, i) => (
            <li key={s.id} className="flex gap-1"><input aria-label={tr('書架名稱', 'Shelf name')} className="input" required maxLength={100} value={s.name} onChange={(e) => setShelfAt(i, { name: e.target.value })} />
              <button type="button" className="btn btn-ghost btn-icon shrink-0" disabled={!i} aria-label={tr(`上移 ${s.name}`, `Move ${s.name} up`)} onClick={() => swap(i, i - 1)}><ArrowUp size={15} /></button>
              <button type="button" className="btn btn-ghost btn-icon shrink-0" disabled={i === c.shelves.length - 1} aria-label={tr(`下移 ${s.name}`, `Move ${s.name} down`)} onClick={() => swap(i, i + 1)}><ArrowDown size={15} /></button>
              <button type="button" className="btn btn-ghost btn-icon shrink-0" aria-label={tr(`移除 ${s.name}`, `Remove ${s.name}`)} onClick={() => removeShelf(s)}><Trash2 size={15} /></button></li>
          ))}</ul>
          <div className="mt-2 flex gap-2"><input aria-label={tr('新書架名稱', 'New shelf name')} className="input" placeholder={tr('新書架名稱', 'New shelf name')} maxLength={100} value={shelf} onChange={(e) => setShelf(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addShelf() } }} /><button type="button" className="btn" disabled={!shelf.trim()} onClick={addShelf}><Plus size={15} />{tr('加入書架', 'Add shelf')}</button></div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn" onClick={onClose}>{tr('取消', 'Cancel')}</button><button className="btn btn-primary">{isNew ? tr('建立館藏', 'Create collection') : tr('儲存', 'Save')}</button></div>
      </form>
    </Dialog>
  )
}
