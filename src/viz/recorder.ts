import type { Step, View } from './types'

export type Frame = Omit<Step, 'operations' | 'active' | 'changed'>

/** 收集步驟並累計操作次數；active／changed 由畫面標記推導，避免兩邊描述不一致 */
export class StepRecorder {
  readonly steps: Step[] = []
  private operations: Record<string, number>

  constructor(counters: string[]) {
    this.operations = Object.fromEntries(counters.map((c) => [c, 0]))
  }

  count(name: string, by = 1) {
    this.operations[name] = (this.operations[name] ?? 0) + by
  }

  record(frame: Frame) {
    this.steps.push({ ...frame, view: structuredClone(frame.view), operations: { ...this.operations }, active: marked(frame.view, 'active'), changed: marked(frame.view, 'changed') })
  }
}

function marked(view: View, mark: string): string[] {
  if (view.kind === 'array') return Object.keys(view.marks).filter((i) => view.marks[Number(i)] === mark).map((i) => `[${i}]`)
  if (view.kind === 'grid') return view.cells.flatMap((row, r) => row.flatMap((c, i) => (c.mark === mark ? [`${view.rows[r]}×${view.cols[i]}`] : [])))
  return [...view.nodes.filter((n) => n.mark === mark).map((n) => n.id), ...view.edges.filter((e) => e.mark === mark).map((e) => `${e.from}–${e.to}`)]
}
