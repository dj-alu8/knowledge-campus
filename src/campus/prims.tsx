import { createContext, useContext, type ReactNode } from 'react'
import { hull, iso, leftWall, mix, P, rightWall, toPoints, U } from './iso'

/** 日夜色調：所有場景顏色都經過 c()；燈光類顏色不經過。 */
export interface Tone { night: boolean; c: (hex: string) => string; side: (hex: string) => string; dark: (hex: string) => string; glass: string; lit: string }
export const makeTone = (night: boolean): Tone => {
  const c = (hex: string) => (night ? mix(mix(hex, '#22344f', 0.56), '#0b1420', 0.14) : hex)
  return {
    night, c,
    side: (hex) => c(mix(hex, '#3d4a6b', 0.24)),
    dark: (hex) => c(mix(hex, '#2c3550', 0.45)),
    glass: night ? '#ffd98a' : '#7fa9ad',
    lit: night ? '#ffe0a0' : '#f3dfae',
  }
}
export const ToneContext = createContext<Tone>(makeTone(false))
export const useTone = () => useContext(ToneContext)

interface BoxProps { x: number; y: number; z?: number; w: number; d: number; h: number; color: string; top?: string }
/** (x,y) 為最靠後的角 */
export function Box({ x, y, z = 0, w, d, h, color, top }: BoxProps) {
  const t = useTone()
  const X = x + w, Y = y + d, T = z + h
  return (
    <>
      <polygon points={P([x, Y, z], [X, Y, z], [X, Y, T], [x, Y, T])} fill={t.c(color)} />
      <polygon points={P([X, Y, z], [X, y, z], [X, y, T], [X, Y, T])} fill={t.side(color)} />
      <polygon points={P([x, y, T], [X, y, T], [X, Y, T], [x, Y, T])} fill={t.c(top ?? mix(color, '#ffffff', 0.35))} />
    </>
  )
}

interface RoofProps { x: number; y: number; z: number; w: number; d: number; h: number; wall: string; roof: string; over?: number; axis?: 'x' | 'y' }
/** 山形屋頂；axis 為屋脊方向 */
export function Gable({ x, y, z, w, d, h, wall, roof, over = 0.3, axis = 'x' }: RoofProps) {
  const t = useTone()
  const X = x + w, Y = y + d, o = over
  const lines = []
  if (axis === 'x') {
    const m = y + d / 2, drop = (h * o) / (d / 2), e = z - drop
    const k = Math.round(w * 1.6)
    for (let i = 1; i < k; i++) {
      const px = x - o + ((w + 2 * o) * i) / k
      const a = iso(px, Y + o, e), b = iso(px, m, z + h)
      lines.push(<line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)
    }
    return (
      <>
        <polygon points={P([x - o, y - o, e], [X + o, y - o, e], [X + o, m, z + h], [x - o, m, z + h])} fill={t.dark(roof)} />
        <polygon points={P([X, y, z], [X, Y, z], [X, m, z + h])} fill={t.side(wall)} />
        <polygon points={P([x - o, Y + o, e], [X + o, Y + o, e], [X + o, m, z + h], [x - o, m, z + h])} fill={t.c(roof)} />
        <g stroke={t.dark(roof)} strokeOpacity={0.22} strokeWidth={1.4}>{lines}</g>
        <polyline points={P([x - o, Y + o, e], [X + o, Y + o, e], [X + o, m, z + h], [X + o, y - o, e])} fill="none" stroke={t.c(mix(roof, '#ffffff', 0.45))} strokeWidth={3} strokeLinejoin="round" />
        <polyline points={P([x - o, m, z + h], [X + o, m, z + h])} fill="none" stroke={t.c(mix(roof, '#ffffff', 0.3))} strokeWidth={4} strokeLinecap="round" />
      </>
    )
  }
  const m = x + w / 2, drop = (h * o) / (w / 2), e = z - drop
  const k = Math.round(d * 1.6)
  for (let i = 1; i < k; i++) {
    const py = y - o + ((d + 2 * o) * i) / k
    const a = iso(X + o, py, e), b = iso(m, py, z + h)
    lines.push(<line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)
  }
  return (
    <>
      <polygon points={P([x - o, y - o, e], [x - o, Y + o, e], [m, Y + o, z + h], [m, y - o, z + h])} fill={t.c(mix(roof, '#ffffff', 0.12))} />
      <polygon points={P([x, Y, z], [X, Y, z], [m, Y, z + h])} fill={t.c(wall)} />
      <polygon points={P([X + o, y - o, e], [X + o, Y + o, e], [m, Y + o, z + h], [m, y - o, z + h])} fill={t.side(roof)} />
      <g stroke={t.dark(roof)} strokeOpacity={0.3} strokeWidth={1.4}>{lines}</g>
      <polyline points={P([x - o, Y + o, e], [m, Y + o, z + h], [X + o, Y + o, e], [X + o, y - o, e])} fill="none" stroke={t.c(mix(roof, '#ffffff', 0.45))} strokeWidth={3} strokeLinejoin="round" />
      <polyline points={P([m, Y + o, z + h], [m, y - o, z + h])} fill="none" stroke={t.c(mix(roof, '#ffffff', 0.3))} strokeWidth={4} strokeLinecap="round" />
    </>
  )
}

