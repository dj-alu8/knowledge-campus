import type { ComponentType } from 'react'

/**
 * 視覺化引擎的共同型別。
 *
 * 演算法（plugins/*）真的執行一次，透過 StepRecorder 留下步驟；
 * 播放控制（playback.ts）只管「現在第幾步」；渲染器（renderers/*）只管「這一步長什麼樣子」。
 * 三者互不相依，實驗室日後可以直接沿用。
 */
export type Mark = 'active' | 'changed' | 'done' | 'excluded' | 'pivot'

export interface ArrayView {
  kind: 'array'
  style: 'cells' | 'bars'
  /** id 在交換後仍跟著元素走，渲染器才能畫出真實的移動 */
  items: { id: number; value: number }[]
  marks: Record<number, Mark>
  pointers: { index: number; label: string }[]
  /** 目前處理的區間（含頭尾） */
  range?: [number, number]
}

export interface GraphView {
  kind: 'graph'
  directed: boolean
  nodes: { id: string; x: number; y: number; note: string; mark?: Mark }[]
  /** 沒有 weight 的邊（無權圖）不畫權重標籤 */
  edges: { from: string; to: string; weight?: number; mark?: Mark }[]
}

/** 交叉表：例如 Punnett Square */
export interface GridView {
  kind: 'grid'
  rowTitle: string
  colTitle: string
  rows: string[]
  cols: string[]
  /** cells[列][欄]；空字串表示還沒填入 */
  cells: { text: string; note?: string; mark?: Mark }[][]
  /** 欄位很多（例如字串的每個字元）時改用窄格子 */
  dense?: boolean
}

export type View = ArrayView | GraphView | GridView

export interface Step {
  /** 對應 plugin.code 中的 label */
  code: string
  view: View
  active: string[]
  changed: string[]
  variables: Record<string, string | number>
  explanation: string
  /** 為什麼演算法在這裡做出這個決定 */
  reason?: string
  /** 累計操作次數 */
  operations: Record<string, number>
  /** 輔助結構，例如 Priority Queue、呼叫堆疊 */
  aside?: { title: string; items: string[] }
}

export interface InputField {
  key: string
  label: string
  hint?: string
  multiline?: boolean
  options?: { value: string; label: string }[]
}
export type RawInput = Record<string, string>
export interface PanelProps { input?: RawInput }

export interface VizPlugin<I = unknown> {
  id: string
  title: string
  code: { text: string; label?: string }[]
  fields: InputField[]
  defaultInput: RawInput
  randomInput(random?: () => number): RawInput
  /** 輸入不合法時丟出帶有中文說明的 Error */
  parse(raw: RawInput): I
  run(input: I): Step[]
  /** 有自己操作介面的外掛（例如模擬器）提供面板；逐步播放器由面板自行嵌入 */
  panel?: () => Promise<{ default: ComponentType<PanelProps> }>
}

export const definePlugin = <I,>(plugin: VizPlugin<I>) => plugin
