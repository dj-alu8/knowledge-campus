/** 建築模型。每個模型以世界座標繪製自己；加入新建築時新增一個元件並在 buildings.ts 登記即可。 */
import { iso, P } from './iso'
import { Box, Cylinder, Dome, Door, Gable, Left, Right, useTone, Win } from './prims'

export interface Growth { collections: number; domains: number; books: number; completed: number; favorites: number }
const range = (k: number) => Array.from({ length: k }, (_, i) => i)

function Flag({ x, y, z, color, h = 1.1 }: { x: number; y: number; z: number; color: string; h?: number }) {
  const t = useTone()
  const a = iso(x, y, z), b = iso(x, y, z + h)
  return (
    <>
      <path d={`M${a.x} ${a.y}V${b.y}`} stroke={t.c('#e9e2cf')} strokeWidth={2.5} strokeLinecap="round" />
      <path d={`M${b.x} ${b.y}q10 -5 18 1t12 1v13q-6 4 -13 0t-17 -1Z`} fill={t.c(color)} />
    </>
  )
}

export function LibraryModel({ growth }: { growth: Growth }) {
  const t = useTone()
  const wall = '#f4e8cf', stone = '#ddd0b4', roof = '#3f7a6a'
  const banner = ['#d4694d', '#e0a83c', '#4f7f9b', '#8a5a7f', '#4f8a63', '#c98a4b', '#b9553b', '#5a6fa0']
  return (
    <>
      <Box x={6} y={6} w={8} d={7} h={0.35} color={stone} />
      <Box x={6.3} y={6.3} z={0.35} w={7.4} d={6.4} h={3.5} color={wall} />
      <Left x={6.3} y={12.7} z={0.35}>
        {[0.45, 1.45, 5.2, 6.2].map((u) => <Win key={u} u={u} v={0.55} w={0.72} h={2.3} arch />)}
        <path d="M0 3.2H7.4" stroke={t.c('#d7c39a')} strokeWidth={0.14} />
      </Left>
      <Right x={13.7} y={12.7} z={0.35}>
        {[0.5, 1.7, 2.9, 4.1, 5.3].map((u) => <Win key={u} u={u} v={0.55} w={0.72} h={2.3} arch />)}
        <path d="M0 3.2H6.4" stroke={t.side('#d7c39a')} strokeWidth={0.14} />
      </Right>
      <Gable x={6.3} y={6.3} z={3.85} w={7.4} d={6.4} h={2.5} wall={wall} roof={roof} over={0.4} />
      {/* 老虎窗 */}
      {[7.5, 11.5].map((x) => (
        <g key={x}>
          <Box x={x} y={10.6} z={4.5} w={1} d={1.1} h={0.75} color={wall} />
          <Left x={x} y={11.7} z={4.5}><Win u={0.25} v={0.14} w={0.5} h={0.5} bars={false} /></Left>
          <Gable x={x} y={10.4} z={5.25} w={1} d={1.3} h={0.5} wall={wall} roof={roof} over={0.12} axis="y" />
        </g>
      ))}
      {/* 中央圓頂鐘塔 */}
      <Box x={9.1} y={8.5} z={5.6} w={2} d={2} h={1.5} color={wall} />
      <Left x={9.1} y={10.5} z={5.6}>
        <circle cx={1} cy={0.85} r={0.5} fill={t.c('#fffaf0')} stroke={t.c('#b98b3e')} strokeWidth={0.1} />
        <path d="M1 0.85V1.2M1 0.85L1.25 0.75" stroke={t.c('#4a3a28')} strokeWidth={0.07} strokeLinecap="round" />
      </Left>
      <Right x={11.1} y={10.5} z={5.6}><Win u={0.6} v={0.25} w={0.8} h={1} arch /></Right>
      <Cylinder x={10.1} y={9.5} z={7.1} r={0.95} h={0.45} color={stone} />
      <Dome x={10.1} y={9.5} z={7.5} r={0.88} color="#d9a441" squash={1.05} />
      <Flag x={10.1} y={9.5} z={8.75} color="#d4694d" h={0.9} />
      {/* 正門門廊 */}
      <Box x={8.4} y={12.7} w={3.4} d={1.5} h={0.16} color={stone} />
      <Box x={8.6} y={12.7} z={0.16} w={3} d={1.1} h={0.16} color={stone} />
      <Left x={6.3} y={12.72} z={0.32}><Door u={3.15} w={1.25} h={2.1} arch /></Left>
      {[8.85, 9.6, 10.65, 11.35].map((x) => <Cylinder key={x} x={x} y={13.45} z={0.32} r={0.13} h={2.5} color="#fdf6e6" />)}
      <Box x={8.6} y={12.7} z={2.8} w={3} d={1.05} h={0.25} color="#fdf6e6" />
      <Gable x={8.6} y={12.7} z={3.05} w={3} d={1.05} h={0.85} wall="#fdf6e6" roof={roof} over={0.18} axis="y" />
      <Left x={8.6} y={13.76} z={3.05}><path d="M1.5 0.16c-.2 .14-.45 .14-.62 .06v.34c.2.08.44.06.62-.08c.18.14.42.16.62.08v-.34c-.2.08-.42.08-.62-.06Z" fill={t.c('#b98b3e')} /></Left>
      {/* 每一座館藏掛一面旗幟 */}
      <g>{range(Math.min(growth.collections, 10)).map((i) => {
        const p = iso(i < 5 ? 6.5 + i * 0.4 : 11.9 + (i - 5) * 0.4, 13.12, 3.3)
        return <path key={i} d={`M${p.x} ${p.y}l9 4.5v13l-4.5 -6l-4.5 1.6Z`} fill={t.c(banner[i % banner.length])} />
      })}</g>
    </>
  )
}

