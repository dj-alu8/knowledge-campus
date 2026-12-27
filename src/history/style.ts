/** 地圖的兩種配色與圖層定義 */
import { tr } from '@/core/i18n'

export interface MapPalette {
  sea: string; land: string; coast: string; coastGlow: string; lake: string; river: string; border: string
  label: string; halo: string; seaLabel: string; landLabel: string; city: string; accent: string; route: string
  relief: number; fill: number
  polity: readonly string[]
}
export const PALETTES: Record<'parchment' | 'modern', MapPalette> = {
  parchment: {
    sea: '#cfd6c8', land: '#ece0c4', coast: '#7c6a4c', coastGlow: '#b9c3b3', lake: '#c3cdbf', river: '#9fb0a6', border: '#8d7a5c',
    label: '#3e2f1c', halo: 'rgba(245,236,214,0.88)', seaLabel: '#6c7d74', landLabel: '#8b7a58', city: '#4a3820', accent: '#a03d22', route: '#7a3f1d',
    relief: 0.5, fill: 0.62,
    polity: ['#c98f6b', '#9db08a', '#c7ab62', '#8fa9b5', '#b98a94', '#a89bb8', '#8fb0a0', '#cfa07c', '#a7a06a', '#b0876a', '#8d9fc0', '#c2b089', '#a3b578', '#bf8f7d'],
  },
  modern: {
    sea: '#d9e8ef', land: '#f4f5f1', coast: '#6f8591', coastGlow: '#c5dae4', lake: '#cfe2eb', river: '#a9c9d8', border: '#9aa7ad',
    label: '#1f2d33', halo: 'rgba(255,255,255,0.9)', seaLabel: '#6a8a9a', landLabel: '#8a948f', city: '#2b3a40', accent: '#c2442a', route: '#7b3fa0',
    relief: 0.22, fill: 0.55,
    polity: ['#e39b7b', '#8fc29a', '#e6c265', '#7fb2d6', '#d891a8', '#ad9ddb', '#74c2b4', '#f0b27e', '#c0c26a', '#c69a78', '#8ea6e0', '#d9c48d', '#a5cf78', '#dd8f86'],
  },
}
export type MapStyle = keyof typeof PALETTES

/** 同一個名稱永遠得到同一個顏色 */
export function polityColor(p: MapPalette, key: string): string {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return p.polity[(h >>> 0) % p.polity.length]
}

export const LAYERS = ['terrain', 'modern', 'polities', 'civilizations', 'cities', 'events', 'conflicts', 'trade', 'routes'] as const
export type Layer = (typeof LAYERS)[number]
export const LAYER_LABELS: Record<Layer, { name: string; hint: string }> = {
  terrain: { name: tr('地理地形', 'Terrain'), hint: tr('山脈、河流、湖泊與海域名稱', 'Mountains, rivers, lakes and seas') },
  modern: { name: tr('現代行政區', 'Modern borders'), hint: tr('今日國界與主要城市，只供定位', 'Today’s borders and cities, for orientation only') },
  polities: { name: tr('歷史政權疆界', 'Historical polities'), hint: tr('該年份的疆界快照', 'Boundary snapshot for the year') },
  civilizations: { name: tr('文明分布', 'Civilizations'), hint: tr('核心地區的示意位置，不是疆界', 'Approximate core areas, not borders') },
  cities: { name: tr('重要城市', 'Historical places'), hint: tr('該年份存在的城市與遺址', 'Cities and sites that existed then') },
  events: { name: tr('歷史事件', 'Events'), hint: tr('政治、文化、科學等事件', 'Politics, culture, science and more') },
  conflicts: { name: tr('戰爭與戰役', 'Wars and battles'), hint: tr('戰爭、戰役與圍城', 'Wars, battles and sieges') },
  trade: { name: tr('貿易路線', 'Trade routes'), hint: tr('該年份仍在使用的商路；示意路線，可點選', 'Trade routes in use that year; schematic, click to open') },
  routes: { name: tr('文化、探索與遷徙路線', 'Journeys and migrations'), hint: tr('求法、航海、遷徙與遠征；示意路線，可點選', 'Pilgrimages, voyages, migrations and campaigns; schematic, click to open') },
}
export const DEFAULT_LAYERS: readonly Layer[] = ['terrain', 'polities', 'cities', 'events', 'conflicts', 'trade', 'routes']
