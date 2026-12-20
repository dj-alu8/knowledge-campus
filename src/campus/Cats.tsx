import { tr } from '@/core/i18n'
import { useEffect, useRef, useState } from 'react'
import { iso } from './iso'

type Pose = 'sit' | 'walk' | 'sleep'
interface Look { name: string; fur: string; dark: string; belly: string; fat: number; speed: number; lazy: number; lines: string[] }
const CATS: Look[] = [
  { name: tr('麻糬', 'Mochi'), fur: '#98a0ad', dark: '#6f7886', belly: '#f6f3ea', fat: 1.28, speed: 22, lazy: 0.72, lines: [tr('喵……今天也適合慢慢讀一頁。', 'Meow… a fine day to read one slow page.'), tr('（翻身，繼續睡）', '(rolls over, goes back to sleep)'), tr('不急，書又不會跑掉。', 'No rush. The books are not going anywhere.'), tr('呼嚕呼嚕……', 'Purr, purr…')] },
  { name: tr('可可', 'Cocoa'), fur: '#e59a52', dark: '#b96a2c', belly: '#fbe6c8', fat: 0.92, speed: 62, lazy: 0.16, lines: [tr('喵！我剛剛追到一片葉子！', 'Meow! I just caught a leaf!'), tr('你有看到麻糬嗎？牠又睡著了。', 'Have you seen Mochi? Asleep again.'), tr('噴水池的水……是涼的！', 'The fountain water… is cold!'), tr('喵嗚！要不要去圖書館？', 'Mrrow! Shall we go to the library?')] },
]
/** 貓咪活動的前廣場，這一帶刻意不放高的景物，因此不需要參與深度排序 */
const SPOTS: [number, number][] = [[16.4, 20.6], [17.4, 21.4], [18.6, 20.6], [19.9, 20.1], [19.3, 21.6], [18.2, 22.6], [17.2, 22.9], [16.9, 20.2]]

function CatArt({ look, pose }: { look: Look; pose: Pose }) {
  const { fur, dark, belly, fat } = look
  const stripe = look.lazy < 0.5
  if (pose === 'sleep') {
    return (
      <>
        <ellipse cx={0} cy={-9 * fat} rx={18 * fat} ry={10 * fat} fill={fur} />
        <path d={`M${-16 * fat} -8Q${-20 * fat} 2 ${2} 1Q${14} 1 ${10 * fat} -4`} stroke={dark} strokeWidth={5} fill="none" strokeLinecap="round" />
        <circle cx={10 * fat} cy={-9} r={8.5} fill={fur} /><path d={`M${5 * fat} -15l1 -7l5 4M${11 * fat} -17l5 -4l1 7`} fill={fur} stroke={fur} strokeWidth={2} strokeLinejoin="round" />
        <path d={`M${7 * fat} -9q2 2 4 0M${13 * fat} -9q2 2 3 0`} stroke="#4a3a30" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <text x={18 * fat} y={-24} fontSize={11} fontWeight={700} fill="#5d7a86" style={{ animation: 'glow 3s infinite' }}>z</text>
      </>
    )
  }
  const head = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-8 -5L-8 -15L-1 -9ZM8 -5L8 -15L1 -9Z" fill={fur} stroke={fur} strokeWidth={2} strokeLinejoin="round" /><path d="M-6.500 -8L-6.500 -12L-3.500 -9ZM6.500 -8L6.500 -12L3.500 -9Z" fill="#eba79b" />
      <ellipse cx={0} cy={0} rx={10.5} ry={9} fill={fur} />{stripe && <path d="M-3 -9v4M0 -9.500v5M3 -9v4" stroke={dark} strokeWidth={1.6} strokeLinecap="round" />}
      <ellipse cx={0} cy={4} rx={5.5} ry={3.8} fill={belly} /><circle cx={-4} cy={-0.5} r={1.5} fill="#3a2f2a" /><circle cx={4} cy={-0.5} r={1.5} fill="#3a2f2a" />
      <path d="M-1.300 2.200h2.600l-1.300 1.500ZM0 3.700q-1.500 2 -3 .6M0 3.700q1.500 2 3 .6" fill="#d77f74" stroke="#7a5046" strokeWidth={0.8} />
    </g>
  )
  if (pose === 'sit') {
    return (
      <>
        <path d={`M${-9 * fat} -3Q${-22 * fat} 0 ${-19 * fat} -12`} stroke={dark} strokeWidth={4.5} fill="none" strokeLinecap="round" style={{ animation: 'sway 1.6s ease-in-out infinite alternate', transformBox: 'fill-box', transformOrigin: '100% 100%' }} />
        <path d={`M${-11 * fat} 0Q${-13 * fat} -20 0 -24Q${13 * fat} -20 ${11 * fat} 0Z`} fill={fur} /><ellipse cx={0} cy={-8} rx={6 * fat} ry={8} fill={belly} />
        <path d="M-4 0v-5M4 0v-5" stroke={dark} strokeWidth={1.4} />{head(0, -29)}
      </>
    )
  }
  return (
    <>
      <path d={`M${-15 * fat} -17Q${-26 * fat} -20 ${-24 * fat} -32`} stroke={dark} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      <g stroke={dark} strokeWidth={5} strokeLinecap="round">{[-11, -5, 6, 12].map((x, i) => <path key={x} className={i % 2 ? 'cat-leg' : 'cat-leg cat-leg-b'} style={{ animationDuration: `${14 / look.speed}s` }} d={`M${x * fat} -9V-1`} />)}</g>
      <ellipse cx={0} cy={-15} rx={18 * fat} ry={9.5 * fat} fill={fur} /><ellipse cx={1} cy={-10} rx={12 * fat} ry={4 * fat} fill={belly} />
      {stripe && <path d="M-8 -24v6M-2 -25v7M4 -24v6" stroke={dark} strokeWidth={2.2} strokeLinecap="round" />}
      {head(17 * fat, -24)}
    </>
  )
}

