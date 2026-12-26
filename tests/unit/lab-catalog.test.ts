import { describe, expect, it } from 'vitest'
import { groupExperiments } from '../../src/viz/catalog'

const shelf = (id: string) => ({ id, name: id, englishName: '', description: '' })
const collections = [
  { id: 'algorithm', shelves: [shelf('algorithm/sorting'), shelf('algorithm/graph')] },
  { id: 'cat', shelves: [shelf('cat/genetics'), shelf('cat/coat')] },
  { id: 'empty', shelves: [] },
] as unknown as Parameters<typeof groupExperiments>[2]
const book = (pluginId: string, ...categoryIds: string[]) => ({ categoryIds, visualization: { pluginId } }) as unknown as Parameters<typeof groupExperiments>[1][number]
const shape = (ids: string[], books: ReturnType<typeof book>[]) =>
  groupExperiments(ids.map((id) => ({ id })), books, collections).map((g) => [g.id, g.count, g.shelves.map((s) => [s.id, s.experiments.map((e) => e.id)])])

describe('互動實驗室分類', () => {
  it('依館藏與書架的順序排列，空的館藏與書架不出現', () => {
    expect(shape(['dfs', 'cats', 'heap', 'bubble'], [book('cats', 'cat/genetics'), book('dfs', 'algorithm/graph', 'algorithm/sorting'), book('heap', 'algorithm/sorting'), book('bubble', 'algorithm/sorting')])).toEqual([
      ['algorithm', 3, [['algorithm/sorting', ['heap', 'bubble']], ['algorithm/graph', ['dfs']]]],
      ['cat', 1, [['cat/genetics', ['cats']]]],
    ])
  })
  it('多本書共用時取最多書的第一個分類；每個實驗只出現一次', () => {
    expect(shape(['cats'], [book('cats', 'cat/coat', 'cat/genetics'), book('cats', 'cat/genetics'), book('cats', 'cat/genetics', 'cat/coat')])).toEqual([['cat', 1, [['cat/genetics', ['cats']]]]])
  })
  it('沒有書使用或分類不存在的實驗收在最後', () => {
    expect(shape(['lonely', 'lost', 'root'], [book('lost', 'gone/shelf'), book('root', 'algorithm')])).toEqual([
      ['algorithm', 1, [['algorithm', ['root']]]],
      ['other', 2, [['', ['lonely', 'lost']]]],
    ])
  })
})
