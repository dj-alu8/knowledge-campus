import { useId } from 'react'
import type { Shape } from '@/core/shapes'

export function Shapes({ shapes }: { shapes: Shape[] }) {
  return shapes.map((s, i) => <Mark key={i} s={s} />)
}

function Clip({ s }: { s: Extract<Shape, { t: 'clip' }> }) {
  const id = useId()
  return <><clipPath id={id}><path d={s.d} /></clipPath><g clipPath={`url(#${id})`}><Shapes shapes={s.shapes} /></g></>
}

function Mark({ s }: { s: Shape }) {
  switch (s.t) {
    case 'rect':
      return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={s.fill} stroke={s.stroke} strokeWidth={s.sw} opacity={s.o} transform={s.rot ? `rotate(${s.rot} ${s.x + s.w / 2} ${s.y + s.h / 2})` : undefined} />
    case 'circle':
      return <circle cx={s.x} cy={s.y} r={s.r} fill={s.fill} stroke={s.stroke} strokeWidth={s.sw} opacity={s.o} />
    case 'path':
      return <path d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.sw} strokeDasharray={s.dash} strokeLinecap="round" strokeLinejoin="round" opacity={s.o} />
    case 'text':
      return <text x={s.x} y={s.y} fontSize={s.size} fill={s.fill} opacity={s.o} textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace" fontWeight={600}>{s.s}</text>
    case 'clip':
      return <Clip s={s} />
    case 'group':
      return <g transform={`translate(${s.x} ${s.y}) scale(${s.k})`}><Shapes shapes={s.shapes} /></g>
  }
}