export function LectureModel() {
  const t = useTone()
  const wall = '#eadbc6', brick = '#c57a58'
  return (
    <>
      <Box x={22} y={3} w={8} d={5} h={0.3} color="#d6cbb8" />
      <Box x={22.3} y={3.3} z={0.3} w={7.4} d={4.4} h={2.9} color={brick} />
      <Left x={22.3} y={7.7} z={0.3}>
        {[0.35, 1.3, 5.1, 6.1].map((u) => <Win key={u} u={u} v={0.5} w={0.65} h={1.8} dim={u > 5} />)}
        <path d="M0 2.6H7.4M0 .2H7.4" stroke={t.c(wall)} strokeWidth={0.16} />
      </Left>
      <Right x={29.7} y={7.7} z={0.3}>
        {[0.5, 1.8, 3.1].map((u) => <Win key={u} u={u} v={0.5} w={0.75} h={1.8} dim={u > 2} />)}
        <path d="M0 2.6H4.4" stroke={t.side(wall)} strokeWidth={0.16} />
      </Right>
      <Gable x={22.3} y={3.3} z={3.2} w={7.4} d={4.4} h={1.9} wall={brick} roof="#5b6f86" over={0.35} />
      {/* 高起的門廳 */}
      <Box x={24.5} y={6.4} z={0.3} w={2.4} d={1.9} h={4} color={wall} />
      <Left x={24.5} y={8.3} z={0.3}>
        <Door u={0.65} w={1.1} h={1.8} color="#34506b" />
        <Win u={0.55} v={2.25} w={1.3} h={1.35} arch />
      </Left>
      <Right x={26.9} y={8.3} z={0.3}><Win u={0.6} v={2.3} w={0.6} h={1.1} arch /></Right>
      <Gable x={24.5} y={6.4} z={4.3} w={2.4} d={1.9} h={1.2} wall={wall} roof="#5b6f86" over={0.22} axis="y" />
      <Box x={24.3} y={8.3} w={2.8} d={0.7} h={0.16} color="#d6cbb8" />
      <Flag x={23.2} y={5.5} z={5.1} color="#e0a83c" />
    </>
  )
}

