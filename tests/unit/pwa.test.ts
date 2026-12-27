import { beforeEach, describe, expect, it } from 'vitest'
import { describeBuild, type Output } from '../../build/vite-plugin-pwa'
import { startWorker, type Build, type WorkerMessage, type WorkerScope } from '@/pwa/worker'

/** 夠用的 CacheStorage：以網址為鍵 */
class FakeCaches {
  stores = new Map<string, Map<string, Response>>()
  async has(n: string) { return this.stores.has(n) }
  async keys() { return [...this.stores.keys()] }
  async delete(n: string) { return this.stores.delete(n) }
  async open(n: string) {
    if (!this.stores.has(n)) this.stores.set(n, new Map())
    const m = this.stores.get(n)!
    const key = (r: Request | string) => (typeof r === 'string' ? r : r.url)
    return {
      match: async (r: Request | string) => m.get(key(r))?.clone(),
      put: async (r: Request | string, res: Response) => void m.set(key(r), res),
      delete: async (r: Request | string) => m.delete(key(r)),
      keys: async () => [...m.keys()].map((u) => new Request(u)),
    }
  }
  paths(root: string) { return [...this.stores].filter(([n]) => n.includes('runtime')).flatMap(([, m]) => [...m.keys()].map((u) => u.slice(root.length))).sort() }
}

