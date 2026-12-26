import { describe, expect, it } from 'vitest'
import { commonsFiles, isFree, plain, politeGet } from '../../scripts/lib/commons'

/** 依序回應；記錄等待的秒數，不連線也不真的等待 */
function fake(...replies: (Response | Error)[]) {
  const waits: number[] = [], agents: (string | null)[] = []
  return {
    waits, agents,
    options: {
      agent: 'test/1.0', log: () => undefined, pause: async (ms: number) => void waits.push(ms / 1000),
      fetch: (async (_: unknown, init?: RequestInit) => {
        agents.push(new Headers(init?.headers).get('user-agent'))
        const r = replies.shift()
        if (!r) throw new Error('沒有更多回應')
        if (r instanceof Error) throw r
        return r
      }) as typeof fetch,
    },
  }
}
const busy = (after?: string) => new Response('', { status: 429, headers: after ? { 'retry-after': after } : {} })

describe('匯入腳本的下載', () => {
  it('忙碌與連線失敗時等待後重試，伺服器要求更久就等更久', async () => {
    const f = fake(busy('90'), new Error('斷線'), new Response('好'))
    expect(await (await politeGet('x', f.options))!.text()).toBe('好')
    expect(f.waits).toEqual([90, 40])
    expect(f.agents).toEqual(['test/1.0', 'test/1.0', 'test/1.0'])
  })
  it('404 回傳 null，其他拒絕立刻停止，重試次數有上限', async () => {
    expect(await politeGet('x', fake(new Response('', { status: 404 })).options)).toBeNull()
    const denied = fake(new Response('', { status: 403 }), new Response('不該再試'))
    await expect(politeGet('x', denied.options)).rejects.toThrow('403')
    expect(denied.agents).toHaveLength(1)
    const f = fake(busy(), busy(), busy())
    await expect(politeGet('x', { ...f.options, tries: 3 })).rejects.toThrow('429')
    expect(f.waits).toEqual([20, 40])
  })
})

describe('Commons 檔案與授權', () => {
  it('只接受可自由使用的授權', () => {
    for (const ok of ['Public domain', 'PD-user', 'CC0', 'CC BY 4.0', 'CC BY-SA 3.0', 'cc-by-sa-2.5']) expect(isFree(ok), ok).toBe(true)
    for (const no of ['', 'CC BY-NC 4.0', 'CC BY-ND 2.0', 'CC BY-NC-SA 3.0', 'Fair use', 'All rights reserved', 'KOGL Type 1']) expect(isFree(no), no).toBe(false)
    expect(isFree('KOGL Type 1', ['kogl'])).toBe(true)
  })
  it('順著改名與重新導向找到檔案，作者只留文字，授權網址補上 https', async () => {
    const reply = { query: {
      normalized: [{ from: 'File:a_b.jpg', to: 'File:A b.jpg' }], redirects: [{ from: 'File:A b.jpg', to: 'File:New.jpg' }],
      pages: [{ title: 'File:New.jpg', imageinfo: [{ url: 'u', thumburl: 't', descriptionurl: 'p', size: 9, user: 'Up', extmetadata: { Artist: { value: '<a href="x">Ann &amp; Bo</a>' }, LicenseShortName: { value: 'CC BY 4.0' }, LicenseUrl: { value: '//creativecommons.org/x' } } }] }, { title: 'File:Gone.jpg' }],
    } }
    const urls: string[] = []
    const found = await commonsFiles(['a_b.jpg', 'Gone.jpg'], async (u) => { urls.push(u); return Response.json(reply) }, 960)
    expect([...found.keys()]).toEqual(['a_b.jpg'])
    expect(found.get('a_b.jpg')).toEqual({ title: 'New.jpg', url: 'u', thumb: 't', page: 'p', size: 9, uploader: 'Up', author: 'Ann & Bo', credit: '', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/x' })
    expect(new URL(urls[0]).searchParams.get('titles')).toBe('File:a_b.jpg|File:Gone.jpg')
    expect(plain('<b>x</b>&nbsp; y')).toBe('x y')
  })
})
