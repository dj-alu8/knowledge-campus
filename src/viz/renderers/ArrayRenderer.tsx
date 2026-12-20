import { tr } from '@/core/i18n'
import type { ArrayView } from '../types'
import { MARKS } from './marks'

const W = 52
const move = 'transform 0.4s cubic-bezier(0.3, 0.7, 0.3, 1)'

export function ArrayRenderer({ view }: { view: ArrayView }) {
  const n = view.items.length
  const bars = view.style === 'bars'
  const H = bars ? 190 : 46
  const values = view.items.map((i) => i.value)
  const lo = Math.min(0, ...values)
  const span = Math.max(1, Math.max(...values) - lo)
  const base = 10 + H
  const labels = new Map<number, string[]>()
  for (const p of view.pointers) labels.set(p.index, [...(labels.get(p.index) ?? []), p.label])
  const order = view.items.map((item, index) => ({ ...item, index })).sort((a, b) => a.id - b.id)
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`${-W} 0 ${(n + 2) * W} ${base + 62}`} className="mx-auto block w-full" style={{ minWidth: n * 34, maxWidth: (n + 2) * W * 1.1 }} role="img" aria-label={tr(`陣列：${values.join('、')}`, `Array: ${values.join(', ')}`)}>
        {view.range && <rect x={view.range[0] * W} y={base + 5} width={(view.range[1] - view.range[0] + 1) * W} height={5} rx={2.5} fill="var(--moss)" style={{ transition: 'x 0.4s, width 0.4s' }} />}
        {order.map(({ id, value, index }) => {
          const m = MARKS[view.marks[index] ?? 'none']
          const h = bars ? 26 + ((value - lo) / span) * (H - 30) : H
          return (
            <g key={id} style={{ transform: `translateX(${index * W}px)`, transition: move }}>
              <rect x={3} y={base - h} width={W - 6} height={h} rx={6} fill={m.fill} stroke={m.stroke} strokeWidth={m.width} strokeDasharray={m.dash} style={{ transition: 'fill 0.25s, stroke 0.25s' }} />
              <text x={W / 2} y={bars ? base - h + 19 : base - h / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={600} fill={m.text}>{value}</text>
            </g>
          )
        })}
        {values.map((_, i) => <text key={i} x={i * W + W / 2} y={base + 27} textAnchor="middle" fontSize={13} fill="var(--ink-3)">{i}</text>)}
        {[...labels].map(([i, names]) => <text key={names.join()} x={i * W + W / 2} y={base + 50} textAnchor="middle" fontSize={16} fontWeight={700} fill="var(--brass-ink)">↑{names.join(',')}</text>)}
      </svg>
    </div>
  )
}
