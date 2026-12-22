import { tr } from './i18n.ts'
import type { RelationType, Relationship } from './schema.ts'

interface Node { id: string; relationships: Relationship[] }

export const RELATION_LABELS: Record<RelationType, { out: string; in: string }> = {
  prerequisite: { out: tr('先備知識', 'Prerequisites'), in: tr('後續學習', 'Read next') },
  related: { out: tr('相關知識', 'Related'), in: tr('相關知識', 'Related') },
  alternative: { out: tr('替代方案', 'Alternatives'), in: tr('替代方案', 'Alternatives') },
  variant: { out: tr('變體', 'Variants'), in: tr('變體來源', 'Variant of') },
  improvement: { out: tr('改良版本', 'Improved versions'), in: tr('改良自', 'Improves on') },
  application: { out: tr('應用', 'Applications'), in: tr('應用到的知識', 'Uses these ideas') },
  'derived-from': { out: tr('源自', 'Derived from'), in: tr('衍生出', 'Led to') },
  'used-by': { out: tr('被用於', 'Used by'), in: tr('使用了', 'Uses') },
  precedes: { out: tr('之後發生', 'Followed by'), in: tr('之前發生', 'Preceded by') },
  succeeds: { out: tr('承接自', 'Succeeds'), in: tr('後繼', 'Succeeded by') },
  'contributes-to': { out: tr('促成', 'Contributed to'), in: tr('促成因素', 'Contributing factors') },
  causes: { out: tr('導致', 'Led to'), in: tr('成因', 'Caused by') },
  influences: { out: tr('影響了', 'Influenced'), in: tr('受其影響', 'Influenced by') },
  'part-of': { out: tr('屬於', 'Part of'), in: tr('包含', 'Includes') },
  'participates-in': { out: tr('參與', 'Took part in'), in: tr('參與者', 'Participants') },
  'founded-by': { out: tr('創立者', 'Founded by'), in: tr('創立了', 'Founded') },
  'ruled-by': { out: tr('統治者', 'Ruled by'), in: tr('統治過', 'Ruled') },
  'located-in': { out: tr('位於', 'Located in'), in: tr('境內的地點與事件', 'Places and events here') },
  'contemporary-with': { out: tr('同時期', 'Contemporary with'), in: tr('同時期', 'Contemporary with') },
  'allied-with': { out: tr('同盟', 'Allied with'), in: tr('同盟', 'Allied with') },
  'conflicts-with': { out: tr('對立或交戰', 'In conflict with'), in: tr('對立或交戰', 'In conflict with') },
}

/** 只檢查 prerequisite 是否形成環；其他關聯允許一般圖。回傳環上的 ID（首尾相同）或 null。 */
export function findPrerequisiteCycle(nodes: Iterable<Node>): string[] | null {
  const graph = new Map<string, string[]>()
  for (const n of nodes) {
    graph.set(n.id, n.relationships.filter((r) => r.type === 'prerequisite' && r.targetId).map((r) => r.targetId!))
  }
  const state = new Map<string, 'open' | 'done'>()
  for (const root of graph.keys()) {
    if (state.has(root)) continue
    const path = [root]
    const iters = [graph.get(root)![Symbol.iterator]()]
    state.set(root, 'open')
    while (path.length) {
      const next = iters[iters.length - 1].next()
      if (next.done) {
        state.set(path.pop()!, 'done')
        iters.pop()
        continue
      }
      const to = next.value
      if (!graph.has(to)) continue
      if (state.get(to) === 'open') return [...path.slice(path.indexOf(to)), to]
      if (!state.has(to)) {
        state.set(to, 'open')
        path.push(to)
        iters.push(graph.get(to)![Symbol.iterator]())
      }
    }
  }
  return null
}

export interface RelatedLink<T> {
  type: RelationType
  direction: 'out' | 'in'
  label: string
  note?: string
  book?: T
  /** 尚未收錄的知識名稱 */
  placeholder?: string
}

/** 出向 + 入向關聯；同一本書只留一筆（出向優先） */
export function collectRelated<T extends Node>(id: string, all: T[]): RelatedLink<T>[] {
  const byId = new Map(all.map((b) => [b.id, b]))
  const self = byId.get(id)
  if (!self) return []
  const links: RelatedLink<T>[] = []
  const seen = new Set<string>()
  for (const r of self.relationships) {
    const book = r.targetId ? byId.get(r.targetId) : undefined
    const base = { type: r.type, direction: 'out' as const, label: RELATION_LABELS[r.type].out, note: r.note }
    if (!book) links.push({ ...base, placeholder: r.label ?? r.targetId })
    else if (!seen.has(book.id)) {
      seen.add(book.id)
      links.push({ ...base, book })
    }
  }
  for (const b of all) {
    if (b.id === id || seen.has(b.id)) continue
    const r = b.relationships.find((x) => x.targetId === id)
    if (r) links.push({ type: r.type, direction: 'in', label: RELATION_LABELS[r.type].in, note: r.note, book: b })
  }
  return links
}
