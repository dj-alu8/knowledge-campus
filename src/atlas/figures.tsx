/** 標誌、號誌與標線的圖形。真實標誌用有授權的 SVG；沒有圖檔時依外形與顏色繪製示意圖，並清楚標示。 */
import { useId, useState } from 'react'
import { tr } from '@/core/i18n'
import type { Lamp, MarkingMetadata, Phase, SignalMetadata, SignColor, SignShape } from '@/core/traffic'
import type { SignEntry, TrafficCountry } from './engine'

export const assetUrl = (image: string) => (/^[a-z0-9-]+\.svg$/.test(image) ? `${import.meta.env.BASE_URL}traffic/signs/${image}` : image)

export function Flag({ country, className = 'h-4' }: { country?: Pick<TrafficCountry, 'code' | 'iso2' | 'flag'>; className?: string }) {
  if (country?.flag) return <img src={assetUrl(country.flag)} alt="" className={`${className} aspect-[3/2] shrink-0 rounded-[2px] border border-line object-cover`} loading="lazy" />
  return <span aria-hidden className={`${className} inline-grid aspect-[3/2] shrink-0 place-items-center rounded-[2px] border border-line bg-sunken text-[0.6rem] font-bold leading-none text-ink-2`}>{country?.iso2 ?? country?.code}</span>
}

const PAINT: Record<SignColor, string> = { red: '#c8242b', white: '#ffffff', black: '#1c1c1c', yellow: '#f7c600', blue: '#1b5fae', green: '#0c7a4d', orange: '#ee7d11', fluorescent: '#c6e21a', brown: '#7a4a2a', grey: '#8d9490', pink: '#e989ae' }
const SHAPES: Record<SignShape, string> = {
  octagon: '30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30', 'triangle-up': '50,6 97,90 3,90', 'triangle-down': '3,10 97,10 50,94', diamond: '50,3 97,50 50,97 3,50', circle: '', square: '6,6 94,6 94,94 6,94', rectangle: '20,4 80,4 80,96 20,96',
  pentagon: '50,4 95,38 95,96 5,96 5,38', pennant: '4,16 96,50 4,84', crossbuck: '4,20 12,8 50,32 88,8 96,20 64,42 96,64 88,76 50,52 12,76 4,64 36,42', shield: '50,4 92,14 86,64 50,97 14,64 8,14',
}
/** 由顏色推測邊框與底色；只用來畫示意圖 */
function sketchPaint(colors: readonly SignColor[], solid: boolean): [string, string] {
  const has = (c: SignColor) => colors.includes(c)
  const body = (['orange', 'fluorescent', 'brown', 'green', 'pink'] as const).find(has)
  if (has('red')) return [PAINT.red, solid ? PAINT.red : PAINT[has('blue') ? 'blue' : has('yellow') ? 'yellow' : 'white']]
  if (body) return [body === 'orange' || body === 'fluorescent' ? PAINT.black : PAINT[body], PAINT[body]]
  if (has('yellow')) return [PAINT.black, PAINT.yellow]
  if (has('blue')) return [PAINT.blue, PAINT.blue]
  return [PAINT.black, has('white') ? PAINT.white : PAINT.grey]
}
function Sketch({ shape = 'rectangle', colors = ['white', 'black'], solid = false, className = '' }: { shape?: SignShape; colors?: SignColor[]; solid?: boolean; className?: string }) {
  const [rim, inner] = sketchPaint(colors, solid)
  const body = (scale: number, fill: string) => {
    const t = `translate(50 50) scale(${scale}) translate(-50 -50)`
    return shape === 'circle' ? <circle cx="50" cy="50" r="46" transform={t} fill={fill} /> : <polygon points={SHAPES[shape]} transform={t} fill={fill} />
  }
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {shape === 'circle' ? <circle cx="50" cy="50" r="47.5" fill="#00000030" /> : <polygon points={SHAPES[shape]} fill="none" stroke="#00000040" strokeWidth="3" strokeLinejoin="round" />}
      {body(1, rim)}
      {shape !== 'crossbuck' && (rim === inner ? <>{body(0.9, PAINT.white)}{body(0.85, rim)}</> : body(rim === PAINT.red ? 0.78 : 0.9, inner))}
    </svg>
  )
}