for (const root of ['https://campus.test/', 'https://user.test/knowledge-campus/']) describe(`Service Worker（${new URL(root).pathname}）`, () => {
  let caches: FakeCaches, site: Record<string, string>, online: boolean, asked: string[]
  /** 啟動一個版本；回傳可以送事件的介面 */
  const boot = (build: Build) => {
    const on = new Map<string, (e: never) => void>()
    startWorker({
      location: { origin: new URL(root).origin }, registration: { scope: root }, clients: { claim: async () => {} }, skipWaiting: async () => {}, caches: caches as unknown as CacheStorage,
      fetch: (async (r: Request | string) => {
        const path = (typeof r === 'string' ? r : r.url).slice(root.length)
        asked.push(path)
        if (!online) throw new TypeError('offline')
        // 和 vite preview 一樣：不存在的檔案回傳首頁
        return path in site ? new Response(site[path], { headers: { 'content-type': path.endsWith('.html') ? 'text/html' : 'text/javascript' } }) : new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })
      }) as typeof fetch,
      addEventListener: (type: string, f: never) => void on.set(type, f),
    } as unknown as WorkerScope, build)
    const fire = async (type: string, extra: object = {}) => {
      const jobs: Promise<unknown>[] = []
      on.get(type)!({ waitUntil: (p: Promise<unknown>) => jobs.push(p), ...extra } as never)
      for (const j of jobs) await j
    }
    return {
      start: async () => { await fire('install'); await fire('activate') },
      install: () => fire('install'),
      activate: () => fire('activate'),
      message: (data: WorkerMessage) => fire('message', { data }),
      /** 在網址列開啟；Node 的 Request 不能指定 navigate */
      navigate: async (url: string): Promise<Response | null> => {
        let answer: Promise<Response> | null = null
        const request = new Request(new URL(url, root))
        Object.defineProperty(request, 'mode', { value: 'navigate' })
        await fire('fetch', { request, respondWith: (r: Promise<Response>) => { answer = r } })
        return answer
      },
      /** null 代表 Service Worker 沒有處理這個請求 */
      get: async (url: string, init?: RequestInit): Promise<string | null> => {
        let answer: Promise<Response> | null = null
        await fire('fetch', { request: new Request(new URL(url, root), init), respondWith: (r: Promise<Response>) => { answer = r } })
        const text = answer && (await (answer as Promise<Response>).then((r) => r.text()))
        await new Promise((r) => setTimeout(r))
        return text
      },
    }
  }
  const v1: Build = { version: '1', shell: ['index.html', 'assets/app-1.js'], deps: { 'assets/book-a1.js': ['assets/lib-1.js'] }, files: { 'index.html': '#1', 'assets/app-1.js': 'app', 'assets/book-a1.js': 'a', 'assets/book-b1.js': 'b', 'assets/lib-1.js': 'lib', 'photo.webp': '#p1', 'same.webp': '#s' } }
  const v2: Build = { version: '2', shell: ['index.html', 'assets/app-1.js'], deps: { 'assets/book-a2.js': ['assets/lib-2.js'] }, files: { 'index.html': '#2', 'assets/app-1.js': 'app', 'assets/book-a2.js': 'a', 'assets/book-b2.js': 'b', 'assets/lib-2.js': 'lib', 'photo.webp': '#p2', 'same.webp': '#s' } }

  beforeEach(() => {
    caches = new FakeCaches()
    site = { 'index.html': 'home 1', '': 'home 1', 'assets/app-1.js': 'app', 'assets/book-a1.js': 'A1', 'assets/book-b1.js': 'B1', 'assets/lib-1.js': 'L1', 'photo.webp': 'P1', 'same.webp': 'S' }
    online = true
    asked = []
  })
  const publish2 = () => { site = { 'index.html': 'home 2', '': 'home 2', 'assets/app-1.js': 'app', 'assets/book-a2.js': 'A2', 'assets/book-b2.js': 'B2', 'assets/lib-2.js': 'L2', 'photo.webp': 'P2', 'same.webp': 'S' } }

  it('外殼與讀過的內容離線時可以開啟，沒讀過的不行', async () => {
    const sw = boot(v1)
    await sw.start()
    expect(await sw.get('assets/book-a1.js')).toBe('A1')
    online = false
    asked = []
    expect(await sw.get('')).toBe('home 1')
    expect(await sw.get('?from=home')).toBe('home 1')
    expect(await sw.get('assets/book-a1.js')).toBe('A1')
    expect(asked).toEqual([])
    await expect(sw.get('assets/book-b1.js')).rejects.toThrow('offline')
  })

  it('完全不處理帳號 API、其他網站、寫入請求與清單以外的網址', async () => {
    const sw = boot(v1)
    await sw.start()
    for (const url of ['api/session', 'api/me/data', 'unknown.js', 'https://other.test/assets/app-1.js']) expect(await sw.get(url), url).toBeNull()
    expect(await sw.get('assets/app-1.js', { method: 'POST' })).toBeNull()
    await sw.message({ type: 'keep', urls: [`${root}api/me/data`, 'https://other.test/x', `${root}photo.webp`] })
    expect(caches.paths(root)).toEqual(['photo.webp'])
  })

  it('保存已載入的檔案時，連同它引用的檔案', async () => {
    const sw = boot(v1)
    await sw.start()
    await sw.message({ type: 'keep', urls: [`${root}assets/book-a1.js`] })
    expect(caches.paths(root)).toEqual(['assets/book-a1.js', 'assets/lib-1.js'])
  })

  it('伺服器以首頁代替不存在的檔案時，不會存成那個檔案', async () => {
    const sw = boot(v1)
    await sw.start()
    delete site['assets/book-b1.js']
    await sw.get('assets/book-b1.js')
    expect(caches.paths(root)).toEqual([])
  })

  it('更新後，讀過的書換成新版，沒改變的不重新下載，舊檔案刪除', async () => {
    const old = boot(v1)
    await old.start()
    for (const f of ['assets/book-a1.js', 'photo.webp', 'same.webp']) await old.get(f)
    publish2()
    asked = []
    const sw = boot(v2)
    await sw.install()
    expect([...asked].sort()).toEqual(['assets/book-a2.js', 'assets/lib-2.js', 'index.html', 'photo.webp'])
    // 還沒套用之前，舊版照常運作
    online = false
    expect(await old.get('')).toBe('home 1')
    expect(await old.get('photo.webp')).toBe('P1')
    await sw.activate()
    expect(await sw.get('')).toBe('home 2')
    expect(await sw.get('assets/book-a2.js')).toBe('A2')
    expect(await sw.get('photo.webp')).toBe('P2')
    expect(caches.paths(root)).toEqual(['assets/book-a2.js', 'assets/lib-2.js', 'photo.webp', 'same.webp'])
    expect((await caches.keys()).filter((k) => k.includes('shell') || k.includes('next'))).toHaveLength(1)
  })

  it('更新途中斷線就不安裝，舊版仍然完整', async () => {
    const old = boot(v1)
    await old.start()
    await old.get('assets/book-a1.js')
    publish2()
    delete site['assets/book-a2.js']
    await expect(boot(v2).install()).rejects.toThrow('assets/book-a2.js')
    online = false
    expect(await old.get('')).toBe('home 1')
    expect(await old.get('assets/book-a1.js')).toBe('A1')
  })

  it('直接開啟頁面網址：history 模式由外殼開啟，離線也可以；hash 模式只代為轉址', async () => {
    const open = (sw: ReturnType<typeof boot>, url: string) => sw.navigate(url)
    const spa = boot({ ...v1, history: true })
    await spa.start()
    online = false
    for (const url of ['book/a', 'museum?y=1270', 'history']) expect(await (await open(spa, url))!.text(), url).toBe('home 1')
    for (const url of ['api/session', 'photo-2.webp']) expect(await open(spa, url), url).toBeNull()
    expect(await spa.get('book/a')).toBeNull()

    const hash = boot(v1)
    await hash.start()
    expect((await open(hash, 'book/a-b'))!.headers.get('location')).toBe(`${root}#/book/a-b`)
    expect(await open(hash, 'museum')).toBeNull()
    online = true
    site['book/a-b'] = 'preview'
    expect(await (await open(hash, 'book/a-b'))!.text()).toBe('preview')
  })

  it('不動同網域其他網站的快取', async () => {
    await (await caches.open('kc:/another/:runtime')).put('https://user.test/another/x', new Response('x'))
    await (await caches.open('someone-else')).put('https://user.test/y', new Response('y'))
    await boot(v1).start()
    await boot(v2).install().catch(() => undefined)
    expect(await caches.keys()).toEqual(expect.arrayContaining(['kc:/another/:runtime', 'someone-else']))
  })
})

