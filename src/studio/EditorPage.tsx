import { ChevronDown, ChevronUp, Copy, Eye, GripVertical, MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import { Reorder, useDragControls } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { confirmDialog, Dialog, DialogHeader, Empty, Loading, toast, toastError, useTitle } from '@/app/ui'
import { uniqueId } from '@/core/ids'
import { LEVELS } from '@/core/labels'
import type { Chapter, KnowledgeBook } from '@/core/schema'
import { chaptersFor } from '@/core/templates'
import { useStore } from '@/data/store'
import { Markdown } from '@/markdown/Markdown'
import { MarkdownEditor } from './MarkdownEditor'
import { CoverPanel, DetailsPanel, LinksPanel } from './panels'

const TABS = [['content', '章節內容'], ['details', '基本資料'], ['cover', '封面'], ['links', '關聯與參考']] as const
type Tab = (typeof TABS)[number][0]
type Saved = 'clean' | 'dirty' | 'saving' | 'draft' | 'error'
const SAVED_LABEL: Record<Saved, string> = { clean: '已發布的內容', dirty: '編輯中…', saving: '儲存中…', draft: '草稿已自動儲存', error: '草稿儲存失敗' }

export default function EditorPage() {
  const { id } = useParams()
  const { knowledge } = useStore()
  const [loaded, setLoaded] = useState<{ id: string; book: KnowledgeBook | null; restored: boolean }>()
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let alive = true
    void Promise.all([knowledge.getById(id!), knowledge.getDraft(id!)]).then(([book, draft]) => {
      if (alive) setLoaded({ id: id!, book: book && (draft?.book ?? book), restored: !!draft })
    }, toastError)
    return () => { alive = false }
  }, [id, knowledge, version])
  if (loaded?.id !== id) return <Loading />
  if (!loaded!.book) return <><TopBar crumbs={[{ label: '內容工作室', to: '/studio' }, { label: '找不到書籍' }]} /><div className="p-6"><Empty title="找不到這本書"><Link className="underline" to="/studio">回到工作室</Link></Empty></div></>
  return <Editor key={`${id}:${version}:${loaded!.restored}`} initial={loaded!.book} restored={loaded!.restored} onReload={() => { setLoaded(undefined); setVersion(version + 1) }} />
}

