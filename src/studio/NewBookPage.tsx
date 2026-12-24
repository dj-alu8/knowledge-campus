import { tr } from '@/core/i18n'
import { FileText, FileUp, LayoutTemplate, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast, toastError } from '@/app/ui'
import { TYPE_LABELS } from '@/core/labels'
import { isHistory, isLandmark, isTraffic, KNOWLEDGE_TYPES, type BookSummary, type KnowledgeType } from '@/core/schema'
import { shelfForType } from '@/core/shelves'
import { chaptersFor } from '@/core/templates'
import { useStore } from '@/data/store'
import { Field, ShelfPicker } from './fields'
import { HistoryFields } from './HistoryFields'
import { LandmarkFields } from './LandmarkFields'
import { TrafficFields } from './TrafficFields'
import { StudioLayout } from './StudioLayout'

const MODES = [
  { id: 'quick', label: tr('快速新增', 'Quick add'), hint: tr('名稱、分類與一句核心想法，立刻上架', 'A name, a category and one core idea, straight onto the shelf'), icon: Zap },
  { id: 'template', label: tr('使用模板', 'Use a template'), hint: tr('依知識類型建立完整章節，再慢慢填寫', 'Start with the full set of chapters for a knowledge type and fill them in over time'), icon: LayoutTemplate },
  { id: 'blank', label: tr('空白書籍', 'Blank book'), hint: tr('從零開始安排自己的章節', 'Arrange your own chapters from scratch'), icon: FileText },
] as const
type Mode = (typeof MODES)[number]['id']

