import { AArrowDown, AArrowUp, Check, ChevronDown, Heart, List, MoveHorizontal, Pencil, Play, Trophy } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { updateSettings, useSettings } from '@/app/settings'
import { Dialog, DialogHeader, DifficultyMark, Empty, Loading, ProgressBar, toast, toastError, useTitle } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import { LEVELS, spaceComplexity, timeComplexity, TYPE_LABELS } from '@/core/labels'
import type { Chapter, KnowledgeBook } from '@/core/schema'
import type { Progress } from '@/data/repository'
import { useBook, useStore } from '@/data/store'
import { Markdown } from '@/markdown/Markdown'
import { References, RelatedBooks } from './BookFooter'
import { SidePanel, type PanelTab } from './SidePanel'

const VisualizationPlayer = lazy(() => import('@/viz/VisualizationPlayer'))
const WIDTHS = { narrow: '38rem', normal: '46rem', wide: '58rem' }
const NEXT_WIDTH = { narrow: 'normal', normal: 'wide', wide: 'narrow' } as const

/** 只有小標、沒有內文的模板章節視為尚未撰寫 */
const isBlank = (content: string) => !content.replace(/^#{1,6}\s.*$/gm, '').trim()

export default function ReaderPage() {
  const { bookKey } = useParams()
  const { book, loading, error } = useBook(bookKey)
  useTitle(book?.title ?? '')
  if (loading) return <Loading label="翻開書本…" />
  if (!book) return (
    <><TopBar crumbs={[{ label: '圖書館', to: '/library' }, { label: '找不到書籍' }]} /><div className="p-6"><Empty title={error ?? '找不到這本書'}>它可能已被刪除，或連結有誤。<p className="mt-3"><Link className="underline" to="/library">回到圖書館</Link></p></Empty></div></>
  )
  return <Reader key={book.id} book={book} />
}

function Reader({ book }: { book: KnowledgeBook }) {
  const { user, userData, favoriteIds, collections, progressOf, isCompleted } = useStore()
  const settings = useSettings()
  const [params] = useSearchParams()
  const progress = userData.progress.find((p) => p.bookId === book.id)
  const [resumeId] = useState(() => (progress && !progress.completedAt ? progress.lastChapterId : undefined))
  const [open, setOpen] = useState(() => new Set(book.chapters.filter((c, i) => (c.level ? c.level <= 2 : true) || i === 0).map((c) => c.id)))
  const [current, setCurrent] = useState(book.chapters[0]?.id)
  const [tab, setTab] = useState<PanelTab>('toc')
  const [panelOpen, setPanelOpen] = useState(false)
  const favorite = favoriteIds.has(book.id)
  const collection = collections.find((c) => book.collectionIds.includes(c.id))
  const time = timeComplexity(book)
  const vizChapter = book.visualization && (book.chapters.find((c) => c.id === book.visualization!.chapterId) ?? book.chapters.find((c) => c.level === 3) ?? book.chapters[0])?.id

  const jump = useCallback((id: string, anchor?: 'viz') => {
    setOpen((s) => new Set(s).add(id))
    setPanelOpen(false)
    // 等展開後的版面完成再捲動
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(anchor ?? `ch-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })))
  }, [])
  const target = params.get('chapter')
  useEffect(() => {
    if (target) jump(target)
  }, [target, jump])

  const ids = useMemo(() => book.chapters.map((c) => c.id), [book])
  const setRead = useCallback((id: string, read: boolean) => {
    void user.updateProgress(book.id, (p: Progress) => {
      const set = new Set(p.readChapterIds)
      if (read) set.add(id)
      else set.delete(id)
      const done = ids.length > 0 && ids.every((x) => set.has(x))
      return { ...p, readChapterIds: [...set], completedAt: done ? p.completedAt ?? new Date().toISOString() : undefined }
    }).catch(toastError)
  }, [user, book.id, ids])

  // 捲動位置決定「目前章節」；停留一段時間後才寫入資料庫
  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const passed = ids.filter((id) => (document.getElementById(`ch-${id}`)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.35)
        setCurrent(passed.at(-1) ?? ids[0])
      })
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
    }
  }, [ids])
  useEffect(() => {
    if (!current) return
    const t = setTimeout(() => void user.updateProgress(book.id, (p) => ({ ...p, lastChapterId: current })).catch(toastError), 1500)
    return () => clearTimeout(t)
  }, [current, user, book.id])

  const complete = () => void user.updateProgress(book.id, (p) => ({ ...p, readChapterIds: ids, completedAt: new Date().toISOString() })).then(() => toast(`讀完《${book.title}》了，校園裡的樹又長高了一點。`), toastError)
  const panel = <SidePanel book={book} progress={progress} current={current} tab={tab} onTab={setTab} onJump={jump} />
  const allOpen = ids.every((id) => open.has(id))

  return (
    <>
      <TopBar crumbs={[{ label: '圖書館', to: '/library' }, ...(collection ? [{ label: collection.name, to: `/library/${collection.id}` }] : []), { label: book.title }]}>
        <button type="button" className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label="縮小文字" disabled={settings.fontSize <= 14} onClick={() => updateSettings({ fontSize: settings.fontSize - 1 })}><AArrowDown size={19} /></button>
        <button type="button" className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label="放大文字" disabled={settings.fontSize >= 24} onClick={() => updateSettings({ fontSize: settings.fontSize + 1 })}><AArrowUp size={19} /></button>
        <button type="button" className="btn btn-ghost btn-icon hidden md:inline-flex" aria-label="切換閱讀寬度" title="閱讀寬度" onClick={() => updateSettings({ readerWidth: NEXT_WIDTH[settings.readerWidth] })}><MoveHorizontal size={18} /></button>
        <button type="button" className="btn btn-ghost btn-icon" aria-label={favorite ? '取消收藏' : '收藏'} aria-pressed={favorite} onClick={() => void user.toggleFavorite(book.id).catch(toastError)}><Heart size={18} fill={favorite ? 'currentColor' : 'none'} /></button>
        <Link to={`/studio/edit/${book.id}`} className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label="編輯這本書"><Pencil size={17} /></Link>
        <button type="button" className="btn xl:hidden" onClick={() => setPanelOpen(true)}><List size={17} /><span className="hidden sm:inline">目錄與筆記</span><span className="sr-only sm:hidden">目錄與筆記</span></button>
      </TopBar>
      <div className="mx-auto grid max-w-[84rem] xl:grid-cols-[minmax(0,1fr)_19rem]">
        <article className="mx-auto w-full min-w-0 px-4 pb-24 pt-8 sm:px-8" style={{ maxWidth: WIDTHS[settings.readerWidth], ['--reader-size' as string]: `${settings.fontSize}px` }}>
          <header className="flex gap-5 sm:gap-7">
            <div className="w-24 shrink-0 self-start overflow-hidden rounded-r-md shadow-lift sm:w-36"><BookCover book={book} /></div>
            <div className="min-w-0">
              <h1 className="text-3xl sm:text-4xl">{book.title}</h1>
              {book.englishTitle && <p className="mt-0.5 text-lg text-ink-2">{book.englishTitle}</p>}
              <p className="mt-3 font-display text-lg font-bold leading-relaxed text-moss-ink sm:text-xl">{book.coreIdea}</p>
            </div>
          </header>
          {book.status === 'draft' && <p className="mt-5 rounded-lg bg-brass-soft px-4 py-2 text-sm text-brass-ink">這是一份草稿，發布後才會出現在圖書館與搜尋。</p>}
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-line py-4 text-sm">
            <div><dt className="text-ink-3">難度</dt><dd><DifficultyMark value={book.difficulty} /></dd></div>
            <div><dt className="text-ink-3">類型</dt><dd>{TYPE_LABELS[book.type]}</dd></div>
            {([['最佳', time.best], ['平均', time.average], ['最壞', time.worst], ['空間', spaceComplexity(book)]] as const).map(([k, v]) => v && <div key={k}><dt className="text-ink-3">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          {book.summary && <p className="mt-5 text-ink-2">{book.summary}</p>}
          {book.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{book.tags.map((t) => <Link key={t} to={`/library?tag=${encodeURIComponent(t)}`} className="chip hover:text-ink">{t}</Link>)}</div>}
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-2">
            <ProgressBar value={progressOf(book.id)} className="min-w-32 flex-1" />{Math.round(progressOf(book.id) * 100)}%
            {resumeId && resumeId !== ids[0] && book.chapters.some((c) => c.id === resumeId) && <button type="button" className="btn" onClick={() => jump(resumeId)}>回到上次：{book.chapters.find((c) => c.id === resumeId)!.title}</button>}
            {vizChapter && <button type="button" className="btn" onClick={() => jump(vizChapter, 'viz')}><Play size={15} />互動示範</button>}
            {ids.length > 1 && <button type="button" className="btn btn-ghost" onClick={() => setOpen(new Set(allOpen ? [] : ids))}>{allOpen ? '全部收合' : '展開全部'}</button>}
          </div>

          <div className="mt-6">
            {book.chapters.length === 0 && <Empty title="這本書還沒有章節"><Link className="underline" to={`/studio/edit/${book.id}`}>開始撰寫</Link></Empty>}
            {book.chapters.map((c) => (
              <ChapterSection key={c.id} chapter={c} bookId={book.id} open={open.has(c.id)} read={!!progress?.readChapterIds.includes(c.id)} onRead={setRead}
                onToggle={() => setOpen((s) => { const n = new Set(s); if (!n.delete(c.id)) n.add(c.id); return n })}
                plugin={vizChapter === c.id ? book.visualization!.pluginId : undefined} />
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl bg-moss-soft px-6 py-8 text-center">
            {isCompleted(book.id) ? <p className="flex items-center gap-2 font-display text-xl font-bold text-moss-ink"><Trophy size={20} />你已經讀完這本書</p> : <><p className="font-display text-xl font-bold">讀到這裡，覺得理解了嗎？</p><button type="button" className="btn btn-primary" onClick={complete}><Check size={17} />標記為讀完</button></>}
            {(progress?.readChapterIds.length ?? 0) > 0 && <button type="button" className="text-sm text-ink-2 underline underline-offset-4" onClick={() => void user.resetProgress(book.id).catch(toastError)}>重設這本書的進度</button>}
          </div>
          <RelatedBooks book={book} />
          <References book={book} />
        </article>
        <aside aria-label="目錄與筆記" className="no-print sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto border-l border-line p-4 xl:block">{panel}</aside>
      </div>
      {panelOpen && <Dialog label="目錄與筆記" onClose={() => setPanelOpen(false)}><DialogHeader title={book.title} onClose={() => setPanelOpen(false)} /><div className="p-5">{panel}</div></Dialog>}
    </>
  )
}

function ChapterSection({ chapter: c, bookId, open, read, onToggle, onRead, plugin }: { chapter: Chapter; bookId: string; open: boolean; read: boolean; onToggle: () => void; onRead: (id: string, read: boolean) => void; plugin?: string }) {
  const end = useRef<HTMLDivElement>(null)
  const level = LEVELS.find((l) => l.level === c.level)
  const blank = isBlank(c.content)
  // 章節結尾在畫面中停留一秒才算讀過
  useEffect(() => {
    if (!open || read || blank || !end.current) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (e.isIntersecting) timer = setTimeout(() => onRead(c.id, true), 1000)
    })
    io.observe(end.current)
    return () => {
      clearTimeout(timer)
      io.disconnect()
    }
  }, [open, read, blank, c.id, onRead])
  return (
    <section id={`ch-${c.id}`} aria-labelledby={`h-${c.id}`} className="scroll-mt-16 border-t border-line first:border-t-0">
      <h2 id={`h-${c.id}`} className="text-2xl">
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-4 py-5 text-left">
          {c.level && <span className={`grid size-9 shrink-0 place-items-center rounded-full font-sans text-base ${read ? 'bg-moss text-on-moss' : 'bg-brass-soft text-brass-ink'}`}>{read ? <Check size={18} strokeWidth={3} aria-label="已讀" /> : c.level}</span>}
          <span className="min-w-0 flex-1">{c.title}{level && <span className="block font-sans text-sm font-normal text-ink-3">{level.hint}</span>}</span>
          <ChevronDown size={20} className={`shrink-0 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </h2>
      {open && (
        <div className="pb-10">
          {blank ? <p className="rounded-xl border border-dashed border-line px-5 py-6 text-ink-2">這一章還沒有內容。<Link className="ml-1 underline underline-offset-4" to={`/studio/edit/${bookId}?chapter=${c.id}`}>到工作室補上</Link></p> : <Markdown bookId={bookId}>{c.content}</Markdown>}
          {plugin && <div id="viz" className="mt-8 min-h-96 scroll-mt-16"><Suspense fallback={<Loading label="準備互動示範…" />}><VisualizationPlayer pluginId={plugin} /></Suspense></div>}
          <div ref={end} className="mt-6 flex justify-end"><button type="button" className="btn btn-ghost text-ink-3" aria-pressed={read} onClick={() => onRead(c.id, !read)}><Check size={15} />{read ? '已讀' : '標記為已讀'}</button></div>
        </div>
      )}
    </section>
  )
}
