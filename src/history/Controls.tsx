/** 時間控制列與搜尋框。 */
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Search, SkipBack, SkipForward, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { formatYear, parseYearInput, shortYear, yearToText } from '@/core/history'
import { tr } from '@/core/i18n'
import { boundaryStore } from './boundaries'
import type { HistoryIndex } from './engine'
import type { BaseMap, Country } from './geo'
import { regionName, spanOf, typeOf } from './panels'
import { FULL, THIS_YEAR } from './Timeline'

export const STEPS = [1000, 500, 100, 50, 10, 1]
export const SPEEDS = [0.5, 1, 2, 4]

/** 可輸入「前221」「221 BCE」「-221」「1492」 */
export function YearInput({ value, onChange, label, className = '' }: { value: number; onChange(y: number): void; label: string; className?: string }) {
  const [text, setText] = useState(yearToText(value))
  const [bad, setBad] = useState(false)
  useEffect(() => {
    setText(yearToText(value))
    setBad(false)
  }, [value])
  const commit = () => {
    const y = parseYearInput(text)
    if (y === null || y < FULL[0] || y > THIS_YEAR) return setBad(true)
    setBad(false)
    setText(yearToText(y))
    if (y !== value) onChange(y)
  }
  return (
    <input
      className={`input min-h-9 w-24 px-2 py-1 text-center tabular-nums ${bad ? 'border-coral' : ''} ${className}`} aria-label={label} aria-invalid={bad} value={text}
      title={bad ? tr('格式例：前221、221 BCE、1492；沒有西元 0 年', 'Try 221 BCE or 1492. There is no year 0') : label}
      onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  )
}

interface Props {
  year: number; mode: 'point' | 'range'; range: [number, number]; step: number; speed: number; playing: boolean
  onYear(y: number): void; onMode(m: 'point' | 'range'): void; onRange(r: [number, number]): void; onStep(s: number): void; onSpeed(s: number): void
  onPlay(): void; onMove(kind: 'year' | 'event' | 'era', d: 1 | -1): void; onZoom(f: number): void; onReset(): void
}
export function TimeControls(p: Props) {
  const [chosen, setCustom] = useState(false)
  const custom = chosen || !STEPS.includes(p.step)
  const nav = (kind: 'year' | 'event' | 'era', d: 1 | -1, label: string, Icon: typeof Play) => (
    <button type="button" className="btn btn-ghost btn-icon size-9" aria-label={label} title={label} onClick={() => p.onMove(kind, d)}><Icon size={17} aria-hidden /></button>
  )
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <p className="min-w-[8.5rem] font-display text-xl font-bold tabular-nums" aria-live={p.playing ? 'off' : 'polite'} data-testid="current-year">{formatYear(p.year)}</p>
      <div className="flex items-center">
        {nav('era', -1, tr('上一個分期', 'Previous era'), ChevronFirst)}
        {nav('event', -1, tr('上一個事件', 'Previous event'), SkipBack)}
        {nav('year', -1, tr('往前一格', 'Step back'), ChevronLeft)}
        <button type="button" className="btn btn-primary btn-icon size-10" onClick={p.onPlay} aria-label={p.playing ? tr('暫停', 'Pause') : tr('播放', 'Play')}>{p.playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}</button>
        {nav('year', 1, tr('往後一格', 'Step forward'), ChevronRight)}
        {nav('event', 1, tr('下一個事件', 'Next event'), SkipForward)}
        {nav('era', 1, tr('下一個分期', 'Next era'), ChevronLast)}
      </div>
      <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label={tr('時間模式', 'Time mode')}>
        {(['point', 'range'] as const).map((m) => <button key={m} type="button" aria-pressed={p.mode === m} onClick={() => p.onMode(m)} className={`min-h-8 rounded-md px-2.5 text-sm ${p.mode === m ? 'bg-moss-soft font-semibold text-moss-ink' : 'text-ink-2'}`}>{m === 'point' ? tr('單一時間點', 'Point in time') : tr('時間範圍', 'Time range')}</button>)}
      </div>
      {p.mode === 'point'
        ? <YearInput value={p.year} onChange={p.onYear} label={tr('指定年份', 'Set year')} />
        : <span className="flex items-center gap-1.5"><YearInput value={p.range[0]} onChange={(y) => p.onRange([y, Math.max(y, p.range[1])])} label={tr('範圍開始', 'Range start')} /><span aria-hidden>–</span><YearInput value={p.range[1]} onChange={(y) => p.onRange([Math.min(y, p.range[0]), y])} label={tr('範圍結束', 'Range end')} /></span>}
      <label className="flex items-center gap-1.5 text-sm text-ink-2">{tr('解析度', 'Step')}
        <select className="input min-h-9 w-auto py-1" value={custom ? 'custom' : p.step} onChange={(e) => { const c = e.target.value === 'custom'; setCustom(c); if (!c) p.onStep(Number(e.target.value)) }}>
          {STEPS.map((s) => <option key={s} value={s}>{tr(`${s} 年`, s === 1 ? '1 year' : `${s} years`)}</option>)}
          <option value="custom">{tr('自訂', 'Custom')}</option>
        </select>
        {custom && <input type="number" min={1} max={5000} className="input min-h-9 w-20 py-1" aria-label={tr('自訂年數', 'Custom years')} value={p.step} onChange={(e) => p.onStep(Math.max(1, Math.min(5000, Math.round(Number(e.target.value)) || 1)))} />}
      </label>
      <label className="flex items-center gap-1.5 text-sm text-ink-2">{tr('速度', 'Speed')}
        <select className="input min-h-9 w-auto py-1" value={p.speed} onChange={(e) => p.onSpeed(Number(e.target.value))}>{SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}</select>
      </label>
      <div className="ml-auto flex items-center">
        <button type="button" className="btn btn-ghost btn-icon size-9" onClick={() => p.onZoom(1.8)} aria-label={tr('縮小時間軸', 'Zoom timeline out')}><ZoomOut size={17} aria-hidden /></button>
        <button type="button" className="btn btn-ghost btn-icon size-9" onClick={() => p.onZoom(1 / 1.8)} aria-label={tr('放大時間軸', 'Zoom timeline in')}><ZoomIn size={17} aria-hidden /></button>
        <button type="button" className="btn btn-ghost size-auto min-h-9 px-2.5" onClick={p.onReset}><RotateCcw size={15} aria-hidden />{tr('重設', 'Reset')}</button>
      </div>
    </div>
  )
}

