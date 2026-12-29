import { isChinese, language, tr } from '@/core/i18n'
import { ArrowRight, ExternalLink, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BookCover } from '@/covers/BookCover'
import { collectRelated, type RelatedLink } from '@/core/relationships'
import type { BookSummary, KnowledgeBook } from '@/core/schema'
import { useStore } from '@/data/store'

/** 一組關聯先列出的數量；多很多時才收起，避免只藏一兩本 */
const SHOWN = 6

export function RelatedBooks({ book }: { book: KnowledgeBook }) {
  const { published } = useStore()
  const [open, setOpen] = useState<string[]>([])
  const groups = new Map<string, RelatedLink<BookSummary>[]>()
  for (const l of collectRelated(book.id, published)) groups.set(l.label, [...(groups.get(l.label) ?? []), l])
  if (!groups.size) return null
  return (
    <section aria-labelledby="related-title" className="mt-14">
      <h2 id="related-title" className="text-2xl">{tr('接著可以讀', 'Read next')}</h2>
      {[...groups].map(([label, links]) => (
        <div key={label} className="mt-5">
          <h3 className="text-base text-ink-2">{label}</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {(links.length > SHOWN * 2 && !open.includes(book.id + label) ? links.slice(0, SHOWN) : links).map((l, i) => (
              <li key={i}>
                {l.book ? (
                  <Link to={`/book/${l.book.slug}`} className="group flex h-full items-center gap-3 rounded-xl border border-line bg-surface p-3 hover:shadow-lift">
                    <span className="w-12 shrink-0 overflow-hidden rounded-sm shadow-soft"><BookCover book={l.book} /></span>
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{l.book.title}</span><span className="line-clamp-2 text-sm text-ink-2">{l.note ?? l.book.coreIdea}</span></span>
                    <ArrowRight size={16} className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                ) : (
                  <Link to={`/studio/new?title=${encodeURIComponent(l.placeholder ?? '')}`} className="flex h-full items-center gap-3 rounded-xl border border-dashed border-line p-3 text-ink-2 hover:bg-sunken">
                    <span className="min-w-0 flex-1"><span className="block font-medium">{l.placeholder}</span><span className="text-sm">{l.note ?? tr('尚未收錄，點此新增這本書', 'Not in the library yet. Select to add this book')}</span></span><Plus size={16} aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ul>
          {links.length > SHOWN * 2 && !open.includes(book.id + label) && <button type="button" className="btn mt-3" onClick={() => setOpen([...open, book.id + label])}>{tr(`顯示全部 ${links.length} 本`, `Show all ${links.length}`)}</button>}
        </div>
      ))}
    </section>
  )
}

export function References({ book }: { book: KnowledgeBook }) {
  if (!book.references.length) return null
  return (
    <section aria-labelledby="refs-title" className="mt-14">
      <h2 id="refs-title" className="text-2xl">{tr('參考資料', 'References')}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-[0.95rem]">
        {book.references.map((r, i) => (
          <li key={i}>
            {r.authors && `${r.authors}. `}{r.url ? <a href={r.url} target="_blank" rel="noreferrer noopener" className="font-medium underline underline-offset-4"><span lang={language === 'en' && isChinese(r.title) ? 'zh-Hant' : undefined}>{r.title}</span><ExternalLink size={13} className="ml-1 inline" aria-label={tr('（另開視窗）', ' (opens in a new window)')} /></a> : <span className="font-medium">{r.title}</span>}
            {(r.source || r.year) && <span className="text-ink-2">. {[r.source?.replace(/ \(abstract\)$/, tr('（摘要）', ' (abstract)')), r.year ?? (r.verified && tr('原始頁面未標示年份', 'no date given'))].filter(Boolean).join(', ')}</span>}
            {!r.verified && <span className="chip ml-2 bg-brass-soft text-brass-ink" title={tr('這筆書目資料尚未查證', 'This citation has not been verified yet')}>{tr('待確認', 'Unverified')}</span>}
          </li>
        ))}
      </ol>
      {book.lastReviewed && <p className="mt-4 text-sm text-ink-3">{tr('最後查核日期：', 'Last reviewed: ')}<time dateTime={book.lastReviewed}>{book.lastReviewed}</time></p>}
    </section>
  )
}
