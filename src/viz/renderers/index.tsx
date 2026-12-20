import type { ComponentType } from 'react'
import type { View } from '../types'
import { ArrayRenderer } from './ArrayRenderer'
import { GraphRenderer } from './GraphRenderer'
import { GridRenderer } from './GridRenderer'

/** 新增渲染器（樹、矩陣、堆疊…）：在 types.ts 加入 View，再登記到這裡 */
const RENDERERS: { [K in View['kind']]: ComponentType<{ view: Extract<View, { kind: K }> }> } = { array: ArrayRenderer, graph: GraphRenderer, grid: GridRenderer }

export function StepView({ view }: { view: View }) {
  const Renderer = RENDERERS[view.kind] as ComponentType<{ view: View }>
  return <Renderer view={view} />
}
