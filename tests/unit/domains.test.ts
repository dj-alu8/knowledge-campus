import { describe, expect, it } from 'vitest'
import { loadContent } from '../../build/content-loader'
import { domainHref, domainOf, groupByDomain } from '@/library/domains'

const c = (id: string, domain: string) => ({ id, domain })

describe('館藏大類', () => {
  const { collections } = loadContent(process.cwd())
  it('兩個以上同領域的館藏才成組，其餘維持原本順序', () => {
    const { groups, singles } = groupByDomain([c('a', 'X'), c('b', 'Y'), c('d', ''), c('e', 'X '), c('f', '')])
    expect(groups).toEqual([{ domain: 'X', collections: [c('a', 'X'), c('e', 'X ')] }])
    expect(singles.map((x) => x.id)).toEqual(['b', 'd', 'f'])
    expect(domainHref(groups[0])).toBe('/library?domain=a')
    expect(domainOf(groups, 'e')).toBe(groups[0])
    expect(domainOf(groups, 'b')).toBeUndefined()
  })

  it('電腦科學包含六個內建館藏', () => {
    const { groups } = groupByDomain([...collections].sort((a, b) => a.order - b.order))
    expect(groups.map((g) => [g.domain, g.collections.map((x) => x.id).sort()])).toEqual([
      ['電腦科學', ['algorithm', 'artificial-intelligence', 'computer-architecture', 'data-structure', 'operating-system', 'performance-engineering']],
    ])
  })
})