export function MuseumModel() {
  const t = useTone()
  const wall = '#ecd9b0', stone = '#d9c8a4', cream = '#fbf1da', copper = '#6b9c8f', gold = '#d9a441'
  const globe = iso(24.15, 15.35, 1.05), obelisk = [iso(20.25, 15.35, 0.45), iso(20.25, 15.35, 2.5)]
  return (
    <>
      <Box x={19.8} y={10.2} w={4.8} d={5.4} h={0.3} color={stone} />
      <Box x={20} y={10.4} z={0.3} w={4.4} d={3.5} h={3} color={wall} />
      <Right x={24.4} y={13.9} z={0.3}>
        {[0.35, 1.4, 2.45].map((u) => <Win key={u} u={u} v={0.55} w={0.7} h={1.75} arch />)}
        <path d="M0 2.72H3.5" stroke={t.side(cream)} strokeWidth={0.2} />
        {/* 迴紋飾帶 */}
        <path d={range(8).map((i) => `M${0.2 + i * 0.41} 2.44v-.16h.24v.1h-.12`).join('')} stroke={t.side('#a8713a')} strokeWidth={0.045} fill="none" />
      </Right>
      <Left x={20} y={13.9} z={0.3}>
        <Door u={1.6} w={1.2} h={2.05} arch color="#6d4326" />
        <Win u={0.4} v={0.6} w={0.65} h={1.6} arch /><Win u={3.35} v={0.6} w={0.65} h={1.6} arch />
      </Left>
      {/* 圓頂 */}
      <Cylinder x={22.2} y={12.1} z={3.3} r={1.5} h={0.22} color={cream} />
      <Cylinder x={22.2} y={12.1} z={3.52} r={1.3} h={0.75} color={wall} />
      <Dome x={22.2} y={12.1} z={4.27} r={1.32} color={copper} />
      <Cylinder x={22.2} y={12.1} z={5.45} r={0.2} h={0.35} color={cream} />
      <Dome x={22.2} y={12.1} z={5.8} r={0.19} color={gold} />
      {/* 柱廊 */}
      <Box x={20.6} y={13.9} z={0.3} w={3.2} d={1.15} h={0.14} color={cream} />
      {[20.8, 21.5, 22.9, 23.6].map((x) => (
        <g key={x}><Cylinder x={x} y={14.8} z={0.44} r={0.2} h={0.12} color={stone} /><Cylinder x={x} y={14.8} z={0.56} r={0.14} h={2.05} color={cream} /><Cylinder x={x} y={14.8} z={2.61} r={0.2} h={0.12} color={stone} /></g>
      ))}
      <Box x={20.5} y={13.9} z={2.73} w={3.4} d={1.15} h={0.34} color={cream} />
      <Left x={20.5} y={15.05} z={2.73}><path d={range(11).map((i) => `M${0.16 + i * 0.3} .1v.14`).join('')} stroke={t.c('#b98b3e')} strokeWidth={0.07} /></Left>
      <Gable x={20.5} y={13.9} z={3.07} w={3.4} d={1.15} h={0.85} wall={cream} roof="#b5683f" over={0.14} axis="y" />
      <Left x={20.5} y={15.06} z={3.07}><circle cx={1.7} cy={0.32} r={0.2} fill="none" stroke={t.c('#b98b3e')} strokeWidth={0.07} /><path d="M1.5 .32h.4M1.7 .12v.4" stroke={t.c('#b98b3e')} strokeWidth={0.05} /></Left>
      <Box x={21} y={15.05} w={2.4} d={0.7} h={0.2} color={stone} />
      <Box x={21.2} y={15.05} z={0.2} w={2} d={0.35} h={0.14} color={stone} />
      {/* 方尖碑與地球儀 */}
      <Box x={19.95} y={15.05} z={0.3} w={0.6} d={0.6} h={0.2} color={stone} />
      <path d={`M${obelisk[0].x - 7} ${obelisk[0].y}L${obelisk[1].x - 4} ${obelisk[1].y}L${obelisk[1].x} ${obelisk[1].y - 8}L${obelisk[1].x} ${obelisk[0].y + 4}Z`} fill={t.c('#dfa777')} />
      <path d={`M${obelisk[0].x + 7} ${obelisk[0].y}L${obelisk[1].x + 4} ${obelisk[1].y}L${obelisk[1].x} ${obelisk[1].y - 8}L${obelisk[1].x} ${obelisk[0].y + 4}Z`} fill={t.side('#dfa777')} />
      <Cylinder x={24.15} y={15.35} z={0.3} r={0.24} h={0.5} color={cream} />
      <g transform={`translate(${globe.x} ${globe.y - 8})`}>
        <circle r={15} fill={t.c('#5b93ab')} />
        <path d="M-12 -7q5 -7 11 -6q3 4 -2 6q-1 5 -5 5q-5 0 -4 -5ZM-3 2q6 -2 7 2q-1 7 -4 9q-4 -3 -3 -11ZM6 -9q6 1 7 6q-1 5 -5 2q-4 -3 -2 -8Z" fill={t.c('#8fb06a')} />
        <ellipse rx={18.5} ry={6} transform="rotate(-24)" fill="none" stroke={t.c(gold)} strokeWidth={2.4} />
      </g>
    </>
  )
}

export function LabModel() {
  const t = useTone()
  const white = '#eff2ee', teal = '#5aa3a0'
  return (
    <>
      <Box x={28} y={10} w={5} d={5} h={0.25} color="#cfd6d2" />
      <Box x={28.2} y={10.2} z={0.25} w={4.6} d={4.6} h={2.5} color={white} />
      <Left x={28.2} y={14.8} z={0.25}>
        <Win u={0.35} v={1.05} w={1.2} h={0.95} frame={teal} /><Win u={3.1} v={1.05} w={1.2} h={0.95} frame={teal} />
        <Door u={1.9} w={0.85} h={1.6} color={teal} />
        <path d="M0 2.3H4.6" stroke={t.c(teal)} strokeWidth={0.16} />
      </Left>
      <Right x={32.8} y={14.8} z={0.25}>
        <Win u={0.4} v={1.05} w={3.8} h={0.95} frame={teal} dim /><path d="M0 2.3H4.6" stroke={t.side(teal)} strokeWidth={0.16} />
      </Right>
      <Cylinder x={29.4} y={11.4} z={2.75} r={0.24} h={1.7} color="#d4694d" />
      <Cylinder x={30.1} y={11.1} z={2.75} r={0.18} h={1.2} color="#e0a83c" />
      <Cylinder x={31.1} y={12.4} z={2.75} r={1.12} h={0.4} color={white} />
      <Dome x={31.1} y={12.4} z={3.15} r={1.05} color={t.night ? '#ffd98a' : '#8fc9cc'} />
      {/* 屋頂燒瓶招牌 */}
      {(() => {
        const p = iso(29.2, 14.2, 2.75)
        return (
          <g transform={`translate(${p.x} ${p.y})`}>
            <path d="M-7 -44h14v4h-2v13l15 24q3 6 -4 6h-32q-7 0 -4 -6l15 -24v-13h-2Z" fill={t.c('#f8fbf8')} stroke={t.c('#4d8a88')} strokeWidth={2.5} strokeLinejoin="round" />
            <path d="M-12 -12h24l6 9q2 4 -2 4h-32q-4 0 -2 -4Z" fill={t.night ? '#8be0c8' : '#6cc0a5'} />
            <circle cx={-3} cy={-18} r={2.6} fill="#6cc0a5" /><circle cx={4} cy={-25} r={1.8} fill="#6cc0a5" />
          </g>
        )
      })()}
    </>
  )
}

