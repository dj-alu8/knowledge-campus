/**
 * 所有地圖頁共用的外框：載入與失敗、縮放按鈕、右側面板，以及面板遮住的寬度。
 * 頁面只提供地圖內容（canvas 的屬性）、疊在地圖上的控制項與面板內容。
 * 寬螢幕時面板疊在地圖右側；窄螢幕時由頁面決定 <PanelBelow> 放在哪裡。
 */
import { Globe2, Minus, Plus, X } from 'lucide-react'
import { useSyncExternalStore, type ReactNode, type Ref, type RefObject } from 'react'
import { Loading } from '@/app/ui'
import { tr } from '@/core/i18n'
import type { HistoryEntity } from './engine'
import { MapCanvas, type MapCanvasProps, type MapHandle } from './MapCanvas'
import type { MapItem } from './markers'
import type { BaseMapState } from './useHistory'

/** 與 Tailwind 的 lg 相同 */
const LARGE = '(min-width: 1024px)'
/** 面板寬度；下方的 lg:w-[24rem] 必須一致 */
const PANEL_REM = 24
const watch = (run: () => void) => { const m = matchMedia(LARGE); m.addEventListener('change', run); return () => m.removeEventListener('change', run) }
const useWide = () => useSyncExternalStore(watch, () => matchMedia(LARGE).matches)
const panelPx = () => PANEL_REM * parseFloat(getComputedStyle(document.documentElement).fontSize)

interface Props<T extends MapItem> extends Omit<MapCanvasProps<T>, 'ref' | 'base' | 'inset'> {
  map: RefObject<MapHandle | null>
  source: BaseMapState
  /** 地圖區塊的高度等樣式 */
  className: string
  /** <MapPanel>；沒有選取時為 null */
  panel?: ReactNode
  /** 縮放按鈕下方的其他按鈕 */
  buttons?: ReactNode
  loading?: string
  testId?: string
  children?: ReactNode
}
export function MapFrame<T extends MapItem = HistoryEntity>({ map, source, className, panel, buttons, loading = tr('載入世界地圖…', 'Loading the world map…'), testId, children, ...canvas }: Props<T>) {
  const covered = useWide() && !!panel
  const { base, error, retry } = source
  return (
    <div className={`relative overflow-hidden ${className}`} data-testid={testId}>
      {error ? <div className="p-10 text-center"><p>{tr('地圖資料載入失敗。', 'The map data could not be loaded.')}</p><button type="button" className="btn mt-3" onClick={retry}>{tr('重試', 'Try again')}</button></div>
        : base ? <MapCanvas<T> {...(canvas as unknown as MapCanvasProps<T>)} ref={map as Ref<MapHandle>} base={base} inset={{ right: covered ? panelPx() : 0, bottom: 0 }} />
          : <Loading label={loading} />}
      {children}
      <div className="absolute top-3 z-10 flex flex-col gap-1.5 transition-[right]" style={{ right: covered ? `calc(${PANEL_REM}rem + 0.75rem)` : '0.75rem' }}>
        <MapButton label={tr('放大', 'Zoom in')} onClick={() => map.current?.zoomBy(1.7)}><Plus size={18} aria-hidden /></MapButton>
        <MapButton label={tr('縮小', 'Zoom out')} onClick={() => map.current?.zoomBy(1 / 1.7)}><Minus size={18} aria-hidden /></MapButton>
        <MapButton label={tr('顯示全世界', 'Show the whole world')} onClick={() => map.current?.world()}><Globe2 size={18} aria-hidden /></MapButton>
        {buttons}
      </div>
      {covered && panel}
    </div>
  )
}
export const MapButton = ({ label, onClick, children }: { label: string; onClick(): void; children: ReactNode }) => (
  <button type="button" className="btn btn-icon shadow-soft" aria-label={label} title={label} onClick={onClick}>{children}</button>
)

/** 選取項目的面板；back 是標題列左側的返回連結 */
export function MapPanel({ id, label, testId, back, onClose, children }: { id?: string; label: string; testId?: string; back?: ReactNode; onClose(): void; children: ReactNode }) {
  return (
    <aside id={id} aria-label={label} data-testid={testId} className="border-t border-line bg-surface lg:absolute lg:inset-y-0 lg:right-0 lg:z-10 lg:w-[24rem] lg:overflow-y-auto lg:border-l lg:border-t-0 lg:shadow-lift">
      <div className={`sticky top-0 z-10 flex h-11 items-center justify-between bg-surface pl-5 pr-2 ${back ? 'border-b border-line' : ''}`}>
        {back ?? <span />}
        <button type="button" className="btn btn-ghost btn-icon size-9" onClick={onClose} aria-label={tr('關閉面板', 'Close panel')}><X size={17} aria-hidden /></button>
      </div>
      <div className="px-5 pb-6 pt-1">{children}</div>
    </aside>
  )
}
/** 窄螢幕時面板的位置 */
export const PanelBelow = ({ panel }: { panel: ReactNode }) => (useWide() ? null : panel)
