/** 小測驗用的靜態地圖：把一塊範圍放在畫面中央並上色。海岸線一律是今日的，只供定位。 */
import { useEffect, useRef } from 'react'
import { useIsDark } from '@/app/settings'
import type { BaseMap, Shape } from '@/history/geo'
import { PALETTES } from '@/history/style'

const W = 320, H = 220

export function MiniMap({ base, shapes, label, className = '' }: { base: BaseMap; shapes: readonly Shape[]; label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dark = useIsDark()
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || !shapes.length) return
    const p = PALETTES.modern
    const box = shapes.map((s) => s.box).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])
    // 留出周圍的地形；很小的國家也要看得出在哪裡
    const w = Math.max(box[2] - box[0], 34) * 1.7, h = Math.max(box[3] - box[1], 24) * 1.7
    const k = Math.min(W / w, H / h) * 2
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = p.sea
    ctx.fillRect(0, 0, W * 2, H * 2)
    ctx.setTransform(k, 0, 0, k, W - ((box[0] + box[2]) / 2) * k, H - ((box[1] + box[3]) / 2) * k)
    ctx.fillStyle = p.land
    ctx.fill(base.land)
    ctx.fillStyle = p.accent
    ctx.globalAlpha = 0.55
    for (const s of shapes) ctx.fill(s.path, 'evenodd')
    ctx.globalAlpha = 1
    ctx.fillStyle = p.lake
    ctx.fill(base.lakes)
    ctx.lineWidth = 1.6 / k
    ctx.strokeStyle = p.coast
    ctx.stroke(base.coast)
    ctx.lineWidth = 3 / k
    ctx.strokeStyle = p.accent
    for (const s of shapes) ctx.stroke(s.path)
    // 只有幾個像素的島國：加上圓圈
    if ((box[2] - box[0]) * k < 24 && (box[3] - box[1]) * k < 24) {
      ctx.beginPath()
      ctx.arc((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, 22 / k, 0, Math.PI * 2)
      ctx.stroke()
    }
  }, [base, shapes])
  return <canvas ref={ref} width={W * 2} height={H * 2} role="img" aria-label={label} className={`aspect-[16/11] w-full rounded-lg ${dark ? 'brightness-90' : ''} ${className}`} />
}
