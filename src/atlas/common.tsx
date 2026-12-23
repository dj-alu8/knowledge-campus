/** 地圖與交通頁面共用的小元件。 */
import { Check, ChevronDown, CircleAlert, ExternalLink } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { TopBar } from '@/app/Shell'
import { tr } from '@/core/i18n'
import { DISCLAIMER, type OfficialSource } from '@/core/traffic'
import type { Entry } from './engine'
import { ATLAS_LAYERS } from './layers'

/** 切換圖層；地圖的位置與縮放由 MapCanvas 保留 */
export function LayerSwitcher({ current }: { current: string }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    addEventListener('pointerdown', close)
    return () => removeEventListener('pointerdown', close)
  }, [open])
  const active = ATLAS_LAYERS.find((l) => l.id === current)!
  const Icon = active.icon
  return (
    <div ref={box} className="relative" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="btn min-h-9 shadow-soft" aria-expanded={open} aria-label={tr(`知識圖層：${active.name}`, `Knowledge layer: ${active.name}`)} onClick={() => setOpen(!open)}><Icon size={15} aria-hidden />{active.name}<ChevronDown size={14} aria-hidden /></button>
      {open && (
        <ul className="panel absolute left-0 top-11 z-30 max-h-[50dvh] w-64 overflow-auto p-1.5 shadow-lift">
          {ATLAS_LAYERS.map((l) => {
            const I = l.icon
            const body = <><I size={17} aria-hidden className="mt-0.5 shrink-0" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{l.name}{l.status === 'planned' && <span className="ml-2 text-xs font-normal text-ink-3">{tr('規劃中', 'Planned')}</span>}</span><span className="block text-xs text-ink-3">{l.hint}</span></span></>
            const row = 'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left'
            return <li key={l.id}>{l.status === 'planned' ? <div className={`${row} text-ink-3`}>{body}</div> : <Link to={l.kind === 'page' ? l.route : `/atlas?layer=${l.id}`} aria-current={l.id === current || undefined} onClick={() => setOpen(false)} className={`${row} hover:bg-sunken`}>{body}{l.id === current && <Check size={16} aria-hidden className="mt-0.5" />}</Link>}</li>
          })}
        </ul>
      )}
    </div>
  )
}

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
export function TrafficFrame({ crumb, title, intro, children, wide = false }: { crumb: string; title: ReactNode; intro?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <>
      <TopBar crumbs={[{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界知識地圖', 'World Atlas'), to: '/atlas' }, { label: crumb }]} />
      <TrafficTabs />
      <div className={`mx-auto ${wide ? 'max-w-7xl' : 'max-w-5xl'} px-4 py-7 sm:px-6`}>
        <h1 className="text-3xl">{title}</h1>
        {intro && <div className="mt-2 max-w-3xl text-ink-2">{intro}</div>}
        {children}
        <Disclaimer className="mt-12 border-t border-line pt-4" />
      </div>
    </>
  )
}
export const Disclaimer = ({ className = '' }: { className?: string }) => <p className={`text-sm text-ink-2 ${className}`}>{DISCLAIMER}</p>

export function Status({ verified, className = '' }: { verified: boolean; className?: string }) {
  return verified
    ? <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs text-moss-ink ${className}`}><Check size={13} aria-hidden />{tr('已對照官方資料', 'Checked against official text')}</span>
    : <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs text-brass-ink ${className}`}><CircleAlert size={13} aria-hidden />{tr('待查證', 'Not yet verified')}</span>
}
export const Source = ({ source }: { source?: OfficialSource }) => source ? <>{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{source.title}<ExternalLink size={12} aria-hidden className="ml-1 inline" /></a> : source.title}{source.locator && <span className="text-ink-2">{tr('，', ', ')}<span data-original-name>{source.locator}</span></span>}</> : <span className="text-ink-3">{tr('尚未附上官方來源', 'No official source yet')}</span>
/** 查證狀態、來源與日期；每一筆法規資料都要附上 */
export function Provenance({ e }: { e: Entry<{ officialSource?: OfficialSource; lastVerified?: string; jurisdiction?: string }> }) {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
      <Status verified={e.verified} />{e.meta.jurisdiction && <span>{tr('適用：', 'Applies in: ')}{e.meta.jurisdiction}</span>}<span><Source source={e.meta.officialSource} /></span>{e.verified && e.meta.lastVerified && <span>{e.meta.lastVerified}</span>}
    </p>
  )
}
