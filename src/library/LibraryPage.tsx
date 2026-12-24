import { locale, subtitle, tr, plural } from '@/core/i18n'
import { LayoutGrid, Library, Plus, Search, SlidersHorizontal, Table2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { TopBar, type Crumb } from '@/app/Shell'
import { updateSettings, useSettings, type Settings } from '@/app/settings'
import { Empty, useTitle } from '@/app/ui'
import { COMPLEXITY_CLASSES, complexityLabel, DIFFICULTY_LABELS, headlineTime, TYPE_LABELS, type ComplexityClass } from '@/core/labels'
import { DIFFICULTIES, KNOWLEDGE_TYPES, type Difficulty, type KnowledgeType } from '@/core/schema'
import { useStore } from '@/data/store'
import { matchesFilters, type SearchFilters } from '@/search/engine'
import { BookPreview } from './BookPreview'
import { domainHref, domainOf, groupByDomain } from './domains'
import { BookcaseView, CardView, TableView, type ShelfRow } from './views'

const VIEWS: { id: Settings['libraryView']; label: string; icon: typeof Library }[] = [
  { id: 'shelf', label: tr('書架', 'Shelves'), icon: Library }, { id: 'card', label: tr('卡片', 'Cards'), icon: LayoutGrid }, { id: 'table', label: tr('表格', 'Table'), icon: Table2 },
]
const STATES = { favorite: tr('已收藏', 'Favorites'), reading: tr('閱讀中', 'Reading'), unread: tr('未讀', 'Unread'), done: tr('已讀完', 'Finished') }
const FILTER_KEYS = ['q', 'shelf', 'tag', 'difficulty', 'complexity', 'type', 'state']

export default function LibraryPage() {
  const { collectionId } = useParams()
  const { collections, published, favoriteIds, progressOf, isCompleted } = useStore()
  const { libraryView: view } = useSettings()
  const [params, setParams] = useSearchParams()
  const [openId, setOpenId] = useState<string>()
  const [showFilters, setShowFilters] = useState(false)
  const collection = collections.find((c) => c.id === collectionId)
  const { groups, singles } = useMemo(() => groupByDomain(collections), [collections])
  /** 目前館藏所屬的大類，或以 ?domain= 直接瀏覽的大類 */
  const group = domainOf(groups, collectionId ?? params.get('domain'))
  const domain = collectionId ? undefined : group
  useTitle(collection?.name ?? domain?.domain ?? tr('中央圖書館', 'Central Library'))

  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => setParams((p) => {
    const next = new URLSearchParams(p)
    if (v) next.set(k, v)
    else next.delete(k)
    return next
  }, { replace: true })

  const scope = useMemo(() => {
    const ids = collectionId ? [collectionId] : domain?.collections.map((c) => c.id)
    return ids ? published.filter((b) => b.collectionIds.some((id) => ids.includes(id))) : published
  }, [published, collectionId, domain])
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
  const tags = useMemo(() => [...new Set(scope.flatMap((b) => b.tags))].sort((a, b) => a.localeCompare(b, locale)), [scope])
  // 只有部分知識類型有複雜度；目前範圍裡沒有的條件就不顯示
  const types = useMemo(() => KNOWLEDGE_TYPES.filter((t) => t === params.get('type') || scope.some((b) => b.type === t)), [scope, params])
  const hasComplexity = !!get('complexity') || scope.some((b) => headlineTime(b))
  const active = FILTER_KEYS.filter((k) => get(k)).length

  const sections = useMemo((): { title?: string; note?: string; href?: string; rows: ShelfRow[] }[] => {
    if (!collection) {
      const toRows = (list: typeof collections) => list.map((c): ShelfRow => ({ key: c.id, name: `${c.icon} ${c.name}`, english: subtitle(c.name, c.englishName), description: c.description, href: `/library/${c.id}`, books: books.filter((b) => b.collectionIds.includes(c.id)) }))
      const loose = books.filter((b) => !b.collectionIds.some((id) => collections.some((c) => c.id === id)))
      const others = [...toRows(singles), ...(loose.length ? [{ key: 'loose', name: tr('尚未分類', 'Uncategorized'), books: loose }] : [])]
      if (domain) return [{ rows: toRows(domain.collections) }]
      if (!groups.length) return [{ rows: others }]
      return [
        ...groups.map((g) => ({ title: g.domain, note: tr(`${g.collections.length} 個館藏`, plural(g.collections.length, 'collection')), href: domainHref(g), rows: toRows(g.collections) })),
        { title: tr('其他館藏', 'Other collections'), rows: others },
      ]
    }
    const shelves = collection.shelves.filter((s) => !get('shelf') || s.id === get('shelf'))
    const out = shelves.map((s): ShelfRow => ({ key: s.id, name: s.name, english: subtitle(s.name, s.englishName), description: s.description, addHref: `/studio/new?shelf=${encodeURIComponent(s.id)}`, books: books.filter((b) => b.categoryIds.includes(s.id)) }))
    const ids = new Set(collection.shelves.map((s) => s.id))
    const loose = books.filter((b) => !b.categoryIds.some((id) => ids.has(id)))
    return [{ rows: loose.length ? [...out, { key: 'loose', name: tr('尚未上架', 'Not shelved yet'), books: loose }] : out }]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection, collections, groups, singles, domain, books, params])

  const opened = openId ? published.find((b) => b.id === openId) : undefined
  const select = (key: string, label: string, options: [string, string][]) => (
    <label className="text-sm"><span className="label">{label}</span>
      <select className="input" value={get(key)} onChange={(e) => set(key, e.target.value)}><option value="">{tr('全部', 'All')}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  )
  if (collectionId && !collection) return (
    <><TopBar crumbs={[{ label: tr('圖書館', 'Library'), to: '/library' }, { label: tr('找不到館藏', 'Collection not found') }]} /><div className="p-6"><Empty title={tr('找不到這個館藏', 'This collection does not exist')}><Link className="underline" to="/library">{tr('回到中央圖書館', 'Back to the Central Library')}</Link></Empty></div></>
  )
  const crumbs: Crumb[] = [{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('圖書館', 'Library'), to: '/library' }]
  if (group) crumbs.push({ label: group.domain, to: domainHref(group) })
  if (collection) crumbs.push({ label: collection.name })
  delete crumbs.at(-1)!.to
  const visible = sections.map((s) => ({ ...s, rows: active > 0 ? s.rows.filter((r) => r.books.length) : s.rows })).filter((s) => s.rows.length)
  return (
    <>
      <TopBar crumbs={crumbs} />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl">{collection ? `${collection.icon} ${collection.name}` : domain?.domain ?? tr('中央圖書館', 'Central Library')}</h1>
            <p className="mt-1 text-ink-2">{collection ? collection.description || subtitle(collection.name, collection.englishName) : domain ? tr(`${domain.collections.map((c) => c.name).join('、')}，共 ${scope.length} 本書。`, `${domain.collections.map((c) => c.name).join(', ')}: ${plural(scope.length, 'book')}.`) : tr(`${collections.length} 個館藏，共 ${published.length} 本書。從書架上取下一本，慢慢讀。`, `${plural(collections.length, 'collection')}, ${plural(published.length, 'book')}. Take one off the shelf and read slowly.`)}</p>
          </div>
          <Link to={collection ? `/studio/new?collection=${collection.id}` : '/studio/new'} className="btn btn-primary"><Plus size={16} />{tr('新增書籍', 'New book')}</Link>
        </header>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <label className="relative min-w-48 flex-1 sm:max-w-xs">
            <span className="sr-only">{tr('在此館藏中篩選', 'Filter this collection')}</span><Search size={16} className="absolute left-3 top-3 text-ink-3" aria-hidden />
            <input className="input pl-9" placeholder={tr('篩選名稱、標籤或想法', 'Filter by title, tag or idea')} value={get('q')} onChange={(e) => set('q', e.target.value)} />
          </label>
          <button type="button" className="btn" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={16} />{tr('篩選', 'Filters')}{active > 0 && tr(`（${active}）`, ` (${active})`)}</button>
          {active > 0 && <button type="button" className="btn btn-ghost" onClick={() => setParams(domain ? { domain: get('domain') } : {}, { replace: true })}><X size={16} />{tr('清除', 'Clear')}</button>}
          <div role="group" aria-label={tr('檢視方式', 'View')} className="ml-auto flex rounded-lg border border-line bg-surface p-0.5">
            {VIEWS.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => updateSettings({ libraryView: id })} className={`flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm ${view === id ? 'bg-moss-soft font-semibold text-moss-ink' : 'text-ink-2 hover:text-ink'}`}><Icon size={16} aria-hidden />{label}</button>)}
          </div>
        </div>
        {showFilters && (
          <div className="panel mt-3 grid grid-cols-2 gap-3 p-4 md:grid-cols-3 xl:grid-cols-6">
            {collection && select('shelf', tr('書架', 'Shelf'), collection.shelves.map((s) => [s.id, s.name]))}
            {select('tag', tr('標籤', 'Tags'), tags.map((t) => [t, t]))}
            {select('difficulty', tr('難度', 'Difficulty'), DIFFICULTIES.map((d) => [d, DIFFICULTY_LABELS[d]]))}
            {hasComplexity && select('complexity', tr('時間複雜度', 'Time complexity'), COMPLEXITY_CLASSES.map((c) => [c, complexityLabel(c)]))}
            {select('type', tr('類型', 'Type'), types.map((t) => [t, TYPE_LABELS[t]]))}
            {select('state', tr('閱讀狀態', 'Reading status'), Object.entries(STATES))}
          </div>
        )}

        <div className="mt-6">
          {books.length === 0 && (active > 0 || view !== 'shelf')
            ? <Empty title={active > 0 ? tr('沒有符合條件的書', 'No books match') : tr('這裡還沒有書', 'No books here yet')}>{active > 0 ? tr('試著放寬篩選條件。', 'Try loosening the filters.') : <Link className="underline" to={`/studio/new${collection ? `?collection=${collection.id}` : ''}`}>{tr('到內容工作室寫下第一本', 'Write the first one in the Content Studio')}</Link>}</Empty>
            : view === 'shelf' ? <div className="grid gap-10">{visible.map((s, i) => (
                <div key={s.title ?? i} className="min-w-0">
                  {s.title && <header className="mb-3 flex items-baseline gap-3"><h2 className="text-2xl">{s.href ? <Link to={s.href} className="hover:underline">{s.title}</Link> : s.title}</h2>{s.note && <span className="text-sm text-ink-3">{s.note}</span>}</header>}
                  <BookcaseView rows={s.rows} onOpen={(b) => setOpenId(b.id)} />
                </div>
              ))}</div>
              : view === 'card' ? <CardView books={books} onOpen={(b) => setOpenId(b.id)} />
                : <TableView books={books} onOpen={(b) => setOpenId(b.id)} />}
        </div>
      </div>
      {opened && <BookPreview book={opened} onClose={() => setOpenId(undefined)} />}
    </>
  )
}
