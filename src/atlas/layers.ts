/**
 * 世界知識地圖的圖層登記處。所有圖層共用同一張地圖、國家與地區選擇、搜尋、書籍、閱讀器與工作室；
 * 每個圖層自行定義資料格式（types）、上色與圖例（themes）、時間能力、詳情面板與比較頁。
 * 新增圖層：在這裡加一筆，提供 useData、themes 與 Panel，不需要修改地圖頁。
 */
import { BookOpen, Bus, Coins, Globe2, Landmark, Languages, Mountain, TrafficCone, Utensils, Palette, type LucideIcon } from 'lucide-react'
import { lazy, type ComponentType } from 'react'
import { tr } from '@/core/i18n'
import { HISTORY_TYPES, TRAFFIC_TYPES, type KnowledgeType } from '@/core/schema'
import { TrafficTabs } from './TrafficTabs'
import { TRAFFIC_THEMES } from './themes'
import { useTraffic } from './useTraffic'

export interface ThemeValue {
  bucket: string
  note?: string
  /** false：顯示的是現行資料，沒有該年份的查證紀錄 */
  certain?: boolean
  /** 現行資料，但還沒有官方來源；以淡色顯示，仍計入圖例 */
  pending?: boolean
}
export interface MapTheme<T> {
  id: string
  name: string
  /** 主題選單的分組；同一組要排在一起 */
  group?: string
  hint: string
  source: string
  buckets: { id: string; label: string; color: string }[]
  /** 只有存在可靠歷史版本的主題才提供 */
  timeline?: { from: number; events(data: T): { code: string; date: string; label: string }[] }
  /** 與某種標誌相關的主題，面板會優先顯示 */
  semantic?: string
  value(data: T, code: string, year?: number): ThemeValue | undefined
}
export interface LayerPanelProps<T> { data: T; code: string; name: string; theme: MapTheme<T>; year?: number; comparing: readonly string[]; onCompare(code: string): void }
export interface LayerCountry { code: string; name: string; group?: string }

interface LayerBase { id: string; name: string; hint: string; icon: LucideIcon; types: readonly KnowledgeType[] }
/** 以國家上色的主題圖層，由 AtlasPage 顯示 */
export interface ThematicLayer<T> extends LayerBase {
  status: 'open'
  kind: 'thematic'
  useData(): T
  themes: MapTheme<T>[]
  /** 有完整資料的國家，出現在清單與搜尋，太小的國家以圓點表示 */
  countries(data: T): LayerCountry[]
  Panel: ComponentType<LayerPanelProps<T>>
  /** 地圖上方的導覽列，通往這個圖層的其他頁面 */
  Tabs?: ComponentType
  compare: { max: number; to(codes: readonly string[]): string }
  links: { to: string; label: string; icon: LucideIcon }[]
}
/** 有自己的頁面的圖層 */
export interface PageLayer extends LayerBase { status: 'open'; kind: 'page'; route: string }
export interface PlannedLayer extends LayerBase { status: 'planned'; kind: 'planned' }
export type AtlasLayer = ThematicLayer<any> | PageLayer | PlannedLayer

const thematic = <T,>(l: ThematicLayer<T>): ThematicLayer<T> => l
const planned = (id: string, name: string, hint: string, icon: LucideIcon): PlannedLayer => ({ id, name, hint, icon, types: [], status: 'planned', kind: 'planned' })

export const ATLAS_LAYERS: readonly AtlasLayer[] = [
  { id: 'history', name: tr('歷史', 'History'), hint: tr('疆界、事件與文明', 'Borders, events and civilizations'), icon: Landmark, types: HISTORY_TYPES, status: 'open', kind: 'page', route: '/museum' },
  thematic({
    id: 'traffic', name: tr('交通', 'Traffic'), hint: tr('標誌、號誌、標線與規則', 'Signs, signals, markings and rules'), icon: TrafficCone, types: TRAFFIC_TYPES, status: 'open', kind: 'thematic',
    useData: useTraffic, themes: TRAFFIC_THEMES, countries: (ix) => ix.countries.map((c) => ({ code: c.code, name: c.name, group: c.continent })),
    Panel: lazy(() => import('./TrafficPanel')), Tabs: TrafficTabs,
    compare: { max: 6, to: (codes) => `/atlas/compare?c=${codes.join(',')}` },
    links: [{ to: '/atlas/signs', label: tr('標誌圖鑑', 'Sign encyclopedia'), icon: BookOpen }],
  }),
  { id: 'landmarks', name: tr('景觀', 'Landmarks'), hint: tr('自然景觀的成因與名勝的歷史', 'How natural wonders formed and the history of landmarks'), icon: Mountain, types: ['landmark'], status: 'open', kind: 'page', route: '/atlas/landmarks' },
  planned('geography', tr('地理', 'Geography'), tr('氣候、人口與資源', 'Climate, population and resources'), Globe2),
  planned('culture', tr('文化', 'Culture'), tr('節慶、習俗與藝術', 'Festivals, customs and art'), Palette),
  planned('language', tr('語言', 'Language'), tr('語系與文字', 'Language families and scripts'), Languages),
  planned('food', tr('飲食', 'Food'), tr('食材與料理', 'Ingredients and dishes'), Utensils),
  planned('economy', tr('經濟', 'Economy'), tr('產業與貨幣', 'Industries and currencies'), Coins),
  planned('transportation', tr('運輸', 'Transportation'), tr('鐵路、港口與航線', 'Railways, ports and air routes'), Bus),
]
export const CONTINENT_BOX: Record<string, [number, number, number, number]> = { asia: [60, -10, 150, 52], europe: [-11, 36, 40, 64], americas: [-130, -45, -35, 60], oceania: [110, -48, 180, 12], africa: [-20, -35, 52, 37] }
export const CONTINENTS: Record<string, string> = { asia: tr('亞洲', 'Asia'), europe: tr('歐洲', 'Europe'), americas: tr('美洲', 'Americas'), oceania: tr('大洋洲', 'Oceania'), africa: tr('非洲', 'Africa') }
