import { language, tr } from '@/core/i18n'
import { Armchair, ChevronRight, Library, Map, Monitor, Moon, PenLine, Search, Sun } from 'lucide-react'
import { Fragment, Suspense, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router'
import type { CollectionView } from '@/data/repository'
import { useStore } from '@/data/store'
import { domainHref, domainOf, groupByDomain } from '@/library/domains'
import { AccountButton } from './AccountButton'
import { BackupDot } from './BackupReminder'
import { OfflineNotices } from './OfflineStatus'
import { SyncNotices } from './SyncStatus'
import { LanguageButton } from './LanguageButton'
import { updateSettings, useSettings } from './settings'
import { Loading } from './ui'

const NAV = [
  { to: '/', label: tr('校園', 'Campus'), en: 'Campus', icon: Map },
  { to: '/library', label: tr('圖書館', 'Library'), en: 'Library', icon: Library },
  { to: '/study', label: tr('書房', 'Study'), en: 'Study', icon: Armchair },
  { to: '/studio', label: tr('工作室', 'Studio'), en: 'Studio', icon: PenLine },
]

export function ThemeButton({ className = '' }: { className?: string }) {
  const { theme } = useSettings()
  const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system'
  const names = { system: tr('跟隨系統', 'System'), light: tr('日間', 'Light'), dark: tr('夜間', 'Dark') }
  const Icon = { system: Monitor, light: Sun, dark: Moon }[theme]
  return (
    <button type="button" className={`btn btn-ghost btn-icon ${className}`} onClick={() => updateSettings({ theme: next })} aria-label={tr(`主題：${names[theme]}，切換為${names[next]}`, `Theme: ${names[theme]}. Switch to ${names[next]}`)} title={tr(`主題：${names[theme]}`, `Theme: ${names[theme]}`)}>
      <Icon size={18} />
    </button>
  )
}

export function Shell({ onSearch }: { onSearch: () => void }) {
  const { collections, published } = useStore()
  const { pathname, search } = useLocation()
  const counts = new globalThis.Map<string, number>()
  for (const b of published) for (const c of b.collectionIds) counts.set(c, (counts.get(c) ?? 0) + 1)
  const { groups, singles } = groupByDomain(collections)
  // 正在看的領域會自動展開；手動開合過的以手動為準
  const here = domainOf(groups, pathname === '/library' ? new URLSearchParams(search).get('domain') : /^\/library\/([^/]+)/.exec(pathname)?.[1])
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  const collectionLink = (c: CollectionView) => (
    <NavLink key={c.id} to={`/library/${c.id}`} className={({ isActive }) => `flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-sm ${isActive ? 'bg-sunken font-semibold text-ink' : 'text-ink-2 hover:bg-sunken hover:text-ink'}`}>
      <span aria-hidden className="w-5 text-center">{c.icon}</span>
      <span className="min-w-0 flex-1 truncate">{c.name}</span>
      <span className="text-xs tabular-nums text-ink-3">{counts.get(c.id) ?? 0}</span>
    </NavLink>
  )
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">{tr('跳到主要內容', 'Skip to main content')}</a>
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface lg:flex">
        <Link to="/" className="px-5 pb-4 pt-5">
          <span className="block font-display text-xl font-bold leading-tight">{tr('知識校園', 'Knowledge Campus')}</span>
          {language === 'zh' && <span className="text-xs text-ink-3">Knowledge Campus</span>}
        </Link>
        <nav aria-label={tr('主要導覽', 'Main navigation')} className="px-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-[0.95rem] ${isActive ? 'bg-moss-soft font-semibold text-moss-ink' : 'text-ink-2 hover:bg-sunken hover:text-ink'}`}>
              <Icon size={18} aria-hidden />{label}{to === '/studio' && <BackupDot />}
            </NavLink>
          ))}
        </nav>
        <nav aria-label={tr('館藏', 'Collections')} className="mt-5 min-h-0 flex-1 overflow-y-auto border-t border-line px-3 py-4">
          <p className="px-3 pb-1 text-sm font-semibold text-ink-2">{tr('館藏', 'Collections')}</p>
          {groups.map((g) => {
            const open = toggled[g.domain] ?? g === here
            const ids = new Set(g.collections.map((c) => c.id))
            const active = g === here && pathname === '/library'
            return (
              <div key={g.domain}>
                <div className={`flex min-h-9 items-center rounded-lg pr-3 text-sm ${active ? 'bg-sunken font-semibold text-ink' : 'text-ink-2 hover:bg-sunken hover:text-ink'}`}>
                  <button type="button" className="flex min-h-9 w-[2.625rem] shrink-0 items-center justify-center pl-1 text-ink-3 hover:text-ink" aria-expanded={open} aria-label={tr(`展開或收合${g.domain}`, `Expand or collapse ${g.domain}`)} onClick={() => setToggled((t) => ({ ...t, [g.domain]: !open }))}>
                    <ChevronRight size={16} className={`transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden />
                  </button>
                  <Link to={domainHref(g)} aria-current={active ? 'page' : undefined} className="flex min-h-9 min-w-0 flex-1 items-center gap-2.5">
                    <span className="min-w-0 flex-1 truncate">{g.domain}</span>
                    <span className="text-xs tabular-nums text-ink-3">{published.filter((b) => b.collectionIds.some((id) => ids.has(id))).length}</span>
                  </Link>
                </div>
                {open && <div className="ml-[1.375rem] border-l border-line pl-1">{g.collections.map(collectionLink)}</div>}
              </div>
            )
          })}
          {singles.map(collectionLink)}
        </nav>
        <div className="flex items-center gap-2 border-t border-line p-3">
          <SearchButton onClick={onSearch} className="min-w-0 flex-1 [&_kbd]:hidden" />
          <AccountButton />
          <LanguageButton />
          <ThemeButton />
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="min-w-0 pb-20 outline-none lg:pb-0">
        <OfflineNotices />
        <SyncNotices />
        <Suspense fallback={<Loading />}><Outlet context={onSearch} /></Suspense>
      </main>
      <nav aria-label={tr('行動版導覽', 'Mobile navigation')} className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-xs ${isActive ? 'font-semibold text-moss-ink' : 'text-ink-2'}`}>
            <span className="relative"><Icon size={20} aria-hidden />{to === '/studio' && <span className="absolute -right-2 -top-0.5"><BackupDot /></span>}</span>{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function SearchButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`btn justify-start text-ink-2 ${className}`}>
      <Search size={16} aria-hidden /><span>{tr('搜尋', 'Search')}</span><kbd className="ml-auto hidden pl-3 font-sans text-xs text-ink-3 sm:inline">Ctrl K</kbd>
    </button>
  )
}

export interface Crumb { label: string; to?: string }

/** 頁首：麵包屑、行動版搜尋與頁面動作 */
export function TopBar({ crumbs, children }: { crumbs: Crumb[]; children?: ReactNode }) {
  const onSearch = useOutletContext<() => void>()
  return (
    <header className="no-print sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b border-line bg-paper px-4 sm:px-6">
      <nav aria-label={tr('麵包屑', 'Breadcrumb')} className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden text-sm text-ink-2">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <ChevronRight size={14} className={`shrink-0 text-ink-3 ${i < crumbs.length - 1 ? 'hidden sm:block' : ''}`} aria-hidden />}
            {c.to
              ? <Link to={c.to} className={`truncate rounded px-1 py-1 hover:text-ink hover:underline ${i < crumbs.length - 2 ? 'hidden sm:block' : 'max-w-full shrink-0'}`}>{c.label}</Link>
              : <span aria-current="page" className="truncate px-1 font-medium text-ink">{c.label}</span>}
          </Fragment>
        ))}
      </nav>
      {children}
      <button type="button" className="btn btn-ghost btn-icon lg:hidden" onClick={onSearch} aria-label={tr('搜尋', 'Search')}><Search size={18} /></button>
      <AccountButton className="lg:hidden" />
      <LanguageButton className="lg:hidden" />
      <ThemeButton className="lg:hidden" />
    </header>
  )
}
