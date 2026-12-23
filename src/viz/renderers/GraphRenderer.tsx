import { tr } from '@/core/i18n'
import { useId } from 'react'
import type { GraphView } from '../types'
import { MARKS } from './marks'

const R = 23

export function GraphRenderer({ view }: { view: GraphView }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const at = new Map(view.nodes.map((n) => [n.id, n]))
  return (
    <svg viewBox="30 0 540 350" className="mx-auto block w-full max-w-2xl" role="img" aria-label={tr(`圖：${view.nodes.map((n) => (n.note ? `${n.id}（${n.note}）` : n.id)).join('、')}`, `Graph: ${view.nodes.map((n) => (n.note ? `${n.id} (${n.note})` : n.id)).join(', ')}`)}>
      <defs>{(Object.keys(MARKS) as (keyof typeof MARKS)[]).map((k) => <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill={MARKS[k].stroke} /></marker>)}</defs>
      {view.edges.map((e) => {
        const a = at.get(e.from)!
        const b = at.get(e.to)!
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const [ux, uy] = [(b.x - a.x) / len, (b.y - a.y) / len]
        // 有向圖同時存在反向邊時往側邊錯開，避免兩條線疊在一起
        const off = view.directed && view.edges.some((x) => x.from === e.to && x.to === e.from) ? 7 : 0
        const [ox, oy] = [-uy * off, ux * off]
        const key = e.mark ?? 'none'
        const m = MARKS[key]
        const [lx, ly] = [a.x + (b.x - a.x) * 0.42 + ox, a.y + (b.y - a.y) * 0.42 + oy]
        return (
          <g key={`${e.from}-${e.to}`}>
            <line x1={a.x + ux * R + ox} y1={a.y + uy * R + oy} x2={b.x - ux * (R + 2) + ox} y2={b.y - uy * (R + 2) + oy} stroke={m.stroke} strokeWidth={e.mark && e.mark !== 'excluded' ? 4.5 : 2} strokeDasharray={m.dash} markerEnd={view.directed ? `url(#${uid}-${key})` : undefined} style={{ transition: 'stroke 0.25s, stroke-width 0.25s' }} />
            {e.weight !== undefined && (
              <>
                <rect x={lx - 13} y={ly - 11} width={26} height={22} rx={6} fill="var(--surface)" stroke={m.stroke} />
                <text x={lx} y={ly + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)">{e.weight}</text>
              </>
            )}
          </g>
        )
      })}
      {view.nodes.map((n) => {
        const m = MARKS[n.mark ?? 'none']
        return (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r={R} fill={m.fill} stroke={m.stroke} strokeWidth={m.width} style={{ transition: 'fill 0.25s, stroke 0.25s' }} />
            <text x={n.x} y={n.y + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill="var(--ink)">{n.id}</text>
            <text x={n.x} y={n.y < 170 ? n.y - R - 8 : n.y + R + 19} textAnchor="middle" fontSize={16} fontWeight={700} fill="var(--moss-ink)">{n.note}</text>
          </g>
        )
      })}
    </svg>
  )
}
