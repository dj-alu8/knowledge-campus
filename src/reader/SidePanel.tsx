import { tr } from '@/core/i18n'
import { Bookmark, BookmarkCheck, Check, Pencil, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { confirmDialog, formatDate, toast, toastError } from '@/app/ui'
import { levelsFor } from '@/core/families'
import type { KnowledgeBook } from '@/core/schema'
import type { Note, Progress } from '@/data/repository'
import { useStore } from '@/data/store'

export type PanelTab = 'toc' | 'notes'
interface Props { book: KnowledgeBook; progress?: Progress; current?: string; tab: PanelTab; onTab: (t: PanelTab) => void; onJump: (chapterId: string) => void }

export function SidePanel({ book, progress, current, tab, onTab, onJump }: Props) {
  const { userData } = useStore()
  const notes = userData.notes.filter((n) => n.bookId === book.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div role="tablist" aria-label={tr('閱讀工具', 'Reading tools')} className="flex gap-1 rounded-lg bg-sunken p-1">
        {([['toc', tr('目錄', 'Contents')], ['notes', tr(`筆記${notes.length ? ` ${notes.length}` : ''}`, `Notes${notes.length ? ` ${notes.length}` : ''}`)]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => onTab(id)} className={`min-h-9 flex-1 rounded-md text-sm ${tab === id ? 'bg-surface font-semibold shadow-soft' : 'text-ink-2'}`}>{label}</button>
        ))}
      </div>
      {tab === 'toc' ? <Toc book={book} progress={progress} current={current} onJump={onJump} /> : <Notes book={book} notes={notes} current={current} onJump={onJump} />}
    </div>
  )
}

function Toc({ book, progress, current, onJump }: Pick<Props, 'book' | 'progress' | 'current' | 'onJump'>) {
  const { userData, user } = useStore()
  const read = new Set(progress?.readChapterIds)
  const marks = new Set(userData.bookmarks.filter((b) => b.bookId === book.id).map((b) => b.chapterId))
  return (
    <ol className="relative">
      {book.chapters.map((c, i) => {
        const on = c.id === current
        const level = levelsFor(book.type).find((l) => l.level === c.level)
        return (
          <li key={c.id} className="group relative flex items-start gap-1">
            {i < book.chapters.length - 1 && <span aria-hidden className={`absolute bottom-[-14px] left-[19px] top-[30px] w-0.5 ${read.has(c.id) ? 'bg-moss' : 'bg-line'}`} />}
            <button type="button" aria-current={on ? 'true' : undefined} onClick={() => onJump(c.id)} className={`flex min-w-0 flex-1 items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-sunken ${on ? 'bg-sunken' : ''}`}>
              <span className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${read.has(c.id) ? 'border-moss bg-moss text-on-moss' : on ? 'border-brass bg-surface text-brass-ink' : 'border-line bg-surface text-ink-3'}`}>{read.has(c.id) ? <Check size={13} strokeWidth={3} aria-label={tr('已讀', 'Read')} /> : c.level ?? '·'}</span>
              <span className="min-w-0"><span className={`block text-sm leading-6 ${on ? 'font-semibold' : ''}`}>{c.title}</span>{level && <span className="block text-xs text-ink-3">{level.hint}</span>}</span>
            </button>
            <button type="button" aria-pressed={marks.has(c.id)} aria-label={tr(`${marks.has(c.id) ? '移除' : '加入'}書籤：${c.title}`, `${marks.has(c.id) ? 'Remove bookmark' : 'Add bookmark'}: ${c.title}`)} onClick={() => void user.toggleBookmark(book.id, c.id, c.title).catch(toastError)} className={`btn btn-ghost btn-icon mt-0.5 size-9 border-0 bg-transparent! ${marks.has(c.id) ? 'text-coral!' : 'text-ink-3'}`}>{marks.has(c.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>
          </li>
        )
      })}
    </ol>
  )
}

function Notes({ book, notes, current, onJump }: { book: KnowledgeBook; notes: Note[]; current?: string; onJump: Props['onJump'] }) {
  const { user } = useStore()
  const [editing, setEditing] = useState<string>()
  const title = (id?: string) => book.chapters.find((c) => c.id === id)?.title
  return (
    <div className="space-y-3">
      <NoteForm key={notes.length} label={tr(`記在「${title(current) ?? '整本書'}」`, `Note on “${title(current) ?? 'the whole book'}”`)} onSave={async (content) => { await user.saveNote({ bookId: book.id, chapterId: current, content }); toast(tr('筆記已儲存', 'Note saved')) }} />
      {notes.length === 0 && <p className="px-1 text-sm text-ink-3">{tr('用自己的話寫下來，通常比多讀一遍更有效。', 'Writing it down in your own words usually helps more than reading it again.')}</p>}
      {notes.map((n) => editing === n.id ? (
        <NoteForm key={n.id} label={tr('編輯筆記', 'Edit note')} initial={n.content} onCancel={() => setEditing(undefined)} onSave={async (content) => { await user.saveNote({ ...n, content }); setEditing(undefined) }} />
      ) : (
        <article key={n.id} className="rounded-xl bg-brass-soft p-3 text-sm">
          <p className="whitespace-pre-wrap break-words">{n.content}</p>
          <footer className="mt-2 flex items-center gap-1 text-xs text-ink-2">
            {title(n.chapterId) && <button type="button" className="truncate underline underline-offset-2" onClick={() => onJump(n.chapterId!)}>{title(n.chapterId)}</button>}
            <span className="ml-auto whitespace-nowrap">{formatDate(n.updatedAt)}</span>
            <button type="button" className="btn btn-ghost btn-icon size-8" aria-label={tr('編輯筆記', 'Edit note')} onClick={() => setEditing(n.id)}><Pencil size={14} /></button>
            <button type="button" className="btn btn-ghost btn-icon size-8" aria-label={tr('刪除筆記', 'Delete note')} onClick={async () => { if (await confirmDialog({ title: tr('刪除這則筆記？', 'Delete this note?'), body: tr('刪除後無法復原。', 'This cannot be undone.'), action: tr('刪除', 'Delete'), danger: true })) await user.deleteNote(n.id).catch(toastError) }}><Trash2 size={14} /></button>
          </footer>
        </article>
      ))}
    </div>
  )
}

function NoteForm({ label, initial = '', onSave, onCancel }: { label: string; initial?: string; onSave: (content: string) => Promise<void>; onCancel?: () => void }) {
  const fieldId = useId()
  const [text, setText] = useState(initial)
  return (
    <form data-unsaved={text.trim() !== initial.trim()} onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSave(text.trim()).catch(toastError) }}>
      <label className="label truncate" htmlFor={fieldId}>{label}</label>
      <textarea id={fieldId} className="input min-h-24 text-sm" value={text} placeholder={tr('寫下你的理解或疑問…', 'Write down what you understood, or what still puzzles you…')} onChange={(e) => setText(e.target.value)} />
      <div className="mt-2 flex justify-end gap-2">{onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>{tr('取消', 'Cancel')}</button>}<button className="btn" disabled={!text.trim()}>{tr('儲存筆記', 'Save note')}</button></div>
    </form>
  )
}
