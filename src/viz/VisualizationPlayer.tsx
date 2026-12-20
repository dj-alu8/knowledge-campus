import { tr } from '@/core/i18n'
import { Pause, Play, RotateCcw, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState, useSyncExternalStore, type ComponentType } from 'react'
import { Loading } from '@/app/ui'
import { createPlayback, SPEEDS } from './playback'
import { loadPlugin } from './registry'
import { StepView } from './renderers'
import { MARKS } from './renderers/marks'
import type { Mark, PanelProps, RawInput, Step, VizPlugin } from './types'

export default function VisualizationPlayer({ pluginId, input }: { pluginId: string; input?: RawInput }) {
  const [state, setState] = useState<{ id: string; plugin: VizPlugin | null }>()
  useEffect(() => {
    let alive = true
    void loadPlugin(pluginId).catch(() => null).then((plugin) => { if (alive) setState({ id: pluginId, plugin }) })
    return () => { alive = false }
  }, [pluginId])
  if (state?.id !== pluginId) return <Loading label={tr('準備互動示範…', 'Preparing the interactive demo…')} />
  if (!state.plugin) return <p className="rounded-xl bg-sunken p-4 text-sm text-ink-2">{tr('這本書指定的互動示範「', 'The interactive demo “')}{pluginId}{tr('」目前無法使用，文字內容不受影響。', '” chosen for this book is not available right now. The text is not affected.')}</p>
  const Panel = panelOf(state.plugin)
  return Panel ? <Suspense fallback={<Loading label={tr('準備互動示範…', 'Preparing the interactive demo…')} />}><Panel key={pluginId} input={input} /></Suspense> : <Player key={pluginId} plugin={state.plugin} input={input} />
}

const panels = new Map<string, ComponentType<PanelProps>>()
function panelOf(plugin: VizPlugin) {
  if (plugin.panel && !panels.has(plugin.id)) panels.set(plugin.id, lazy(plugin.panel))
  return panels.get(plugin.id)
}

/** 書籍附帶的初始輸入可能已不合外掛的格式：不合就退回範例 */
const startInput = (plugin: VizPlugin, input?: RawInput): RawInput => {
  const raw = { ...plugin.defaultInput, ...input }
  try {
    plugin.parse(raw)
    return raw
  } catch {
    return plugin.defaultInput
  }
}

const usedMarks = (steps: Step[]) => {
  const out = new Set<string>()
  for (const { view } of steps) {
    if (view.kind === 'array') Object.values(view.marks).forEach((m) => out.add(m))
    else if (view.kind === 'grid') view.cells.flat().forEach((c) => c.mark && out.add(c.mark))
    else [...view.nodes, ...view.edges].forEach((x) => x.mark && out.add(x.mark))
  }
  return (Object.keys(MARKS) as Mark[]).filter((m) => out.has(m))
}