export function GardenModel() {
  const t = useTone()
  const glass = t.night ? '#f3d88e' : '#c5e4dc', rib = '#f4f5ec'
  const x = 4, y = 21, w = 6, d = 5
  const plants = [[5, 25, 1.3, '#5f9b62'], [6.3, 24.5, 1.8, '#4d8656'], [7.6, 25, 1.4, '#79ad62'], [8.9, 24.4, 1.9, '#5f9b62'], [9, 22.8, 1.5, '#4d8656'], [5.4, 23, 1.9, '#79ad62']] as const
  return (
    <>
      <Box x={x} y={y} w={w} d={d} h={0.45} color="#c9a27d" />
      <polygon points={P([x, y, 0.45], [x + w, y, 0.45], [x + w, y, 2.4], [x + w, y + d / 2, 4], [x, y + d / 2, 4], [x, y, 2.4])} fill={t.c('#e4f1ea')} opacity={0.5} />
      {plants.map(([px, py, h, color], i) => {
        const p = iso(px, py, 0.45)
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`} fill={t.c(color)}>
            <path d={`M0 0C-34 ${-h * 14} -20 ${-h * 34} -14 ${-h * 30}C-8 ${-h * 22} -2 ${-h * 8} 0 0C2 ${-h * 16} 4 ${-h * 40} 14 ${-h * 34}C26 ${-h * 26} 14 ${-h * 8} 0 0`} />
            <circle cx={-10} cy={-h * 25} r={4} fill={t.c(i % 2 ? '#e98f8a' : '#f2c65e')} /><circle cx={11} cy={-h * 29} r={3.5} fill={t.c(i % 2 ? '#f2c65e' : '#e98f8a')} />
          </g>
        )
      })}
      <g fill={glass} fillOpacity={t.night ? 0.5 : 0.46} stroke={t.c(rib)} strokeWidth={3} strokeLinejoin="round">
        <polygon points={P([x, y + d, 0.45], [x + w, y + d, 0.45], [x + w, y + d, 2.4], [x, y + d, 2.4])} />
        <polygon points={P([x + w, y + d, 0.45], [x + w, y, 0.45], [x + w, y, 2.4], [x + w, y + d / 2, 4], [x + w, y + d, 2.4])} fillOpacity={0.6} />
        <polygon points={P([x, y + d, 2.4], [x + w, y + d, 2.4], [x + w, y + d / 2, 4], [x, y + d / 2, 4])} fillOpacity={0.62} />
      </g>
      <g stroke={t.c(rib)} strokeWidth={2} fill="none">
        {[1, 2, 3, 4, 5].map((i) => <polyline key={i} points={P([x + i, y + d, 0.45], [x + i, y + d, 2.4], [x + i, y + d / 2, 4])} />)}
        {[1, 4].map((i) => <polyline key={i} points={P([x + w, y + i, 0.45], [x + w, y + i, 2.4 + (i === 1 ? 0.64 : 0.64)])} />)}
        <polyline points={P([x, y + d, 1.45], [x + w, y + d, 1.45], [x + w, y, 1.45])} />
        <polyline points={P([x, y + d * 0.75, 3.2], [x + w, y + d * 0.75, 3.2])} />
      </g>
      <Right x={10} y={26}><Door u={2} w={1} h={1.9} color="#5b8f78" /></Right>
      <polyline points={P([x, y + d / 2, 4], [x + w, y + d / 2, 4])} stroke={t.c('#fffdf2')} strokeWidth={5} strokeLinecap="round" />
    </>
  )
}

export function ResearchModel() {
  const t = useTone()
  const wall = '#dfe1e4', accent = '#54648a'
  const p = iso(6.2, 31.2, 5.6)
  return (
    <>
      <Box x={4} y={29} w={5} d={5} h={0.3} color="#c4c8cb" />
      <Box x={4.3} y={29.3} z={0.3} w={4.4} d={4.4} h={2.3} color={wall} />
      <Left x={4.3} y={33.7} z={0.3}>{[0.4, 1.5, 2.6, 3.5].map((u) => <Win key={u} u={u} v={0.6} w={0.55} h={1.25} frame={accent} dim={u > 3} bars={false} />)}</Left>
      <Right x={8.7} y={33.7} z={0.3}>
        <Win u={0.4} v={0.6} w={0.9} h={1.25} frame={accent} /><Win u={3.15} v={0.6} w={0.9} h={1.25} frame={accent} dim />
        <Door u={1.75} w={0.95} h={1.7} color={accent} />
      </Right>
      <Cylinder x={6.2} y={31.2} z={2.6} r={1.75} h={2.2} color={wall} />
      {[-52, -22, 12, 42].map((dx) => <path key={dx} d={`M${p.x + dx - 6} ${p.y + 72 - Math.abs(dx + 4) * 0.22}v-26a6 6 0 0 1 12 0v26Z`} fill={t.night && dx !== 42 ? t.glass : t.c('#6f93a3')} />)}
      <Cylinder x={6.2} y={31.2} z={4.8} r={1.85} h={0.22} color={accent} />
      <Dome x={6.2} y={31.2} z={5.02} r={1.7} color="#8fa0c0" squash={0.95} />
      {/* 圓頂開口與望遠鏡 */}
      <path d={`M${p.x - 2} ${p.y - 52}Q${p.x + 22} ${p.y - 40} ${p.x + 30} ${p.y + 22}L${p.x + 10} ${p.y + 30}Q${p.x + 6} ${p.y - 18} ${p.x - 14} ${p.y - 50}Z`} fill={t.c('#37435f')} />
      <path d={`M${p.x + 8} ${p.y + 2}L${p.x + 50} ${p.y - 40}`} stroke={t.c('#f1e6c8')} strokeWidth={13} strokeLinecap="round" />
      <path d={`M${p.x + 44} ${p.y - 34}L${p.x + 53} ${p.y - 43}`} stroke={t.c('#c98f35')} strokeWidth={16} />
    </>
  )
}

export function ArenaModel() {
  const t = useTone()
  const cx = 26, cy = 24
  const c = iso(cx, cy, 0)
  const tiers = [[3.6, 1.35, '#dcc7a2'], [3.1, 1.0, '#e9d8b6'], [2.6, 0.65, '#dcc7a2']] as const
  const R = 32 * Math.SQRT2
  return (
    <>
      <Cylinder x={cx} y={cy} r={3.7} h={0.18} color="#bfae8e" />
      {/* 後半圈看台：往中心逐層下降 */}
      {tiers.map(([r, h, color]) => {
        const rx = r * R, ry = rx / 2, ri = (r - 0.5) * R, riy = ri / 2, y = c.y - h * 34
        const x1 = c.x - rx, x2 = c.x + rx
        return (
          <g key={r}>
            <path d={`M${x1} ${y}A${rx} ${ry} 0 0 1 ${x2} ${y}V${c.y - 6}H${x1}Z`} fill={t.side(color)} />
            <path d={`M${x1} ${y}A${rx} ${ry} 0 0 1 ${x2} ${y}L${c.x + ri} ${y}A${ri} ${riy} 0 0 0 ${c.x - ri} ${y}Z`} fill={t.c('#f6ead0')} />
            <path d={`M${c.x - ri} ${y}A${ri} ${riy} 0 0 1 ${c.x + ri} ${y}V${y + 12}A${ri} ${riy} 0 0 0 ${c.x - ri} ${y + 12}Z`} fill={t.side(color)} />
            <path d={`M${x1} ${y}H${c.x - ri}V${c.y + 2}H${x1}Z`} fill={t.c(color)} /><path d={`M${x2} ${y}H${c.x + ri}V${c.y + 2}H${x2}Z`} fill={t.dark(color)} />
          </g>
        )
      })}
      <ellipse cx={c.x} cy={c.y - 6} rx={2.1 * R} ry={1.05 * R} fill={t.c('#e7c98d')} />
      <ellipse cx={c.x} cy={c.y - 6} rx={1.5 * R} ry={0.75 * R} fill="none" stroke={t.c('#fff6dd')} strokeWidth={3} />
      <path d={`M${c.x - 13} ${c.y - 2}l6 -16h-9l17 -24l-4 15h9Z`} fill={t.c('#d4694d')} stroke={t.c('#fff6dd')} strokeWidth={2.5} strokeLinejoin="round" />
      {[[-3.2, 0.6, '#d4694d'], [-1.7, -2.6, '#e0a83c'], [1.2, -3, '#4f7f9b'], [3, -0.9, '#8a5a7f']].map(([a, b, color]) => {
        const ang = Math.atan2(b as number, a as number), f: [number, number] = [cx + Math.cos(ang) * 3.45, cy + Math.sin(ang) * 3.45]
        return <Flag key={color as string} x={f[0]} y={f[1]} z={1.35} color={color as string} h={1.5} />
      })}
    </>
  )
}

export function StudioModel() {
  const t = useTone()
  const brick = '#cf8264', cream = '#f7ead2'
  return (
    <>
      <Box x={22} y={30} w={5} d={4} h={0.25} color="#d4c3a6" />
      <Box x={22.2} y={30.2} z={0.25} w={4.6} d={3.6} h={2.2} color={brick} />
      <Left x={22.2} y={33.8} z={0.25}>
        <Win u={0.35} v={0.6} w={1.35} h={1.15} frame={cream} /><Door u={2.1} w={0.8} h={1.65} color="#3f7a6a" /><Win u={3.3} v={0.6} w={0.95} h={1.15} frame={cream} />
        <path d="M0 2H4.6" stroke={t.c(cream)} strokeWidth={0.12} />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${1.8 + i * 0.28} 1.95h.28l.04 -.28a.16 .16 0 0 0 -.36 0Z`} fill={t.c(i % 2 ? cream : '#d4694d')} />)}
      </Left>
      <Right x={26.8} y={33.8} z={0.25}><Win u={0.5} v={0.6} w={2.6} h={1.15} frame={cream} /></Right>
      {/* 鋸齒採光屋頂 */}
      {[22.2, 23.73, 25.26].map((x) => {
        const z = 2.45, X = x + 1.53
        return (
          <g key={x}>
            <polygon points={P([x, 30.2, z], [x, 33.8, z], [x, 33.8, z + 1.25], [x, 30.2, z + 1.25])} fill={t.dark(brick)} />
            <polygon points={P([x, 30.2, z + 1.25], [x, 33.9, z + 1.25], [X, 33.9, z], [X, 30.2, z])} fill={t.night ? '#ffd98a' : t.c('#a9d2d3')} stroke={t.c(cream)} strokeWidth={2.5} strokeLinejoin="round" />
            {[1.2, 2.4].map((k) => <polyline key={k} points={P([x, 30.2 + k, z + 1.25], [X, 30.2 + k, z])} stroke={t.c(cream)} strokeWidth={1.6} />)}
            <polygon points={P([x, 33.8, z], [X, 33.8, z], [x, 33.8, z + 1.25])} fill={t.c(brick)} />
          </g>
        )
      })}
      {/* 屋前畫架 */}
      {(() => {
        const p = iso(26.2, 34.9, 0)
        return (
          <g transform={`translate(${p.x} ${p.y})`}>
            <path d="M-11 0L-2 -44M12 2L2 -44M0 -4V-40" stroke={t.c('#8a5d37')} strokeWidth={3} strokeLinecap="round" />
            <path d="M-15 -38l30 5v25l-30 -5Z" fill={t.c('#fffaf0')} stroke={t.c('#c79a6b')} strokeWidth={2} />
            <path d="M-11 -18l8 -9l7 8l5 -5l3 9v1l-23 -4Z" fill={t.c('#6fa889')} /><circle cx={6} cy={-28} r={3} fill={t.c('#f0b84f')} />
          </g>
        )
      })()}
    </>
  )
}

