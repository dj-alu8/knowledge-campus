import { describe, expect, it } from 'vitest'
import { patchUrl, stillAt } from '@/app/url'

const at = (hash: string, patch: Parameters<typeof patchUrl>[2], path = '/atlas') => patchUrl(hash, path, patch)?.toString()

describe('網址狀態', () => {
  it('只改列出的參數，空值代表移除', () => {
    expect(at('#/atlas?theme=unit&c=JPN', { c: 'TWN' })).toBe('theme=unit&c=TWN')
    expect(at('#/atlas?theme=unit&c=JPN', { c: undefined, theme: '' })).toBe('')
    expect(at('#/atlas', { q: 'a&b=c?d' })).toBe('q=a%26b%3Dc%3Fd')
  })
  it('連續更新以網址目前的值為準，前一次不會被蓋掉', () => {
    let hash = '#/atlas?compare=JPN'
    const add = (id: string) => { hash = `#/atlas?${at(hash, (now) => ({ compare: [...(now.get('compare') ?? '').split(','), id].join(',') }))}` }
    add('TWN')
    add('GBR')
    expect(new URLSearchParams(hash.split('?')[1]).get('compare')).toBe('JPN,TWN,GBR')
  })
  it('已經前往其他頁面時不寫入', () => {
    expect(at('#/atlas/signs?c=JPN', { c: 'TWN' })).toBeUndefined()
    expect(at('#/book/x', { c: 'TWN' })).toBeUndefined()
    expect(stillAt('/museum', '#/museum?y=1270')).toBe(true)
  })
})