/** alt 由呼叫端決定：測驗中不可透露答案 */
export function SignImage({ sign, className = 'size-20', alt }: { sign: Pick<SignEntry, 'meta' | 'name'>; className?: string; alt?: string }) {
  const [failed, setFailed] = useState<string>()
  const { image, shape, colors, illustration, semanticId } = sign.meta
  const label = alt ?? sign.name
  if (image && failed !== image) return (
    <span className={`relative inline-block shrink-0 ${className}`}>
      <img src={assetUrl(image)} alt={label} className="size-full object-contain" loading="lazy" onError={() => setFailed(image)} />
      {illustration && <SketchTag />}
    </span>
  )
  return <span role="img" aria-label={tr(`${label}（示意圖）`, `${label} (illustration)`)} className={`relative inline-block shrink-0 ${className}`} data-sketch><Sketch shape={shape} colors={colors} solid={shape === 'octagon' || semanticId === 'stop' || semanticId === 'no-entry'} className="size-full" /><SketchTag /></span>
}
const SketchTag = () => <span aria-hidden className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-ink/80 px-1 text-[0.6rem] leading-4 text-paper">{tr('示意圖', 'Sketch')}</span>

/* ---------- 號誌 ---------- */
const LIT: Record<Lamp['color'], string> = { red: '#ff3b30', yellow: '#ffc21a', green: '#22d17a', white: '#ffffff' }
const DIM: Record<Lamp['color'], string> = { red: '#4a1c1a', yellow: '#4a3b12', green: '#14402b', white: '#3c4042' }
const GLYPHS: Record<Exclude<Lamp['shape'], 'circle'>, React.ReactNode> = {
  left: <path d="M34 20H8M18 9 7 20l11 11" />, right: <path d="M6 20h26M22 9l11 11-11 11" />, straight: <path d="M20 34V8M9 18 20 7l11 11" />, down: <path d="M20 6v26M9 22l11 11 11-11" />, cross: <path d="M9 9l22 22M31 9 9 31" />, diagonal: <path d="M31 9 11 29M11 15v14h14" />,
  stand: <><circle cx="20" cy="8" r="3" /><path d="M20 13v12M15 14v11M25 14v11M17.5 25v10M22.5 25v10" /></>, walk: <><circle cx="21" cy="7" r="3" /><path d="M20 12l-2 11 6 5 2 8M18 23l-5 11M19 14l-7 5v5M20 14l6 6 5 1" /></>,
  bicycle: <><circle cx="11" cy="26" r="6" /><circle cx="30" cy="26" r="6" /><path d="M11 26l6-11h9l4 11M17 15l5 11h-11M22 26l4-11M15 13h4" /></>, bus: <><rect x="9" y="9" width="22" height="20" rx="3" /><path d="M9 20h22M14 32v2M26 32v2" /></>, bar: <path d="M7 20h26" />,
}
export function SignalFigure({ signal, phase, animate = false, className = 'h-40', label }: { signal: Pick<SignalMetadata, 'lamps' | 'layout'>; phase?: Pick<Phase, 'lit' | 'flash' | 'alternate'>; animate?: boolean; className?: string; label?: string }) {
  const lamps = signal.lamps ?? []
  const across = signal.layout === 'horizontal'
  const n = lamps.length || 1, S = 48
  const [w, h] = across ? [n * S + 12, S + 12] : [S + 12, n * S + 12]
  let flashing = 0
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} role="img" aria-label={label ?? tr('號誌', 'Signal')}>
      <rect x="1" y="1" width={w - 2} height={h - 2} rx="13" fill="#23282a" stroke="#0d1011" strokeWidth="2" />
      {lamps.map((l, i) => {
        const on = !!phase?.lit.includes(l.id), flash = on && !!phase?.flash?.includes(l.id)
        const delay = flash && phase?.alternate ? (flashing++ % 2 ? '-0.5s' : '0s') : undefined
        const color = on ? LIT[l.color] : DIM[l.color]
        const [x, y] = across ? [6 + i * S, 6] : [6, 6 + i * S]
        return (
          <g key={l.id} transform={`translate(${x} ${y})`} data-lamp={l.id} data-on={on || undefined}>
            <circle cx="24" cy="24" r="21" fill="#121617" />
            <g className={flash && animate ? 'lamp-flash' : undefined} style={{ animationDelay: delay }}>
              {l.shape === 'circle' ? <circle cx="24" cy="24" r="18.5" fill={color} /> : <g transform="translate(4 4)" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">{GLYPHS[l.shape]}</g>}
              {on && <circle cx="24" cy="24" r="21" fill={LIT[l.color]} opacity="0.16" />}
            </g>
            {flash && <circle cx="24" cy="24" r="22" fill="none" stroke={LIT[l.color]} strokeWidth="1.6" strokeDasharray="4 4" />}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- 標線：俯瞰 240 × 170，車流方向為上下 ---------- */
const ROAD: Record<string, string> = { white: '#f5f5f0', yellow: '#f3c21d', red: '#d6382f', blue: '#3b7fd4', green: '#2f9d62', orange: '#ee8a1f', pink: '#ec8fb2' }
const Car = ({ x, y, down = false, color = '#7fa7c9' }: { x: number; y: number; down?: boolean; color?: string }) => (
  <g transform={`translate(${x} ${y}) ${down ? 'rotate(180)' : ''}`}><rect x="-11" y="-20" width="22" height="40" rx="6" fill={color} /><rect x="-8" y="-11" width="16" height="9" rx="2" fill="#1f2a30" /><rect x="-8" y="8" width="16" height="6" rx="2" fill="#1f2a30" /><path d="M-6-23l6-6 6 6" fill="none" stroke="#ffffffb0" strokeWidth="2.4" /></g>
)
export function MarkingFigure({ marking, side = 'right', className = 'w-full', label }: { marking: Pick<MarkingMetadata, 'pattern' | 'group' | 'lines'>; side?: 'left' | 'right'; className?: string; label?: string }) {
  const id = useId()
  const { pattern = 'longitudinal', group } = marking
  const list = marking.lines ?? [{ color: 'white', style: 'solid' }]
  const ink = ROAD[list[0].color]
  /** 我方車道的中心；靠左行駛的國家左右相反 */
  const mine = side === 'right' ? 160 : 80, other = 240 - mine
  const dash = (style: string, d = '20 16') => (style === 'dashed' ? d : undefined)
  const vertical = (cx: number, width = 5) => list.map((l, i) => { const x = cx + (i - (list.length - 1) / 2) * 11; return <line key={i} x1={x} x2={x} y1="0" y2="170" stroke={ROAD[l.color]} strokeWidth={width} strokeDasharray={dash(l.style)} /> })
  const centre = <line x1="120" x2="120" y1="0" y2="170" stroke="#ffffff50" strokeWidth="3" strokeDasharray="12 14" />
  const junction = <rect x="0" y="0" width="240" height="56" fill="#4a5053" />
  let art: React.ReactNode
  switch (pattern) {
    case 'longitudinal':
      art = <>{vertical(120)}{group === 'centre' ? <><Car x={mine} y={112} /><Car x={other} y={56} down color="#c9957f" /></> : <><Car x={80} y={112} /><Car x={160} y={62} color="#c9957f" /></>}</>
      break
    case 'edge':
      art = <>{centre}<rect x={side === 'right' ? 214 : 0} y="0" width="26" height="170" fill="#7d8b6f" />{vertical(side === 'right' ? 200 : 40)}<Car x={mine} y={100} /></>
      break
    case 'stop':
      art = <>{junction}{centre}<rect x={side === 'right' ? 124 : 24} y="70" width="92" height="11" fill={ink} /><Car x={mine} y={122} /></>
      break
    case 'give-way':
      art = <>{junction}{centre}{list[0].style === 'dashed' ? list.map((l, i) => <line key={i} x1={side === 'right' ? 126 : 24} x2={side === 'right' ? 216 : 114} y1={66 + i * 11} y2={66 + i * 11} stroke={ROAD[l.color]} strokeWidth="6" strokeDasharray="14 9" />) : <path d={`M${mine - 22} 66h44l-22 44z`} fill="none" stroke={ink} strokeWidth="6" />}<Car x={mine} y={140} /></>
      break
    case 'triangles':
      art = <>{junction}{centre}{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${(side === 'right' ? 130 : 30) + i * 17} 66h13l-6.5 15z`} transform={`rotate(180 ${(side === 'right' ? 136.5 : 36.5) + i * 17} 73.5)`} fill={ink} />)}<Car x={mine} y={122} /></>
      break
    case 'crosswalk':
      art = <>{centre}{Array.from({ length: 9 }, (_, i) => <rect key={i} x={26 + i * 21.5} y="42" width="12" height="42" fill={ink} />)}<rect x={side === 'right' ? 124 : 24} y="98" width="92" height="7" fill={ROAD.white} opacity="0.55" /><Car x={mine} y={138} /></>
      break
    case 'zigzag':
      art = <>{centre}{[28, 122, 212].map((x) => <polyline key={x} points={Array.from({ length: 7 }, (_, i) => `${x + (i % 2 ? 6 : -6)},${66 + i * 17}`).join(' ')} fill="none" stroke={ink} strokeWidth="4" />)}{Array.from({ length: 9 }, (_, i) => <rect key={i} x={26 + i * 21.5} y="14" width="12" height="38" fill={ROAD.white} />)}<Car x={mine} y={128} /></>
      break
    case 'box':
      art = <><defs><pattern id={`${id}x`} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0l24 24M24 0 0 24" stroke={ink} strokeWidth="3" /></pattern></defs><rect x="0" y="24" width="240" height="86" fill="#4a5053" /><rect x="34" y="24" width="172" height="86" fill={`url(#${id}x)`} stroke={ink} strokeWidth="5" /><Car x={mine} y={142} /></>
      break
    case 'hatch':
      art = <><defs><clipPath id={`${id}h`}><path d="M120 12l34 146H86z" /></clipPath></defs><g clipPath={`url(#${id}h)`}>{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M80 ${i * 24 - 60}l80 60`} stroke={ink} strokeWidth="8" />)}</g><path d="M120 12l34 146H86z" fill="none" stroke={ink} strokeWidth="5" /><Car x={48} y={96} /><Car x={192} y={110} /></>
      break
    case 'kerb':
      art = <>{centre}<rect x={side === 'right' ? 206 : 0} y="0" width="34" height="170" fill="#a9aca6" />{list.map((l, i) => { const x = side === 'right' ? 204 - i * 11 : 36 + i * 11; return <line key={i} x1={x} x2={x} y1="0" y2="170" stroke={ROAD[l.color]} strokeWidth="6" strokeDasharray={dash(l.style)} /> })}<Car x={side === 'right' ? 156 : 84} y={92} /></>
      break
    case 'arrow':
      art = <><line x1="80" x2="80" y1="0" y2="170" stroke={ROAD.white} strokeWidth="3" /><line x1="160" x2="160" y1="0" y2="170" stroke={ROAD.white} strokeWidth="3" /><g fill="none" stroke={ink} strokeWidth="8"><path d="M46 140V84q0-14-14-14H22" /><path d="M120 140V48" /><path d="M194 140V84q0-14 14-14h10" /></g><g fill={ink}><path d="M24 54v32L8 70zM104 56h32l-16-26zM216 54v32l16-16z" /></g></>
      break
    case 'reserved':
      art = <><rect x={side === 'right' ? 124 : 24} y="0" width="92" height="170" fill={`${ink}26`} /><line x1="120" x2="120" y1="0" y2="170" stroke={ink} strokeWidth="6" /><text x={mine} y="64" textAnchor="middle" fontSize="24" fontWeight="700" fill={ROAD.white}>BUS</text><Car x={mine} y={124} color="#d0b36a" /><Car x={other} y={70} /></>
      break
    case 'waiting-box':
      art = <>{junction}<rect x="26" y="66" width="188" height="42" fill="none" stroke={ink} strokeWidth="5" />{[70, 120, 170].map((x) => <g key={x} transform={`translate(${x} 88)`}><rect x="-4" y="-14" width="8" height="27" rx="4" fill="#d0b36a" /><path d="M-8-7H8" stroke="#1f2a30" strokeWidth="3" /></g>)}<Car x={80} y={140} /><Car x={160} y={140} color="#c9957f" /></>
      break
    default:
      art = <>{centre}{[34, 92].map((y) => <path key={y} d={`M${mine} ${y}l15 24-15 24-15-24z`} fill="none" stroke={ink} strokeWidth="6" />)}</>
  }
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label={label ?? tr('標線俯瞰示意圖', 'Top-down diagram of the marking')}>
      <defs><clipPath id={`${id}c`}><rect width="240" height="170" rx="8" /></clipPath></defs>
      <g clipPath={`url(#${id}c)`}><rect width="240" height="170" fill="#565d60" /><rect width="18" height="170" fill="#7d8b6f" /><rect x="222" width="18" height="170" fill="#7d8b6f" />{art}</g>
    </svg>
  )
}

/** 進港時航道兩側的側面標誌。圖形依 IALA R1001：左舷標為罐形，右舷標為錐形，顏色依分區相反 */
export function BuoyFigure({ region, className = 'w-full' }: { region: 'A' | 'B'; className?: string }) {
  const red = { fill: '#c23b32', name: tr('紅色', 'red') }, green = { fill: '#2f8f5b', name: tr('綠色', 'green') }
  const [port, starboard] = region === 'A' ? [red, green] : [green, red]
  const label = 'fill-white text-[11px] font-semibold'
  return (
    <svg viewBox="0 0 240 190" className={className} role="img" aria-label={tr(`示意圖：${region} 區進港時，左舷是${port.name}罐形浮標，右舷是${starboard.name}錐形浮標`, `Diagram: entering harbour in Region ${region}, ${port.name} can-shaped marks to port and ${starboard.name} cone-shaped marks to starboard`)}>
      <rect width="240" height="190" rx="8" fill="#2f5f7d" />
      <path d="M78 0h84l22 190H56z" fill="#4682a3" />
      {[[62, 34, 0.75], [50, 104, 1]].map(([x, y, s]) => (
        <g key={y}>
          <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-11-14h22v28h-22z" fill={port.fill} stroke="#fff" strokeWidth="1.5" /><path d="M-18 16q9 6 18 0t18 0" fill="none" stroke="#cfe3ee" strokeWidth="2" /></g>
          <g transform={`translate(${240 - x} ${y}) scale(${s})`}><path d="M0-18 14 14h-28z" fill={starboard.fill} stroke="#fff" strokeWidth="1.5" /><path d="M-18 16q9 6 18 0t18 0" fill="none" stroke="#cfe3ee" strokeWidth="2" /></g>
        </g>
      ))}
      <path d="M120 82q15 18 15 38v26h-30v-26q0-20 15-38z" fill="#f4f1e8" stroke="#24323a" strokeWidth="2" /><rect x="112" y="118" width="16" height="16" rx="2" fill="#8fa3ad" />
      <path d="M120 62V28m-8 9 8-9 8 9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <text x="120" y="18" textAnchor="middle" className={label}>{tr('港口方向', 'To harbour')}</text>
      <text x="46" y="142" textAnchor="middle" className={label}>{tr('左舷', 'Port')}</text>
      <text x="194" y="142" textAnchor="middle" className={label}>{tr('右舷', 'Starboard')}</text>
    </svg>
  )
}
