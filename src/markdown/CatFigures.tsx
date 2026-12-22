import { tr } from '@/core/i18n'
import { CatFigure, type CatMotion } from '@/cats/CatFigure'
import { FIGURE_LOOKS, type CatLook, type TailPose } from '@/cats/look'

const MOTIONS: CatMotion[] = ['blink', 'wag', 'knead']
const TAILS: TailPose[] = ['wrap', 'up', 'hook', 'puffed', 'low']
const MAX = 8

export interface FigureSpec { look: CatLook; motion: CatMotion[]; caption: string }

/**
 * ```cat-figure```：每行一隻貓，`外觀 [選項…] | 說明`。
 * 外觀取自 FIGURE_LOOKS；選項為 blink、wag、knead、tail=up|hook|puffed|low|wrap、long。
 * 只接受白名單中的名稱，說明一律當純文字顯示。
 */
export function parseCatFigures(code: string): FigureSpec[] {
  const lines = code.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!lines.length) throw new Error(tr('沒有任何插圖', 'No figures given'))
  if (lines.length > MAX) throw new Error(tr(`最多 ${MAX} 隻貓`, `At most ${MAX} cats`))
  return lines.map((line) => {
    const bar = line.indexOf('|')
    const [name, ...options] = (bar < 0 ? line : line.slice(0, bar)).trim().split(/\s+/)
    const caption = bar < 0 ? '' : line.slice(bar + 1).trim()
    const base = Object.hasOwn(FIGURE_LOOKS, name) ? FIGURE_LOOKS[name] : undefined
    if (!base) throw new Error(tr(`沒有名為「${name}」的外觀`, `There is no look named “${name}”`))
    let look: CatLook = { ...base, seed: `${name}:${caption}` }
    const motion: CatMotion[] = []
    for (const o of options) {
      const [key, value] = o.split('=')
      if (MOTIONS.includes(key as CatMotion) && value === undefined) motion.push(key as CatMotion)
      else if (key === 'tail' && TAILS.includes(value as TailPose)) look = { ...look, tail: value as TailPose }
      else if (key === 'long' && value === undefined) look = { ...look, hair: 'long' }
      else throw new Error(tr(`看不懂選項「${o}」`, `Unknown option “${o}”`))
    }
    return { look, motion, caption }
  })
}

export function CatFigures({ code }: { code: string }) {
  let figures: FigureSpec[]
  try {
    figures = parseCatFigures(code)
  } catch (e) {
    return <div className="rounded-xl bg-coral-soft p-4 text-sm text-coral-ink"><p className="font-semibold">{tr('插圖語法有誤', 'The figure has a syntax error')}</p><p className="mt-1">{e instanceof Error ? e.message : String(e)}</p></div>
  }
  return (
    <figure className="panel my-4 p-4">
      <div className={`grid gap-3 ${figures.length === 1 ? 'grid-cols-1 justify-items-center' : figures.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {figures.map((f, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 text-center">
            <CatFigure look={f.look} motion={f.motion} label={f.caption} className="h-28 w-28 sm:h-32 sm:w-32" />
            {f.caption && <span className="text-sm leading-snug text-ink-2">{f.caption}</span>}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-center text-xs text-ink-3">{tr('示意插圖，不代表真實貓咪的精確外觀', 'Illustrations only, not exact portraits of real cats')}</figcaption>
    </figure>
  )
}