export function StudyModel() {
  const t = useTone()
  const wall = '#fbf1dd', wood = '#8a5d37', roof = '#b9654a'
  const s = iso(33.95, 31.75, 4.9)
  return (
    <>
      <Box x={31} y={30} w={4} d={4} h={0.25} color="#cdbb9c" />
      <Box x={31.2} y={30.2} z={0.25} w={3.6} d={3.6} h={1.9} color={wall} />
      <Left x={31.2} y={33.8} z={0.25}>
        <path d="M0 0V1.9M3.6 0V1.9M0 1.85H3.6M1.25 0V1.9M2.35 0V1.9" stroke={t.c(wood)} strokeWidth={0.12} />
        <Door u={1.42} w={0.78} h={1.45} color="#b9654a" arch /><Win u={0.28} v={0.6} w={0.7} h={0.75} frame={wood} /><Win u={2.6} v={0.6} w={0.7} h={0.75} frame={wood} />
      </Left>
      <Right x={34.8} y={33.8} z={0.25}>
        <path d="M0 0V1.9M3.6 0V1.9M0 1.85H3.6" stroke={t.side(wood)} strokeWidth={0.12} />
        <Win u={0.5} v={0.6} w={1} h={0.8} frame={wood} /><Win u={2.1} v={0.6} w={1} h={0.8} frame={wood} />
      </Right>
      <Gable x={31.2} y={30.2} z={2.15} w={3.6} d={3.6} h={2.1} wall={wall} roof={roof} over={0.45} axis="y" />
      {/* 煙囪立在朝前的屋頂斜面上，底邊沿著屋頂傾斜 */}
      <polygon points={P([33.7, 32, 3.43], [34.2, 32, 2.85], [34.2, 32, 4.7], [33.7, 32, 4.7])} fill={t.c('#c9ab90')} />
      <polygon points={P([34.2, 32, 2.85], [34.2, 31.5, 2.85], [34.2, 31.5, 4.7], [34.2, 32, 4.7])} fill={t.side('#c9ab90')} />
      <Box x={33.62} y={31.42} z={4.7} w={0.66} d={0.66} h={0.16} color="#a98468" />
      <g fill={t.c('#ffffff')} opacity={t.night ? 0.3 : 0.75}>
        {[0, 1, 2].map((i) => <circle key={i} cx={s.x + i * 7} cy={s.y - 6 - i * 15} r={6 + i * 3} style={{ animation: `glow ${4 + i}s ease-in-out infinite` }} />)}
      </g>
      <Left x={31.2} y={33.8} z={2.15}><circle cx={1.8} cy={0.8} r={0.36} fill={t.c(wood)} /><circle cx={1.8} cy={0.8} r={0.27} fill={t.glass} /></Left>
    </>
  )
}

