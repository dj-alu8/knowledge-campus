import { isChinese, language, subtitle, tr } from '@/core/i18n'
import { AArrowDown, AArrowUp, Check, ChevronDown, Heart, List, MoveHorizontal, Pencil, Play, Share2, Trophy } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { shareUrl } from '@/app/route'
import { updateSettings, useSettings } from '@/app/settings'
import { Dialog, DialogHeader, DifficultyMark, Empty, Loading, ProgressBar, toast, toastError, useTitle } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import { spaceComplexity, timeComplexity, TYPE_LABELS } from '@/core/labels'
import { levelsFor, type Level } from '@/core/families'
import { type Chapter, type KnowledgeBook } from '@/core/schema'
import type { Progress } from '@/data/repository'
import { useBook, useStore } from '@/data/store'
import { Markdown } from '@/markdown/Markdown'
import { References, RelatedBooks } from './BookFooter'
import { Evidence, Facts, VetNotice } from './Science'
import { FamilyCard } from './FamilyCard'
import { keepBook } from './keep-book'
import { SidePanel, type PanelTab } from './SidePanel'

const VisualizationPlayer = lazy(() => import('@/viz/VisualizationPlayer'))
const WIDTHS = { narrow: '38rem', normal: '46rem', wide: '58rem' }
const NEXT_WIDTH = { narrow: 'normal', normal: 'wide', wide: 'narrow' } as const

/** 只有小標、沒有內文的模板章節視為尚未撰寫 */
const isBlank = (content: string) => !content.replace(/^#{1,6}\s.*$/gm, '').trim()

/** 手機使用系統的分享選單，其他裝置複製連結。自建的書只存在自己的瀏覽器或帳號，沒有可分享的網址 */
async function share(book: KnowledgeBook) {
  const url = shareUrl(book.slug)
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    // 使用者關掉選單也會丟出例外，不需要處理
    return navigator.share({ title: book.title, url }).catch(() => undefined)
  }
  try {
    await navigator.clipboard.writeText(url)
    toast(tr('已複製這本書的連結', 'Link to this book copied'))
  } catch {
    toast(tr(`瀏覽器不允許存取剪貼簿，請手動複製：${url}`, `The browser blocked clipboard access. Copy it by hand: ${url}`), { tone: 'error' })
  }
}

export default function ReaderPage() {
  const { bookKey } = useParams()
  const { book, loading, error } = useBook(bookKey)
  useTitle(book?.title ?? '')
  if (loading) return <Loading label={tr('翻開書本…', 'Opening the book…')} />
  if (!book) return (
    <><TopBar crumbs={[{ label: tr('圖書館', 'Library'), to: '/library' }, { label: error ? tr('無法開啟', 'Could not open') : tr('找不到書籍', 'Book not found') }]} /><div className="p-6"><Empty title={error ?? tr('找不到這本書', 'Book not found')}>{!error && tr('它可能已被刪除，或連結有誤。', 'It may have been deleted, or the link is wrong.')}<p className="mt-3"><Link className="underline" to="/library">{tr('回到圖書館', 'Back to the library')}</Link></p></Empty></div></>
  )
  return <Reader key={book.id} book={book} />
}

