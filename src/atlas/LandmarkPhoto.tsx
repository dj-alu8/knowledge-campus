/** 景點照片與出處。檔案存在專案內，作者、授權與原始檔案一律顯示在照片下方。 */
import { useState } from 'react'
import { tr } from '@/core/i18n'
import type { LandmarkPhotoData } from '@/core/landmark'

export function LandmarkPhoto({ photo: p, title, caption, className = '' }: { photo: LandmarkPhotoData; title: string; caption?: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  const link = 'underline underline-offset-2 hover:text-ink'
  return (
    <figure className={className} data-testid="landmark-photo">
      <img src={`${import.meta.env.BASE_URL}${p.src}`} width={p.width} height={p.height} loading="lazy" decoding="async" alt={caption ? tr(`${title}：${caption}`, `${title}: ${caption}`) : tr(`${title}的照片`, `Photo of ${title}`)} onError={() => setFailed(true)} className={`h-auto max-h-[32rem] w-full rounded-lg bg-sunken ${p.height > p.width ? 'object-contain' : 'object-cover'}`} />
      <figcaption className="mt-1.5 text-xs text-ink-3">
        {caption && <span className="mr-2 text-sm text-ink-2">{caption}</span>}
        <span className="break-words">{tr('攝影：', 'Photo: ')}{p.author} · {p.licenceUrl ? <a href={p.licenceUrl} target="_blank" rel="noreferrer" className={link}>{p.licence}</a> : p.licence} · <a href={p.source} target="_blank" rel="noreferrer" className={link}>{tr('原始檔案', 'Original file')}</a>{tr('（已縮小）', ' (resized)')}</span>
      </figcaption>
    </figure>
  )
}
