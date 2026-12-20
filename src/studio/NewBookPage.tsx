import { FileText, FileUp, LayoutTemplate, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast, toastError } from '@/app/ui'
import { TYPE_LABELS } from '@/core/labels'
import { KNOWLEDGE_TYPES, type KnowledgeType } from '@/core/schema'
import { chaptersFor } from '@/core/templates'
import { useStore } from '@/data/store'
import { Field, ShelfPicker } from './fields'
import { StudioLayout } from './StudioLayout'

const MODES = [
  { id: 'quick', label: '快速新增', hint: '名稱、分類與一句核心想法，立刻上架', icon: Zap },
  { id: 'template', label: '使用模板', hint: '依知識類型建立完整章節，再慢慢填寫', icon: LayoutTemplate },
  { id: 'blank', label: '空白書籍', hint: '從零開始安排自己的章節', icon: FileText },
] as const
type Mode = (typeof MODES)[number]['id']

export default function NewBookPage() {
  const { knowledge, collections } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>('quick')
  const [title, setTitle] = useState(params.get('title') ?? '')
  const [englishTitle, setEnglish] = useState('')
  const [coreIdea, setCore] = useState('')
  const [type, setType] = useState<KnowledgeType>('algorithm')
  const [busy, setBusy] = useState(false)
  const shelf = params.get('shelf')
  const [place, setPlace] = useState(() => {
    const c = shelf?.split('/')[0] ?? params.get('collection')
    return { collectionIds: c && collections.some((x) => x.id === c) ? [c] : [], categoryIds: shelf ? [shelf] : [] }
  })

  const create = async () => {
    setBusy(true)
    try {
      const book = await knowledge.create({
        title: title.trim(), englishTitle: englishTitle.trim(), coreIdea: coreIdea.trim(), type, ...place,
        chapters: mode === 'blank' ? [{ id: 'chapter-1', title: '第一章', content: '' }] : chaptersFor(type),
        status: mode === 'quick' ? 'published' : 'draft',
      })
      if (mode === 'quick') {
        toast(`《${book.title}》已上架`, { action: { label: '繼續撰寫', run: () => navigate(`/studio/edit/${book.id}`) } })
        navigate(`/book/${book.slug}`)
      } else navigate(`/studio/edit/${book.id}`)
    } catch (e) {
      toastError(e)
      setBusy(false)
    }
  }
  return (
    <StudioLayout title="新增書籍" intro="先留下一個念頭就好，內容永遠可以之後再補。">
      <div role="radiogroup" aria-label="建立方式" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODES.map(({ id, label, hint, icon: Icon }) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id)} className={`flex flex-col rounded-xl border p-4 text-left ${mode === id ? 'border-moss bg-moss-soft' : 'border-line bg-surface hover:border-ink-3'}`}>
            <span className="flex items-center gap-2 font-semibold"><Icon size={17} aria-hidden />{label}</span><span className="mt-1 block text-sm text-ink-2">{hint}</span>
          </button>
        ))}
        <Link to="/studio/import" className="rounded-xl border border-line bg-surface p-4 hover:border-ink-3"><span className="flex items-center gap-2 font-semibold"><FileUp size={17} aria-hidden />匯入檔案</span><span className="mt-1 block text-sm text-ink-2">Markdown 或 JSON，可一次匯入多份</span></Link>
      </div>
      <form className="mt-7 grid gap-x-8 gap-y-5 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void create() }}>
        <div className="space-y-5">
          <Field label="名稱（必填）"><input className="input" required maxLength={200} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：Tarjan 演算法" /></Field>
          <Field label="英文名稱" hint="會用來產生網址；可以留空"><input className="input" maxLength={200} value={englishTitle} onChange={(e) => setEnglish(e.target.value)} placeholder="Tarjan's Algorithm" /></Field>
          <Field label="一句話核心想法"><textarea className="input min-h-20" maxLength={1000} value={coreIdea} onChange={(e) => setCore(e.target.value)} placeholder="如果只能記住一件事，會是什麼？" /></Field>
          <Field label="知識類型"><select className="input" value={type} onChange={(e) => setType(e.target.value as KnowledgeType)}>{KNOWLEDGE_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}</select></Field>
          {mode === 'template' && <div className="rounded-xl bg-sunken p-4 text-sm"><p className="font-semibold">將建立這些章節（可自由增刪）</p><ol className="mt-1 list-decimal pl-5 text-ink-2">{chaptersFor(type).map((c) => <li key={c.id}>{c.title}</li>)}</ol></div>}
        </div>
        <div><span className="label">放在哪些書架？（可複選）</span><ShelfPicker {...place} onChange={setPlace} /><p className="mt-2 text-sm text-ink-3">找不到合適的分類？<Link className="underline" to="/studio/collections">建立新的館藏或書架</Link></p></div>
        <div className="lg:col-span-2"><button className="btn btn-primary px-6" disabled={busy || !title.trim()}>{mode === 'quick' ? '建立並上架' : '建立並開始撰寫'}</button></div>
      </form>
    </StudioLayout>
  )
}
