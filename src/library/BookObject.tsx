import { subtitle, tr } from '@/core/i18n'
import { Check, Heart } from 'lucide-react'
import { memo } from 'react'
import { BookCover } from '@/covers/BookCover'
import type { BookSummary } from '@/core/schema'
import { ProgressBar } from '@/app/ui'

/** 書架上的一本書：正面封面 + 右側書頁厚度，滑過時向外抽出 */
export const BookObject = memo(function BookObject({ book, progress = 0, completed, favorite, onOpen, className = 'w-28 sm:w-32' }: {
  book: BookSummary; progress?: number; completed?: boolean; favorite?: boolean; onOpen: (b: BookSummary) => void; className?: string
}) {
  return (
    <button type="button" onClick={() => onOpen(book)} title={book.coreIdea} aria-label={[book.title, subtitle(book.title, book.englishTitle)].filter(Boolean).join(tr('，', ', '))} className={`book relative shrink-0 snap-start ${className}`}>
      <span className="book-body block">
        <span className="book-face block"><BookCover book={book} /></span>
        <span className="book-edge" aria-hidden />
        {(favorite || completed) && (
          <span className="absolute -top-1.5 right-1.5 z-10 flex gap-1">
            {favorite && <span className="grid h-7 w-5 place-items-start rounded-b-sm bg-coral pl-[3px] pt-2 text-white shadow-soft"><Heart size={14} fill="currentColor" aria-label={tr('已收藏', 'In favorites')} /></span>}
            {completed && <span className="grid h-7 w-5 place-items-start rounded-b-sm bg-moss pl-[3px] pt-2 text-on-moss shadow-soft"><Check size={14} strokeWidth={3} aria-label={tr('已讀完', 'Finished')} /></span>}
          </span>
        )}
      </span>
      {progress > 0 && !completed && <ProgressBar value={progress} className="absolute inset-x-2 bottom-1.5 z-10 bg-black/40!" />}
    </button>
  )
})
