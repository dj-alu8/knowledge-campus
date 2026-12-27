import { tr, plural } from '@/core/i18n'
import { FileUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast, toastError } from '@/app/ui'
import { stillAt } from '@/app/url'
import { TYPE_LABELS } from '@/core/labels'
import type { ImportResolution } from '@/data/repository'
import { useStore } from '@/data/store'
import { parseImportFiles, parseImportText, type ParsedImport } from '@/data/transfer'
import { DropZone, Field } from './fields'
import { RestorePreview } from './RestorePreview'
import { StudioLayout } from './StudioLayout'

const RESOLUTION: Record<ImportResolution, string> = { create: tr('新增', 'Add'), overwrite: tr('覆蓋現有版本', 'Overwrite the current version'), copy: tr('另存副本', 'Save as a copy'), skip: tr('略過', 'Skip') }

/** 處理途中使用者可能已前往他頁，完成後不可把人拉回來。以網址判斷：新頁載入期間舊頁仍會掛載。 */
const stillHere = () => stillAt('/studio/import')

export default function ImportPage() {
  const { knowledge, bookById } = useStore()
  const navigate = useNavigate()
  const [parsed, setParsed] = useState<ParsedImport>()
  const [choice, setChoice] = useState<Record<number, ImportResolution>>({})
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const take = (p: Promise<ParsedImport> | ParsedImport) => void Promise.resolve(p).then((r) => { setParsed(r); setChoice({}) }, toastError)

  const items = useMemo(() => {
    const seen = new Set<string>()
    return (parsed?.candidates ?? []).map((c, i) => {
      const exists = !!c.book && (bookById.has(c.book.id) || seen.has(c.book.id))
      if (c.book) seen.add(c.book.id)
      return { ...c, i, exists, resolution: choice[i] ?? (exists ? ('skip' as const) : ('create' as const)) }
    })
  }, [parsed, bookById, choice])
  const valid = items.filter((x) => x.book)
  const todo = valid.filter((x) => x.resolution !== 'skip')

  const run = async () => {
    setBusy(true)
    try {
      const r = await knowledge.import(valid.map((x) => ({ book: x.book!, resolution: x.resolution })), parsed!.collections)
      toast(tr(`匯入完成：新增 ${r.created} 本、覆蓋 ${r.overwritten} 本、略過 ${r.skipped} 本`, `Import finished: ${r.created} added, ${r.overwritten} overwritten, ${r.skipped} skipped`))
      if (stillHere()) navigate(r.ids.length === 1 ? `/studio/edit/${r.ids[0]}` : '/studio')
    } catch (e) { toastError(e) } finally { setBusy(false) }
  }
  return (
    <StudioLayout title={tr('匯入', 'Import')} intro={tr('匯入前會先檢查格式並讓你預覽，確認後才會寫入。', 'Files are checked and previewed first. Nothing is written until you confirm.')}>
      <DropZone accept=".md,.markdown,.json,.geojson" onFiles={(f) => f.length && take(parseImportFiles(f))}><FileUp className="mx-auto text-moss" aria-hidden /><p className="mt-2 font-semibold">{tr('拖放檔案到這裡，或點擊選擇', 'Drop files here, or click to choose')}</p><p className="text-sm text-ink-2">{tr('支援 Markdown（含 front matter）、單書 JSON、匯出包、完整備份，以及歷史疆界、路線與地點的 GeoJSON，可一次選多個檔案', 'Supports Markdown (with front matter), single-book JSON, export bundles, full backups, and GeoJSON for historical boundaries, routes and places. You can choose several files at once')}</p></DropZone>
      <details className="mt-4"><summary className="text-sm text-ink-2">{tr('或直接貼上內容', 'Or paste the content')}</summary>
        <div className="mt-3" data-unsaved={!!text.trim()}><Field label={tr('Markdown 或 JSON', 'Markdown or JSON')}><textarea spellCheck={false} className="input min-h-48 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={tr('---\ntitle: 二元搜尋\nenglishTitle: Binary Search\ntype: algorithm\n---\n\n# 快速理解 {#quick-insight level=1}\n', '---\ntitle: Binary Search\nenglishTitle: Binary Search\ntype: algorithm\n---\n\n# Quick Insight {#quick-insight level=1}\n')} /></Field><button type="button" className="btn mt-2" disabled={!text.trim()} onClick={() => take(parseImportText(/^\s*[[{]/.test(text) ? 'pasted.json' : 'pasted.md', text.trimStart()))}>{tr('檢查內容', 'Check content')}</button></div>
      </details>
      <p className="mt-4 text-sm text-ink-3">{tr('需要格式範例？請參考專案中 content/schema 的 book-template.md 與 book-template.json，或先在', 'Need a format example? See book-template.md and book-template.json under content/schema in the project, or export a book from the ')}<Link className="underline" to="/studio">{tr('書籍列表', 'book list')}</Link>{tr('匯出一本書。', '.')}</p>

      {parsed?.backup && <RestorePreview key={parsed.backup.exportedAt} incoming={parsed.backup} onDone={() => { if (stillHere()) navigate('/studio') }} />}
      {items.length > 0 && (
        <section className="mt-7" aria-label={tr('匯入預覽', 'Import preview')}>
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">{tr('匯入預覽', 'Import preview')}</h2><p className="text-sm text-ink-2">{valid.length}{tr(' 本可匯入', ' ready to import')}{tr(`：新增 ${valid.filter((x) => x.resolution === 'create' || x.resolution === 'copy').length} 本、覆蓋 ${valid.filter((x) => x.resolution === 'overwrite').length} 本、略過 ${valid.length - todo.length} 本`, `: ${valid.filter((x) => x.resolution === 'create' || x.resolution === 'copy').length} to add, ${valid.filter((x) => x.resolution === 'overwrite').length} to overwrite, ${valid.length - todo.length} to skip`)}{items.length > valid.length && tr(`，${items.length - valid.length} 份有問題`, `, ${items.length - valid.length} with problems`)}{parsed!.collections.length > 0 && tr(`，附帶 ${parsed!.collections.length} 個館藏設定`, `, with ${plural(parsed!.collections.length, 'collection setting')}`)}</p></div>
          <ul className="panel mt-3 divide-y divide-line">
            {items.map((x) => (
              <li key={x.i} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold">{x.book?.title ?? x.source}</p>
                  {x.book ? <p className="text-sm text-ink-2">{TYPE_LABELS[x.book.type]}{tr('，', ', ')}{tr(`${x.book.chapters.length} 章，來自 `, `${plural(x.book.chapters.length, 'chapter')}, from `)}{x.source}{x.exists && <span className="ml-2 font-medium text-brass-ink">{tr('已有相同 ID 的書', 'A book with the same ID exists')}</span>}</p>
                    : <ul role="alert" className="mt-1 list-disc pl-5 text-sm text-coral-ink">{x.errors.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}</ul>}
                </div>
                {x.book && <select aria-label={tr(`處理方式 ${x.book.title}`, `Action for ${x.book.title}`)} className="input w-auto" value={x.resolution} onChange={(e) => setChoice({ ...choice, [x.i]: e.target.value as ImportResolution })}>{(x.exists ? (['skip', 'overwrite', 'copy'] as const) : (['create', 'skip'] as const)).map((r) => <option key={r} value={r}>{RESOLUTION[r]}</option>)}</select>}
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-primary mt-4" disabled={busy || !todo.length} onClick={() => void run()}>{tr(`匯入 ${todo.length} 本`, `Import ${plural(todo.length, 'book')}`)}</button>
        </section>
      )}
    </StudioLayout>
  )
}
