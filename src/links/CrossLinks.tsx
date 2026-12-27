/** 地圖面板中的「其他館藏中的相關資料」。國家與地點由索引立即列出；內文提及要讀全文，等面板停留一下才查。 */
import { MapPin } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { LOCATE } from '@/app/url'
import { isoCode } from '@/core/country-codes'
import { tr } from '@/core/i18n'
import type { BookSummary } from '@/core/schema'
import { useStore } from '@/data/store'
import { useBaseMap } from '@/history/useHistory'
import { describe, type Related } from './engine'
import { HALL_NAMES, hallOf, hrefOf, mapHref, type HallId } from './halls'
import { useCrossIndex } from './useCrossIndex'

const LIMIT = 4
/** 快速點選或播放時不查內文 */
const SETTLE_MS = 350

interface Props {
  own: HallId
  /** 面板上的書；選的是國家時省略 */
  id?: string
  /** 省略時由索引依 id 決定 */
  codes?: readonly string[]
  coords?: readonly [number, number]
  /** 地點的名稱；省略時使用國名 */
  names?: readonly string[]
}
export function CrossLinks({ own, id, codes, coords, names }: Props) {
  const { knowledge, books } = useStore()
  const { base } = useBaseMap()
  const index = useCrossIndex(base)
  // 父元件每次繪製都會建立新的陣列，以內容比較才不會重複查詢
  const codeKey = (codes ?? (id ? index?.codesOf(id) : undefined) ?? []).join(',')
  const nameKey = names?.join('|') ?? ''
  const [lon, lat] = coords ?? []
  const found = useMemo(() => index?.related({ id, codes: codeKey ? codeKey.split(',') : [], coords: lon === undefined || lat === undefined ? undefined : [lon, lat] }, own), [index, id, codeKey, lon, lat, own])

  const [mentions, setMentions] = useState<{ key: string; books: BookSummary[] } | null>(null)
  const key = `${own}|${id ?? ''}|${nameKey || codeKey}`
  useEffect(() => {
    if (!base) return
    const isos = new Set(codeKey.split(',').map(isoCode))
    const all = base.countries.map((c) => c.name)
    const wanted = nameKey ? nameKey.split('|') : base.countries.filter((c) => isos.has(isoCode(c.id))).map((c) => c.name)
    if (!wanted.length) return
    let alive = true
    const timer = setTimeout(() => {
      knowledge.mentions(wanted, all).then((list) => {
        // 國名在歷史與交通內文中隨處可見，只列圖書館的書；地點名稱則可以跨到其他館
        const fits = (h: HallId) => (nameKey ? h !== own && h !== 'traffic' : h === 'library')
        if (alive) setMentions({ key, books: list.filter((b) => fits(hallOf(b.type))) })
      }, () => undefined)
    }, SETTLE_MS)
    return () => { alive = false; clearTimeout(timer) }
  }, [knowledge, books, base, own, key, nameKey, codeKey])

  if (!found) return null
  const close = new Set([...found.museum, ...found.landmarks, ...found.library].filter((r) => r.linked || r.km !== undefined).map((r) => r.book.id))
  const mentioned = mentions?.key === key ? mentions.books.filter((b) => b.id !== id && !close.has(b.id)) : []
  if (!found.museum.length && !found.landmarks.length && !found.traffic.length && !found.library.length && !mentioned.length) return null
  const byCountry = [...found.museum, ...found.landmarks].some((r) => !r.linked && r.km === undefined)
  const related = (list: Related[]) => list.map((r) => <Row key={r.book.id} book={r.book} note={describe(r)} />)
  return (
    <section className="mt-5 border-t border-line pt-4 text-sm" aria-label={tr('其他館藏中的相關資料', 'Related items in other halls')} data-testid="cross-links">
      <h3 className="text-base">{tr('其他館藏中的相關資料', 'Related items in other halls')}</h3>
      {byCountry && <p className="mt-0.5 text-xs text-ink-3">{tr('依今日國界歸類，不代表當時的歸屬。', 'Grouped by today’s borders, not by who held the place at the time.')}</p>}
      <div key={key} className="mt-3 space-y-4">
        <Group title={HALL_NAMES.traffic} items={found.traffic.map((t) => {
          const note = tr(`${t.rules} 條規則與法規、${t.signs} 個標誌`, `${t.rules} rules and regulations, ${t.signs} signs`)
          return t.profile ? <Row key={t.code} book={t.profile} note={note} /> : <LinkRow key={t.code} to={`/atlas/country/${t.code}`} title={t.code} note={note} />
        })} />
        <Group title={HALL_NAMES.landmarks} items={related(found.landmarks)} />
        <Group title={HALL_NAMES.museum} items={related(found.museum)} />
        <Group title={tr('提到這裡的書', 'Books that mention it')} items={[...related(found.library), ...mentioned.map((b) => <Row key={b.id} book={b} note={HALL_NAMES[hallOf(b.type)]} />)]} />
      </div>
    </section>
  )
}

function Group({ title, items }: { title: string; items: ReactNode[] }) {
  const [all, setAll] = useState(false)
  if (!items.length) return null
  return (
    <div>
      <h4 className="font-semibold text-ink-2">{title}</h4>
      <ul className="-mx-2 mt-1">{all ? items : items.slice(0, LIMIT)}</ul>
      {items.length > LIMIT && <button type="button" aria-expanded={all} className="mt-1 font-medium text-moss-ink hover:underline" onClick={() => setAll(!all)}>{all ? tr('收合', 'Show less') : tr(`顯示全部 ${items.length} 筆`, `Show all ${items.length}`)}</button>}
    </div>
  )
}
const Row = ({ book, note }: { book: BookSummary; note: string }) => <LinkRow to={hrefOf(book)} title={book.title} note={note} map={!!mapHref(book)} />
const LinkRow = ({ to, title, note, map }: { to: string; title: string; note: string; map?: boolean }) => (
  <li>
    <Link to={to} state={LOCATE} className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-sunken">
      <span className="min-w-0 flex-1"><span className="block text-ink">{title}</span><span className="block text-xs text-ink-3">{note}</span></span>
      {map && <MapPin size={14} aria-hidden className="mt-1 shrink-0 text-ink-3" />}
    </Link>
  </li>
)
