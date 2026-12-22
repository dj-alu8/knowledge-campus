import { memo, useMemo } from 'react'
import { Shapes } from '@/covers/Shapes'
import { catLayers } from './illustration'
import type { CatLook } from './look'

/** 插圖可以播放的小動作；偏好減少動態時，styles.css 會讓它們停在第一格 */
export type CatMotion = 'blink' | 'wag' | 'knead'

/** 分層的原創貓咪插圖。旁邊已有文字說明時 label 留空，視為裝飾。教育示意，不代表真實貓咪的精確外觀 */
export const CatFigure = memo(function CatFigure({ look, label, className = '', motion = [] }: { look: CatLook; label: string; className?: string; motion?: CatMotion[] }) {
  const layers = useMemo(() => catLayers(look), [look])
  return (
    <svg viewBox="30 4 172 194" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={!label || undefined} className={`${motion.map((m) => `cat-${m}`).join(' ')} ${className}`}>
      {layers.map((l) => <g key={l.name} data-layer={l.name}><Shapes shapes={l.shapes} /></g>)}
    </svg>
  )
})
