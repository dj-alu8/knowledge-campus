/** 景觀類型的圖示：有專屬圖示的類型畫成色塊加線條，其他是圓點。與地圖標記同一組顏色與路徑。 */
export function KindMark({ pin, className = '' }: { pin: { color: string; glyph?: string }; className?: string }) {
  return (
    <span aria-hidden className={`inline-grid size-5 shrink-0 place-items-center ${className}`}>
      {pin.glyph
        ? <span className="grid size-5 place-items-center rounded-[5px] text-white" style={{ background: pin.color }}><svg viewBox="0 0 24 24" className="size-3.5 fill-none stroke-current stroke-[2.5]" strokeLinecap="round" strokeLinejoin="round"><path d={pin.glyph} /></svg></span>
        : <span className="size-3 rounded-full" style={{ background: pin.color }} />}
    </span>
  )
}
