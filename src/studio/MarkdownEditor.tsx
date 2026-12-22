import { subtitle, tr } from '@/core/i18n'
import { Bold, Code, Heading2, Heading3, Image, Italic, Link2, List, ListOrdered, Quote, Rows3, Sigma, Table, Workflow } from 'lucide-react'
import { useDeferredValue, useRef, useState } from 'react'
import { Dialog, DialogHeader, toastError } from '@/app/ui'
import { randomSuffix } from '@/core/ids'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import { Markdown } from '@/markdown/Markdown'
import { imageToDataUrl } from './fields'

type Layout = 'write' | 'split' | 'preview'

export function MarkdownEditor({ value, onChange, bookId }: { value: string; onChange: (v: string) => void; bookId: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [layout, setLayout] = useState<Layout>(() => (matchMedia('(min-width: 80rem)').matches ? 'split' : 'write'))
  const [linking, setLinking] = useState(false)
  const preview = useDeferredValue(value)

  /** execCommand 雖已標為過時，仍是唯一能保留瀏覽器原生復原紀錄的插入方式 */
  const insert = (text: string, from?: number, to?: number) => {
    const el = ref.current
    if (!el) return
    el.focus()
    if (from !== undefined) el.setSelectionRange(from, to ?? from)
    if (!document.execCommand('insertText', false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end')
      onChange(el.value)
    }
  }
  const wrap = (mark: string, placeholder: string) => {
    const { selectionStart: s, selectionEnd: e } = ref.current!
    const text = value.slice(s, e) || placeholder
    insert(`${mark}${text}${mark}`)
    ref.current!.setSelectionRange(s + mark.length, s + mark.length + text.length)
  }
  const prefix = (make: (i: number) => string) => {
    const el = ref.current!
    const from = value.lastIndexOf('\n', el.selectionStart - 1) + 1
    const nl = value.indexOf('\n', el.selectionEnd)
    const to = nl < 0 ? value.length : nl
    insert(value.slice(from, to).split('\n').map((l, i) => make(i) + l).join('\n'), from, to)
  }
  const block = (text: string) => {
    const at = ref.current!.selectionStart
    const before = at === 0 || value.slice(0, at).endsWith('\n\n') ? '' : value[at - 1] === '\n' ? '\n' : '\n\n'
    insert(`${before}${text}\n\n`)
  }
  const addImage = async (f?: File) => {
    if (!f) return
    const id = `img-${randomSuffix(4)}`
    const url = await imageToDataUrl(f, 1400)
    const el = ref.current!
    const at = el.selectionStart
    // 圖片資料放在章節最後，正文只留下簡短的引用
    insert(`\n\n[${id}]: ${url}`, value.length)
    insert(`![${f.name.replace(/\.[^.]+$/, '').replace(/[[\]]/g, '')}][${id}]`, at)
  }

  const tools = [
    { label: tr('標題', 'Heading'), icon: Heading2, run: () => prefix(() => '## ') }, { label: tr('小標題', 'Subheading'), icon: Heading3, run: () => prefix(() => '### ') },
    { label: tr('粗體（Ctrl+B）', 'Bold (Ctrl+B)'), icon: Bold, run: () => wrap('**', tr('重點', 'key point')) }, { label: tr('斜體（Ctrl+I）', 'Italic (Ctrl+I)'), icon: Italic, run: () => wrap('*', tr('文字', 'text')) },
    { label: tr('清單', 'List'), icon: List, run: () => prefix(() => '- ') }, { label: tr('編號清單', 'Numbered list'), icon: ListOrdered, run: () => prefix((i) => `${i + 1}. `) }, { label: tr('引言', 'Quote'), icon: Quote, run: () => prefix(() => '> ') },
    { label: tr('程式碼', 'Code'), icon: Code, run: () => block('```python\nprint("hello")\n```') }, { label: tr('數學式', 'Math'), icon: Sigma, run: () => block('$$\nT(n) = 2T(n/2) + O(n)\n$$') },
    { label: tr('表格', 'Table'), icon: Table, run: () => block(tr('| 欄位 | 說明 |\n| --- | --- |\n| A | 內容 |', '| Field | Notes |\n| --- | --- |\n| A | Content |')) }, { label: tr('流程圖', 'Flowchart'), icon: Workflow, run: () => block(tr('```mermaid\nflowchart LR\n  A[開始] --> B{條件}\n  B -->|是| C[結束]\n```', '```mermaid\nflowchart LR\n  A[Start] --> B{Condition}\n  B -->|yes| C[End]\n```')) },
    { label: tr('陣列圖', 'Array diagram'), icon: Rows3, run: () => block(tr('```diagram-array\n1 3 *5* 7 9 | 檢查中間的元素\n~1~ ~3~ ~5~ *7* 9 | 排除左半邊\n```', '```diagram-array\n1 3 *5* 7 9 | Check the middle element\n~1~ ~3~ ~5~ *7* 9 | Rule out the left half\n```')) },
    { label: tr('圖片', 'Image'), icon: Image, run: () => file.current?.click() }, { label: tr('知識連結', 'Link to a book'), icon: Link2, run: () => setLinking(true) },
  ]
  return (
    <div className="panel flex min-h-[34rem] flex-col overflow-hidden xl:h-[calc(100dvh-15rem)]">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line px-2 py-1">
        {tools.map(({ label, icon: Icon, run }) => <button key={label} type="button" disabled={layout === 'preview'} className="btn btn-ghost btn-icon size-9" aria-label={label} title={label} onMouseDown={(e) => e.preventDefault()} onClick={run}><Icon size={16} /></button>)}
        <div role="group" aria-label={tr('編輯器版面', 'Editor layout')} className="ml-auto flex gap-0.5">
          {([['write', tr('撰寫', 'Write')], ['split', tr('並排', 'Side by side')], ['preview', tr('預覽', 'Preview')]] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={layout === id} className={`btn btn-ghost min-h-9 px-2.5 ${id === 'split' ? 'hidden md:inline-flex' : ''}`} onClick={() => setLayout(id)}>{label}</button>)}
        </div>
      </div>
      <div className={`grid min-h-0 flex-1 ${layout === 'split' ? 'md:grid-cols-2' : ''}`}>
        {layout !== 'preview' && (
          <textarea ref={ref} aria-label={tr('章節內容（Markdown）', 'Chapter content (Markdown)')} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} placeholder={tr('用 Markdown 寫下這一章…', 'Write this chapter in Markdown…')}
            className="min-h-[28rem] w-full resize-none bg-surface p-5 font-mono text-[0.92rem] leading-relaxed outline-none xl:min-h-0"
            onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); void addImage(f).catch(toastError) } }}
            onKeyDown={(e) => {
              if (!(e.ctrlKey || e.metaKey)) return
              const k = e.key.toLowerCase()
              if (k === 'b') { e.preventDefault(); wrap('**', tr('重點', 'key point')) }
              if (k === 'i') { e.preventDefault(); wrap('*', tr('文字', 'text')) }
            }} />
        )}
        {layout !== 'write' && <div aria-label={tr('即時預覽', 'Live preview')} role="region" className={`min-h-0 min-w-0 overflow-auto p-5 ${layout === 'split' ? 'border-l border-line' : ''}`}>{preview.trim() ? <Markdown bookId={bookId}>{preview}</Markdown> : <p className="text-ink-3">{tr('預覽會出現在這裡', 'The preview appears here')}</p>}</div>}
      </div>
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { void addImage(e.target.files?.[0]).catch(toastError); e.target.value = '' }} />
      {linking && <BookPicker title={tr('連結到另一本書', 'Link to another book')} exclude={bookId} onClose={() => setLinking(false)} onPick={(b) => { setLinking(false); setTimeout(() => insert(`[[${b.slug}|${b.title}]]`)) }} />}
    </div>
  )
}

export function BookPicker({ title, exclude, filter, onPick, onClose }: { title: string; exclude?: string; filter?: (b: BookSummary) => boolean; onPick: (b: BookSummary) => void; onClose: () => void }) {
  const { books } = useStore()
  const [q, setQ] = useState('')
  const shown = books.filter((b) => b.id !== exclude && (!filter || filter(b)) && `${b.title} ${b.englishTitle}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 50)
  return (
    <Dialog label={title} onClose={onClose}>
      <DialogHeader title={title} onClose={onClose} />
      <div className="p-5">
        <input autoFocus aria-label={tr('搜尋書籍', 'Search books')} className="input" placeholder={tr('搜尋書籍', 'Search books')} value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="mt-3 max-h-80 overflow-auto">{shown.map((b) => <li key={b.id}><button type="button" className="w-full rounded-lg px-3 py-2 text-left hover:bg-sunken" onClick={() => onPick(b)}><span className="font-medium">{b.title}</span><span className="ml-2 text-sm text-ink-3">{subtitle(b.title, b.englishTitle)}</span></button></li>)}{shown.length === 0 && <li className="p-3 text-sm text-ink-3">{tr('找不到符合的書籍', 'No matching books')}</li>}</ul>
      </div>
    </Dialog>
  )
}
