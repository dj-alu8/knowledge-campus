import { Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { COMPLEXITY_CLASSES, DIFFICULTY_LABELS, headlineTime, type ComplexityClass } from '@/core/labels'
import { DIFFICULTIES, type Difficulty } from '@/core/schema'
import { BookCover } from '@/covers/BookCover'
import { useStore } from '@/data/store'
import type { SearchHit } from '@/search/engine'
import { Dialog, useDebounced } from './ui'

type Scope = 'all' | 'new' | 'recent' | 'favorite'
const SCOPES: [Scope, string][] = [['all', '全部'], ['new', '最近新增'], ['recent', '最近閱讀'], ['favorite', '我的收藏']]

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
  const list = useRef<HTMLUListElement>(null)
  const q = useDebounced(query, 90)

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
        setResult({ hits: hits.slice(0, 40), query: q })
        setActive(0)
      })
    return () => {
      alive = false
    }
  }, [knowledge, q, order, collectionId, shelfId, tag, difficulty, complexity, books])

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const hits = result?.hits ?? []
  const open = (hit: SearchHit | undefined) => {
    if (!hit) return
    onClose()
    void navigate(`/book/${hit.book.slug}`)
  }
  const tags = useMemo(() => [...new Set(published.flatMap((b) => b.tags))].sort((a, b) => a.localeCompare(b, 'zh-Hant')), [published])
  const shelves = collections.find((c) => c.id === collectionId)?.shelves ?? []

  return (
    <Dialog label="搜尋全部館藏" onClose={onClose} className="mt-[8dvh] w-[min(94vw,42rem)]">
      <div
        className="flex max-h-[80dvh] flex-col"
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(0, Math.min(hits.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            // 輸入後立刻按 Enter：等去抖動結果追上再開啟
            if (result?.query === query) open(hits[active])
            else void knowledge.search(query).then((r) => open(r[0]))
          }
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={20} className="shrink-0 text-ink-3" aria-hidden />
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="書名、標籤或內文，中英文皆可" aria-label="搜尋知識" role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={hits[active] ? `hit-${hits[active].book.id}` : undefined} className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-3" />
          <button type="button" className="btn btn-ghost btn-icon" aria-label="篩選條件" aria-pressed={showFilters} onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal size={18} /></button>
        </div>
        <div className="flex flex-wrap gap-1 px-3 py-2" role="group" aria-label="範圍">
          {SCOPES.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={scope === id} onClick={() => setScope(id)} className="btn btn-ghost min-h-9 px-3">{label}</button>
          ))}
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 gap-2 border-t border-line px-4 py-3 sm:grid-cols-3">
            <select className="input" aria-label="館藏" value={collectionId} onChange={(e) => { setCollection(e.target.value); setShelf('') }}>
              <option value="">所有館藏</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="input" aria-label="書架" value={shelfId} disabled={!collectionId} onChange={(e) => setShelf(e.target.value)}>
              <option value="">所有書架</option>{shelves.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="input" aria-label="標籤" value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">所有標籤</option>{tags.map((t) => <option key={t}>{t}</option>)}
            </select>
            <select className="input" aria-label="難度" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | '')}>
              <option value="">所有難度</option>{DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}
            </select>
            <select className="input" aria-label="時間複雜度" value={complexity} onChange={(e) => setComplexity(e.target.value as ComplexityClass | '')}>
              <option value="">所有複雜度</option>{COMPLEXITY_CLASSES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        )}
        <ul ref={list} id="search-results" role="listbox" aria-label="搜尋結果" className="min-h-40 flex-1 overflow-y-auto border-t border-line p-2">
          {hits.map((h, i) => (
            <li key={h.book.id} id={`hit-${h.book.id}`} role="option" aria-selected={i === active} onPointerMove={() => i !== active && setActive(i)} onClick={() => open(h)} className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 ${i === active ? 'bg-moss-soft' : ''}`}>
              <div className="w-9 shrink-0 overflow-hidden rounded-sm"><BookCover book={h.book} /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{h.book.title} <span className="text-sm font-normal text-ink-2">{h.book.englishTitle}</span></p>
                <p className="truncate text-sm text-ink-2">
                  {h.snippet && query ? <>{h.snippet.before}<mark className="rounded bg-brass-soft px-0.5 text-brass-ink">{h.snippet.match}</mark>{h.snippet.after}</> : h.book.coreIdea}
                </p>
              </div>
              <span className="hidden shrink-0 font-mono text-xs text-ink-3 sm:block">{headlineTime(h.book)}</span>
            </li>
          ))}
          {result && !hits.length && (
            <li className="px-4 py-10 text-center text-ink-2">
              {query ? `沒有找到「${query}」` : '這個範圍還沒有書'}
              {query && <button type="button" className="btn mx-auto mt-4" onClick={() => { onClose(); void navigate(`/studio/new?title=${encodeURIComponent(query)}`) }}>新增一本「{query}」</button>}
            </li>
          )}
        </ul>
      </div>
    </Dialog>
  )
}