function commonType(books: BookSummary[], place: { collectionIds: string[]; categoryIds: string[] }): KnowledgeType {
  const onShelf = books.filter((b) => b.categoryIds.some((id) => place.categoryIds.includes(id)))
  const pool = onShelf.length ? onShelf : books.filter((b) => b.collectionIds.some((id) => place.collectionIds.includes(id)))
  const count = new Map<KnowledgeType, number>()
  for (const b of pool) count.set(b.type, (count.get(b.type) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (place.collectionIds.includes('cat') ? 'scientific-concept' : place.collectionIds.length ? 'concept' : 'algorithm')
}

export default function NewBookPage() {
  const { knowledge, collections, published } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>('quick')
  const [title, setTitle] = useState(params.get('title') ?? '')
  const [englishTitle, setEnglish] = useState('')
  const [coreIdea, setCore] = useState('')
  const [busy, setBusy] = useState(false)
  const shelf = params.get('shelf')
  const [place, setPlace] = useState(() => {
    const c = shelf?.split('/')[0] ?? params.get('collection')
    return { collectionIds: c && collections.some((x) => x.id === c) ? [c] : [], categoryIds: shelf ? [shelf] : [] }
  })

  const [chosen, setType] = useState<KnowledgeType | undefined>(() => KNOWLEDGE_TYPES.find((t) => t === params.get('type')))
  // 沒有指定時，跟著同一座書架（或館藏）裡最常見的類型走，不預設每本書都是演算法
  const type = chosen ?? commonType(published, place)
  const history = isHistory(type), traffic = isTraffic(type)
  const shelfOfType = shelfForType(type)
  // 從歷史地圖過來時，帶入當時的年份與位置
  const [metadata, setMetadata] = useState<Record<string, unknown>>(() => {
    const at = params.get('at')?.split(',').map(Number), year = params.get('year'), region = params.get('region')
    return { ...(year ? { startDate: year } : {}), ...(at?.length === 2 && at.every(Number.isFinite) ? { coordinates: at } : {}), ...(region ? { regionIds: [region] } : {}), ...(params.get('country') ? { countryCode: params.get('country') } : {}) }
  })

  const create = async () => {
    setBusy(true)
    try {
      const book = await knowledge.create({
        title: title.trim(), englishTitle: englishTitle.trim(), coreIdea: coreIdea.trim(), type, ...(shelfOfType && !place.categoryIds.length ? { collectionIds: [...new Set([...place.collectionIds, ...shelfOfType.collectionIds])], categoryIds: shelfOfType.categoryIds } : place), ...(history || traffic ? { metadata } : {}),
        chapters: mode === 'blank' ? [{ id: 'chapter-1', title: tr('第一章', 'Chapter one'), content: '' }] : chaptersFor(type),
        status: mode === 'quick' ? 'published' : 'draft',
      })
      if (mode === 'quick') {
        toast(tr(`《${book.title}》已上架`, `“${book.title}” is on the shelf`), { action: { label: tr('繼續撰寫', 'Keep writing'), run: () => navigate(`/studio/edit/${book.id}`) } })
        navigate(`/book/${book.slug}`)
      } else navigate(`/studio/edit/${book.id}`)
    } catch (e) {
      toastError(e)
      setBusy(false)
    }
  }
  return (
    <StudioLayout title={tr('新增書籍', 'New book')} intro={tr('先留下一個念頭就好，內容永遠可以之後再補。', 'Just catch the thought. The content can always come later.')}>
      <span hidden data-unsaved={!!(title.trim() || englishTitle.trim() || coreIdea.trim())} />
      <div role="radiogroup" aria-label={tr('建立方式', 'How to create it')} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODES.map(({ id, label, hint, icon: Icon }) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id)} className={`flex flex-col rounded-xl border p-4 text-left ${mode === id ? 'border-moss bg-moss-soft' : 'border-line bg-surface hover:border-ink-3'}`}>
            <span className="flex items-center gap-2 font-semibold"><Icon size={17} aria-hidden />{label}</span><span className="mt-1 block text-sm text-ink-2">{hint}</span>
          </button>
        ))}
        <Link to="/studio/import" className="rounded-xl border border-line bg-surface p-4 hover:border-ink-3"><span className="flex items-center gap-2 font-semibold"><FileUp size={17} aria-hidden />{tr('匯入檔案', 'Import files')}</span><span className="mt-1 block text-sm text-ink-2">{tr('Markdown、JSON 或 GeoJSON，可一次匯入多份', 'Markdown, JSON or GeoJSON, several at once')}</span></Link>
      </div>
      <form className="mt-7 grid gap-x-8 gap-y-5 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void create() }}>
        <div className="space-y-5">
          <Field label={tr('名稱（必填）', 'Name (required)')}><input className="input" required maxLength={200} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr('例如：Tarjan 演算法', 'For example: Tarjan’s algorithm')} /></Field>
          <Field label={tr('英文名稱', 'English name')} hint={tr('會用來產生網址；可以留空', 'Used for the URL. May be left empty')}><input className="input" maxLength={200} value={englishTitle} onChange={(e) => setEnglish(e.target.value)} placeholder="Tarjan's Algorithm" /></Field>
          <Field label={tr('一句話核心想法', 'Core idea in one sentence')}><textarea className="input min-h-20" maxLength={1000} value={coreIdea} onChange={(e) => setCore(e.target.value)} placeholder={tr('如果只能記住一件事，會是什麼？', 'If you could remember only one thing, what would it be?')} /></Field>
          <Field label={tr('知識類型', 'Knowledge type')}><select className="input" value={type} onChange={(e) => setType(e.target.value as KnowledgeType)}>{KNOWLEDGE_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}</select></Field>
          {history && <HistoryFields book={{ type, title, metadata }} patch={setMetadata} />}
          {traffic && <TrafficFields book={{ type, title, metadata }} patch={setMetadata} />}
          {isLandmark(type) && <LandmarkFields book={{ type, title, metadata }} patch={setMetadata} />}
          {mode === 'template' && <div className="rounded-xl bg-sunken p-4 text-sm"><p className="font-semibold">{tr('將建立這些章節（可自由增刪）', 'These chapters will be created (add or remove freely)')}</p><ol className="mt-1 list-decimal pl-5 text-ink-2">{chaptersFor(type).map((c) => <li key={c.id}>{c.title}</li>)}</ol></div>}
        </div>
        <div><span className="label">{tr('放在哪些書架？（可複選）', 'Which shelves? (choose any number)')}</span><ShelfPicker {...place} onChange={setPlace} /><p className="mt-2 text-sm text-ink-3">{tr('找不到合適的分類？', 'No suitable category? ')}<Link className="underline" to="/studio/collections">{tr('建立新的館藏或書架', 'Create a collection or shelf')}</Link></p></div>
        <div className="lg:col-span-2"><button className="btn btn-primary px-6" disabled={busy || !title.trim()}>{mode === 'quick' ? tr('建立並上架', 'Create and shelve') : tr('建立並開始撰寫', 'Create and start writing')}</button></div>
      </form>
    </StudioLayout>
  )
}
