/** 交通圖鑑各頁共用的導覽列。 */
import { NavLink } from 'react-router'
import { tr } from '@/core/i18n'

const TABS = [
  ['/atlas', tr('地圖', 'Map')], ['/atlas/signs', tr('標誌圖鑑', 'Signs')], ['/atlas/signals', tr('號誌', 'Signals')], ['/atlas/markings', tr('標線', 'Markings')], ['/atlas/compare', tr('比較', 'Compare')], ['/arena?topic=traffic', tr('測驗', 'Quiz')], ['/atlas/sources', tr('來源', 'Sources')],
] as const
export function TrafficTabs() {
  return (
    <nav aria-label={tr('交通圖鑑導覽', 'Traffic atlas navigation')} className="no-print overflow-x-auto border-b border-line bg-surface px-2 sm:px-4">
      <div className="flex gap-1">{TABS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/atlas'} className={({ isActive }) => `whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${isActive ? 'border-moss font-semibold text-moss-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}>{label}</NavLink>)}</div>
    </nav>
  )
}