function Cat({ look, start, startPose }: { look: Look; start: number; startPose: Pose }) {
  const [s, set] = useState({ pos: SPOTS[start], pose: startPose, flip: false, ms: 0 })
  const [say, setSay] = useState('')
  const pos = useRef(SPOTS[start])
  const timer = useRef(0)
  const sayTimer = useRef(0)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rest = () => {
      const pose: Pose = Math.random() < look.lazy ? 'sleep' : 'sit'
      set((v) => ({ ...v, pose, ms: 0 }))
      timer.current = window.setTimeout(walk, (pose === 'sleep' ? 9000 : 2600) * (0.7 + Math.random() * 0.8))
    }
    const walk = () => {
      const options = SPOTS.filter((p) => p !== pos.current && Math.hypot(p[0] - pos.current[0], p[1] - pos.current[1]) < 3)
      const next = options[Math.floor(Math.random() * options.length)]
      const a = iso(...pos.current), b = iso(...next), ms = (Math.hypot(b.x - a.x, b.y - a.y) / look.speed) * 1000
      pos.current = next
      set({ pos: next, pose: 'walk', flip: b.x < a.x, ms })
      timer.current = window.setTimeout(rest, ms)
    }
    timer.current = window.setTimeout(walk, 2500 + look.lazy * 7000)
    return () => { clearTimeout(timer.current); clearTimeout(sayTimer.current) }
  }, [look])

  const p = iso(...s.pos)
  return (
    <div className="absolute left-0 top-0" style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: `transform ${s.ms}ms linear`, zIndex: Math.round(p.y) }}>
      <button type="button" aria-label={tr(`和貓咪${look.name}打招呼`, `Say hello to ${look.name} the cat`)} className="absolute -left-8 -top-14 h-16 w-16 rounded-full" onClick={() => {
        setSay(look.lines[Math.floor(Math.random() * look.lines.length)])
        clearTimeout(sayTimer.current)
        sayTimer.current = window.setTimeout(() => setSay(''), 3200)
      }}>
        <svg aria-hidden width={80} height={64} viewBox="-40 -56 80 64" className="absolute -left-2 top-0 overflow-visible">
          <ellipse cx={4} cy={0} rx={19 * look.fat} ry={6} fill="#2f5138" opacity={0.22} />
          <g transform={s.flip ? 'scale(-1 1)' : undefined}><CatArt look={look} pose={s.pose} /></g>
        </svg>
      </button>
      {say && <p role="status" className="absolute bottom-16 left-0 m-0 w-max max-w-60 rounded-xl bg-surface px-3 py-1.5 text-sm text-ink shadow-soft" style={{ transform: 'translateX(-50%) scale(var(--inv))', transformOrigin: '50% 100%' }}><b className="font-semibold">{look.name}</b>　{say}</p>}
    </div>
  )
}

export function Cats({ wasDragged }: { wasDragged: () => boolean }) {
  return (
    <div onClickCapture={(e) => { if (wasDragged()) e.stopPropagation() }}>
      <Cat look={CATS[0]} start={1} startPose="sleep" /><Cat look={CATS[1]} start={3} startPose="sit" />
    </div>
  )
}
