import { LayoutGrid, Library, Plus, Search, SlidersHorizontal, Table2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { updateSettings, useSettings, type Settings } from '@/app/settings'
import { Empty, useTitle } from '@/app/ui'
import { COMPLEXITY_CLASSES, DIFFICULTY_LABELS, TYPE_LABELS, type ComplexityClass } from '@/core/labels'
import { DIFFICULTIES, KNOWLEDGE_TYPES, type Difficulty, type KnowledgeType } from '@/core/schema'
import { useStore } from '@/data/store'
import { matchesFilters, type SearchFilters } from '@/search/engine'
import { BookPreview } from './BookPreview'
import { BookcaseView, CardView, TableView, type ShelfRow } from './views'

const VIEWS: { id: Settings['libraryView']; label: string; icon: typeof Library }[] = [
  { id: 'shelf', label: '書架', icon: Library }, { id: 'card', label: '卡片', icon: LayoutGrid }, { id: 'table', label: '表格', icon: Table2 },
]
const STATES = { favorite: '已收藏', reading: '閱讀中', unread: '未讀', done: '已讀完' }
const FILTER_KEYS = ['q', 'shelf', 'tag', 'difficulty', 'complexity', 'type', 'state']

export default function LibraryPage() {
  const { collectionId } = useParams()
  const { collections, published, favoriteIds, progressOf, isCompleted } = useStore()
  const { libraryView: view } = useSettings()
  const [params, setParams] = useSearchParams()
  const [openId, setOpenId] = useState<string>()
  const [showFilters, setShowFilters] = useState(false)
  const collection = collections.find((c) => c.id === collectionId)
  useTitle(collection?.name ?? '中央圖書館')

  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => setParams((p) => {
    const next = new URLSearchParams(p)
    if (v) next.set(k, v)
    else next.delete(k)
    return next
  }, { replace: true })

  const scope = useMemo(() => published.filter((b) => !collectionId || b.collectionIds.includes(collectionId)), [published, collectionId])
  const books = useMemo(() => {
    const val = (k: string) => params.get(k) || undefined
    const filters: SearchFilters = {
      shelfId: val('shelf'), tags: val('tag') ? [val('tag')!] : undefined,
      difficulties: val('difficulty') ? [val('difficulty') as Difficulty] : undefined,
      complexities: val('complexity') ? [val('complexity') as ComplexityClass] : undefined,
      types: val('type') ? [val('type') as KnowledgeType] : undefined,
    }
    const q = val('q')?.trim().toLowerCase()
    const state = val('state')
    return scope.filter((b) => {
      if (!matchesFilters(b, filters)) return false
      if (q && ![b.title, b.englishTitle, b.coreIdea, b.summary, ...b.tags].some((s) => s.toLowerCase().includes(q))) return false
      const p = progressOf(b.id)
      return !state || (state === 'favorite' ? favoriteIds.has(b.id) : state === 'done' ? isCompleted(b.id) : state === 'reading' ? p > 0 && !isCompleted(b.id) : p === 0)
    })
  }, [scope, params, favoriteIds, progressOf, isCompleted])
  const tags = useMemo(() => [...new Set(scope.flatMap((b) => b.tags))].sort((a, b) => a.localeCompare(b, 'zh-Hant')), [scope])
  const active = FILTER_KEYS.filter((k) => get(k)).length

  const rows = useMemo((): ShelfRow[] => {
    if (!collection) {
      const out = collections.map((c): ShelfRow => ({ key: c.id, name: `${c.icon} ${c.name}`, english: c.englishName, description: c.description, href: `/library/${c.id}`, books: books.filter((b) => b.collectionIds.includes(c.id)) }))
      const loose = books.filter((b) => !b.collectionIds.some((id) => collections.some((c) => c.id === id)))
      return loose.length ? [...out, { key: 'loose', name: '尚未分類', books: loose }] : out
    }
    const shelves = collection.shelves.filter((s) => !get('shelf') || s.id === get('shelf'))
    const out = shelves.map((s): ShelfRow => ({ key: s.id, name: s.name, english: s.englishName, description: s.description, addHref: `/studio/new?shelf=${encodeURIComponent(s.id)}`, books: books.filter((b) => b.categoryIds.includes(s.id)) }))
    const ids = new Set(collection.shelves.map((s) => s.id))
    const loose = books.filter((b) => !b.categoryIds.some((id) => ids.has(id)))
    return loose.length ? [...out, { key: 'loose', name: '尚未上架', books: loose }] : out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection, collections, books, params])

  const opened = openId ? published.find((b) => b.id === openId) : undefined
  const select = (key: string, label: string, options: [string, string][]) => (
    <label className="text-sm"><span className="label">{label}</span>
      <select className="input" value={get(key)} onChange={(e) => set(key, e.target.value)}><option value="">全部</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  )
  if (collectionId && !collection) return (
    <><TopBar crumbs={[{ label: '圖書館', to: '/library' }, { label: '找不到館藏' }]} /><div className="p-6"><Empty title="找不到這個館藏"><Link className="underline" to="/library">回到中央圖書館</Link></Empty></div></>
  )
  return (
    <>
      <TopBar crumbs={collection ? [{ label: '校園', to: '/' }, { label: '圖書館', to: '/library' }, { label: collection.name }] : [{ label: '校園', to: '/' }, { label: '圖書館' }]} />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl">{collection ? `${collection.icon} ${collection.name}` : '中央圖書館'}</h1>
            <p className="mt-1 text-ink-2">{collection ? collection.description || collection.englishName : `${collections.length} 個館藏，共 ${published.length} 本書。從書架上取下一本，慢慢讀。`}</p>
          </div>
          <Link to={collection ? `/studio/new?collection=${collection.id}` : '/studio/new'} className="btn btn-primary"><Plus size={16} />新增書籍</Link>
        </header>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <label className="relative min-w-48 flex-1 sm:max-w-xs">
            <span className="sr-only">在此館藏中篩選</span><Search size={16} className="absolute left-3 top-3 text-ink-3" aria-hidden />
            <input className="input pl-9" placeholder="篩選名稱、標籤或想法" value={get('q')} onChange={(e) => set('q', e.target.value)} />
          </label>
          <button type="button" className="btn" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={16} />篩選{active > 0 && `（${active}）`}</button>
          {active > 0 && <button type="button" className="btn btn-ghost" onClick={() => setParams({}, { replace: true })}><X size={16} />清除</button>}
          <div role="group" aria-label="檢視方式" className="ml-auto flex rounded-lg border border-line bg-surface p-0.5">
            {VIEWS.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => updateSettings({ libraryView: id })} className={`flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm ${view === id ? 'bg-moss-soft font-semibold text-moss-ink' : 'text-ink-2 hover:text-ink'}`}><Icon size={16} aria-hidden />{label}</button>)}
          </div>
        </div>
        {showFilters && (
          <div className="panel mt-3 grid grid-cols-2 gap-3 p-4 md:grid-cols-3 xl:grid-cols-6">
            {collection && select('shelf', '書架', collection.shelves.map((s) => [s.id, s.name]))}
            {select('tag', '標籤', tags.map((t) => [t, t]))}
            {select('difficulty', '難度', DIFFICULTIES.map((d) => [d, DIFFICULTY_LABELS[d]]))}
            {select('complexity', '時間複雜度', COMPLEXITY_CLASSES.map((c) => [c, c]))}
            {select('type', '類型', KNOWLEDGE_TYPES.map((t) => [t, TYPE_LABELS[t]]))}
            {select('state', '閱讀狀態', Object.entries(STATES))}
          </div>
        )}

        <div className="mt-6">
          {books.length === 0 && (active > 0 || view !== 'shelf')
            ? <Empty title={active > 0 ? '沒有符合條件的書' : '這裡還沒有書'}>{active > 0 ? '試著放寬篩選條件。' : <Link className="underline" to={`/studio/new${collection ? `?collection=${collection.id}` : ''}`}>到內容工作室寫下第一本</Link>}</Empty>
            : view === 'shelf' ? <BookcaseView rows={active > 0 ? rows.filter((r) => r.books.length) : rows} onOpen={(b) => setOpenId(b.id)} />
              : view === 'card' ? <CardView books={books} onOpen={(b) => setOpenId(b.id)} />
                : <TableView books={books} onOpen={(b) => setOpenId(b.id)} />}
        </div>
      </div>
      {opened && <BookPreview book={opened} onClose={() => setOpenId(undefined)} />}
    </>
  )
}
