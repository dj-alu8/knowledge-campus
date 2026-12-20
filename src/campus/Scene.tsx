import { memo, useMemo, type ReactNode } from 'react'
import { BUILDINGS } from './buildings'
import { depthSort, GROUND, hull, iso, mix, rng, toPoints, type Footprint } from './iso'
import { isFree, PATHS, plantTrees, PLAZA, POND, SIZE, type TreeSpot } from './layout'
import type { Growth } from './models'
import { Box, BoxShadow, Cylinder, makeTone, ToneContext, useTone, type Tone } from './prims'

export const VIEW = { x: -1330, y: -240, w: 2660, h: 1620 }
const range = (k: number) => Array.from({ length: k }, (_, i) => i)
const GREENS = ['#6fa566', '#5d9860', '#86b36a', '#4f8a5b', '#9aba66']
const BLOSSOM = ['#f0a9b4', '#f3c76a', '#e98f72', '#c9a3d4', '#f6f0e2', '#9ccbd6', '#e5b0c9', '#f0d98a']
const FLOWERS = ['#e9776f', '#f4c75b', '#ffffff', '#c58ad0', '#f2a25c', '#ef9fb7']

function Tree({ x, y, size, kind, color, sway }: Omit<TreeSpot, 'hue'> & { color: string }) {
  const t = useTone()
  const p = iso(x, y)
  const s = size * 1.15
  const hi = t.c(mix(color, '#fff6c8', 0.3)), base = t.c(color), lo = t.side(color)
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s})`}>
      <g style={sway ? { animation: `sway ${3.4 + size}s ease-in-out infinite alternate`, transformOrigin: '0 0' } : undefined}>
        <path d="M-4 0Q-2 -14 -3 -30H3Q2 -14 4 0Q0 2.5 -4 0Z" fill={t.c('#8a6244')} />
        {kind === 'pine' ? (
          <>
            {[[0, 27, 34], [-22, 22, 32], [-42, 16, 30]].map(([dy, w, h]) => (
              <g key={dy} transform={`translate(0 ${-14 + dy})`}>
                <path d={`M${-w} 0Q0 ${w * 0.5} ${w} 0L0 ${-h}Z`} fill={base} /><path d={`M${w * 0.1} ${w * 0.25}Q${w * 0.6} ${w * 0.2} ${w} 0L0 ${-h}Z`} fill={lo} />
              </g>
            ))}
          </>
        ) : kind === 'tall' ? (
          <>
            <ellipse cx={0} cy={-54} rx={19} ry={34} fill={base} />
            <path d="M3 -88Q22 -72 19 -50Q16 -22 0 -20Q10 -50 3 -88Z" fill={lo} /><ellipse cx={-7} cy={-64} rx={6} ry={13} fill={hi} opacity={0.75} />
          </>
        ) : (
          <>
            <circle cx={17} cy={-38} r={18} fill={lo} /><circle cx={-17} cy={-38} r={18} fill={base} /><circle cx={2} cy={-34} r={18} fill={lo} />
            <circle cx={0} cy={-54} r={23} fill={base} /><path d="M8 -75.500A23 23 0 0 1 8 -32Q18 -54 8 -75.500Z" fill={lo} />
            <circle cx={-9} cy={-60} r={10} fill={hi} opacity={0.7} /><circle cx={-22} cy={-42} r={6} fill={hi} opacity={0.6} />
          </>
        )}
      </g>
    </g>
  )
}

function Lamp({ x, y }: { x: number; y: number }) {
  const t = useTone()
  const p = iso(x, y)
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      {t.night && <><ellipse cy={2} rx={62} ry={31} fill="url(#pool)" /><circle cy={-52} r={34} fill="url(#halo)" style={{ animation: 'glow 5s ease-in-out infinite' }} /></>}
      <path d="M0 0V-42" stroke={t.c('#3f5049')} strokeWidth={3.5} strokeLinecap="round" /><ellipse cy={0} rx={5} ry={2.5} fill={t.c('#3f5049')} />
      <path d="M-6 -44h12l3 -14h-18Z" fill={t.night ? '#ffe3a1' : '#fff3cf'} stroke={t.c('#3f5049')} strokeWidth={2} /><path d="M-11 -58h22l-11 -8Z" fill={t.c('#3f5049')} />
    </g>
  )
}

function Bench({ x, y, axis }: { x: number; y: number; axis: 'x' | 'y' }) {
  const [w, d] = axis === 'x' ? [1.2, 0.4] : [0.4, 1.2]
  return (
    <>
      <Box x={x} y={y} z={0} w={w} d={d} h={0.26} color="#b98658" top="#d3a273" />
      {axis === 'x' ? <Box x={x} y={y} z={0.26} w={w} d={0.1} h={0.34} color="#b98658" top="#d3a273" /> : <Box x={x} y={y} z={0.26} w={0.1} d={d} h={0.34} color="#b98658" top="#d3a273" />}
    </>
  )
}

function Fountain() {
  const t = useTone()
  const c = iso(PLAZA.x, PLAZA.y)
  const water = t.night ? '#3d6f8c' : '#86c6d6'
  return (
    <>
      <Cylinder x={18} y={18} r={1.75} h={0.42} color="#d9cfba" />
      <ellipse cx={c.x} cy={c.y - 12} rx={70} ry={35} fill={water} />
      {[0, 1.3].map((delay) => (
        <ellipse key={delay} cx={0} cy={0} rx={66} ry={33} fill="none" stroke="#fff" strokeWidth={2} style={{ animation: `ripple 2.6s linear ${delay}s infinite`, transformBox: 'fill-box', transformOrigin: 'center' }} transform={undefined} />
      )).map((node, i) => <g key={i} transform={`translate(${c.x} ${c.y - 12})`}>{node}</g>)}
      <Cylinder x={18} y={18} z={0.35} r={0.26} h={1.05} color="#e6dcc6" />
      <Cylinder x={18} y={18} z={1.4} r={0.85} h={0.2} color="#e6dcc6" />
      <ellipse cx={c.x} cy={c.y - 1.6 * 34} rx={32} ry={16} fill={water} />
      <Cylinder x={18} y={18} z={1.55} r={0.13} h={0.6} color="#efe7d4" />
      <g fill="none" stroke={t.night ? '#b9dcec' : '#eefafc'} strokeWidth={3} strokeLinecap="round" style={{ animation: 'glow 2.2s ease-in-out infinite' }}>
        <path d={`M${c.x} ${c.y - 73}q-4 -24 -20 -14q-8 6 -10 26M${c.x} ${c.y - 73}q4 -24 20 -14q8 6 10 26M${c.x} ${c.y - 73}v-20`} />
        <path d={`M${c.x - 36} ${c.y - 52}q-14 4 -16 36M${c.x + 36} ${c.y - 52}q14 4 16 36M${c.x - 12} ${c.y - 40}q-5 10 -4 34M${c.x + 14} ${c.y - 40}q5 10 4 34`} opacity={0.7} />
      </g>
    </>
  )
}

function Flowers({ x, y, w, d, count, seed, box = true }: { x: number; y: number; w: number; d: number; count: number; seed: number; box?: boolean }) {
  const t = useTone()
  const spots = useMemo(() => {
    const r = rng(seed)
    return range(count).map(() => ({ x: x + 0.12 + r() * (w - 0.24), y: y + 0.12 + r() * (d - 0.24), c: FLOWERS[Math.floor(r() * FLOWERS.length)], h: 6 + r() * 6 })).sort((a, b) => a.x + a.y - b.x - b.y)
  }, [x, y, w, d, count, seed])
  return (
    <>
      {box && <Box x={x} y={y} w={w} d={d} h={0.2} color="#c9a27d" top="#7a9a5a" />}
      {spots.map((f, i) => {
        const p = iso(f.x, f.y, box ? 0.2 : 0)
        return <g key={i} transform={`translate(${p.x} ${p.y})`}><path d={`M0 0V${-f.h}`} stroke={t.c('#4f8a5b')} strokeWidth={2} /><circle cy={-f.h - 2} r={4.2} fill={t.c(f.c)} /><circle cy={-f.h - 2} r={1.5} fill={t.c('#f4c75b')} /></g>
      })}
    </>
  )
}

/** 圖書館前的書堆：館藏越多疊越高 */
function BookPile({ count }: { count: number }) {
  const r = rng(5)
  const colors = ['#d4694d', '#3f7a6a', '#e0a83c', '#4f7f9b', '#8a5a7f']
  return <>{range(Math.min(18, Math.ceil(count / 2))).map((i) => {
    const col = i % 3, row = Math.floor(i / 3), j = r() * 0.08
    return <Box key={i} x={12.5 + j} y={14.6 + col * 0.62} z={row * 0.15} w={0.72} d={0.5} h={0.14} color={colors[(i * 2 + row) % 5]} top="#fbf4e2" />
  }).sort((a, b) => Number(a.key) - Number(b.key))}</>
}

function Signpost({ x, y }: { x: number; y: number }) {
  const t = useTone()
  const p = iso(x, y)
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <path d="M0 0V-58" stroke={t.c('#7b5231')} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-2 -56h26l7 6l-7 6h-26Z" fill={t.c('#f7ead2')} stroke={t.c('#7b5231')} strokeWidth={1.8} /><path d="M2 -40h-26l-7 6l7 6h26Z" fill={t.c('#8fb894')} stroke={t.c('#7b5231')} strokeWidth={1.8} />
      <path d="M4 -50h14M-18 -34h14" stroke={t.c('#7b5231')} strokeWidth={2} />
    </g>
  )
}

function Gate() {
  const t = useTone()
  const a = iso(16.7, 36.7, 2.4), b = iso(19.3, 36.7, 2.4)
  return (
    <>
      <Box x={16.4} y={36.4} w={0.6} d={0.6} h={2.3} color="#d98e6b" top="#f7ead2" />
      <Box x={19} y={36.4} w={0.6} d={0.6} h={2.3} color="#d98e6b" top="#f7ead2" />
      <path d={`M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${a.y - 34} ${b.x} ${b.y}`} fill="none" stroke={t.c('#3f5049')} strokeWidth={6} strokeLinecap="round" />
      <path d={`M${a.x} ${a.y + 10}Q${(a.x + b.x) / 2} ${a.y - 18} ${b.x} ${b.y + 10}`} fill="none" stroke={t.c('#3f5049')} strokeWidth={3} />
    </>
  )
}

/** 收藏越多，廣場四周掛的燈籠越多 */
function Lanterns({ count }: { count: number }) {
  const t = useTone()
  const a = iso(21.6, 14.4, 2.5), b = iso(21.6, 21.6, 2.5)
  const at = (u: number) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 30 })
  const n = Math.min(12, count)
  if (!n) return null
  return (
    <>
      {[[21.6, 14.4], [21.6, 21.6]].map(([x, y]) => { const p = iso(x, y); return <path key={y} d={`M${p.x} ${p.y}v-86`} stroke={t.c('#7b5231')} strokeWidth={4} strokeLinecap="round" /> })}
      <path d={`M${range(21).map((i) => { const p = at(i / 20); return `${p.x} ${p.y}` }).join('L')}`} fill="none" stroke={t.c('#7b5231')} strokeWidth={1.6} />
      {range(n).map((i) => {
        const p = at((i + 1) / (n + 1))
        return <g key={i} transform={`translate(${p.x} ${p.y})`}>{t.night && <circle cy={11} r={22} fill="url(#halo)" />}<path d="M0 0v4" stroke={t.c('#7b5231')} /><ellipse cy={11} rx={7} ry={8} fill={t.night ? '#ffbe6b' : ['#e9776f', '#f4c75b', '#8fb894'][i % 3]} /></g>
      })}
    </>
  )
}

function Ground() {
  const t = useTone()
  const r = rng(77)
  const corner = 3
  const rim = range(4).flatMap((q) => range(9).map((i) => {
    const a = (q * Math.PI) / 2 + (i / 8) * (Math.PI / 2)
    const cx = q === 0 || q === 3 ? SIZE - corner : corner, cy = q < 2 ? SIZE - corner : corner
    return iso(cx + Math.cos(a) * corner, cy + Math.sin(a) * corner)
  }))
  const slab = (top: number, bottom: number) => toPoints(hull(rim.flatMap((p) => [{ x: p.x, y: p.y + top }, { x: p.x, y: p.y + bottom }])))
  const road = (extra: number) => PATHS.map((p) => (
    <path key={p.pts.join()} d={`M${p.pts[0]}L${p.pts[1]}`} strokeWidth={p.w + extra} strokeLinecap={p.w > 1.95 ? 'round' : 'butt'} />
  ))
  const stones = PATHS.flatMap((p, pi) => {
    const [[ax, ay], [bx, by]] = p.pts
    const vertical = ax === bx, len = vertical ? by - ay : bx - ax, rows = Math.max(2, Math.round(p.w / 0.5))
    return range(rows).flatMap((row) => range(Math.floor(len / 0.95)).map((i) => {
      if (r() < 0.3) return null
      const along = (vertical ? ay : ax) + i * 0.95 + (row % 2) * 0.45 + 0.1, across = (vertical ? ax : ay) - p.w / 2 + (row + 0.14) * (p.w / rows)
      const x = vertical ? across : along, y = vertical ? along : across
      if (Math.hypot(x - 18, y - 18) < PLAZA.r + 0.2 || along + 0.7 > (vertical ? by : bx)) return null
      const l = 0.5 + r() * 0.3, s = p.w / rows - 0.12
      return <rect key={`${pi}-${row}-${i}`} x={x} y={y} width={vertical ? s : l} height={vertical ? l : s} rx={0.1} fill={t.c(r() < 0.5 ? '#f3ebd8' : '#dccfb4')} />
    }))
  })
  const tufts = range(230).map((i) => {
    const x = r() * SIZE, y = r() * SIZE
    if (!isFree(x, y, 0.3)) return null
    const p = iso(x, y)
    return i % 5 === 0
      ? <circle key={i} cx={p.x} cy={p.y} r={2.4} fill={t.c(FLOWERS[i % 6])} />
      : <path key={i} d={`M${p.x - 4} ${p.y}l-2 -7M${p.x} ${p.y}v-9M${p.x + 4} ${p.y}l2 -6`} stroke={t.c(i % 2 ? '#7fae66' : '#b7d488')} strokeWidth={1.8} strokeLinecap="round" />
  })
  return (
    <>
      <polygon points={slab(100, 130)} fill={t.night ? '#050b14' : '#4d7480'} opacity={0.18} transform="translate(0 26)" />
      <polygon points={slab(0, 92)} fill={t.c('#9c7350')} /><polygon points={slab(0, 60)} fill={t.c('#b98a60')} /><polygon points={slab(0, 34)} fill={t.c('#cfa274')} />
      <polygon points={slab(0, 17)} fill={t.c('#7ea65c')} />
      <polygon points={slab(0, 0)} fill={t.c('#a8cc7c')} />
      <g transform={GROUND}>
        {range(26).map((i) => <ellipse key={i} cx={3 + r() * 32} cy={3 + r() * 32} rx={1.2 + r() * 2.6} ry={1 + r() * 2} fill={t.c(i % 2 ? '#b8d78b' : '#98c070')} opacity={0.55} />)}
        <g stroke={t.c('#8fb768')} fill="none">{road(0.5)}</g>
        <g stroke={t.c('#e8dcc2')} fill="none">{road(0)}</g>
        {stones}
        <circle cx={18} cy={18} r={4.55} fill={t.c('#8fb768')} /><circle cx={18} cy={18} r={PLAZA.r} fill={t.c('#e8dcc2')} />
        {[[4, '#d9c9a7', 26], [3.1, '#f1e7d0', 20], [2.3, '#d9c9a7', 15]].map(([rad, color, n]) => (
          <circle key={rad} cx={18} cy={18} r={rad} fill="none" stroke={t.c(color as string)} strokeWidth={0.55} strokeDasharray={`${(2 * Math.PI * (rad as number)) / (n as number) - 0.09} 0.09`} />
        ))}
        <circle cx={POND.x} cy={POND.y} r={POND.r + 0.3} fill={t.c('#d8cfb8')} /><circle cx={POND.x} cy={POND.y} r={POND.r} fill={t.night ? '#2c5873' : '#7dbfcd'} /><circle cx={POND.x - 0.25} cy={POND.y - 0.25} r={POND.r * 0.72} fill={t.night ? '#376985' : '#9ad3da'} />
        {[0, 2].map((d) => <circle key={d} cx={POND.x} cy={POND.y} r={1.4} fill="none" stroke="#fff" strokeWidth={0.05} style={{ animation: `ripple 4s linear ${d}s infinite`, transformBox: 'fill-box', transformOrigin: 'center' }} />)}
        {[[-0.9, 0.7], [-0.4, 1.1], [0.9, -0.6], [1.1, 0.3]].map(([a, b]) => <circle key={a} cx={POND.x + a} cy={POND.y + b} r={0.24} fill={t.c('#5f9b62')} />)}
      </g>
      {tufts}
      <g>{range(13).map((i) => {
        const a = (i / 13) * Math.PI * 2 + 0.2, p = iso(POND.x + Math.cos(a) * 2.1, POND.y + Math.sin(a) * 2.1)
        return <ellipse key={i} cx={p.x} cy={p.y - 3} rx={7 + (i % 3) * 2.5} ry={5 + (i % 2) * 2} fill={t.c(i % 2 ? '#b9b6aa' : '#cfccbf')} />
      })}</g>
    </>
  )
}

interface Item extends Footprint { key: string; node: ReactNode }
const at = (key: string, x: number, y: number, node: ReactNode, r = 0.3): Item => ({ key, x0: x - r, y0: y - r, x1: x + r, y1: y + r, node })

function buildItems(growth: Growth, onSelect: (id: string) => void): Item[] {
  const items: Item[] = BUILDINGS.map((b) => ({
    ...b.footprint, key: b.id,
    node: <g className="bld" data-bld={b.id} data-testid={`building-${b.id}`} onClick={() => onSelect(b.id)}><b.model growth={growth} /></g>,
  }))
  plantTrees().forEach((s, i) => items.push(at(`t${i}`, s.x, s.y, <Tree {...s} color={GREENS[Math.floor(s.hue * GREENS.length)]} />)))
  // 每一個知識領域，廣場旁就多一棵開花的樹
  const blossom: [number, number][] = [[14.2, 15.2], [15.4, 13.6], [20.6, 13.4], [22.3, 15.6], [13.6, 20.6], [20.8, 11.6], [15.3, 11.4], [20.8, 9.6]]
  range(Math.min(growth.domains, blossom.length)).forEach((i) => items.push(at(`b${i}`, ...blossom[i], <Tree x={blossom[i][0]} y={blossom[i][1]} size={1.1} kind="round" color={BLOSSOM[i]} sway={i < 3} />)))
  const lamps: [number, number][] = [[16.5, 5], [19.5, 8], [16.5, 11], [5, 16.5], [12.4, 16.5], [23.4, 16.5], [28, 16.5], [34, 19.5], [7, 19.5], [16.5, 26], [19.5, 29], [16.5, 33.4], [23, 36.7], [30, 36.7]]
  lamps.forEach(([x, y], i) => items.push(at(`l${i}`, x, y, <Lamp x={x} y={y} />, 0.12)))
  items.push(at('fountain', 18, 18, <Fountain />, 1.75))
  ;([[17.4, 14.1, 'x'], [14.1, 17.3, 'y'], [11.2, 25.6, 'x'], [20, 33, 'y']] as const).forEach(([x, y, axis], i) => items.push({ key: `be${i}`, x0: x, y0: y, x1: x + (axis === 'x' ? 1.2 : 0.4), y1: y + (axis === 'x' ? 0.4 : 1.2), node: <Bench x={x} y={y} axis={axis} /> }))
  const beds: [number, number, number, number, number][] = [[6.6, 14.6, 2.2, 0.7, 12], [22.4, 9.4, 2.4, 0.6, 12], [27, 9.3, 2, 0.5, 9], [28.5, 15.5, 1.3, 0.6, 6], [31.4, 34.4, 0.9, 0.5, 6], [34, 34.4, 1, 0.5, 7], [22.2, 34.5, 1.6, 0.4, 8]]
  beds.forEach(([x, y, w, d, count], i) => items.push({ key: `fb${i}`, x0: x, y0: y, x1: x + w, y1: y + d, node: <Flowers x={x} y={y} w={w} d={d} count={count} seed={i + 1} /> }))
  // 知識花園前的花圃：讀完一本書，多開三朵花
  ;([[11, 21, 1], [13.1, 21, 2], [11, 24.5, 3]] as const).forEach(([x, y, s]) => items.push({ key: `gb${s}`, x0: x, y0: y, x1: x + 1.7, y1: y + 0.9, node: <Flowers x={x} y={y} w={1.7} d={0.9} count={Math.min(26, 4 + growth.completed)} seed={40 + s} /> }))
  if (growth.books) items.push({ key: 'pile', x0: 12.5, y0: 14.6, x1: 13.3, y1: 16.4, node: <BookPile count={growth.books} /> })
  if (growth.favorites) items.push({ key: 'lanterns', x0: 21.5, y0: 14.3, x1: 21.7, y1: 21.7, node: <Lanterns count={growth.favorites} /> })
  items.push(at('sign', 21.3, 20.4, <Signpost x={21.3} y={20.4} />, 0.1), { key: 'gate', x0: 16.4, y0: 36.4, x1: 19.6, y1: 37, node: <Gate /> })
  ;([[14.6, 6, 0.5, 7, 0.55], [5.2, 6, 0.5, 8, 0.5], [21, 3, 0.5, 5, 0.5], [3.1, 28.6, 0.45, 5.6, 0.5], [28, 30, 0.45, 4, 0.5]] as const).forEach(([x, y, w, d, h], i) => items.push({ key: `h${i}`, x0: x, y0: y, x1: x + w, y1: y + d, node: <Box x={x} y={y} w={w} d={d} h={h} color="#6fa062" top="#8abb72" /> }))
  return depthSort(items)
}

function Shadows({ trees, tone }: { trees: TreeSpot[]; tone: Tone }) {
  return (
    <>
      {BUILDINGS.filter((b) => b.id !== 'arena').map((b) => <BoxShadow key={b.id} x={b.footprint.x0 + 0.2} y={b.footprint.y0 + 0.2} w={b.footprint.x1 - b.footprint.x0 - 0.4} d={b.footprint.y1 - b.footprint.y0 - 0.4} h={Math.min(5, b.height * 0.75)} />)}
      <g fill={tone.night ? '#08101a' : '#2f5138'} opacity={tone.night ? 0.35 : 0.2}>
        {trees.map((s, i) => { const p = iso(s.x, s.y); return <ellipse key={i} cx={p.x + 17 * s.size} cy={p.y - 1} rx={32 * s.size} ry={13 * s.size} /> })}
      </g>
    </>
  )
}

export const Scene = memo(function Scene({ growth, night, onSelect }: { growth: Growth; night: boolean; onSelect: (id: string) => void }) {
  const tone = useMemo(() => makeTone(night), [night])
  const items = useMemo(() => buildItems(growth, onSelect), [growth, onSelect])
  const trees = useMemo(plantTrees, [])
  return (
    <ToneContext.Provider value={tone}>
      <svg aria-hidden viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} width={VIEW.w} height={VIEW.h} className="absolute block max-w-none" style={{ left: VIEW.x, top: VIEW.y }}>
        <defs>
          <radialGradient id="halo"><stop offset="0" stopColor="#ffdf9a" stopOpacity="0.75" /><stop offset="1" stopColor="#ffdf9a" stopOpacity="0" /></radialGradient>
          <radialGradient id="pool"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.42" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        </defs>
        <Ground />
        <Shadows trees={trees} tone={tone} />
        {items.map((i) => <g key={i.key}>{i.node}</g>)}
      </svg>
    </ToneContext.Provider>
  )
})
