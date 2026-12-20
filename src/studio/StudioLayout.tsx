import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { TopBar, type Crumb } from '@/app/Shell'
import { useTitle } from '@/app/ui'

const TABS = [
  { to: '/studio', label: '書籍' }, { to: '/studio/new', label: '新增' }, { to: '/studio/import', label: '匯入' },
  { to: '/studio/collections', label: '館藏與書架' }, { to: '/studio/tags', label: '標籤' }, { to: '/studio/trash', label: '回收桶' }, { to: '/studio/data', label: '備份與匯出' },
]

export function StudioLayout({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  useTitle(title)
  const crumbs: Crumb[] = title === '內容工作室' ? [{ label: '校園', to: '/' }, { label: title }] : [{ label: '校園', to: '/' }, { label: '內容工作室', to: '/studio' }, { label: title }]
  return (
    <>
      <TopBar crumbs={crumbs} />
      <nav aria-label="工作室功能" className="flex gap-1 overflow-x-auto border-b border-line px-3 sm:px-5">
        {TABS.map((t) => <NavLink key={t.to} to={t.to} end className={({ isActive }) => `min-h-11 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${isActive ? 'border-moss font-semibold text-moss-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}>{t.label}</NavLink>)}
      </nav>
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl"><h1 className="text-3xl">{title}</h1>{intro && <p className="mt-1 text-ink-2">{intro}</p>}</div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
        {children}
      </div>
    </>
  )
}