export function Player({ plugin, input }: { plugin: VizPlugin; input?: RawInput }) {
  const [draft, setDraft] = useState<RawInput>(() => startInput(plugin, input))
  const [steps, setSteps] = useState(() => plugin.run(plugin.parse(draft)))
  const [error, setError] = useState('')
  const [playback] = useState(() => createPlayback(steps.length))
  const { index, length, playing, speed } = useSyncExternalStore(playback.subscribe, playback.getState)
  useEffect(() => () => playback.destroy(), [playback])
  const marks = useMemo(() => usedMarks(steps), [steps])
  const step = steps[Math.min(index, steps.length - 1)]
  const before = index > 0 ? steps[index - 1] : undefined

  const load = (raw: RawInput) => {
    setDraft(raw)
    try {
      const next = plugin.run(plugin.parse(raw))
      setSteps(next)
      playback.load(next.length)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <section aria-label={tr(`互動示範：${plugin.title}`, `Interactive demo: ${plugin.title}`)} data-testid="viz" className="panel overflow-hidden" onKeyDown={(e) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); playback.next() }
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); playback.prev() }
    }}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h3 className="text-lg">{plugin.title}</h3>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2">{marks.map((m) => <li key={m} className="flex items-center gap-1.5"><span className="size-3.5 rounded" style={{ background: MARKS[m].fill, border: `2px ${MARKS[m].dash ? 'dashed' : 'solid'} ${MARKS[m].stroke}` }} />{MARKS[m].label}</li>)}</ul>
      </header>
      <div className="px-3 py-5 sm:px-5"><StepView view={step.view} /></div>
      <div className="min-h-28 border-y border-line bg-sunken px-4 py-3" aria-live={playing ? 'off' : 'polite'}>
        <p className="font-medium" data-testid="viz-explanation">{step.explanation}</p>
        {step.reason && <p className="mt-1 text-sm text-ink-2"><span className="font-semibold text-moss-ink">{tr('為什麼：', 'Why: ')}</span>{step.reason}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1 px-3 py-2">
        <button type="button" className="btn btn-ghost btn-icon" aria-label={tr('重新開始', 'Restart')} disabled={index === 0} onClick={playback.reset}><RotateCcw size={17} /></button>
        <button type="button" className="btn btn-ghost btn-icon" aria-label={tr('上一步', 'Previous step')} disabled={index === 0} onClick={playback.prev}><SkipBack size={17} /></button>
        <button type="button" className="btn btn-primary btn-icon" aria-label={playing ? tr('暫停', 'Pause') : tr('播放', 'Play')} onClick={playing ? playback.pause : playback.play}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <button type="button" className="btn btn-ghost btn-icon" aria-label={tr('下一步', 'Next step')} disabled={index >= length - 1} onClick={playback.next}><SkipForward size={17} /></button>
        <input type="range" aria-label={tr('時間軸', 'Timeline')} aria-valuetext={tr(`第 ${index + 1} 步，共 ${length} 步`, `Step ${index + 1} of ${length}`)} min={0} max={length - 1} value={index} onChange={(e) => playback.seek(Number(e.target.value))} className="mx-2 h-8 min-w-32 flex-1 accent-[var(--moss)]" />
        <span className="min-w-14 text-right text-sm tabular-nums text-ink-2" data-testid="viz-counter">{index + 1} / {length}</span>
        <label className="ml-1"><span className="sr-only">{tr('播放速度', 'Speed')}</span><select className="input w-auto" value={speed} onChange={(e) => playback.setSpeed(Number(e.target.value))}>{SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}</select></label>
      </div>
      <div className="grid border-t border-line md:grid-cols-[1.25fr_1fr]">
        <ol aria-label={tr('對應的虛擬碼', 'Matching pseudocode')} className="overflow-x-auto py-3 font-mono text-[0.82rem] leading-7">
          {plugin.code.map((l, i) => { const on = l.label === step.code; return <li key={i} aria-current={on ? 'step' : undefined} className={`whitespace-pre px-4 ${on ? 'bg-brass-soft font-semibold text-ink' : 'text-ink-2'}`}><span className="mr-3 inline-block w-4 select-none text-right text-ink-3">{i + 1}</span>{l.text}</li> })}
        </ol>
        <div className="space-y-3 border-line p-4 text-sm max-md:border-t md:border-l">
          <dl aria-label={tr('變數', 'Variables')} className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-x-4 gap-y-1">{Object.entries(step.variables).map(([k, v]) => <div key={k} className={`rounded px-1.5 ${before && before.variables[k] !== v ? 'bg-coral-soft' : ''}`}><dt className="text-xs text-ink-3">{k}</dt><dd className="font-mono font-semibold tabular-nums">{v}</dd></div>)}</dl>
          {step.aside && <div><p className="text-xs text-ink-3">{step.aside.title}</p><p className="mt-1 flex min-h-7 flex-wrap gap-1.5 font-mono">{step.aside.items.length ? step.aside.items.map((x, i) => <span key={i} className="chip text-ink">{x}</span>) : <span className="text-ink-3">{tr('空', 'empty')}</span>}</p></div>}
          <p className="flex flex-wrap gap-x-4 text-ink-2">{Object.entries(step.operations).map(([k, v]) => <span key={k}>{k} <b className="tabular-nums text-ink">{v}</b></span>)}</p>
        </div>
      </div>
      <form className="space-y-3 border-t border-line p-4" onSubmit={(e) => { e.preventDefault(); load(draft) }}>
        <div className="flex flex-wrap items-end gap-3">
          {plugin.fields.map((f) => {
            const props = { value: draft[f.key] ?? '', 'aria-invalid': !!error }
            const set = (v: string) => setDraft({ ...draft, [f.key]: v })
            return (
              <label key={f.key} className={f.multiline || f.key === 'array' ? 'min-w-60 flex-[3]' : 'min-w-24 flex-1'}><span className="label">{f.label}{f.hint && <span className="ml-2 font-normal text-ink-3">{f.hint}</span>}</span>
                {f.options ? <select className="input" {...props} onChange={(e) => set(e.target.value)}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                  : f.multiline ? <textarea rows={2} className="input font-mono text-sm" {...props} onChange={(e) => set(e.target.value)} /> : <input className="input font-mono text-sm" {...props} onChange={(e) => set(e.target.value)} />}
              </label>
            )
          })}
        </div>
        {error && <p role="alert" className="text-sm text-coral-ink">{error}</p>}
        <div className="flex flex-wrap gap-2"><button className="btn">{tr('套用輸入', 'Apply input')}</button><button type="button" className="btn btn-ghost" onClick={() => load(plugin.randomInput())}><Shuffle size={15} />{tr('隨機產生', 'Randomize')}</button><button type="button" className="btn btn-ghost" onClick={() => load(plugin.defaultInput)}>{tr('恢復範例', 'Restore example')}</button></div>
      </form>
    </section>
  )
}
