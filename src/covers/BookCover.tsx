import { tr } from '@/core/i18n'
import { memo, useMemo } from 'react'
import { resolveAsset } from '@/data/assets'
import { generateCover, type CoverModel, type CoverSource } from './generate'
import { Shapes } from './Shapes'

function Titles({ m, y, color, anchor = 'start' }: { m: CoverModel; y: number; color: string; anchor?: 'start' | 'middle' }) {
  const x = anchor === 'middle' ? 150 : 24
  const lh = m.titleSize * 1.14
  const last = y + (m.title.length - 1) * lh
  const en = m.english.length > 30 ? `${m.english.slice(0, 29)}…` : m.english
  return (
    <g fill={color} textAnchor={anchor}>
      {m.title.map((l, i) => <text key={i} x={x} y={y + i * lh} fontSize={m.titleSize} fontWeight={700} fontFamily="'LXGW WenKai TC', serif">{l}</text>)}
      {en && <text x={x} y={last + 24} fontSize={15} opacity={0.85} fontFamily="Georgia, 'Times New Roman', serif">{en}</text>}
    </g>
  )
}

export const BookCover = memo(function BookCover({ book, className = '' }: { book: CoverSource; className?: string }) {
  const image = resolveAsset(book.cover.image, book.id)
  const m = useMemo(() => (image ? null : generateCover(book)), [book, image])
  const label = tr(`《${book.title}》封面`, `Cover of ${book.title}`)
  if (!m) return <img src={image} alt={label} loading="lazy" className={`block aspect-[3/4] w-full object-cover ${className}`} />
  const { palette: p, layout } = m
  const extra = (m.title.length - 1) * m.titleSize * 1.14
  const art = (x: number, y: number, k: number) => <g transform={`translate(${x} ${y}) scale(${k})`}><Shapes shapes={m.art} /></g>
  return (
    <svg viewBox="0 0 300 400" role="img" aria-label={label} className={`block w-full ${className}`}>
      <rect width="300" height="400" fill={p.bg} />
      {layout === 'poster' && <>{art(20, 26, 1 - extra / 400)}<Titles m={m} y={340 - extra} color={p.ink} /></>}
      {layout === 'plate' && (
        <>
          {art(20 + extra / 4, 150 + extra * 0.7, 1 - extra / 420)}
          <rect width="300" height={118 + extra} fill={p.ink} />
          <Titles m={m} y={64} color={p.bg} />
        </>
      )}
      {layout === 'inset' && (
        <>
          <rect x="12" y="12" width="276" height="376" rx="4" fill="none" stroke={p.ink} strokeWidth="1.5" opacity="0.55" />
          {art(52, 42, 0.75)}
          <Titles m={m} y={314 - extra / 2} color={p.ink} anchor="middle" />
        </>
      )}
      {layout === 'banner' && <><Titles m={m} y={66} color={p.ink} /><rect x="24" y={112 + extra} width="44" height="5" rx="2" fill={p.pop} />{art(20, 150 + extra * 0.7, 1 - extra / 420)}</>}
    </svg>
  )
})
