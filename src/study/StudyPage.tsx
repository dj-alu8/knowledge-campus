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
  useTitle('個人書房')
  const { userData, bookById, progressOf, isCompleted, favoriteIds } = useStore()
  const [open, setOpen] = useState<string>()
  const recent = [...userData.progress].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).flatMap((p) => bookById.get(p.bookId) ?? [])
  const reading = recent.filter((b) => !isCompleted(b.id))
  const done = recent.filter((b) => isCompleted(b.id))
  const favorites = [...userData.favorites].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).flatMap((f) => bookById.get(f.bookId) ?? [])
  const notes = [...userData.notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).filter((n) => bookById.has(n.bookId))
  const marks = userData.bookmarks.filter((b) => bookById.has(b.bookId))
  const last = reading[0]
  const lastId = userData.progress.find((p) => p.bookId === last?.id)?.lastChapterId
  const lastChapter = last?.outline.find((c) => c.id === lastId)
  const preview = open ? bookById.get(open) : undefined
  const shelf = (title: string, books: BookSummary[]) => books.length > 0 && (
    <section className="mt-10"><h2 className="text-xl">{title}<span className="ml-2 font-sans text-sm font-normal text-ink-3">{books.length} 本</span></h2>
      <div className="mt-3 overflow-hidden rounded-t-lg"><div className="shelf-wall flex gap-6 overflow-x-auto px-5 pt-7">{books.map((b) => <BookObject key={b.id} book={b} className="w-24 sm:w-28" progress={progressOf(b.id)} completed={isCompleted(b.id)} favorite={favoriteIds.has(b.id)} onOpen={(x) => setOpen(x.id)} />)}</div><div className="shelf-plank" aria-hidden /></div>
    </section>
  )
  return (
    <>
      <TopBar crumbs={[{ label: '校園', to: '/' }, { label: '個人書房' }]} />
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <h1 className="text-3xl">個人書房</h1>
        <p className="mt-1 text-ink-2">{recent.length ? `讀過 ${recent.length} 本，其中 ${done.length} 本讀完，留下 ${notes.length} 則筆記。` : '你的閱讀足跡會留在這裡。'}</p>
        {last ? (
          <Link to={`/book/${last.slug}${lastChapter ? `?chapter=${lastChapter.id}` : ''}`} className="mt-6 flex items-center gap-5 rounded-2xl bg-moss-soft p-5 hover:shadow-lift sm:gap-7 sm:p-7">
            <span className="w-20 shrink-0 overflow-hidden rounded-r-md shadow-lift sm:w-28"><BookCover book={last} /></span>
            <span className="min-w-0 flex-1"><span className="text-sm text-moss-ink">接著讀</span><span className="block font-display text-2xl font-bold">{last.title}</span>{lastChapter && <span className="block text-ink-2">上次停在「{lastChapter.title}」</span>}<span className="mt-3 flex items-center gap-3 text-sm text-ink-2"><ProgressBar value={progressOf(last.id)} className="max-w-xs flex-1 bg-surface!" />{Math.round(progressOf(last.id) * 100)}%</span></span>
          </Link>
        ) : <div className="mt-6"><Empty title={done.length ? '目前沒有進行中的書' : '書桌還是空的'}><Link className="underline" to="/library">到圖書館挑一本</Link></Empty></div>}
        {shelf('正在閱讀', reading)}{shelf('收藏', favorites)}{shelf('已讀完', done)}
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <section><h2 className="text-xl">筆記</h2>
            {notes.length === 0 ? <p className="mt-2 text-ink-3">閱讀時打開「筆記」，就能隨手記下想法。</p> : <ul className="mt-3 grid gap-3 sm:grid-cols-2">{notes.map((n) => { const b = bookById.get(n.bookId)!; return <li key={n.id}><Link to={`/book/${b.slug}${n.chapterId ? `?chapter=${n.chapterId}` : ''}`} className="flex h-full flex-col rounded-xl bg-brass-soft p-4 hover:shadow-lift"><span className="line-clamp-6 whitespace-pre-wrap break-words text-[0.95rem]">{n.content}</span><span className="mt-auto pt-3 text-sm text-ink-2">《{b.title}》{formatDate(n.updatedAt)}</span></Link></li> })}</ul>}
          </section>
          <section><h2 className="text-xl">書籤</h2>
            {marks.length === 0 ? <p className="mt-2 text-ink-3">在目錄中點選書籤圖示，標記想再回來的章節。</p> : <ul className="mt-2 divide-y divide-line">{marks.map((m) => { const b = bookById.get(m.bookId)!; return <li key={m.id}><Link to={`/book/${b.slug}?chapter=${m.chapterId}`} className="block py-3 hover:underline"><span className="font-medium">{m.label}</span><span className="block text-sm text-ink-3">《{b.title}》</span></Link></li> })}</ul>}
          </section>
        </div>
        <p className="mt-12 text-sm text-ink-3">這些紀錄只存在目前的瀏覽器。<Link className="underline" to="/studio/data">下載備份</Link></p>
      </div>
      {preview && <BookPreview book={preview} onClose={() => setOpen(undefined)} />}
    </>
  )
}