/** 貓耳：立在正面牆頂的三角錐 */
function Ear({ x, y, z, color, inner }: { x: number; y: number; z: number; color: string; inner: string }) {
  const t = useTone()
  const w = 1.15, d = 0.8, tip: [number, number, number] = [x + w / 2, y - d / 2, z + 1.25]
  return (
    <>
      <polygon points={P([x + w, y, z], [x + w, y - d, z], tip)} fill={t.side(color)} stroke={t.side(color)} strokeWidth={3} strokeLinejoin="round" />
      <polygon points={P([x, y, z], [x + w, y, z], tip)} fill={t.c(color)} stroke={t.c(color)} strokeWidth={3} strokeLinejoin="round" />
      <polygon points={P([x + 0.27, y, z + 0.06], [x + w - 0.27, y, z + 0.06], [x + w / 2, y - d * 0.3, z + 0.8])} fill={t.c(inner)} />
    </>
  )
}

export function AcademyModel() {
  const t = useTone()
  const wall = '#f8ead0', wood = '#96633c', roof = '#c9743f', roofTop = '#d98a52'
  const X = 31.5, W = 4.8, Y = 21.2, D = 3.7, H = 2.35, front = Y + D, right = X + W
  const tree = iso(35.75, 26.3)
  return (
    <>
      {/* 庭院草地、步道與矮籬 */}
      <polygon points={P([31.2, 21], [36.6, 21], [36.6, 27.2], [31.2, 27.2])} fill={t.c('#b7d488')} />
      <polygon points={P([33.05, front], [34.05, front], [34.05, 27.2], [33.05, 27.2])} fill={t.c('#e8dcc2')} />
      <Box x={X} y={Y} w={W} d={D} h={0.22} color="#cdbb9c" />
      <Box x={X + 0.1} y={Y + 0.1} z={0.22} w={W - 0.2} d={D - 0.2} h={H} color={wall} />
      <Left x={X + 0.1} y={front - 0.1} z={0.22}>
        <path d="M0 0V2.35M4.6 0V2.35M0 0.12H4.6" stroke={t.c(wood)} strokeWidth={0.14} />
        <Win u={0.28} v={0.45} w={1.1} h={1.35} arch frame={wood} /><Win u={3.22} v={0.45} w={1.1} h={1.35} arch frame={wood} />
        <Door u={1.72} w={1.1} h={1.5} color={wood} arch />
        {/* 貓掌招牌 */}
        <circle cx={2.27} cy={2.12} r={0.34} fill={t.c('#fff6e2')} stroke={t.c(wood)} strokeWidth={0.06} />
        <g fill={t.c(roof)}><ellipse cx={2.27} cy={2.02} rx={0.14} ry={0.11} /><circle cx={2.09} cy={2.16} r={0.055} /><circle cx={2.2} cy={2.28} r={0.06} /><circle cx={2.34} cy={2.28} r={0.06} /><circle cx={2.45} cy={2.16} r={0.055} /></g>
      </Left>
      <Right x={right - 0.1} y={front - 0.1} z={0.22}>
        <path d="M0 0V2.35M3.5 0V2.35M0 0.12H3.5" stroke={t.side(wood)} strokeWidth={0.14} />
        <Win u={0.35} v={0.55} w={2.8} h={1.3} frame={wood} /><path d="M1.05 0.55V1.85M2.45 0.55V1.85" stroke={t.side(wood)} strokeWidth={0.06} />
        {/* 在窗台上睡覺的貓 */}
        <path d="M0.2 0.5H3.3" stroke={t.side(wood)} strokeWidth={0.14} />
        <g fill={t.side('#e59a52')}><ellipse cx={1.75} cy={0.76} rx={0.42} ry={0.2} /><circle cx={2.12} cy={0.74} r={0.17} /><path d="M1.98 0.84L2 1.02L2.12 0.9ZM2.14 0.9L2.26 1.02L2.28 0.83Z" /></g>
        <path d="M1.36 0.7Q1.3 0.58 1.6 0.6H1.95" fill="none" stroke={t.side('#c67a35')} strokeWidth={0.09} strokeLinecap="round" />
      </Right>
      {/* 斜屋頂 */}
      <polygon points={P([X - 0.25, front + 0.25, H + 0.1], [right + 0.25, front + 0.25, H + 0.1], [right - 0.9, front - 1.1, H + 1.25], [X + 0.9, front - 1.1, H + 1.25])} fill={t.c(roof)} />
      <polygon points={P([right + 0.25, front + 0.25, H + 0.1], [right + 0.25, Y - 0.15, H + 0.1], [right - 0.9, Y + 1, H + 1.25], [right - 0.9, front - 1.1, H + 1.25])} fill={t.side(roof)} />
      <polygon points={P([X + 0.9, front - 1.1, H + 1.25], [right - 0.9, front - 1.1, H + 1.25], [right - 0.9, Y + 1, H + 1.25], [X + 0.9, Y + 1, H + 1.25])} fill={t.c(roofTop)} />
      <polyline points={P([X - 0.25, front + 0.25, H + 0.1], [right + 0.25, front + 0.25, H + 0.1], [right + 0.25, Y - 0.15, H + 0.1])} fill="none" stroke={t.c('#f0c79a')} strokeWidth={3} strokeLinejoin="round" />
      <Ear x={X + 0.35} y={front - 0.25} z={H + 0.5} color={roof} inner="#f3b9a4" /><Ear x={right - 1.5} y={front - 0.25} z={H + 0.5} color={roof} inner="#f3b9a4" />
      {/* 戶外貓跳台 */}
      <ellipse cx={tree.x} cy={tree.y} rx={26} ry={11} fill="#2f5138" opacity={0.2} />
      <Cylinder x={35.75} y={26.3} r={0.4} h={0.1} color={wood} top="#e9d6b4" />
      <Cylinder x={35.75} y={26.3} z={0.1} r={0.12} h={0.75} color="#d9bd8f" />
      <Cylinder x={35.65} y={26.35} z={0.85} r={0.36} h={0.1} color={wood} top="#e9d6b4" />
      <Cylinder x={35.75} y={26.3} z={0.95} r={0.11} h={0.75} color="#d9bd8f" />
      <Cylinder x={35.8} y={26.25} z={1.7} r={0.3} h={0.1} color={wood} top="#f1b59a" />
      {[[31.9, 26.2], [32.5, 26.6], [31.7, 26.8], [34.6, 26.8]].map(([x, y], i) => { const p = iso(x, y); return <g key={i}><path d={`M${p.x} ${p.y}v-10`} stroke={t.c('#6f9e57')} strokeWidth={2} /><circle cx={p.x} cy={p.y - 12} r={4} fill={t.c(['#f0a9b4', '#f3c76a', '#f6f0e2', '#e98f72'][i])} /></g> })}
      <Box x={31.25} y={26.95} w={1.7} d={0.22} h={0.32} color="#7fae66" /><Box x={34.15} y={26.95} w={2.4} d={0.22} h={0.32} color="#7fae66" />
    </>
  )
}

