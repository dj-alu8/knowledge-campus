import { language, tr, plural } from '@/core/i18n'
import { FolderDown } from 'lucide-react'
import { useState } from 'react'
import { toast, toastError } from '@/app/ui'
import { useStore } from '@/data/store'
import { isGenerated } from '@/data/repo-export'

/** 把自建或修改過的書匯出成 content/ 目錄結構 */
export function RepoExport() {
  const { books, collections, knowledge } = useStore()
  const own = books.filter((b) => b.origin !== 'builtin').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const [choice, setChoice] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const on = (b: (typeof own)[number]) => choice[b.id] ?? !isGenerated(b)
  const chosen = own.filter(on)
  const some = (f: (b: (typeof own)[number]) => boolean) => chosen.some(f)

  const run = async () => {
    setBusy(true)
    try {
      const [{ buildRepoFiles, missingTargets }, { downloadZip }] = await Promise.all([import('@/data/repo-export'), import('@/data/transfer')])
      const full = (await Promise.all(chosen.map((b) => knowledge.getById(b.id)))).filter((b) => b !== null)
      const files = buildRepoFiles(full, collections.filter((c) => c.origin !== 'builtin').map(({ origin: _o, ...c }) => c))
      downloadZip(`knowledge-campus-repo-${new Date().toISOString().slice(0, 10)}.zip`, files)
      const missing = missingTargets(full, own.filter((b) => b.origin === 'custom'))
      if (missing.length) toast(tr(`已匯出，但有連結指向沒有一起匯出的書：${missing.slice(0, 5).join('、')}`, `Exported, but some links point to books that were not included: ${missing.slice(0, 5).join(', ')}`), { tone: 'error' })
      else toast(tr(`已匯出 ${full.length} 本書`, `${plural(full.length, 'book')} exported`))
    } catch (e) { toastError(e) } finally { setBusy(false) }
  }

  return (
    <section className="mt-8" aria-label={tr('匯出為 Repo 格式', 'Export in repo format')}>
      <h2 className="text-xl">{tr('匯出為 Repo 格式（ZIP）', 'Export in repo format (ZIP)')}</h2>
      <p className="mt-1 text-ink-2">{tr('把自建與修改過的書打包成 content/books/<id>/book.md，內嵌圖片會拆成 assets 檔案，用到的自訂館藏也會附上。在專案根目錄解壓，執行 npm run validate 檢查後就能 commit。', 'Packs the books you wrote or edited as content/books/<id>/book.md. Embedded images become files under assets, and any custom collections they use are included. Unzip it in the project root, run npm run validate, then commit.')}</p>
      {!own.length ? <p className="mt-3 text-sm text-ink-3">{tr('還沒有自建或修改過的書。', 'You have not written or edited any books yet.')}</p> : <>
        <ul className="panel mt-3 max-h-80 divide-y divide-line overflow-y-auto">
          {own.map((b) => (
            <li key={b.id}><label className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2">
              <input type="checkbox" checked={on(b)} onChange={(e) => setChoice({ ...choice, [b.id]: e.target.checked })} />
              <span className="min-w-0 flex-1"><span className="font-medium">{b.title}</span><span className="block break-all text-sm text-ink-3">{b.id}</span></span>
              <span className="flex flex-wrap justify-end gap-1.5">
                {b.status === 'draft' && <span className="chip bg-brass-soft text-brass-ink">{tr('草稿', 'Draft')}</span>}
                <span className="chip">{b.origin === 'custom' ? tr('自建', 'Yours') : tr('已修改', 'Edited')}</span>
              </span>
            </label></li>
          ))}
        </ul>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-2">
          {own.some(isGenerated) && <li>{tr('歷史、交通與景觀的內建書由 content 下的 YAML 產生，直接放進專案會變成重複的 ID，因此預設不勾選。請改到對應的 YAML 檔修改。', 'Built-in history, traffic and landmark books are generated from YAML under content. Adding them as folders would duplicate their IDs, so they are not selected by default. Edit the matching YAML file instead.')}</li>}
          {some((b) => b.origin === 'override') && <li>{tr('修改過的內建書多半已有英文版，請同步更新專案裡的 book.en.md。', 'Most edited built-in books already have an English version. Update book.en.md in the project to match.')}{language === 'en' && ' book.md is the Chinese version, so do not overwrite it with a book you edited in English.'}</li>}
          {some((b) => b.origin === 'custom') && <li>{tr('自建書還沒有英文版，單元測試會要求內建書都有 book.en.md。', 'Books you wrote have no English version yet, and the unit tests expect every built-in book to have a book.en.md.')}</li>}
        </ul>
        <button type="button" className="btn btn-primary mt-3" disabled={busy || !chosen.length} onClick={() => void run()}><FolderDown size={16} />{tr(`匯出為 Repo 格式（${chosen.length}）`, `Export in repo format (${chosen.length})`)}</button>
      </>}
    </section>
  )
}
