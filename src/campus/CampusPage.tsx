import { isHistory } from '@/core/schema'
import { language, subtitle, tr } from '@/core/i18n'
import { ArrowRight, ChevronDown, Clock, Minus, Plus, Scan, Sprout, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useIsDark } from '@/app/settings'
import { AccountButton } from '@/app/AccountButton'
import { LanguageButton } from '@/app/LanguageButton'
import { SearchButton, ThemeButton } from '@/app/Shell'
import { useStore } from '@/data/store'
import { CAT_COLLECTION, catBooks } from '@/cats/facts'
import { pluginIds } from '@/viz/registry'
import { QUIZ_MODES } from '@/core/traffic'
import { DECKS } from '@/quiz/decks'
import { BUILDINGS, type Building } from './buildings'
import { Cats } from './Cats'
import { iso } from './iso'
import type { Growth } from './models'
import { Scene } from './Scene'
import { useCamera } from './useCamera'

const centre = (b: Building, z: number) => iso((b.footprint.x0 + b.footprint.x1) / 2, (b.footprint.y0 + b.footprint.y1) / 2, z)
const isWide = () => innerWidth >= 768

function Clouds({ night }: { night: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {[[6, 90, 1, 0], [20, 130, 0.7, -60], [62, 150, 0.85, -110], [80, 105, 1.1, -30]].map(([top, s, scale, delay]) => (
        <div key={top} className="absolute left-0" style={{ top: `${top}%`, animation: `drift ${s}s linear ${delay}s infinite`, opacity: night ? 0.1 : 0.62 }}>
          <svg width={300 * scale} height={110 * scale} viewBox="0 0 300 110"><path d="M40 96a28 28 0 0 1 4 -56a46 46 0 0 1 84 -14a38 38 0 0 1 62 12a32 32 0 0 1 52 18a22 22 0 0 1 10 40Z" fill="#fff" /></svg>
        </div>
      ))}
    </div>
  )
}

function Preview({ b, onClose, onEnter }: { b: Building; onClose: () => void; onEnter: () => void }) {
  const { published, collections, userData, isCompleted, bookById, drafts } = useStore()
  const stats: Record<string, [string, number][]> = {
    library: [[tr('館藏', 'Collections'), collections.length], [tr('書籍', 'Books'), published.length], [tr('領域', 'Domains'), new Set(collections.map((c) => c.domain)).size]],
    studio: [[tr('自建書籍', 'Your books'), [...bookById.values()].filter((x) => x.origin === 'custom').length], [tr('草稿', 'Drafts'), drafts.length]],
    'cat-academy': [[tr('貓咪之書', 'Cat books'), catBooks(published).length], [tr('書架', 'Shelves'), collections.find((c) => c.id === CAT_COLLECTION)?.shelves.length ?? 0]],
    museum: [[tr('歷史條目', 'Entries'), published.filter((x) => isHistory(x.type)).length], [tr('事件', 'Events'), published.filter((x) => x.type === 'historical-event').length]],
    atlas: [[tr('國家', 'Countries'), published.filter((x) => x.type === 'traffic-profile').length], [tr('標誌', 'Signs'), published.filter((x) => x.type === 'traffic-sign').length], [tr('景點', 'Landmarks'), published.filter((x) => x.type === 'landmark').length]],
    arena: [[tr('題型', 'Question types'), QUIZ_MODES.length + DECKS.length - 1], [tr('待重做的錯題', 'To retry'), userData.quiz.filter((q) => q.wrong).length]],
    laboratory: [[tr('互動實驗', 'Experiments'), pluginIds.length]],
    study: [[tr('收藏', 'Favorites'), userData.favorites.length], [tr('已讀完', 'Finished'), published.filter((x) => isCompleted(x.id)).length], [tr('筆記', 'Notes'), userData.notes.length]],
  }
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus(), [b.id])
  return (
    <motion.section
      key={b.id} aria-label={tr(`${b.name}介紹`, `About ${b.name}`)} data-testid="building-preview"
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.24, ease: 'easeOut' }}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}
      className="absolute inset-x-3 bottom-3 z-20 rounded-2xl bg-surface p-5 shadow-lift md:inset-x-auto md:bottom-auto md:right-6 md:top-24 md:w-[21rem]"
    >
      <button type="button" className="btn btn-ghost btn-icon absolute right-2 top-2" onClick={onClose} aria-label={tr('關閉介紹', 'Close introduction')}><X size={18} /></button>
      <h2 ref={ref} tabIndex={-1} className="m-0 pr-9 text-2xl outline-none">{b.name}</h2>
      <p className="m-0 text-sm text-ink-3">{subtitle(b.name, b.englishName)}</p>
      <p className="mb-0 mt-3 text-[0.95rem] text-ink-2">{b.description}</p>
      {b.status === 'open' ? (
        <>
          <dl className="my-4 flex gap-6">{stats[b.id]?.map(([label, v]) => <div key={label}><dd className="m-0 font-display text-2xl font-bold leading-tight tabular-nums">{v}</dd><dt className="text-sm text-ink-2">{label}</dt></div>)}</dl>
          <button type="button" className="btn btn-primary w-full" onClick={onEnter}>{tr('進入', 'Enter ')}{b.name}<ArrowRight size={16} aria-hidden /></button>
        </>
      ) : (
        <div className="mt-4 rounded-xl bg-sunken p-4">
          <p className="m-0 flex items-center gap-2 text-sm font-semibold text-brass-ink"><Clock size={15} aria-hidden />{tr('即將開放 Coming Soon', 'Coming soon')}</p>
          <p className="mb-1 mt-2 text-sm text-ink-2">{tr('目前還不能進入，規劃中的內容：', 'Not open yet. Planned for this building:')}</p>
          <ul className="m-0 list-disc pl-5 text-sm text-ink-2">{b.planned?.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}
    </motion.section>
  )
}

