import { subtitle, tr } from '@/core/i18n'
import { BookOpen, Heart, Pencil, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Dialog, DifficultyMark, ProgressBar, toastError } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import { headlineTime, spaceComplexity, TYPE_LABELS } from '@/core/labels'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'

/** 從書架取下後翻開的預覽 */
export function BookPreview({ book, onClose }: { book: BookSummary; onClose: () => void }) {
  const { user, favoriteIds, progressOf, isCompleted, collections } = useStore()
  const navigate = useNavigate()
  const favorite = favoriteIds.has(book.id)
  const progress = progressOf(book.id)
  const shelves = collections.flatMap((c) => c.shelves.filter((s) => book.categoryIds.includes(s.id)).map((s) => ({ ...s, to: `/library/${c.id}?shelf=${encodeURIComponent(s.id)}` })))
  const facts = [
    [tr('時間複雜度', 'Time complexity'), headlineTime(book)], [tr('空間複雜度', 'Space complexity'), spaceComplexity(book)], [tr('類型', 'Type'), TYPE_LABELS[book.type]],
  ].filter(([, v]) => v)
  return (
    <Dialog label={tr(`${book.title} 預覽`, `Preview of ${book.title}`)} onClose={onClose} className="w-[min(94vw,56rem)]">
      <div className="relative grid md:grid-cols-[25rem_1fr]">
        <button type="button" className="btn btn-ghost btn-icon absolute right-3 top-3 z-20" onClick={onClose} aria-label={tr('關閉', 'Close')}><X size={18} /></button>
        <div className="open-book grid place-items-center overflow-hidden bg-sunken px-4 py-8" aria-hidden>
          <div className="relative w-36 translate-x-1/2 md:w-44">
            <div className="flex aspect-[3/4] flex-col justify-center rounded-r-md bg-[#fbf6e8] p-4 text-[#3a3226] shadow-lift">
              <p className="font-display text-[0.95rem] font-bold leading-relaxed md:text-[1.05rem]">{book.coreIdea || book.title}</p>
            </div>
            <div className="open-cover absolute inset-0 overflow-visible"><BookCover book={book} className="h-full rounded-r-md shadow-lift" /></div>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-6 md:pr-8 md:pt-8">
          <div className="pr-10">
            <h2 className="text-2xl">{book.title}</h2>
            {subtitle(book.title, book.englishTitle) && <p className="text-ink-2">{book.englishTitle}</p>}
          </div>
          {book.coreIdea && <p className="font-display text-lg font-bold leading-relaxed text-moss-ink">{book.coreIdea}</p>}
          {book.summary && <p className="text-[0.95rem] text-ink-2">{book.summary}</p>}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div><dt className="text-ink-3">{tr('難度', 'Difficulty')}</dt><dd><DifficultyMark value={book.difficulty} /></dd></div>
            {facts.map(([k, v]) => <div key={k}><dt className="text-ink-3">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          {shelves.length > 0 && (
            <p className="text-sm text-ink-2">{tr('收錄於', 'Shelved in')}{shelves.map((s) => <Link key={s.id} to={s.to} onClick={onClose} className="ml-2 underline underline-offset-4 hover:text-ink">{s.name}</Link>)}</p>
          )}
          {book.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{book.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>}
          {progress > 0 && (
            <div className="flex items-center gap-3 text-sm text-ink-2"><ProgressBar value={progress} className="flex-1" />{isCompleted(book.id) ? tr('已讀完', 'Finished') : tr(`已讀 ${Math.round(progress * 100)}%`, `${Math.round(progress * 100)}% read`)}</div>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <button type="button" autoFocus className="btn btn-primary px-5" onClick={() => navigate(`/book/${book.slug}`)}><BookOpen size={17} />{progress > 0 && !isCompleted(book.id) ? tr('繼續閱讀', 'Continue reading') : tr('開始閱讀', 'Start reading')}</button>
            <button type="button" className="btn" aria-pressed={favorite} onClick={() => void user.toggleFavorite(book.id).catch(toastError)}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} />{favorite ? tr('已收藏', 'In favorites') : tr('收藏', 'Add to favorites')}</button>
            <Link to={`/studio/edit/${book.id}`} className="btn btn-ghost"><Pencil size={16} />{tr('編輯', 'Edit')}</Link>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
