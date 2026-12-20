import { FileUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { confirmDialog, toast, toastError } from '@/app/ui'
import { TYPE_LABELS } from '@/core/labels'
import type { ImportResolution } from '@/data/repository'
import { useStore } from '@/data/store'
import { parseImportFiles, parseImportText, type ParsedImport } from '@/data/transfer'
import { DropZone, Field } from './fields'
import { StudioLayout } from './StudioLayout'

const RESOLUTION: Record<ImportResolution, string> = { create: '新增', overwrite: '覆蓋現有版本', copy: '另存副本', skip: '略過' }

/** 處理途中使用者可能已前往他頁，完成後不可把人拉回來。以網址判斷：新頁載入期間舊頁仍會掛載。 */
const stillHere = () => window.location.hash.startsWith('#/studio/import')

export default function ImportPage() {
  const { knowledge, backup, bookById } = useStore()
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
      toast(`匯入完成：新增 ${r.created} 本、覆蓋 ${r.overwritten} 本、略過 ${r.skipped} 本`)
      if (stillHere()) navigate(r.ids.length === 1 ? `/studio/edit/${r.ids[0]}` : '/studio')
    } catch (e) { toastError(e) } finally { setBusy(false) }
  }
  const restore = async (mode: 'merge' | 'replace') => {
    if (mode === 'replace' && !(await confirmDialog({ title: '以備份取代目前資料？', body: '這個瀏覽器中的自建書籍、修改、筆記與進度都會先被清除，再寫入備份內容。', action: '清除並還原', danger: true }))) return
    await backup.restoreBackup(parsed!.backup!, mode)
    toast('備份已還原')
    if (stillHere()) navigate('/studio')
  }
  return (
    <StudioLayout title="匯入" intro="匯入前會先檢查格式並讓你預覽，確認後才會寫入。">
      <DropZone accept=".md,.markdown,.json" onFiles={(f) => f.length && take(parseImportFiles(f))}><FileUp className="mx-auto text-moss" aria-hidden /><p className="mt-2 font-semibold">拖放檔案到這裡，或點擊選擇</p><p className="text-sm text-ink-2">支援 Markdown（含 front matter）、單書 JSON、匯出包與完整備份，可一次選多個檔案</p></DropZone>
      <details className="mt-4"><summary className="text-sm text-ink-2">或直接貼上內容</summary>
        <div className="mt-3"><Field label="Markdown 或 JSON"><textarea spellCheck={false} className="input min-h-48 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={'---\ntitle: 二元搜尋\nenglishTitle: Binary Search\ntype: algorithm\n---\n\n# 快速理解 {#quick-insight level=1}\n'} /></Field><button type="button" className="btn mt-2" disabled={!text.trim()} onClick={() => take(parseImportText(/^\s*[[{]/.test(text) ? 'pasted.json' : 'pasted.md', text.trimStart()))}>檢查內容</button></div>
      </details>
      <p className="mt-4 text-sm text-ink-3">需要格式範例？請參考專案中 content/schema 的 book-template.md 與 book-template.json，或先在<Link className="underline" to="/studio">書籍列表</Link>匯出一本書。</p>

      {parsed?.backup && (
        <section className="panel mt-7 p-5" aria-label="備份內容"><h2 className="text-xl">這是一份完整備份</h2>
          <p className="mt-1 text-ink-2">建立於 {new Date(parsed.backup.exportedAt).toLocaleString('zh-TW')}：自建書籍 {parsed.backup.customBooks.length}、內建修改 {parsed.backup.overrides.length}、館藏 {parsed.backup.collections.length}、筆記 {parsed.backup.userData.notes.length}、收藏 {parsed.backup.userData.favorites.length}、閱讀進度 {parsed.backup.userData.progress.length}</p>
          <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={() => void restore('merge').catch(toastError)}>合併到目前資料</button><button type="button" className="btn btn-danger" onClick={() => void restore('replace').catch(toastError)}>取代目前資料</button></div>
        </section>
      )}
      {items.length > 0 && (
        <section className="mt-7" aria-label="匯入預覽">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">匯入預覽</h2><p className="text-sm text-ink-2">{valid.length} 本可匯入{items.length > valid.length && `，${items.length - valid.length} 份有問題`}{parsed!.collections.length > 0 && `，附帶 ${parsed!.collections.length} 個館藏設定`}</p></div>
          <ul className="panel mt-3 divide-y divide-line">
            {items.map((x) => (
              <li key={x.i} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold">{x.book?.title ?? x.source}</p>
                  {x.book ? <p className="text-sm text-ink-2">{TYPE_LABELS[x.book.type]}，{x.book.chapters.length} 章，來自 {x.source}{x.exists && <span className="ml-2 font-medium text-brass-ink">已有相同 ID 的書</span>}</p>
                    : <ul role="alert" className="mt-1 list-disc pl-5 text-sm text-coral-ink">{x.errors.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}</ul>}
                </div>
                {x.book && <select aria-label={`處理方式 ${x.book.title}`} className="input w-auto" value={x.resolution} onChange={(e) => setChoice({ ...choice, [x.i]: e.target.value as ImportResolution })}>{(x.exists ? (['skip', 'overwrite', 'copy'] as const) : (['create', 'skip'] as const)).map((r) => <option key={r} value={r}>{RESOLUTION[r]}</option>)}</select>}
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-primary mt-4" disabled={busy || !todo.length} onClick={() => void run()}>匯入 {todo.length} 本</button>
        </section>
      )}
    </StudioLayout>
  )
}
