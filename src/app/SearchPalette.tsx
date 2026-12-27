import { locale, subtitle, tr } from '@/core/i18n'
import { MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { COMPLEXITY_CLASSES, complexityLabel, DIFFICULTY_LABELS, headlineTime, TYPE_LABELS, type ComplexityClass } from '@/core/labels'
import { DIFFICULTIES, type Difficulty } from '@/core/schema'
import { BookCover } from '@/covers/BookCover'
import { useStore } from '@/data/store'
import { groupByDomain } from '@/library/domains'
import { HALL_NAMES, hrefOf, mapHref, type HallId } from '@/links/halls'
import type { SearchHit } from '@/search/engine'
import { groupHits, MAX_ROWS, toRow, type ResultGroup, type ResultRow } from '@/search/groups'
import { Dialog, useDebounced } from './ui'
import { LOCATE } from './url'

type Scope = 'all' | 'new' | 'recent' | 'favorite'
const NO_HITS: SearchHit[] = []
const SCOPES: [Scope, string][] = [['all', tr('全部', 'All')], ['new', tr('最近新增', 'Recently added')], ['recent', tr('最近閱讀', 'Recently read')], ['favorite', tr('我的收藏', 'Favorites')]]

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const { knowledge, books, published, collections, userData, favoriteIds } = useStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<Scope>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [collectionId, setCollection] = useState('')
  const [shelfId, setShelf] = useState('')
  const [tag, setTag] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('')
  const [complexity, setComplexity] = useState<ComplexityClass | ''>('')
  const [result, setResult] = useState<{ hits: SearchHit[]; query: string } | null>(null)
  const [active, setActive] = useState(0)
  const [expanded, setExpanded] = useState<ReadonlySet<HallId>>(new Set())
  const list = useRef<HTMLUListElement>(null)
  const q = useDebounced(query, 90)
  const hasComplexity = !!complexity || published.some((b) => (!collectionId || b.collectionIds.includes(collectionId)) && headlineTime(b))

  const order = useMemo(() => {
    if (scope === 'new') return [...published].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20).map((b) => b.id)
    if (scope === 'recent') return [...userData.progress].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((p) => p.bookId)
    if (scope === 'favorite') return [...favoriteIds]
    return null
  }, [scope, published, userData, favoriteIds])

  useEffect(() => {
    let alive = true
    void knowledge
      .search(q, {
        collectionId: collectionId || undefined, shelfId: shelfId || undefined, tags: tag ? [tag] : undefined,
        difficulties: difficulty ? [difficulty] : undefined, complexities: complexity ? [complexity] : undefined,
        ids: order ? new Set(order) : undefined,
      })
      .then((hits) => {
        if (!alive) return
        if (!q.trim() && order) hits.sort((a, b) => order.indexOf(a.book.id) - order.indexOf(b.book.id))
        setResult({ hits, query: q })
        setExpanded(new Set())
        setActive(0)
      })
    return () => {
      alive = false
    }
  }, [knowledge, q, order, collectionId, shelfId, tag, difficulty, complexity, books])

  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const hits = result?.hits ?? NO_HITS
  // 沒有輸入文字時依範圍的順序（例如最近閱讀）列出，不分組
  const sections = useMemo<ResultGroup[]>(() => {
    if (result?.query.trim()) return groupHits(hits, expanded)
    return hits.length ? [{ total: hits.length, rows: hits.slice(0, MAX_ROWS).map(toRow) }] : []
  }, [result, hits, expanded])
  const rows = useMemo(() => sections.flatMap((g) => g.rows), [sections])
  const current = rows[active]
  const open = (hit: SearchHit | undefined) => {
    if (!hit) return
    onClose()
    void navigate(hrefOf(hit.book), { state: LOCATE })
  }
  const choose = (r: ResultRow | undefined) => {
    if (r?.kind === 'more') setExpanded((s) => new Set(s).add(r.hall))
    else open(r?.hit)
  }
  const tags = useMemo(() => [...new Set(published.flatMap((b) => b.tags))].sort((a, b) => a.localeCompare(b, locale)), [published])
  const shelves = collections.find((c) => c.id === collectionId)?.shelves ?? []
  const { groups, singles } = groupByDomain(collections)

  return (
    <Dialog label={tr('搜尋全部館藏', 'Search all collections')} onClose={onClose} className="mt-[8dvh] w-[min(94vw,42rem)]">
      <div
        className="flex max-h-[80dvh] flex-col"
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            // 輸入後立刻按 Enter：等去抖動結果追上再開啟
            if (result?.query === query) choose(current)
            else void knowledge.search(query).then((r) => open(r[0]))
          }
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={20} className="shrink-0 text-ink-3" aria-hidden />
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr('書名、內文、歷史、景點或標誌', 'Books, history, landmarks, signs')} aria-label={tr('搜尋知識', 'Search knowledge')} role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={current?.id} className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-3" />
          <button type="button" className="btn btn-ghost btn-icon" aria-label={tr('篩選條件', 'Filters')} aria-pressed={showFilters} onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal size={18} /></button>
        </div>
        <div className="flex flex-wrap gap-1 px-3 py-2" role="group" aria-label={tr('範圍', 'Scope')}>
          {SCOPES.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={scope === id} onClick={() => setScope(id)} className="btn btn-ghost min-h-9 px-3">{label}</button>
          ))}
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 gap-2 border-t border-line px-4 py-3 sm:grid-cols-3">
            <select className="input" aria-label={tr('館藏', 'Collection')} value={collectionId} onChange={(e) => { setCollection(e.target.value); setShelf('') }}>
              <option value="">{tr('所有館藏', 'All collections')}</option>{groups.map((g) => <optgroup key={g.domain} label={g.domain}>{g.collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}{singles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="input" aria-label={tr('書架', 'Shelf')} value={shelfId} disabled={!collectionId} onChange={(e) => setShelf(e.target.value)}>
              <option value="">{tr('所有書架', 'All shelves')}</option>{shelves.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="input" aria-label={tr('標籤', 'Tag')} value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">{tr('所有標籤', 'All tags')}</option>{tags.map((t) => <option key={t}>{t}</option>)}
            </select>
            <select className="input" aria-label={tr('難度', 'Difficulty')} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | '')}>
              <option value="">{tr('所有難度', 'All difficulties')}</option>{DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}
            </select>
            {hasComplexity && <select className="input" aria-label={tr('時間複雜度', 'Time complexity')} value={complexity} onChange={(e) => setComplexity(e.target.value as ComplexityClass | '')}>
              <option value="">{tr('所有複雜度', 'All complexities')}</option>{COMPLEXITY_CLASSES.map((c) => <option key={c} value={c}>{complexityLabel(c)}</option>)}
            </select>}
          </div>
        )}
        <ul ref={list} id="search-results" role="listbox" aria-label={tr('搜尋結果', 'Search results')} className="min-h-40 flex-1 overflow-y-auto border-t border-line p-2">
          {sections.map((g) => (
            <li key={g.hall ?? 'all'} role={g.hall ? 'group' : 'presentation'} aria-label={g.hall && HALL_NAMES[g.hall]} data-hall={g.hall}>
              {g.hall && <p aria-hidden className="flex items-baseline gap-2 px-2 pb-1 pt-2 text-sm font-semibold text-ink-2">{HALL_NAMES[g.hall]}<span className="font-normal tabular-nums text-ink-3">{g.total}</span></p>}
              <ul role="presentation">
                {g.rows.map((r) => {
                  const on = r === current
                  const option = { id: r.id, role: 'option', 'aria-selected': on, onPointerMove: () => { if (!on) setActive(rows.indexOf(r)) }, onClick: () => choose(r) }
                  if (r.kind === 'more') return <li key={r.id} {...option} className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-moss-ink ${on ? 'bg-moss-soft' : ''}`}>{tr(`顯示其他 ${r.rest} 筆`, `Show ${r.rest} more`)}</li>
                  const { book, snippet } = r.hit
                  return (
                    <li key={r.id} {...option} className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 ${on ? 'bg-moss-soft' : ''}`}>
                      <div className="w-9 shrink-0 overflow-hidden rounded-sm"><BookCover book={book} /></div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{book.title} <span className="text-sm font-normal text-ink-2">{subtitle(book.title, book.englishTitle)}</span></p>
                        <p className="truncate text-sm text-ink-2">
                          {snippet && query ? <>{snippet.before}<mark className="rounded bg-brass-soft px-0.5 text-brass-ink">{snippet.match}</mark>{snippet.after}</> : book.coreIdea || book.summary}
                        </p>
                      </div>
                      <span className="hidden shrink-0 font-mono text-xs text-ink-3 sm:block">{headlineTime(book) || TYPE_LABELS[book.type]}</span>
                      {mapHref(book) && <MapPin size={15} className="shrink-0 text-ink-3" role="img" aria-label={tr('在地圖上開啟', 'Opens on the map')} />}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
          {result && !hits.length && (
            <li className="px-4 py-10 text-center text-ink-2">
              {query ? tr(`沒有找到「${query}」`, `No results for “${query}”`) : tr('這個範圍還沒有書', 'No books in this scope yet')}
              {query && <button type="button" className="btn mx-auto mt-4" onClick={() => { onClose(); void navigate(`/studio/new?title=${encodeURIComponent(query)}`) }}>{tr('新增一本「', 'Add a book called “')}{query}{tr('」', '”')}</button>}
            </li>
          )}
        </ul>
      </div>
    </Dialog>
  )
}
