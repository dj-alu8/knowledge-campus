import { memo, useMemo } from 'react'
import { Shapes } from '@/covers/Shapes'
import { catLayers } from './illustration'
import type { CatLook } from './look'

/** 分層的原創貓咪插圖。旁邊已有文字說明時 label 留空，視為裝飾。教育示意，不代表真實貓咪的精確外觀 */
export const CatFigure = memo(function CatFigure({ look, label, className = '' }: { look: CatLook; label: string; className?: string }) {
  const layers = useMemo(() => catLayers(look), [look])
  return (
    <svg viewBox="30 4 172 194" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={!label || undefined} className={className}>
      {layers.map((l) => <g key={l.name} data-layer={l.name}><Shapes shapes={l.shapes} /></g>)}
    </svg>
  )
})
