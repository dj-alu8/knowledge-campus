import { useMemo, useState, type PointerEvent } from 'react'
import { language, tr } from '@/core/i18n'
import { logTicks, parseLineChart, ticks, type LineChartSpec } from './line-chart'

const W = 640, H = 300, L = 46, R = 20, T = 12, B = 44
const LINE = ['stroke-series-1', 'stroke-series-2', 'stroke-series-3']
const FILL = ['fill-series-1', 'fill-series-2', 'fill-series-3']
const DOT = ['bg-series-1', 'bg-series-2', 'bg-series-3']
const show = (n: number) => n.toLocaleString(language === 'en' ? 'en' : 'zh-Hant', { maximumFractionDigits: 2 })

export function LineChart({ code }: { code: string }) {
  const spec = useMemo((): LineChartSpec | string => {
    try { return parseLineChart(code) } catch (e) { return e instanceof Error ? e.message : String(e) }
  }, [code])
  if (typeof spec === 'string') return <div className="rounded-xl bg-coral-soft p-4 text-sm text-coral-ink"><p className="font-semibold">{tr('折線圖語法有誤', 'The line chart has a syntax error')}</p><p className="mt-1">{spec}</p></div>
  return <Plot spec={spec} />
}

function Plot({ spec }: { spec: LineChartSpec }) {
  const { at, series, log, logY } = spec
  const values = series.flatMap((s) => s.values)
  const [near, setNear] = useState<number | null>(null)
  const scale = (v: number) => (log ? Math.log(v) : v)
  const px = (v: number) => L + ((scale(v) - scale(at[0])) / (scale(at.at(-1)!) - scale(at[0]))) * (W - L - R)
  const ys = logY ? logTicks(Math.min(...values), Math.max(...values)) : ticks(Math.max(...values))
  const rise = (v: number) => (logY ? Math.log(v) : v), low = rise(ys[0])
  const py = (v: number) => H - B - ((rise(v) - low) / (rise(ys.at(-1)!) - low)) * (H - B - T)
  const xs = log || at.length <= 7 ? at : ticks(at.at(-1)! - at[0], 6).map((t) => t + at[0]).filter((t) => t <= at.at(-1)!)
  const every = Math.ceil(xs.length / 8)
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * W
    setNear(at.reduce((best, v, i) => (Math.abs(px(v) - x) < Math.abs(px(at[best]) - x) ? i : best), 0))
  }
  // 最右邊的長數字靠右對齊，才不會超出圖外
  const anchor = (t: number) => (px(t) > W - R - 1 && show(t).length > 3 ? 'end' : 'middle')
  const names = series.map((s) => s.name).join(language === 'en' ? ', ' : '、')
  return (
    <figure className="panel my-4 p-4">
      <div className="mb-2 flex min-h-6 flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-2">
        {series.map((s, i) => (
          <span key={s.name} className="inline-flex items-center gap-1.5"><span className={`h-1 w-4 rounded-full ${DOT[i]}`} aria-hidden />{s.name}{near !== null && <b className="tabular-nums text-ink">{show(s.values[near])}</b>}</span>
        ))}
        {near !== null && <span className="ml-auto text-xs tabular-nums text-ink-3">{spec.x} {show(at[near])}</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label={tr(`折線圖：${names}`, `Line chart: ${names}`)} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setNear(null)}>
        {ys.map((t) => <g key={t}><line x1={L} x2={W - R} y1={py(t)} y2={py(t)} className="stroke-line" /><text x={L - 8} y={py(t) + 4} textAnchor="end" className="fill-ink-3 text-[12px] tabular-nums max-sm:text-[19px]">{show(t)}</text></g>)}
        {xs.map((t, i) => i % every === 0 && <text key={t} x={px(t)} y={H - B + 20} textAnchor={anchor(t)} className="fill-ink-3 text-[12px] tabular-nums max-sm:text-[19px]">{show(t)}</text>)}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className="fill-ink-2 text-[13px] max-sm:text-[19px]">{spec.x}</text>
        {near !== null && <line x1={px(at[near])} x2={px(at[near])} y1={T} y2={H - B} className="stroke-ink-3" strokeDasharray="3 3" />}
        {series.map((s, i) => <path key={s.name} d={`M${s.values.map((v, k) => `${px(at[k]).toFixed(1)} ${py(v).toFixed(1)}`).join('L')}`} className={`fill-none ${LINE[i]}`} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />)}
        {near !== null && series.map((s, i) => <circle key={s.name} cx={px(at[near])} cy={py(s.values[near])} r={5} className={`${FILL[i]} stroke-surface`} strokeWidth={2} />)}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-ink-3">{tr('縱軸：', 'Vertical axis: ')}{spec.y}{logY && tr('，對數刻度', ', logarithmic scale')}{spec.note && <span className="block">{spec.note}</span>}</figcaption>
      <details className="mt-2 text-sm text-ink-2">
        <summary className="text-xs text-ink-3">{tr('以表格檢視', 'View as a table')}</summary>
        <div className="max-h-64 overflow-auto"><table><thead><tr><th>{spec.x}</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead><tbody>{at.map((v, k) => <tr key={v}><td>{show(v)}</td>{series.map((s) => <td key={s.name}>{show(s.values[k])}</td>)}</tr>)}</tbody></table></div>
      </details>
    </figure>
  )
}