/** 世界知識地圖：屋頂是地球儀，門前有一座紅綠燈 */
export function AtlasModel() {
  const t = useTone()
  const wall = '#eef3ee', trim = '#2f7f8f'
  const globe = iso(13.2, 34.5, 4), pole = iso(11.5, 36.95, 0)
  return (
    <>
      <Box x={11.2} y={32.8} w={4.2} d={3.6} h={0.25} color="#cfc7b2" />
      <Box x={11.4} y={33} z={0.25} w={3.8} d={3.2} h={2.1} color={wall} top={trim} />
      <Left x={11.4} y={36.2} z={0.25}><Win u={0.3} v={0.55} w={1} h={1.1} /><Door u={1.55} w={0.75} h={1.6} color={trim} /><Win u={2.5} v={0.55} w={1} h={1.1} /><path d="M0 1.95H3.8" stroke={t.c(trim)} strokeWidth={0.14} /></Left>
      <Right x={15.2} y={36.2} z={0.25}><Win u={0.35} v={0.55} w={1.05} h={1.1} /><Win u={1.75} v={0.55} w={1.05} h={1.1} /><path d="M0 1.95H3.2" stroke={t.c(trim)} strokeWidth={0.14} /></Right>
      <Cylinder x={13.3} y={34.6} z={2.35} r={0.75} h={0.35} color="#c79a6b" />
      <g transform={`translate(${globe.x} ${globe.y})`}>
        <circle r={46} fill={t.c('#5aa6c4')} />
        <path d="M-34 -24q14 -16 30 -14q4 10 -8 14q-2 10 -12 12q-8 10 -16 4q-2 -8 6 -16ZM-6 4q12 -6 20 4q2 14 -8 24q-6 6 -8 -8q-8 -8 -4 -20ZM16 -28q12 2 20 14q0 10 -10 8q-12 -6 -10 -22Z" fill={t.c('#7fb56b')} />
        <path d="M0 -46A46 46 0 0 1 0 46A60 60 0 0 0 0 -46Z" fill="#0a2a3a" opacity={0.16} />
        <path d="M-50 18A54 54 0 0 1 20 -51" fill="none" stroke={t.c('#d9a441')} strokeWidth={4} strokeLinecap="round" />
        <path d="M-30 -20Q-26 -34 -12 -39" fill="none" stroke="#fff" strokeOpacity={t.night ? 0.2 : 0.5} strokeWidth={4} strokeLinecap="round" />
      </g>
      <g transform={`translate(${pole.x} ${pole.y})`}>
        <path d="M0 0V-46" stroke={t.c('#4a5558')} strokeWidth={4} strokeLinecap="round" />
        <rect x={-9} y={-90} width={18} height={46} rx={6} fill={t.c('#2a3235')} />
        <circle cy={-80} r={5.4} fill="#e5483f" /><circle cy={-67} r={5.4} fill={t.c('#8a6d23')} /><circle cy={-54} r={5.4} fill={t.c('#24613f')} />
      </g>
    </>
  )
}
