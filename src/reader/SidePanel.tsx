import { Bookmark, BookmarkCheck, Check, Pencil, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { confirmDialog, formatDate, toast, toastError } from '@/app/ui'
import { LEVELS } from '@/core/labels'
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
      <div role="tablist" aria-label="閱讀工具" className="flex gap-1 rounded-lg bg-sunken p-1">
        {([['toc', '目錄'], ['notes', `筆記${notes.length ? ` ${notes.length}` : ''}`]] as const).map(([id, label]) => (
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
        const level = LEVELS.find((l) => l.level === c.level)
        return (
          <li key={c.id} className="group relative flex items-start gap-1">
            {i < book.chapters.length - 1 && <span aria-hidden className={`absolute bottom-[-14px] left-[19px] top-[30px] w-0.5 ${read.has(c.id) ? 'bg-moss' : 'bg-line'}`} />}
            <button type="button" aria-current={on ? 'true' : undefined} onClick={() => onJump(c.id)} className={`flex min-w-0 flex-1 items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-sunken ${on ? 'bg-sunken' : ''}`}>
              <span className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${read.has(c.id) ? 'border-moss bg-moss text-on-moss' : on ? 'border-brass bg-surface text-brass-ink' : 'border-line bg-surface text-ink-3'}`}>{read.has(c.id) ? <Check size={13} strokeWidth={3} aria-label="已讀" /> : c.level ?? '·'}</span>
              <span className="min-w-0"><span className={`block text-sm leading-6 ${on ? 'font-semibold' : ''}`}>{c.title}</span>{level && <span className="block text-xs text-ink-3">{level.hint}</span>}</span>
            </button>
            <button type="button" aria-pressed={marks.has(c.id)} aria-label={`${marks.has(c.id) ? '移除' : '加入'}書籤：${c.title}`} onClick={() => void user.toggleBookmark(book.id, c.id, c.title).catch(toastError)} className={`btn btn-ghost btn-icon mt-0.5 size-9 border-0 bg-transparent! ${marks.has(c.id) ? 'text-coral!' : 'text-ink-3'}`}>{marks.has(c.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>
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
      <NoteForm key={notes.length} label={`記在「${title(current) ?? '整本書'}」`} onSave={async (content) => { await user.saveNote({ bookId: book.id, chapterId: current, content }); toast('筆記已儲存') }} />
      {notes.length === 0 && <p className="px-1 text-sm text-ink-3">用自己的話寫下來，通常比多讀一遍更有效。</p>}
      {notes.map((n) => editing === n.id ? (
        <NoteForm key={n.id} label="編輯筆記" initial={n.content} onCancel={() => setEditing(undefined)} onSave={async (content) => { await user.saveNote({ ...n, content }); setEditing(undefined) }} />
      ) : (
        <article key={n.id} className="rounded-xl bg-brass-soft p-3 text-sm">
          <p className="whitespace-pre-wrap break-words">{n.content}</p>
          <footer className="mt-2 flex items-center gap-1 text-xs text-ink-2">
            {title(n.chapterId) && <button type="button" className="truncate underline underline-offset-2" onClick={() => onJump(n.chapterId!)}>{title(n.chapterId)}</button>}
            <span className="ml-auto whitespace-nowrap">{formatDate(n.updatedAt)}</span>
            <button type="button" className="btn btn-ghost btn-icon size-8" aria-label="編輯筆記" onClick={() => setEditing(n.id)}><Pencil size={14} /></button>
            <button type="button" className="btn btn-ghost btn-icon size-8" aria-label="刪除筆記" onClick={async () => { if (await confirmDialog({ title: '刪除這則筆記？', body: '刪除後無法復原。', action: '刪除', danger: true })) await user.deleteNote(n.id).catch(toastError) }}><Trash2 size={14} /></button>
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
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSave(text.trim()).catch(toastError) }}>
      <label className="label truncate" htmlFor={fieldId}>{label}</label>
      <textarea id={fieldId} className="input min-h-24 text-sm" value={text} placeholder="寫下你的理解或疑問…" onChange={(e) => setText(e.target.value)} />
      <div className="mt-2 flex justify-end gap-2">{onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>取消</button>}<button className="btn" disabled={!text.trim()}>儲存筆記</button></div>
    </form>
  )
}