function Reader({ book }: { book: KnowledgeBook }) {
  const { user, userData, bookById, favoriteIds, collections, progressOf, isCompleted } = useStore()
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
  useEffect(() => void keepBook(book), [book])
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

  // 英文介面遇到中文內容、或中文介面遇到自己改寫過的英文內容時說明原因
  const body = book.chapters.map((c) => c.content).join('')
  const origin = bookById.get(book.id)?.origin ?? 'custom'
  const wrongLanguage = body.trim() !== '' && (language === 'en' ? isChinese(body) : origin === 'override' && !isChinese(body))
  const complete = () => void user.updateProgress(book.id, (p) => ({ ...p, readChapterIds: ids, completedAt: new Date().toISOString() })).then(() => toast(tr(`讀完《${book.title}》了，校園裡的樹又長高了一點。`, `You finished “${book.title}”. The trees on campus grew a little taller.`)), toastError)
  const panel = <SidePanel book={book} progress={progress} current={current} tab={tab} onTab={setTab} onJump={jump} />
  const allOpen = ids.every((id) => open.has(id))

  return (
    <>
      <TopBar crumbs={[{ label: tr('圖書館', 'Library'), to: '/library' }, ...(collection ? [{ label: collection.name, to: `/library/${collection.id}` }] : []), { label: book.title }]}>
        <button type="button" className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label={tr('縮小文字', 'Smaller text')} disabled={settings.fontSize <= 14} onClick={() => updateSettings({ fontSize: settings.fontSize - 1 })}><AArrowDown size={19} /></button>
        <button type="button" className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label={tr('放大文字', 'Larger text')} disabled={settings.fontSize >= 24} onClick={() => updateSettings({ fontSize: settings.fontSize + 1 })}><AArrowUp size={19} /></button>
        <button type="button" className="btn btn-ghost btn-icon hidden md:inline-flex" aria-label={tr('切換閱讀寬度', 'Change reading width')} title={tr('閱讀寬度', 'Reading width')} onClick={() => updateSettings({ readerWidth: NEXT_WIDTH[settings.readerWidth] })}><MoveHorizontal size={18} /></button>
        <button type="button" className="btn btn-ghost btn-icon" aria-label={favorite ? tr('取消收藏', 'Remove from favorites') : tr('收藏', 'Add to favorites')} aria-pressed={favorite} onClick={() => void user.toggleFavorite(book.id).catch(toastError)}><Heart size={18} fill={favorite ? 'currentColor' : 'none'} /></button>
        {origin !== 'custom' && <button type="button" className="btn btn-ghost btn-icon" aria-label={tr('分享這本書', 'Share this book')} title={tr('分享', 'Share')} onClick={() => void share(book)}><Share2 size={17} /></button>}
        <Link to={`/studio/edit/${book.id}`} className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label={tr('編輯這本書', 'Edit this book')}><Pencil size={17} /></Link>
        <button type="button" className="btn xl:hidden" onClick={() => setPanelOpen(true)}><List size={17} /><span className="hidden sm:inline">{tr('目錄與筆記', 'Contents and notes')}</span><span className="sr-only sm:hidden">{tr('目錄與筆記', 'Contents and notes')}</span></button>
      </TopBar>
      <div className="mx-auto grid max-w-[84rem] xl:grid-cols-[minmax(0,1fr)_19rem]">
        <article className="mx-auto w-full min-w-0 px-4 pb-24 pt-8 sm:px-8" style={{ maxWidth: WIDTHS[settings.readerWidth], ['--reader-size' as string]: `${settings.fontSize}px` }}>
          <header className="flex gap-5 sm:gap-7">
            <div className="w-24 shrink-0 self-start overflow-hidden rounded-r-md shadow-lift sm:w-36"><BookCover book={book} /></div>
            <div className="min-w-0">
              <h1 className="text-3xl sm:text-4xl">{book.title}</h1>
              {subtitle(book.title, book.englishTitle) && <p className="mt-0.5 text-lg text-ink-2">{book.englishTitle}</p>}
              <p className="mt-3 font-display text-lg font-bold leading-relaxed text-moss-ink sm:text-xl">{book.coreIdea}</p>
            </div>
          </header>
          {book.status === 'draft' && <p className="mt-5 rounded-lg bg-brass-soft px-4 py-2 text-sm text-brass-ink">{tr('這是一份草稿，發布後才會出現在圖書館與搜尋。', 'This is a draft. It appears in the library and in search once published.')}</p>}
          {wrongLanguage && <p role="note" className="mt-5 rounded-lg bg-sunken px-4 py-2 text-sm text-ink-2">{tr('這本書目前只有英文內容。', 'This book is only available in Chinese for now.')}</p>}
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-line py-4 text-sm">
            <div><dt className="text-ink-3">{tr('難度', 'Difficulty')}</dt><dd><DifficultyMark value={book.difficulty} /></dd></div>
            <div><dt className="text-ink-3">{tr('類型', 'Type')}</dt><dd>{TYPE_LABELS[book.type]}</dd></div>
            {([[tr('最佳', 'Best'), time.best], [tr('平均', 'Average'), time.average], [tr('最壞', 'Worst'), time.worst], [tr('空間', 'Space'), spaceComplexity(book)]] as const).map(([k, v]) => v && <div key={k}><dt className="text-ink-3">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          {book.summary && ![book.coreIdea, book.chapters[0]?.content].some((x) => x?.trim() === book.summary.trim()) && <p className="mt-5 text-ink-2">{book.summary}</p>}
          {book.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{book.tags.map((t) => <Link key={t} to={`/library?tag=${encodeURIComponent(t)}`} className="chip hover:text-ink">{t}</Link>)}</div>}
          <FamilyCard book={book} />
          <VetNotice book={book} />
          <Facts book={book} />
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-2">
            <ProgressBar value={progressOf(book.id)} className="min-w-32 flex-1" />{Math.round(progressOf(book.id) * 100)}%
            {resumeId && resumeId !== ids[0] && book.chapters.some((c) => c.id === resumeId) && <button type="button" className="btn" onClick={() => jump(resumeId)}>{tr('回到上次：', 'Back to where you left off: ')}{book.chapters.find((c) => c.id === resumeId)!.title}</button>}
            {vizChapter && <button type="button" className="btn" onClick={() => jump(vizChapter, 'viz')}><Play size={15} />{tr('互動示範', 'Interactive demo')}</button>}
            {ids.length > 1 && <button type="button" className="btn btn-ghost" onClick={() => setOpen(new Set(allOpen ? [] : ids))}>{allOpen ? tr('全部收合', 'Collapse all') : tr('展開全部', 'Expand all')}</button>}
          </div>

          <div className="mt-6">
            {book.chapters.length === 0 && <Empty title={tr('這本書還沒有章節', 'This book has no chapters yet')}><Link className="underline" to={`/studio/edit/${book.id}`}>{tr('開始撰寫', 'Start writing')}</Link></Empty>}
            {book.chapters.map((c) => (
              <ChapterSection key={c.id} chapter={c} level={levelsFor(book.type).find((l) => l.level === c.level)} bookId={book.id} open={open.has(c.id)} read={!!progress?.readChapterIds.includes(c.id)} onRead={setRead}
                onToggle={() => setOpen((s) => { const n = new Set(s); if (!n.delete(c.id)) n.add(c.id); return n })}
                plugin={vizChapter === c.id ? book.visualization!.pluginId : undefined} vizInput={book.visualization?.input} />
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl bg-moss-soft px-6 py-8 text-center">
            {isCompleted(book.id) ? <p className="flex items-center gap-2 font-display text-xl font-bold text-moss-ink"><Trophy size={20} />{tr('你已經讀完這本書', 'You have finished this book')}</p> : <><p className="font-display text-xl font-bold">{tr('讀到這裡，覺得理解了嗎？', 'You made it here. Does it make sense now?')}</p><button type="button" className="btn btn-primary" onClick={complete}><Check size={17} />{tr('標記為讀完', 'Mark as finished')}</button></>}
            {(progress?.readChapterIds.length ?? 0) > 0 && <button type="button" className="text-sm text-ink-2 underline underline-offset-4" onClick={() => void user.resetProgress(book.id).catch(toastError)}>{tr('重設這本書的進度', 'Reset progress for this book')}</button>}
          </div>
          <Evidence book={book} />
          <RelatedBooks book={book} />
          <References book={book} />
        </article>
        <aside aria-label={tr('目錄與筆記', 'Contents and notes')} className="no-print sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto border-l border-line p-4 xl:block">{panel}</aside>
      </div>
      {panelOpen && <Dialog label={tr('目錄與筆記', 'Contents and notes')} onClose={() => setPanelOpen(false)}><DialogHeader title={book.title} onClose={() => setPanelOpen(false)} /><div className="p-5">{panel}</div></Dialog>}
    </>
  )
}

function ChapterSection({ chapter: c, level, bookId, open, read, onToggle, onRead, plugin, vizInput }: { chapter: Chapter; level?: Level; bookId: string; open: boolean; read: boolean; onToggle: () => void; onRead: (id: string, read: boolean) => void; plugin?: string; vizInput?: Record<string, string> }) {
  const end = useRef<HTMLDivElement>(null)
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
          {c.level && <span className={`grid size-9 shrink-0 place-items-center rounded-full font-sans text-base ${read ? 'bg-moss text-on-moss' : 'bg-brass-soft text-brass-ink'}`}>{read ? <Check size={18} strokeWidth={3} aria-label={tr('已讀', 'Read')} /> : c.level}</span>}
          <span className="min-w-0 flex-1">{c.title}{level && <span className="block font-sans text-sm font-normal text-ink-3">{level.hint}</span>}</span>
          <ChevronDown size={20} className={`shrink-0 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </h2>
      {open && (
        <div className="pb-10">
          {blank ? <p className="rounded-xl border border-dashed border-line px-5 py-6 text-ink-2">{tr('這一章還沒有內容。', 'This chapter is empty.')}<Link className="ml-1 underline underline-offset-4" to={`/studio/edit/${bookId}?chapter=${c.id}`}>{tr('到工作室補上', 'Fill it in at the studio')}</Link></p> : <Markdown bookId={bookId}>{c.content}</Markdown>}
          {plugin && <div id="viz" className="mt-8 min-h-96 scroll-mt-16"><Suspense fallback={<Loading label={tr('準備互動示範…', 'Preparing the interactive demo…')} />}><VisualizationPlayer pluginId={plugin} input={vizInput} /></Suspense></div>}
          <div ref={end} className="mt-6 flex justify-end"><button type="button" className="btn btn-ghost text-ink-3" aria-pressed={read} onClick={() => onRead(c.id, !read)}><Check size={15} />{read ? tr('已讀', 'Read') : tr('標記為已讀', 'Mark as read')}</button></div>
        </div>
      )}
    </section>
  )
}