function GrowthPanel({ growth }: { growth: Growth }) {
  const [open, setOpen] = useState(false)
  const rows: [string, number, string][] = [
    [tr('座館藏', 'collections'), growth.collections, tr('圖書館屋簷下的旗幟', 'Pennants under the library eaves')], [tr('個知識領域', 'knowledge domains'), growth.domains, tr('廣場旁開花的樹', 'Flowering trees around the plaza')], [tr('本館藏書', 'books in the library'), growth.books, tr('圖書館前的書堆', 'Book stacks outside the library')],
    [tr('本已讀完', 'books finished'), growth.completed, tr('知識花園的花', 'Flowers in the Knowledge Garden')], [tr('本收藏', 'favorites'), growth.favorites, tr('廣場的燈籠', 'Lanterns in the plaza')],
  ]
  return (
    <div className="pointer-events-auto relative">
      <button type="button" className="btn shadow-soft" aria-expanded={open} onClick={() => setOpen(!open)}><Sprout size={16} aria-hidden />{tr('校園成長', 'Campus growth')}<ChevronDown size={14} aria-hidden className={`transition-transform ${open ? '' : 'rotate-180'}`} /></button>
      {open && (
        <div className="absolute bottom-12 left-0 w-72 rounded-2xl bg-surface p-4 shadow-lift">
          <p className="mb-2 mt-0 text-sm text-ink-2">{tr('校園會隨著你的知識一起長大，沒有期限，也不需要每天報到。', 'The campus grows along with what you know. There are no deadlines and no daily check-ins.')}</p>
          <ul className="m-0 list-none p-0 text-sm">{rows.map(([label, v, where]) => <li key={label} className="flex items-baseline gap-2 py-1"><b className="w-8 text-right font-display text-lg tabular-nums">{v}</b><span>{label}</span><span className="ml-auto text-ink-3">{where}</span></li>)}</ul>
        </div>
      )}
    </div>
  )
}

