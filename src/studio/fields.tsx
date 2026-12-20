import { tr } from '@/core/i18n'
import { X } from 'lucide-react'
import { useId, useMemo, useState, type ReactNode } from 'react'
import { useStore } from '@/data/store'

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}</label>
}

/** 勾選書架；同一本書可同時放在多個書架，只儲存一份內容 */
export function ShelfPicker({ collectionIds, categoryIds, onChange }: { collectionIds: string[]; categoryIds: string[]; onChange: (v: { collectionIds: string[]; categoryIds: string[] }) => void }) {
  const { collections } = useStore()
  const toggle = <T,>(xs: T[], x: T, on: boolean) => (on ? [...new Set([...xs, x])] : xs.filter((y) => y !== x))
  return (
    <div className="panel max-h-96 divide-y divide-line overflow-auto">
      {collections.map((c) => {
        const inside = collectionIds.includes(c.id)
        const n = c.shelves.filter((s) => categoryIds.includes(s.id)).length
        return (
          <details key={c.id} open={inside || undefined} className="group">
            <summary className="flex min-h-11 items-center gap-2 px-3 text-sm marker:text-ink-3">
              <input type="checkbox" className="size-4 accent-[var(--moss)]" aria-label={tr(`放入館藏 ${c.name}`, `Place in collection ${c.name}`)} checked={inside} onClick={(e) => e.stopPropagation()}
                onChange={(e) => onChange({ collectionIds: toggle(collectionIds, c.id, e.target.checked), categoryIds: e.target.checked ? categoryIds : categoryIds.filter((s) => !s.startsWith(`${c.id}/`)) })} />
              <span aria-hidden>{c.icon}</span><span className="font-medium">{c.name}</span>{n > 0 && <span className="chip ml-auto">{n}{tr(' 個書架', ' shelves')}</span>}
            </summary>
            <div className="grid gap-x-4 px-3 pb-3 pl-10 sm:grid-cols-2">
              {c.shelves.length === 0 && <p className="text-sm text-ink-3">{tr('這個館藏還沒有書架', 'This collection has no shelves yet')}</p>}
              {c.shelves.map((s) => (
                <label key={s.id} className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-[var(--moss)]" checked={categoryIds.includes(s.id)} onChange={(e) => onChange({ collectionIds: toggle(collectionIds, c.id, e.target.checked || inside), categoryIds: toggle(categoryIds, s.id, e.target.checked) })} />{s.name}
                </label>
              ))}
            </div>
          </details>
        )
      })}
    </div>
  )
}

export function TagInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { books } = useStore()
  const [text, setText] = useState('')
  const listId = useId()
  const known = useMemo(() => [...new Set(books.flatMap((b) => b.tags))].filter((t) => !value.includes(t)), [books, value])
  const commit = (raw: string) => {
    const next = raw.split(/[,，、]/).map((t) => t.trim().slice(0, 60)).filter(Boolean)
    if (next.length) onChange([...new Set([...value, ...next])].slice(0, 50))
    setText('')
  }
  return (
    <div className="input flex flex-wrap items-center gap-1.5">
      {value.map((t) => <span key={t} className="chip text-sm">{t}<button type="button" aria-label={tr(`移除標籤 ${t}`, `Remove tag ${t}`)} className="-mr-1 grid size-6 place-items-center rounded hover:text-coral-ink" onClick={() => onChange(value.filter((x) => x !== t))}><X size={13} /></button></span>)}
      <input aria-label={tr('新增標籤', 'Add a tag')} list={listId} className="min-w-28 flex-1 bg-transparent outline-none" placeholder={tr('輸入後按 Enter', 'Type and press Enter')} value={text}
        onChange={(e) => (/[,，、]/.test(e.target.value) ? commit(e.target.value) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Enter') { e.preventDefault(); commit(text) }
          if (e.key === 'Backspace' && !text) onChange(value.slice(0, -1))
        }}
        onBlur={() => commit(text)} />
      <datalist id={listId}>{known.map((t) => <option key={t} value={t} />)}</datalist>
    </div>
  )
}

export function DropZone({ accept, onFiles, children }: { accept: string; onFiles: (f: File[]) => void; children: ReactNode }) {
  const [over, setOver] = useState(false)
  return (
    <label onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]) }}
      className={`block cursor-pointer rounded-xl border-2 border-dashed px-6 py-10 text-center focus-within:border-moss ${over ? 'border-moss bg-moss-soft' : 'border-line hover:border-ink-3'}`}>
      <input type="file" multiple accept={accept} className="sr-only" onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = '' }} />
      {children}
    </label>
  )
}

/** 圖片縮小後轉成 WebP data URL，避免塞爆瀏覽器儲存空間 */
export async function imageToDataUrl(file: File, maxSide: number, maxChars = 350_000): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error(tr('只支援 PNG、JPEG、WebP 與 GIF 圖片', 'Only PNG, JPEG, WebP and GIF images are supported'))
  const bitmap = await createImageBitmap(file)
  for (let k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height)); ; k *= 0.75) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * k))
    canvas.height = Math.max(1, Math.round(bitmap.height * k))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/webp', 0.85)
    if (url.length <= maxChars || k < 0.05) return url
  }
}