describe('建置清單', () => {
  const chunk = (fileName: string, from: string, o: Partial<Extract<Output, { type: 'chunk' }>> = {}): Output => ({ type: 'chunk', fileName, isEntry: false, facadeModuleId: from, moduleIds: [from], imports: [], dynamicImports: [], css: [], ...o })
  const output = (hash: string): Output[] => [
    chunk(`assets/index-${hash}.js`, 'C:/work/index.html', { isEntry: true, imports: ['assets/ui.js'], dynamicImports: ['assets/QuizPage.js', `assets/zh-${hash}.js`], css: ['assets/a.css'] }),
    chunk('assets/ui.js', 'C:/work/src/app/ui.tsx'),
    chunk('assets/QuizPage.js', 'C:/work/src/quiz/QuizPage.tsx', { imports: ['assets/map.js'] }),
    chunk('assets/map.js', 'C:/work/src/history/geo.ts'),
    chunk(`assets/zh-${hash}.js`, '\0virtual:kc/zh/index'),
    chunk(`assets/en-${hash}.js`, '\0virtual:kc/en/index', { imports: ['assets/shared.js'] }),
    chunk('assets/shared.js', 'C:/work/src/x.ts'),
    { type: 'asset', fileName: 'assets/boundary-worker-1.js', source: 'w', origin: 'assets/boundary-worker-1.js' }, { type: 'asset', fileName: 'assets/a.css', source: 'a', origin: 'a.css' }, { type: 'asset', fileName: 'assets/f.woff', source: 'f', origin: 'f.woff' }, { type: 'asset', fileName: 'index.html', source: hash, origin: 'index.html' },
  ]
  it('外殼包含入口、頁面與它們引用的檔案，與地圖的 Worker，不包含書籍內容', () => {
    const b = describeBuild(output('1'), [{ path: 'favicon.svg', source: new Uint8Array([1]) }, { path: 'landmarks/x.webp', source: new Uint8Array([2]) }], 'C:\\work')
    expect(b.shell).toEqual(['assets/QuizPage.js', 'assets/a.css', 'assets/boundary-worker-1.js', 'assets/index-1.js', 'assets/map.js', 'assets/ui.js', 'favicon.svg', 'index.html'])
    expect(b.files).not.toHaveProperty('assets/f.woff')
    expect(b.files['landmarks/x.webp']).toMatch(/^#/)
    expect(b.deps).toEqual({ 'assets/en-1.js': ['assets/shared.js'] })
  })
  it('內容來源的代碼不隨檔名雜湊或專案所在位置改變；內容改變時版本不同', () => {
    const a = describeBuild(output('1'), [], 'C:\\work'), b = describeBuild(output('2'), [], 'C:/work')
    expect(a.files['assets/zh-1.js']).toBe(b.files['assets/zh-2.js'])
    expect(a.files['assets/zh-1.js']).not.toBe(a.files['assets/en-1.js'])
    expect(a.version).not.toBe(b.version)
    expect(JSON.stringify(a)).not.toMatch(/work\b/)
  })
})
