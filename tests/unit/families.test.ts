import { describe, expect, it } from 'vitest'
import { FAMILIES, familyOf, levelsFor, shelfForType, structuredFamily, type FamilyId } from '@/core/families'
import { KNOWLEDGE_TYPES, type KnowledgeType } from '@/core/schema'
import { chaptersFor } from '@/core/templates'
import { withMeta } from '@/studio/metadata'

const typesOf = (f: FamilyId) => KNOWLEDGE_TYPES.filter((t) => familyOf(t) === f)

describe('知識家族', () => {
  it('每個家族都有類型，層次從 1 連續編號且章節 ID 不重複', () => {
    for (const id of Object.keys(FAMILIES) as FamilyId[]) {
      expect(typesOf(id).length, id).toBeGreaterThan(0)
      const levels = FAMILIES[id].levels
      expect(levels.map((l) => l.level), id).toEqual(levels.map((_, i) => i + 1))
      expect(new Set(levels.map((l) => l.id)).size, id).toBe(levels.length)
    }
  })
  it('有結構化欄位的家族都有預設書架，其他家族沒有', () => {
    for (const t of KNOWLEDGE_TYPES) expect(!!shelfForType(t), t).toBe(!!structuredFamily(t))
  })
  it('模板的章節層次都是該類型看得懂的層次', () => {
    for (const t of KNOWLEDGE_TYPES) {
      const known = new Set(levelsFor(t).map((l) => l.level))
      for (const c of chaptersFor(t)) expect(known.has(c.level!), `${t}#${c.id}`).toBe(true)
    }
    expect(chaptersFor('landmark').map((c) => c.id)).toEqual(FAMILIES.landmark.levels.map((l) => l.id))
  })
  it('分類到正確的家族', () => {
    const cases: [KnowledgeType, FamilyId][] = [['algorithm', 'general'], ['breed', 'science'], ['dynasty', 'history'], ['quiz-question', 'traffic'], ['landmark', 'landmark']]
    for (const [t, f] of cases) expect(familyOf(t)).toBe(f)
  })
})

describe('結構化欄位寫入 metadata', () => {
  it('清空的欄位會移除，其他欄位與 0、false 保留', () => {
    const meta = { a: 'x', b: [1], keep: '' }
    expect(withMeta(meta, { a: '', b: [] })).toEqual({ keep: '' })
    expect(withMeta(meta, { a: undefined, n: 0, f: false })).toEqual({ b: [1], keep: '', n: 0, f: false })
    expect(meta).toEqual({ a: 'x', b: [1], keep: '' })
  })
})
