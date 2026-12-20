import { locale, subtitle, tr } from '@/core/i18n'
import { ArrowDown, ArrowUp, Heart, Plus } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Dialog, DialogHeader, DifficultyMark, ProgressBar, toastError } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import { classifyComplexity, COMPLEXITY_CLASSES, headlineTime, metadataFacts, spaceComplexity, timeComplexity, TYPE_LABELS } from '@/core/labels'
import { DIFFICULTIES, type BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import { BookObject } from './BookObject'

export interface ViewProps { books: BookSummary[]; onOpen: (b: BookSummary) => void }

/* ---------- 書架 ---------- */
export interface ShelfRow { key: string; name: string; english?: string; description?: string; href?: string; addHref?: string; books: BookSummary[] }

export function BookcaseView({ rows, onOpen }: { rows: ShelfRow[]; onOpen: ViewProps['onOpen'] }) {
  const { progressOf, isCompleted, favoriteIds } = useStore()
  const filled = rows.filter((r) => r.books.length)
  const empty = rows.filter((r) => !r.books.length)
  return (
    <>
      {filled.length > 0 && (
        <div className="shelf-frame">
          {filled.map((r) => (
            <section key={r.key} id={`shelf-${r.key}`} aria-label={r.name} style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 270px' }}>
              <div className="shelf-wall">
                <header className="flex flex-wrap items-baseline gap-x-3 px-4 pt-3 text-[#f6ead2] sm:px-6">
                  <h2 className="text-lg">{r.href ? <Link to={r.href} className="hover:underline">{r.name}</Link> : r.name}</h2>
                  {r.english && <span className="text-sm text-[#e3cfae]">{r.english}</span>}
                  <span className="ml-auto text-sm tabular-nums text-[#e3cfae]">{r.books.length}{tr(' 本', ' books')}</span>
                </header>
                <div className="flex snap-x gap-5 overflow-x-auto px-4 pt-6 sm:gap-7 sm:px-6">
                  {r.books.map((b) => <BookObject key={b.id} book={b} progress={progressOf(b.id)} completed={isCompleted(b.id)} favorite={favoriteIds.has(b.id)} onOpen={onOpen} />)}
                </div>
              </div>
              <div className="shelf-plank relative" aria-hidden />
            </section>
          ))}
        </div>
      )}
      {empty.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg">{tr('等待第一本書的書架', 'A shelf waiting for its first book')}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {empty.map((r) => (
              <li key={r.key}><Link to={r.addHref ?? r.href ?? '/studio/new'} title={r.description} className="btn border-dashed font-normal text-ink-2"><Plus size={14} aria-hidden />{r.name}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/* ---------- 卡片 ---------- */
export function CardView({ books, onOpen }: ViewProps) {
  const { progressOf, favoriteIds } = useStore()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {books.map((b) => (
        <li key={b.id} style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 180px' }}>
          <button type="button" onClick={() => onOpen(b)} className="panel flex h-full w-full gap-4 p-4 text-left transition-shadow hover:shadow-lift">
            <span className="w-24 shrink-0 self-start overflow-hidden rounded shadow-soft"><BookCover book={b} /></span>
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex items-start gap-2"><span className="font-display text-lg font-bold leading-snug">{b.title}</span>{favoriteIds.has(b.id) && <Heart size={15} className="mt-1.5 shrink-0 text-coral" fill="currentColor" aria-label={tr('已收藏', 'In favorites')} />}</span>
              <span className="line-clamp-3 text-sm text-ink-2">{b.coreIdea || b.summary}</span>
              <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1"><DifficultyMark value={b.difficulty} />{headlineTime(b) && <span className="text-sm text-ink-2">{headlineTime(b)}</span>}</span>
              <span className="flex flex-wrap gap-1">{b.tags.slice(0, 3).map((t) => <span key={t} className="chip">{t}</span>)}</span>
              {progressOf(b.id) > 0 && <ProgressBar value={progressOf(b.id)} className="mt-1" />}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/* ---------- 表格 ---------- */
type SortKey = 'title' | 'difficulty' | 'time' | 'space' | 'progress' | 'updated'
const rank = (v: string) => {
  const c = classifyComplexity(v)
  return c ? COMPLEXITY_CLASSES.indexOf(c) : 99
}

export function TableView({ books, onOpen }: ViewProps) {
  const { progressOf } = useStore()
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'title', desc: false })
  const [picked, setPicked] = useState<string[]>([])
  const [comparing, setComparing] = useState(false)
  const sorted = useMemo(() => {
    const by: Record<SortKey, (a: BookSummary, b: BookSummary) => number> = {
      title: (a, b) => a.title.localeCompare(b.title, locale),
      difficulty: (a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty),
      time: (a, b) => rank(headlineTime(a)) - rank(headlineTime(b)),
      space: (a, b) => rank(spaceComplexity(a)) - rank(spaceComplexity(b)),
      progress: (a, b) => progressOf(a.id) - progressOf(b.id),
      updated: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
    }
    return [...books].sort((a, b) => (sort.desc ? -1 : 1) * by[sort.key](a, b) || by.title(a, b))
  }, [books, sort, progressOf])
  const th = (key: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : 'none'} className="px-3 py-1 text-left font-medium">
      <button type="button" className="flex min-h-9 items-center gap-1 whitespace-nowrap hover:text-ink" onClick={() => setSort({ key, desc: sort.key === key && !sort.desc })}>
        {label}{sort.key === key && (sort.desc ? <ArrowDown size={14} /> : <ArrowUp size={14} />)}
      </button>
    </th>
  )
  const complexity = books.some((b) => headlineTime(b) || spaceComplexity(b))
  const chosen = picked.flatMap((id) => books.find((b) => b.id === id) ?? [])
  return (
    <>
      <div className="mb-3 flex min-h-10 items-center gap-3 text-sm text-ink-2">
        <button type="button" className="btn" disabled={chosen.length < 2} onClick={() => setComparing(true)}>{tr('比較所選（', 'Compare selected (')}{chosen.length}{tr('）', ')')}</button>
        {chosen.length < 2 && <span>{tr('勾選 2 到 4 本即可並排比較', 'Select 2 to 4 books to compare them side by side')}</span>}
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[46rem] text-sm">
          <thead className="border-b border-line text-ink-2">
            <tr><th className="w-10"><span className="sr-only">{tr('選取比較', 'Select to compare')}</span></th>{th('title', tr('名稱', 'Title'))}{th('difficulty', tr('難度', 'Difficulty'))}{complexity ? <>{th('time', tr('時間', 'Time'))}{th('space', tr('空間', 'Space'))}</> : <th scope="col" className="px-3 text-left font-medium">{tr('類型', 'Type')}</th>}<th scope="col" className="px-3 text-left font-medium">{tr('標籤', 'Tags')}</th>{th('progress', tr('進度', 'Progress'))}{th('updated', tr('更新', 'Updated'))}</tr>
          </thead>
          <tbody>
            {sorted.map((b) => (
              <tr key={b.id} className="border-b border-line last:border-0 hover:bg-sunken/60">
                <td className="text-center"><input type="checkbox" className="size-4 accent-[var(--moss)]" aria-label={tr(`比較 ${b.title}`, `Compare ${b.title}`)} checked={picked.includes(b.id)} disabled={!picked.includes(b.id) && chosen.length >= 4} onChange={(e) => setPicked(e.target.checked ? [...picked, b.id] : picked.filter((x) => x !== b.id))} /></td>
                <td className="px-3 py-1.5"><button type="button" className="min-h-9 text-left hover:underline" onClick={() => onOpen(b)}><span className="block font-semibold">{b.title}</span><span className="text-ink-3">{subtitle(b.title, b.englishTitle)}</span></button></td>
                <td className="px-3"><DifficultyMark value={b.difficulty} /></td>
                {complexity ? <><td className="whitespace-nowrap px-3">{headlineTime(b) || '—'}</td><td className="whitespace-nowrap px-3">{spaceComplexity(b) || '—'}</td></> : <td className="whitespace-nowrap px-3">{TYPE_LABELS[b.type]}</td>}
                <td className="px-3"><span className="flex gap-1">{b.tags.slice(0, 2).map((t) => <span key={t} className="chip whitespace-nowrap">{t}</span>)}</span></td>
                <td className="px-3 tabular-nums">{Math.round(progressOf(b.id) * 100)}%</td>
                <td className="whitespace-nowrap px-3 tabular-nums text-ink-2">{b.updatedAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {comparing && <Compare books={chosen} onClose={() => setComparing(false)} />}
    </>
  )
}

function Compare({ books, onClose }: { books: BookSummary[]; onClose: () => void }) {
  const { user, favoriteIds } = useStore()
  const some = (f: (b: BookSummary) => unknown) => books.some(f)
  // 各類知識的 metadata 欄位不同：只並排至少一本書有填的欄位
  const facts = [...new Map(books.flatMap((b) => metadataFacts(b)).map((f) => [f.key, f.label]))]
  const factOf = (b: BookSummary, key: string) => [metadataFacts(b).find((f) => f.key === key)?.value ?? '—'].flat().join(tr('、', '; '))
  const rows: [string, (b: BookSummary) => ReactNode][] = [
    [tr('核心想法', 'Core idea'), (b) => b.coreIdea || '—'], [tr('類型', 'Type'), (b) => TYPE_LABELS[b.type]], [tr('難度', 'Difficulty'), (b) => <DifficultyMark value={b.difficulty} />],
    ...(some(headlineTime) ? [[tr('最佳時間', 'Best time'), (b) => timeComplexity(b).best ?? '—'], [tr('平均時間', 'Average time'), (b) => timeComplexity(b).average ?? '—'], [tr('最壞時間', 'Worst time'), (b) => timeComplexity(b).worst ?? '—']] as [string, (b: BookSummary) => ReactNode][] : []),
    ...(some(spaceComplexity) ? [[tr('空間', 'Space'), (b) => spaceComplexity(b) || '—']] as [string, (b: BookSummary) => ReactNode][] : []),
    ...facts.map(([key, label]): [string, (b: BookSummary) => ReactNode] => [label, (b) => factOf(b, key)]), [tr('標籤', 'Tags'), (b) => b.tags.join(tr('、', ', ')) || '—'],
    [tr('收藏', 'Favorite'), (b) => <button type="button" className="btn btn-ghost btn-icon" aria-pressed={favoriteIds.has(b.id)} aria-label={tr(`收藏 ${b.title}`, `Favorite ${b.title}`)} onClick={() => void user.toggleFavorite(b.id).catch(toastError)}><Heart size={16} fill={favoriteIds.has(b.id) ? 'currentColor' : 'none'} /></button>],
  ]
  return (
    <Dialog label={tr('比較', 'Compare')} onClose={onClose} className="w-[min(96vw,64rem)]">
      <DialogHeader title={tr('並排比較', 'Side-by-side comparison')} onClose={onClose} />
      <div className="overflow-x-auto p-5">
        <table className="w-full min-w-[36rem] table-fixed text-sm">
          <thead><tr><th className="w-20" />{books.map((b) => <th key={b.id} scope="col" className="p-2 text-left align-bottom"><span className="mb-2 block w-20 overflow-hidden rounded shadow-soft"><BookCover book={b} /></span><Link to={`/book/${b.slug}`} className="font-display text-base font-bold hover:underline">{b.title}</Link></th>)}</tr></thead>
          <tbody>{rows.map(([label, cell]) => <tr key={label} className="border-t border-line"><th scope="row" className="py-2 text-left align-top font-medium text-ink-2">{label}</th>{books.map((b) => <td key={b.id} className="p-2 align-top">{cell(b)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </Dialog>
  )
}
