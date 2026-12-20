import { afterEach, describe, expect, it, vi } from 'vitest'
import binarySearch from '@/viz/plugins/binary-search'
import dijkstra from '@/viz/plugins/dijkstra'
import quickSort from '@/viz/plugins/quick-sort'
import { createPlayback } from '@/viz/playback'
import { loadPlugin, pluginIds } from '@/viz/registry'
import type { ArrayView, GraphView, VizPlugin } from '@/viz/types'

/** 可重現的亂數，失敗時能重跑同一組輸入 */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

describe('視覺化 plugin', () => {
  it.each([binarySearch, quickSort, dijkstra] as VizPlugin<never>[])('$id 的每一步都對應到程式碼，且有說明', (p) => {
    for (let seed = 1; seed <= 60; seed++) {
      const steps = p.run(p.parse(p.randomInput(rng(seed))))
      expect(steps.length).toBeGreaterThan(1)
      for (const s of steps) {
        expect(p.code.some((l) => l.label === s.code), s.code).toBe(true)
        expect(s.explanation).not.toBe('')
      }
    }
  })
  it('二元搜尋的結果與直接尋找一致', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = binarySearch.parse(binarySearch.randomInput(rng(seed)))
      const last = binarySearch.run(input).at(-1)!
      expect(last.code).toBe(input.values.includes(input.target) ? 'found' : 'fail')
      if (last.code === 'found') expect(input.values[Number(last.variables.mid)]).toBe(input.target)
    }
  })
  it('快速排序結果正確，且元素只有移動、沒有被替換', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = quickSort.parse(quickSort.randomInput(rng(seed)))
      for (const s of quickSort.run(input)) for (const x of (s.view as ArrayView).items) expect(input[x.id]).toBe(x.value)
      expect((quickSort.run(input).at(-1)!.view as ArrayView).items.map((x) => x.value)).toEqual([...input].sort((a, b) => a - b))
    }
  })
  it.each(['no', 'yes'])('Dijkstra 與 Floyd-Warshall 的答案一致（有向：%s）', (directed) => {
    for (let seed = 1; seed <= 120; seed++) {
      const { nodes, edges, source, ...rest } = dijkstra.parse({ ...dijkstra.randomInput(rng(seed)), directed })
      const d = new Map(nodes.flatMap((a) => nodes.map((b) => [a + b, a === b ? 0 : Infinity] as const)))
      for (const e of edges) {
        d.set(e.from + e.to, e.weight)
        if (directed === 'no') d.set(e.to + e.from, e.weight)
      }
      for (const k of nodes) for (const i of nodes) for (const j of nodes) d.set(i + j, Math.min(d.get(i + j)!, d.get(i + k)! + d.get(k + j)!))
      const view = dijkstra.run({ nodes, edges, source, ...rest }).at(-1)!.view as GraphView
      for (const n of view.nodes) expect(n.note).toBe(d.get(source + n.id) === Infinity ? '∞' : String(d.get(source + n.id)))
    }
  })
  it('拒絕違反前提的輸入並說明原因', () => {
    expect(() => binarySearch.parse({ array: '3, 1, 2', target: '1' })).toThrow('已排序')
    expect(() => quickSort.parse({ array: '3, x' })).toThrow('不是整數')
    expect(() => dijkstra.parse({ edges: 'A-B:-2', source: 'A', directed: 'no' })).toThrow('負權')
  })
  it('檔名即 pluginId，未知的 plugin 回傳 null', async () => {
    for (const id of pluginIds) expect((await loadPlugin(id))!.id).toBe(id)
    expect(await loadPlugin('missing')).toBeNull()
  })
})

describe('播放控制器', () => {
  afterEach(() => void vi.useRealTimers())
  it('依速度前進，到最後一步自動停止，再播放會從頭開始', () => {
    vi.useFakeTimers()
    const p = createPlayback(3)
    p.setSpeed(2)
    p.play()
    vi.advanceTimersByTime(800)
    expect(p.getState().index).toBe(1)
    vi.advanceTimersByTime(800)
    expect(p.getState()).toMatchObject({ index: 2, playing: false })
    p.play()
    expect(p.getState()).toMatchObject({ index: 0, playing: true })
    p.destroy()
  })
  it('手動操作會暫停，且不會超出範圍', () => {
    const p = createPlayback(3)
    p.play()
    p.prev()
    expect(p.getState()).toMatchObject({ index: 0, playing: false })
    p.seek(99)
    expect(p.getState().index).toBe(2)
  })
})