function Editor({ initial, restored, onReload }: { initial: KnowledgeBook; restored: boolean; onReload: () => void }) {
  const { knowledge, bookById } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [book, setBook] = useState(initial)
  const [saved, setSaved] = useState<Saved>(restored ? 'draft' : 'clean')
  const [tab, setTab] = useState<Tab>('content')
  const [chapterId, setChapterId] = useState(() => params.get('chapter') ?? initial.chapters[0]?.id)
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  useTitle(`編輯 ${book.title}`)

  /* ---------- 自動儲存草稿 ---------- */
  const pending = useRef<KnowledgeBook | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    const b = pending.current
    if (!b) return
    pending.current = null
    setSaved('saving')
    try {
      await knowledge.saveDraft(b)
      setSaved(pending.current ? 'dirty' : 'draft')
    } catch (e) {
      pending.current ??= b
      setSaved('error')
      toastError(e)
    }
  }, [knowledge])
  const patch = useCallback((p: Partial<KnowledgeBook> | ((b: KnowledgeBook) => Partial<KnowledgeBook>)) => {
    setBook((b) => ({ ...b, ...(typeof p === 'function' ? p(b) : p) }))
  }, [])
  const first = useRef(true)
  useEffect(() => {
    if (first.current || book === initial) {
      first.current = false
      return
    }
    pending.current = book
    setSaved('dirty')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush(), 800)
  }, [book, initial, flush])
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') void flush() }
    const onUnload = (e: BeforeUnloadEvent) => { if (pending.current) { void flush(); e.preventDefault() } }
    document.addEventListener('visibilitychange', onHide)
    addEventListener('beforeunload', onUnload)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      removeEventListener('beforeunload', onUnload)
      void flush()
    }
  }, [flush])

  const publish = async (status: KnowledgeBook['status']) => {
    setBusy(true)
    clearTimeout(timer.current)
    const unsaved = pending.current
    pending.current = null
    try {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = book
      const next = await knowledge.update(book.id, { ...rest, status })
      await knowledge.discardDraft(book.id)
      toast(status === 'published' ? `《${next.title}》已發布` : '已轉為草稿，圖書館中不再顯示', status === 'published' ? { action: { label: '去閱讀', run: () => navigate(`/book/${next.slug}`) } } : {})
      onReload()
    } catch (e) {
      pending.current = unsaved
      void flush()
      toastError(e)
      setBusy(false)
    }
  }
  const discard = async () => {
    if (!(await confirmDialog({ title: '捨棄這份草稿？', body: '未發布的修改會被移除，回到上次發布的內容。', action: '捨棄草稿', danger: true }))) return
    clearTimeout(timer.current)
    pending.current = null
    await knowledge.discardDraft(book.id)
    onReload()
  }

  /* ---------- 章節 ---------- */
  const chapter = book.chapters.find((c) => c.id === chapterId) ?? book.chapters[0]
  const setChapter = (id: string, p: Partial<Chapter>) => patch((b) => ({ chapters: b.chapters.map((c) => (c.id === id ? { ...c, ...p } : c)) }))
  const add = (c: Omit<Chapter, 'id'> & { id?: string }) => {
    const id = uniqueId(c.id ?? 'chapter', book.chapters.map((x) => x.id))
    patch((b) => ({ chapters: [...b.chapters, { ...c, id }] }))
    setChapterId(id)
  }
  const move = (id: string, by: number) => patch((b) => {
    const i = b.chapters.findIndex((c) => c.id === id)
    const j = i + by
    if (j < 0 || j >= b.chapters.length) return {}
    const chapters = [...b.chapters]
    ;[chapters[i], chapters[j]] = [chapters[j], chapters[i]]
    return { chapters }
  })
  const removeChapter = async (c: Chapter) => {
    if (c.content.trim() && !(await confirmDialog({ title: `刪除「${c.title}」？`, body: '這一章的內容會從草稿中移除。', action: '刪除章節', danger: true }))) return
    patch((b) => ({ chapters: b.chapters.filter((x) => x.id !== c.id) }))
  }
  const missing = chaptersFor(book.type).filter((t) => !book.chapters.some((c) => c.id === t.id))
  const live = bookById.get(book.id)
  const isDraft = live?.status === 'draft'

  return (
    <>
      <TopBar crumbs={[{ label: '內容工作室', to: '/studio' }, { label: book.title || '未命名' }]}>
        <span role="status" className={`hidden text-sm sm:block ${saved === 'error' ? 'text-coral-ink' : 'text-ink-3'}`}>{isDraft && saved === 'clean' ? '尚未發布' : SAVED_LABEL[saved]}</span>
        <button type="button" className="btn btn-ghost" aria-label="預覽整本" onClick={() => setPreview(true)}><Eye size={16} /><span className="hidden sm:inline">預覽整本</span></button>
        <button type="button" className="btn btn-primary" disabled={busy || (!isDraft && saved === 'clean')} onClick={() => void publish('published')}>{isDraft ? '發布' : '發布變更'}</button>
      </TopBar>
      <h1 className="sr-only">編輯《{book.title || '未命名'}》</h1>
      <div className="flex items-center gap-1 overflow-x-auto border-b border-line px-3 sm:px-5">
        <div role="tablist" aria-label="編輯項目" className="flex">{TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-11 whitespace-nowrap border-b-2 px-3 text-sm ${tab === id ? 'border-moss font-semibold text-moss-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}>{label}</button>)}</div>
        <details className="relative ml-auto"><summary className="btn btn-ghost btn-icon list-none" aria-label="更多動作"><MoreHorizontal size={18} /></summary>
          <div className="panel fixed right-4 z-30 grid min-w-44 p-1 shadow-lift [&>*]:justify-start">
            <Link className="btn btn-ghost" to={`/book/${live?.slug ?? book.slug}`}><Eye size={16} />開啟閱讀頁</Link>
            <button type="button" className="btn btn-ghost" onClick={() => void knowledge.duplicate(book.id).then((n) => navigate(`/studio/edit/${n.id}`), toastError)}><Copy size={16} />複製整本</button>
            {!isDraft && <button type="button" className="btn btn-ghost" onClick={() => void publish('draft')}>轉為草稿（下架）</button>}
            <button type="button" className="btn btn-ghost text-coral-ink" onClick={() => void knowledge.delete(book.id).then(() => { pending.current = null; toast('已移到回收桶'); navigate('/studio') }, toastError)}><Trash2 size={16} />刪除</button>
          </div>
        </details>
      </div>
      {restored && <div className="flex flex-wrap items-center gap-3 bg-brass-soft px-4 py-2 text-sm text-brass-ink sm:px-6">已載入上次未發布的草稿。<button type="button" className="font-semibold underline underline-offset-4" onClick={() => void discard().catch(toastError)}>捨棄草稿</button></div>}

      <div className="mx-auto max-w-[100rem] px-4 py-5 sm:px-6">
        {tab === 'details' && <DetailsPanel book={book} patch={patch} />}
        {tab === 'cover' && <CoverPanel book={book} patch={patch} />}
        {tab === 'links' && <LinksPanel book={book} patch={patch} />}
        {tab === 'content' && (
          <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
            <div>
              <Reorder.Group axis="y" values={book.chapters} onReorder={(chapters) => patch({ chapters })} as="ol" className="space-y-1" aria-label="章節排序">
                {book.chapters.map((c, i) => <ChapterRow key={c.id} chapter={c} active={c.id === chapter?.id} first={i === 0} last={i === book.chapters.length - 1} onSelect={() => setChapterId(c.id)} onMove={(by) => move(c.id, by)} />)}
              </Reorder.Group>
              <button type="button" className="btn mt-3 w-full" onClick={() => add({ title: '新章節', content: '' })}><Plus size={16} />新增章節</button>
              {missing.length > 0 && <details className="mt-3 text-sm"><summary className="text-ink-2">加入模板章節</summary><div className="mt-2 flex flex-wrap gap-1.5">{missing.map((m) => <button key={m.id} type="button" className="chip min-h-8 hover:text-ink" onClick={() => add(m)}><Plus size={12} />{m.title}</button>)}</div></details>}
            </div>
            {chapter ? (
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input aria-label="章節標題" className="input min-w-48 flex-1 font-semibold" maxLength={200} value={chapter.title} onChange={(e) => setChapter(chapter.id, { title: e.target.value })} />
                  <select aria-label="閱讀層次" className="input w-auto" value={chapter.level ?? ''} onChange={(e) => setChapter(chapter.id, { level: e.target.value ? Number(e.target.value) : undefined })}><option value="">附加章節</option>{LEVELS.map((l) => <option key={l.level} value={l.level}>{l.level}．{l.name}</option>)}</select>
                  <button type="button" className="btn btn-ghost btn-icon" aria-label="刪除章節" onClick={() => void removeChapter(chapter)}><Trash2 size={16} /></button>
                </div>
                <MarkdownEditor key={chapter.id} bookId={book.id} value={chapter.content} onChange={(content) => setChapter(chapter.id, { content })} />
              </div>
            ) : <Empty title="還沒有章節">新增一個空白章節，或從模板挑選。</Empty>}
          </div>
        )}
      </div>
      {preview && <Dialog label="預覽整本" onClose={() => setPreview(false)} className="w-[min(96vw,52rem)]"><DialogHeader title={book.title} onClose={() => setPreview(false)} /><div className="space-y-10 p-5 sm:p-8">{book.chapters.map((c) => <section key={c.id}><h2 className="mb-4 border-b border-line pb-2 text-2xl">{c.title}</h2><Markdown bookId={book.id}>{c.content}</Markdown></section>)}</div></Dialog>}
    </>
  )
}

function ChapterRow({ chapter: c, active, first, last, onSelect, onMove }: { chapter: Chapter; active: boolean; first: boolean; last: boolean; onSelect: () => void; onMove: (by: number) => void }) {
  const controls = useDragControls()
  return (
    <Reorder.Item value={c} as="li" dragListener={false} dragControls={controls} className={`flex items-center rounded-lg border ${active ? 'border-moss bg-moss-soft' : 'border-transparent bg-surface hover:border-line'}`}>
      <span role="img" aria-label="拖曳排序" onPointerDown={(e) => controls.start(e)} className="grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center text-ink-3 active:cursor-grabbing"><GripVertical size={15} /></span>
      <button type="button" aria-current={active ? 'true' : undefined} className="min-w-0 flex-1 truncate py-2 text-left text-sm" onClick={onSelect}>{c.level && <span className="mr-1.5 text-ink-3">{c.level}</span>}{c.title || '未命名'}</button>
      <span className="flex shrink-0">
        <button type="button" className="grid h-9 w-7 place-items-center text-ink-3 hover:text-ink disabled:opacity-25" disabled={first} aria-label={`上移 ${c.title}`} onClick={() => onMove(-1)}><ChevronUp size={15} /></button>
        <button type="button" className="grid h-9 w-7 place-items-center text-ink-3 hover:text-ink disabled:opacity-25" disabled={last} aria-label={`下移 ${c.title}`} onClick={() => onMove(1)}><ChevronDown size={15} /></button>
      </span>
    </Reorder.Item>
  )
}