export default function CampusPage({ onSearch }: { onSearch: () => void }) {
  const { collections, published, userData, isCompleted } = useStore()
  const night = useIsDark()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<string | null>(null)
  const [entering, setEntering] = useState(false)
  const { viewport, world, api, wasDragged, handlers } = useCamera(() => (isWide() ? { right: 340, bottom: 0 } : { right: 0, bottom: 330 }))

  const domains = new Set(collections.map((c) => c.domain)).size, completed = published.filter((b) => isCompleted(b.id)).length
  const growth = useMemo<Growth>(() => ({ collections: collections.length, domains, books: published.length, completed, favorites: userData.favorites.length }), [collections.length, domains, published.length, completed, userData.favorites.length])

  const select = useCallback((id: string) => {
    if (wasDragged()) return
    const b = BUILDINGS.find((x) => x.id === id)!
    setSelected(id)
    const c = centre(b, b.height / 2.4)
    api.focus(c.x, c.y, isWide() ? 1.02 : 0.72)
  }, [api]) // eslint-disable-line react-hooks/exhaustive-deps
  const enter = (b: Building) => {
    if (!b.route || entering) return
    setEntering(true)
    const c = centre(b, 1)
    api.focus(c.x, c.y, 2.1, 520)
    setTimeout(() => void navigate(b.route!), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 470)
  }
  const close = () => { setSelected(null); api.reset() }
  const building = BUILDINGS.find((b) => b.id === selected)

  return (
    <main className="campus-root fixed inset-0 overflow-hidden" style={{ background: night ? 'linear-gradient(#101b2d, #1c3140 70%, #24424a)' : 'linear-gradient(#b9dfe8, #dcefea 55%, #f3efdc)' }}>
      <h1 className="sr-only">{tr('知識校園 Knowledge Campus', 'Knowledge Campus')}</h1>
      <Clouds night={night} />
      <div
        ref={viewport} {...handlers} tabIndex={0} role="group" data-testid="campus"
        aria-label={tr('校園地圖。方向鍵移動、加減鍵縮放、0 重設視角；按 Tab 可依序選擇建築', 'Campus map. Arrow keys move, plus and minus zoom, 0 resets the view. Press Tab to step through the buildings')}
        className="absolute inset-0 cursor-grab touch-none select-none outline-offset-[-4px] active:cursor-grabbing"
      >
        <div ref={world} className="campus-world absolute left-0 top-0 origin-top-left" data-sel={selected ?? ''}>
          <Scene growth={growth} night={night} onSelect={select} />
          <Cats wasDragged={wasDragged} />
          {BUILDINGS.map((b) => {
            const p = b.labelBelow ? iso(b.footprint.x1, b.footprint.y1, -1.9) : centre(b, b.height + 0.5)
            return (
              <button
                key={b.id} type="button" data-label={b.id} aria-pressed={selected === b.id} onClick={() => select(b.id)} onDoubleClick={() => enter(b)}
                className="campus-label absolute flex flex-col items-center whitespace-nowrap rounded-lg bg-surface px-2.5 py-1 text-center leading-tight text-ink shadow-soft md:px-3 md:py-1.5"
                style={{ left: p.x + (b.labelShift ?? 0), top: p.y }}
              >
                <span className="font-display text-[0.82rem] font-bold md:text-base">{b.name}</span>
                {b.status === 'open' ? <span className="hidden text-xs text-ink-2 md:block">{b.tagline}</span> : <span className="text-[0.68rem] text-brass-ink md:text-xs">{tr('即將開放', 'Coming soon')}</span>}
              </button>
            )
          })}
        </div>
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 p-3 md:p-6">
        <div className="mr-auto">
          <p className={`m-0 font-display text-2xl font-bold leading-tight md:text-[2rem] ${night ? 'text-[#f4efdf]' : 'text-[#1f3d36]'}`}>{tr('知識校園', 'Knowledge Campus')}</p>
          {language === 'zh' && <p className={`m-0 text-sm ${night ? 'text-[#b9cbd0]' : 'text-[#3b5a53]'}`}>Knowledge Campus</p>}
        </div>
        <div className="pointer-events-auto flex gap-2"><SearchButton onClick={onSearch} className="shadow-soft" /><AccountButton className="!border-line !bg-surface shadow-soft" /><LanguageButton className="!border-line !bg-surface shadow-soft" /><ThemeButton className="!border-line !bg-surface shadow-soft" /></div>
      </header>

      {!(building && !isWide()) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end gap-2 p-3 md:p-6">
          <nav aria-label={tr('快速導覽', 'Quick navigation')} className="pointer-events-auto order-first grid w-full grid-cols-3 rounded-xl bg-surface p-1 shadow-soft md:order-none md:flex md:w-auto">
            {BUILDINGS.filter((b) => b.route).map((b) => <Link key={b.id} to={b.route!} className="btn btn-ghost min-w-0 px-2 md:px-3">{b.name}</Link>)}
          </nav>
          <GrowthPanel growth={growth} />
          <div role="group" aria-label={tr('視角控制', 'View controls')} className="pointer-events-auto ml-auto flex gap-1 rounded-xl bg-surface p-1 shadow-soft">
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => api.zoom(1 / 1.35)} aria-label={tr('縮小', 'Zoom out')}><Minus size={18} /></button>
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => api.zoom(1.35)} aria-label={tr('放大', 'Zoom in')}><Plus size={18} /></button>
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => { setSelected(null); api.reset() }} aria-label={tr('重設視角', 'Reset view')}><Scan size={18} /></button>
          </div>
        </div>
      )}
      <AnimatePresence mode="wait">{building && !entering && <Preview key={building.id} b={building} onClose={close} onEnter={() => enter(building)} />}</AnimatePresence>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-30 bg-paper transition-opacity duration-300 ease-in" style={{ opacity: entering ? 1 : 0, transitionDelay: entering ? '160ms' : '0ms' }} />
    </main>
  )
}