/* ---------- 搜尋 ---------- */
export type Hit =
  | { kind: 'entity'; id: string; title: string; note: string }
  | { kind: 'region'; id: string; title: string; note: string }
  | { kind: 'country'; country: Country; title: string; note: string }
  | { kind: 'city'; at: [number, number]; title: string; note: string }
  | { kind: 'polity'; key: string; from: number; to: number; title: string; note: string }

export function MapSearch({ index, base, onHit }: { index: HistoryIndex; base: BaseMap | null; onHit(h: Hit): void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [names, setNames] = useState(boundaryStore.names)
  const box = useRef<HTMLDivElement>(null)
  const list = useId()
  useEffect(() => { void boundaryStore.init().then(() => setNames(boundaryStore.names), () => undefined) }, [])

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    const score = (...names: (string | undefined)[]) => Math.min(...names.map((n) => { const i = n ? n.toLowerCase().indexOf(s) : -1; return i < 0 ? 99 : i === 0 ? (n!.length === s.length ? 0 : 1) : 2 }))
    const out: { rank: number; hit: Hit }[] = []
    const add = (rank: number, weight: number, hit: Hit) => rank < 99 && out.push({ rank: rank * 10 + weight, hit })
    for (const r of index.regions) add(score(r.name, r.englishName, ...r.names, ...r.namesEn), 0, { kind: 'region', id: r.id, title: regionName(r), note: tr('地區', 'Region') })
    for (const e of index.entities) add(score(e.title, e.englishTitle, e.meta.originalName, ...(e.meta.aliases ?? [])), e.importance, { kind: 'entity', id: e.id, title: e.title, note: `${typeOf(e)} · ${spanOf(e)}` })
    for (const c of base?.countries ?? []) add(score(c.name, c.id), 3, { kind: 'country', country: c, title: c.name, note: tr('現代國家', 'Modern country') })
    for (const c of base?.cities ?? []) add(score(c.name), 6, { kind: 'city', at: c.lonlat, title: c.name, note: tr('現代城市', 'Modern city') })
    const covered = new Set(index.entities.flatMap((e) => e.meta.geometryRefs ?? []))
    for (const n of names) if (!covered.has(n.key) && !(n.composite && covered.has(n.key.slice(1, -1)))) add(score(n.title, n.key), 7, { kind: 'polity', key: n.key, from: n.from, to: n.to, title: n.title, note: tr(`疆界資料 · ${shortYear(n.from)}–${shortYear(n.to)}`, `Boundary data · ${shortYear(n.from)}–${shortYear(n.to)}`) })
    return out.sort((a, b) => a.rank - b.rank).slice(0, 12).map((x) => x.hit)
  }, [q, index, base, names])

  const choose = (h: Hit | undefined) => {
    if (!h) return
    setOpen(false)
    setQ('')
    onHit(h)
  }
  return (
    <div ref={box} className="relative" onBlur={(e) => !box.current!.contains(e.relatedTarget) && setOpen(false)}>
      <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input
        type="search" role="combobox" aria-expanded={open && hits.length > 0} aria-controls={list} aria-activedescendant={open && hits[active] ? `${list}-${active}` : undefined} autoComplete="off"
        className="input w-full pl-9 shadow-soft" placeholder={tr('搜尋國家、城市、政權、事件', 'Search places, polities, events')} aria-label={tr('搜尋歷史地圖', 'Search the map')} value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length))
          } else if (e.key === 'Enter') choose(hits[active])
          else if (e.key === 'Escape') setOpen(false)
        }}
      />
      {open && q.trim() && (
        <ul id={list} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-auto rounded-lg border border-line bg-surface p-1 shadow-lift">
          {hits.map((h, i) => (
            <li key={i} id={`${list}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(h)} onPointerEnter={() => setActive(i)} className={`cursor-pointer rounded-md px-3 py-1.5 ${i === active ? 'bg-sunken' : ''}`}>
              <span className="block text-sm">{h.title}</span><span className="block text-xs text-ink-3">{h.note}</span>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-2 text-sm text-ink-3">{tr('找不到符合的項目', 'No matches')}</li>}
        </ul>
      )}
    </div>
  )
}
