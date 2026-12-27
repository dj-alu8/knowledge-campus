import { tr, plural } from '@/core/i18n'
import { ChevronRight, Dices } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Empty, formatDate, ProgressBar, useTitle } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import { BookObject } from '@/library/BookObject'
import { BookPreview } from '@/library/BookPreview'

export default function StudyPage() {
  useTitle(tr('個人書房', 'Personal Study'))
  const { userData, bookById, progressOf, isCompleted, favoriteIds, account } = useStore()
  const [open, setOpen] = useState<string>()
  const recent = [...userData.progress].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).flatMap((p) => bookById.get(p.bookId) ?? [])
  const reading = recent.filter((b) => !isCompleted(b.id))
  const done = recent.filter((b) => isCompleted(b.id))
  const favorites = [...userData.favorites].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).flatMap((f) => bookById.get(f.bookId) ?? [])
  const notes = [...userData.notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).filter((n) => bookById.has(n.bookId))
  const marks = userData.bookmarks.filter((b) => bookById.has(b.bookId))
  const last = reading[0]
  const missed = userData.quiz.filter((q) => q.wrong).length
  const lastId = userData.progress.find((p) => p.bookId === last?.id)?.lastChapterId
  const lastChapter = last?.outline.find((c) => c.id === lastId)
  const preview = open ? bookById.get(open) : undefined
  const shelf = (title: string, books: BookSummary[]) => books.length > 0 && (
    <section className="mt-10"><h2 className="text-xl">{title}<span className="ml-2 font-sans text-sm font-normal text-ink-3">{books.length}{tr(' 本', ' books')}</span></h2>
      <div className="mt-3 overflow-hidden rounded-t-lg"><div className="shelf-wall flex gap-6 overflow-x-auto px-5 pt-7">{books.map((b) => <BookObject key={b.id} book={b} className="w-24 sm:w-28" progress={progressOf(b.id)} completed={isCompleted(b.id)} favorite={favoriteIds.has(b.id)} onOpen={(x) => setOpen(x.id)} />)}</div><div className="shelf-plank" aria-hidden /></div>
    </section>
  )
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('個人書房', 'Personal Study') }]} />
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <h1 className="text-3xl">{tr('個人書房', 'Personal Study')}</h1>
        <p className="mt-1 text-ink-2">{recent.length ? tr(`讀過 ${recent.length} 本，其中 ${done.length} 本讀完，留下 ${notes.length} 則筆記。`, `${plural(recent.length, 'book')} opened, ${done.length} finished, ${plural(notes.length, 'note')} written.`) : tr('你的閱讀足跡會留在這裡。', 'Your reading trail will stay here.')}</p>
        {last ? (
          <Link to={`/book/${last.slug}${lastChapter ? `?chapter=${lastChapter.id}` : ''}`} className="mt-6 flex items-center gap-5 rounded-2xl bg-moss-soft p-5 hover:shadow-lift sm:gap-7 sm:p-7">
            <span className="w-20 shrink-0 overflow-hidden rounded-r-md shadow-lift sm:w-28"><BookCover book={last} /></span>
            <span className="min-w-0 flex-1"><span className="text-sm text-moss-ink">{tr('接著讀', 'Up next')}</span><span className="block font-display text-2xl font-bold">{last.title}</span>{lastChapter && <span className="block text-ink-2">{tr('上次停在「', 'You stopped at “')}{lastChapter.title}{tr('」', '”')}</span>}<span className="mt-3 flex items-center gap-3 text-sm text-ink-2"><ProgressBar value={progressOf(last.id)} className="max-w-xs flex-1 bg-surface!" />{Math.round(progressOf(last.id) * 100)}%</span></span>
          </Link>
        ) : <div className="mt-6"><Empty title={done.length ? tr('目前沒有進行中的書', 'Nothing in progress right now') : tr('書桌還是空的', 'The desk is still empty')}><Link className="underline" to="/library">{tr('到圖書館挑一本', 'Pick one from the library')}</Link></Empty></div>}
        <Link to="/quiz" className="panel mt-4 flex items-center gap-4 p-4 hover:shadow-lift"><Dices size={22} aria-hidden className="shrink-0 text-moss-ink" /><span className="flex-1"><span className="block font-semibold">{tr('知識小測驗', 'Quick Quiz')}</span><span className="text-sm text-ink-2">{missed ? tr(`有 ${missed} 題答錯過，可以再試一次。`, `${plural(missed, 'missed question')} to try again.`) : tr('用標誌、行車方向、世界遺產與歷史疆界複習幾分鐘。', 'A few minutes of recall on road signs, driving sides, World Heritage and historical borders.')}</span></span><ChevronRight size={18} aria-hidden /></Link>
        {shelf(tr('正在閱讀', 'Reading now'), reading)}{shelf(tr('收藏', 'Favorites'), favorites)}{shelf(tr('已讀完', 'Finished'), done)}
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <section><h2 className="text-xl">{tr('筆記', 'Notes')}</h2>
            {notes.length === 0 ? <p className="mt-2 text-ink-3">{tr('閱讀時打開「筆記」，就能隨手記下想法。', 'Open “Notes” while reading to jot down a thought.')}</p> : <ul className="mt-3 grid gap-3 sm:grid-cols-2">{notes.map((n) => { const b = bookById.get(n.bookId)!; return <li key={n.id}><Link to={`/book/${b.slug}${n.chapterId ? `?chapter=${n.chapterId}` : ''}`} className="flex h-full flex-col rounded-xl bg-brass-soft p-4 hover:shadow-lift"><span className="line-clamp-6 whitespace-pre-wrap break-words text-[0.95rem]">{n.content}</span><span className="mt-auto pt-3 text-sm text-ink-2">{tr('《', '“')}{b.title}{tr('》', '”')}{formatDate(n.updatedAt)}</span></Link></li> })}</ul>}
          </section>
          <section><h2 className="text-xl">{tr('書籤', 'Bookmarks')}</h2>
            {marks.length === 0 ? <p className="mt-2 text-ink-3">{tr('在目錄中點選書籤圖示，標記想再回來的章節。', 'Use the bookmark icon in the contents to mark chapters you want to return to.')}</p> : <ul className="mt-2 divide-y divide-line">{marks.map((m) => { const b = bookById.get(m.bookId)!; return <li key={m.id}><Link to={`/book/${b.slug}?chapter=${m.chapterId}`} className="block py-3 hover:underline"><span className="font-medium">{m.label}</span><span className="block text-sm text-ink-3">{tr('《', '“')}{b.title}{tr('》', '”')}</span></Link></li> })}</ul>}
          </section>
        </div>
        <p className="mt-12 text-sm text-ink-3"><Link className="underline" to="/history">{tr('查看完整讀書紀錄', 'View the full reading history')}</Link>{tr('。', '. ')}{account.user ? tr(`這些紀錄屬於帳號「${account.user.username}」，存在執行知識校園的電腦上。`, `These records belong to the account “${account.user.username}” on the computer running Knowledge Campus. `) : tr('這些紀錄只存在目前的瀏覽器。', 'These records exist only in this browser. ')}<Link className="underline" to="/studio/data">{tr('下載備份', 'Download a backup')}</Link></p>
      </div>
      {preview && <BookPreview book={preview} onClose={() => setOpen(undefined)} />}
    </>
  )
}
