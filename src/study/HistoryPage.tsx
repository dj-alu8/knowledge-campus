import { locale, plural, tr } from '@/core/i18n'
import { Link } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Empty, formatDate, ProgressBar, useTitle } from '@/app/ui'
import { useStore } from '@/data/store'

const dateTime = (iso: string) => new Date(iso).toLocaleString(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

/** 讀書紀錄：每本打開過的書、何時開始、最近一次讀到哪一章 */
export default function HistoryPage() {
  useTitle(tr('讀書紀錄', 'Reading history'))
  const { userData, bookById, progressOf, account } = useStore()
  const rows = [...userData.progress]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .flatMap((p) => {
      const book = bookById.get(p.bookId)
      if (!book) return []
      const read = new Set(p.readChapterIds)
      return [{ p, book, chapter: book.outline.find((c) => c.id === (p.lastChapterId ?? p.readChapterIds.at(-1))), readCount: book.outline.filter((c) => read.has(c.id)).length }]
    })
  const finished = rows.filter((r) => r.p.completedAt).length
  const owner = account.user ? tr(`帳號「${account.user.username}」`, `the account “${account.user.username}”`) : tr('這個瀏覽器', 'this browser')
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('個人書房', 'Personal Study'), to: '/study' }, { label: tr('讀書紀錄', 'Reading history') }]} />
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <h1 className="text-3xl">{tr('讀書紀錄', 'Reading history')}</h1>
        <p className="mt-1 text-ink-2">{rows.length
          ? tr(`${owner}讀過 ${rows.length} 本書，其中 ${finished} 本已讀完。`, `${owner[0].toUpperCase()}${owner.slice(1)} has opened ${plural(rows.length, 'book')} and finished ${finished}.`)
          : tr(`${owner}還沒有讀書紀錄。`, `There is no reading history in ${owner} yet.`)}</p>
        {rows.length === 0 ? <div className="mt-6"><Empty title={tr('還沒有打開過任何一本書', 'No book has been opened yet')}><Link className="underline" to="/library">{tr('到圖書館挑一本', 'Pick one from the library')}</Link></Empty></div> : (
          <ol className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface" aria-label={tr('讀過的書', 'Books read')}>
            {rows.map(({ p, book, chapter, readCount }) => (
              <li key={p.bookId} className="grid gap-x-6 gap-y-1 p-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <div className="min-w-0">
                  <Link to={`/book/${book.slug}${chapter ? `?chapter=${chapter.id}` : ''}`} className="font-display text-lg font-bold hover:underline">{book.title}</Link>
                  <p className="text-sm text-ink-2">{chapter ? tr(`最近讀到「${chapter.title}」`, `Last read: “${chapter.title}”`) : tr('尚未讀到任何章節', 'No chapter read yet')}</p>
                  <p className="mt-1 text-sm text-ink-3">{tr('開始於 ', 'Started ')}{formatDate(p.startedAt)}{tr('，最近一次在 ', ', last read ')}<time dateTime={p.updatedAt}>{dateTime(p.updatedAt)}</time>{p.completedAt && tr(`，${formatDate(p.completedAt)} 讀完`, `, finished ${formatDate(p.completedAt)}`)}</p>
                </div>
                <div className="flex items-center gap-3 text-sm text-ink-2 sm:flex-col sm:items-stretch sm:justify-center">
                  <ProgressBar value={progressOf(book.id)} className="flex-1 sm:flex-none" />
                  <span className="shrink-0 tabular-nums">{p.completedAt ? tr('已讀完', 'Finished') : tr(`${readCount} / ${book.outline.length} 章`, `${readCount} / ${book.outline.length} chapters`)}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
        {account.available && !account.user && <p className="mt-8 text-sm text-ink-3">{tr('這些紀錄只存在這個瀏覽器。', 'These records exist only in this browser. ')}<Link className="underline" to="/account">{tr('登入帳號', 'Sign in')}</Link>{tr('後，手機與電腦可以共用同一份紀錄。', ' to share one history between your phone and computer.')}</p>}
      </div>
    </>
  )
}
