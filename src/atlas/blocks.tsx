/** 號誌播放器與標線卡片：號誌頁、國家頁、比較頁與閱讀器共用。 */
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { tr } from '@/core/i18n'
import { PERMISSION_LABELS, SIGNAL_KIND_LABELS } from '@/core/traffic'
import { Provenance } from './common'
import type { MarkingEntry, RuleEntry, SignalEntry, TrafficIndex } from './engine'
import { MarkingFigure, SignalFigure } from './figures'

export function SignalPlayer({ signal, step, onStep, playing: controlled, compact = false }: { signal: SignalEntry; step?: number; onStep?(i: number): void; playing?: boolean; compact?: boolean }) {
  const [own, setOwn] = useState(0)
  const [self, setPlaying] = useState(false)
  const phases = signal.meta.phases ?? []
  const n = phases.length
  const i = n ? (step ?? own) % n : 0
  const playing = controlled ?? self
  const go = (k: number) => { const next = ((k % n) + n) % n; if (onStep) onStep(next); else setOwn(next) }
  useEffect(() => { setOwn(0); setPlaying(false) }, [signal.id])
  useEffect(() => {
    if (!playing || controlled !== undefined || n < 2) return
    const id = setTimeout(() => go(i + 1), phases[i].seconds * 1000)
    return () => clearTimeout(id)
  })
  const p = phases[i]
  if (!p) return <p className="text-sm text-ink-2">{tr('這組號誌還沒有燈號資料。', 'This signal has no phases yet.')}</p>
  return (
    <div data-testid="signal-player">
      <div className={`flex gap-5 ${compact ? 'flex-col' : signal.meta.layout === 'horizontal' ? 'flex-col sm:flex-row sm:items-center' : 'items-center'}`}>
        <SignalFigure signal={signal.meta} phase={p} animate className={signal.meta.layout === 'horizontal' ? 'h-16 max-w-full self-start' : compact ? 'h-36 self-start' : 'h-44 shrink-0'} label={tr(`${signal.name}：${p.label}`, `${signal.name}: ${p.label}`)} />
        <div className="min-w-0 flex-1" aria-live={playing ? 'off' : 'polite'}>
          <p className="font-display text-xl font-bold" data-testid="phase-label">{p.label}</p>
          <p className="mt-1">{p.meaning}</p>
          {p.action && <p className="mt-1 text-ink-2"><span className="font-semibold text-ink">{signal.meta.kind === 'pedestrian' ? tr('行人：', 'Pedestrians: ') : tr('駕駛人：', 'Driver: ')}</span>{p.action}</p>}
        </div>
      </div>
      {controlled === undefined && n > 1 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" className="btn btn-icon" aria-label={tr('上一步', 'Previous')} onClick={() => { setPlaying(false); go(i - 1) }}><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" className="btn btn-primary btn-icon" aria-label={playing ? tr('暫停', 'Pause') : tr('播放', 'Play')} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}</button>
          <button type="button" className="btn btn-icon" aria-label={tr('下一步', 'Next')} onClick={() => { setPlaying(false); go(i + 1) }}><ChevronRight size={18} aria-hidden /></button>
          <ol className="ml-2 flex flex-wrap gap-1">{phases.map((x, k) => <li key={k}><button type="button" aria-current={k === i || undefined} onClick={() => { setPlaying(false); go(k) }} className={`min-h-8 rounded-md px-2 text-sm ${k === i ? 'bg-moss-soft font-semibold text-moss-ink' : 'text-ink-2 hover:bg-sunken'}`}>{x.label}</button></li>)}</ol>
        </div>
      )}
      {!compact && <p className="mt-3 text-xs text-ink-2">{tr('播放秒數只供示範，不是真實秒數。', 'Playback timing is for demonstration, not real signal timing. ')}{signal.meta.timingNote}</p>}
    </div>
  )
}

export function SignalCard({ ix, s }: { ix: TrafficIndex; s: SignalEntry }) {
  return (
    <article className="panel p-5">
      <h3 className="text-lg"><Link to={`/book/${s.slug}`} className="hover:underline">{s.name}</Link></h3>
      <p className="text-xs text-ink-3">{ix.countryByCode.get(s.code)?.name}{s.meta.kind && ` · ${SIGNAL_KIND_LABELS[s.meta.kind]}`}</p>
      <div className="mt-3"><SignalPlayer signal={s} /></div>
      <Provenance e={s} />
    </article>
  )
}

const Ask = ({ q, v, note }: { q: string; v?: keyof typeof PERMISSION_LABELS; note?: string }) => v && v !== 'n/a' ? <p><span className="text-ink-2">{q}</span> <b className={v === 'no' ? 'text-coral-ink' : v === 'yes' ? 'text-moss-ink' : 'text-brass-ink'}>{PERMISSION_LABELS[v]}</b>{note && <span className="block text-ink-2">{note}</span>}</p> : null
export function MarkingCard({ ix, m, showCountry = true }: { ix: TrafficIndex; m: MarkingEntry; showCountry?: boolean }) {
  return (
    <article className="panel overflow-hidden text-sm">
      <MarkingFigure marking={m.meta} side={ix.sideAt(m.code)?.side} label={tr(`${m.name}俯瞰示意圖`, `Top-down diagram: ${m.name}`)} />
      <div className="space-y-2 p-4">
        <div><h3 className="text-lg leading-snug"><Link to={`/book/${m.slug}`} className="hover:underline">{m.name}</Link></h3><p className="text-xs text-ink-3">{showCountry && ix.countryByCode.get(m.code)?.name}{m.meta.localName && <span data-original-name>{showCountry && ' · '}{m.meta.localName}</span>}</p></div>
        <p>{m.summary}</p>
        <Ask q={tr('可以跨越嗎？', 'May you cross it?')} v={m.meta.crossing} note={m.meta.crossingNote} />
        <Ask q={tr('可以停車嗎？', 'May you park?')} v={m.meta.parking} note={m.meta.parkingNote} />
        {m.meta.exceptions?.map((x) => <p key={x} className="text-ink-2">{tr('例外：', 'Exception: ')}{x}</p>)}
        <Provenance e={m} />
      </div>
    </article>
  )
}
export function RuleItem({ r }: { r: RuleEntry }) {
  return (
    <article className="border-t border-line py-4">
      <h3 className="text-lg"><Link to={`/book/${r.slug}`} className="hover:underline">{r.name}</Link></h3>
      <p className="mt-1">{r.summary}</p>
      <p className="mt-1 text-ink-2"><b className="text-ink">{tr('該怎麼做：', 'What to do: ')}</b>{r.action}</p>
      {r.meta.exceptions?.map((x) => <p key={x} className="mt-1 text-sm text-ink-2">{tr('例外：', 'Exception: ')}{x}</p>)}
      <Provenance e={r} />
    </article>
  )
}