const R = U * Math.SQRT2
export function Cylinder({ x, y, z = 0, r, h, color, top }: { x: number; y: number; z?: number; r: number; h: number; color: string; top?: string }) {
  const t = useTone()
  const a = iso(x, y, z), b = iso(x, y, z + h), rx = r * R, ry = rx / 2
  const body = `M${a.x - rx} ${a.y}A${rx} ${ry} 0 0 0 ${a.x + rx} ${a.y}V${b.y}H${a.x - rx}Z`
  return (
    <>
      <path d={body} fill={t.c(color)} />
      <path d={`M${a.x + rx * 0.2} ${a.y + ry * 0.98}A${rx} ${ry} 0 0 0 ${a.x + rx} ${a.y}V${b.y}H${a.x + rx * 0.2}Z`} fill={t.side(color)} />
      <ellipse cx={b.x} cy={b.y} rx={rx} ry={ry} fill={t.c(top ?? mix(color, '#ffffff', 0.35))} />
    </>
  )
}

export function Dome({ x, y, z, r, color, squash = 1 }: { x: number; y: number; z: number; r: number; color: string; squash?: number }) {
  const t = useTone()
  const a = iso(x, y, z), rx = r * R, ry = rx / 2, H = rx * squash
  return (
    <>
      <path d={`M${a.x - rx} ${a.y}A${rx} ${ry} 0 0 0 ${a.x + rx} ${a.y}A${rx} ${H} 0 0 0 ${a.x - rx} ${a.y}Z`} fill={t.c(color)} />
      <path d={`M${a.x} ${a.y - H}A${rx} ${H} 0 0 1 ${a.x + rx} ${a.y}A${rx} ${ry} 0 0 1 ${a.x + rx * 0.25} ${a.y + ry * 0.97}Q${a.x + rx * 0.55} ${a.y - H * 0.5} ${a.x} ${a.y - H}Z`} fill={t.side(color)} />
      <path d={`M${a.x - rx * 0.62} ${a.y - H * 0.2}Q${a.x - rx * 0.58} ${a.y - H * 0.66} ${a.x - rx * 0.2} ${a.y - H * 0.82}`} fill="none" stroke="#fff" strokeOpacity={t.night ? 0.2 : 0.5} strokeWidth={4} strokeLinecap="round" />
    </>
  )
}

/** 在左／右牆面上以世界單位 (u,v) 作畫 */
export const Left = ({ x, y, z = 0, children }: { x: number; y: number; z?: number; children: ReactNode }) => <g transform={leftWall(x, y, z)}>{children}</g>
export const Right = ({ x, y, z = 0, children }: { x: number; y: number; z?: number; children: ReactNode }) => <g transform={rightWall(x, y, z)}>{children}</g>

/** 牆面窗；arch 為拱窗 */
export function Win({ u, v, w, h, arch, frame = '#fbf6e8', dim, bars = true }: { u: number; v: number; w: number; h: number; arch?: boolean; frame?: string; dim?: boolean; bars?: boolean }) {
  const t = useTone()
  const b = 0.07
  const shape = (x: number, y: number, ww: number, hh: number) =>
    arch ? `M${x} ${y}h${ww}v${hh - ww / 2}a${ww / 2} ${ww / 2} 0 0 1 ${-ww} 0Z` : `M${x} ${y}h${ww}v${hh}h${-ww}Z`
  const pane = t.night ? (dim ? '#33475c' : t.glass) : t.glass
  return (
    <>
      <path d={shape(u - b, v - b, w + 2 * b, h + 2 * b)} fill={t.c(frame)} />
      <path d={shape(u, v, w, h)} fill={pane} />
      <path d={`M${u} ${v + h * 0.5}L${u + w} ${v + h * 0.2}V${v}H${u}Z`} fill={t.night ? '#ff9d4a' : '#4f7f88'} opacity={t.night ? 0.2 : 0.35} />
      {bars && <path d={`M${u + w / 2} ${v}V${v + h}M${u} ${v + h * 0.55}H${u + w}`} stroke={t.c(frame)} strokeWidth={0.05} />}
    </>
  )
}

export function Door({ u, w, h, color = '#6f4527', arch }: { u: number; w: number; h: number; color?: string; arch?: boolean }) {
  const t = useTone()
  const s = (x: number, ww: number, hh: number) => (arch ? `M${x} 0h${ww}v${hh - ww / 2}a${ww / 2} ${ww / 2} 0 0 1 ${-ww} 0Z` : `M${x} 0h${ww}v${hh}h${-ww}Z`)
  return (
    <>
      <path d={s(u - 0.12, w + 0.24, h + 0.12)} fill={t.c('#fbf6e8')} />
      <path d={s(u, w, h)} fill={t.c(color)} />
      <path d={`M${u + w / 2} 0V${h}`} stroke={t.dark(color)} strokeWidth={0.05} />
      <circle cx={u + w / 2 - 0.12} cy={h * 0.42} r={0.06} fill="#f0c768" />
      <circle cx={u + w / 2 + 0.12} cy={h * 0.42} r={0.06} fill="#f0c768" />
    </>
  )
}

/** 地面投影：光從左前方來，影子落向右後方 */
export function BoxShadow({ x, y, w, d, h }: { x: number; y: number; w: number; d: number; h: number }) {
  const { night } = useTone()
  const dx = h * 0.62, dy = -h * 0.28
  const base = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]
  const pts = hull([...base, ...base.map(([a, b]) => [a + dx, b + dy])].map(([a, b]) => iso(a, b)))
  return <polygon points={toPoints(pts)} fill={night ? '#08101a' : '#2f5138'} opacity={night ? 0.4 : 0.24} />
}
