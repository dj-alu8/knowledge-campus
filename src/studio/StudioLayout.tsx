import { tr } from '@/core/i18n'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { BackupBanner } from '@/app/BackupReminder'
import { SyncStatus } from '@/app/SyncStatus'
import { TopBar, type Crumb } from '@/app/Shell'
import { useTitle } from '@/app/ui'

const TABS = [
  { to: '/studio', label: tr('書籍', 'Books') }, { to: '/studio/new', label: tr('新增', 'New') }, { to: '/studio/import', label: tr('匯入', 'Import') },
  { to: '/studio/collections', label: tr('館藏與書架', 'Collections and shelves') }, { to: '/studio/tags', label: tr('標籤', 'Tags') }, { to: '/studio/trash', label: tr('回收桶', 'Trash') }, { to: '/studio/data', label: tr('備份與匯出', 'Backup and export') },
]

export function StudioLayout({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  useTitle(title)
  const crumbs: Crumb[] = title === tr('內容工作室', 'Content Studio') ? [{ label: tr('校園', 'Campus'), to: '/' }, { label: title }] : [{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('內容工作室', 'Content Studio'), to: '/studio' }, { label: title }]
  return (
    <>
      <TopBar crumbs={crumbs} />
      <nav aria-label={tr('工作室功能', 'Studio sections')} className="flex gap-1 overflow-x-auto border-b border-line px-3 sm:px-5">
        {TABS.map((t) => <NavLink key={t.to} to={t.to} end className={({ isActive }) => `min-h-11 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${isActive ? 'border-moss font-semibold text-moss-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}>{t.label}</NavLink>)}
      </nav>
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <BackupBanner />
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl"><h1 className="text-3xl">{title}</h1>{intro && <p className="mt-1 text-ink-2">{intro}</p>}</div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
        <div className="-mt-3 mb-6 empty:hidden"><SyncStatus /></div>
        {children}
      </div>
    </>
  )
}
