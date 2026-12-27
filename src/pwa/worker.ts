/**
 * 離線快取的規則。由 build/vite-plugin-pwa.ts 打包成 sw.js，並填入這次建置的檔案清單。
 *
 * 只處理清單裡的檔案，其他請求（尤其是 api/）完全不經過這裡，所以不可能快取到帳號資料。
 *   外殼：安裝時整批下載，版本之間各自獨立。
 *   其餘：用到才存。網站更新時，以前存過的檔案會換成新版本，讀過的書才不會因為更新而消失。
 * 所有路徑都相對於 sw.js 所在的資料夾，放在網域根目錄或子路徑都一樣。
 */
export interface Build {
  version: string
  /** 沒有它們就無法啟動的檔案 */
  shell: string[]
  /** 網站的每個檔案：路徑 → 內容來源的代碼。檔名帶雜湊的檔案，改版後路徑不同但代碼相同；其他檔案以「#內容雜湊」表示 */
  files: Record<string, string>
  /** 檔案靜態引用、但不在外殼裡的檔案；必須一起存在才能執行 */
  deps: Record<string, string[]>
  /** 網址沒有 #：清單以外的頁面路徑都由 index.html 開啟 */
  history?: boolean
}
export type WorkerMessage = { type: 'activate' } | { type: 'keep'; urls: string[] }

/** ServiceWorkerGlobalScope 中用到的部分；DOM 型別庫沒有它 */
interface ExtendableEvent { waitUntil(p: Promise<unknown>): void }
export interface WorkerScope {
  location: { origin: string }
  registration: { scope: string }
  clients: { claim(): Promise<void> }
  skipWaiting(): Promise<void>
  caches: CacheStorage
  fetch: typeof fetch
  addEventListener(type: 'install' | 'activate', f: (e: ExtendableEvent) => void): void
  addEventListener(type: 'fetch', f: (e: ExtendableEvent & { request: Request; respondWith(r: Promise<Response>): void }) => void): void
  addEventListener(type: 'message', f: (e: ExtendableEvent & { data: WorkerMessage }) => void): void
}

const INDEX = 'index.html'
const LANES = 6
const each = async <T>(items: readonly T[], job: (x: T) => Promise<unknown>) => {
  const queue = [...items]
  await Promise.all(Array.from({ length: LANES }, async () => { while (queue.length) await job(queue.shift()!) }))
}

export function startWorker(sw: WorkerScope, build: Build) {
  const { caches } = sw
  const root = sw.registration.scope
  // 快取屬於整個網域；名稱帶上路徑，才不會動到同網域的其他網站
  const prefix = `kc:${new URL(root).pathname}:`
  const SHELL = `${prefix}shell:${build.version}`, NEXT = `${prefix}next:${build.version}`, RUNTIME = `${prefix}runtime`, META = `${prefix}meta`
  const has = (path: string) => Object.hasOwn(build.files, path)
  const isShell = new Set(build.shell)
  const urlOf = (path: string) => new URL(path, root).href
  const pathOf = (url: string): string | null => {
    const u = new URL(url)
    const full = u.origin + u.pathname
    return full.startsWith(root) ? decodeURI(full.slice(root.length)) || INDEX : null
  }
  const find = async (path: string, names: readonly string[]) => {
    for (const name of names) {
      // 沒有這個快取時不要順便建立
      if (!(await caches.has(name))) continue
      const hit = await (await caches.open(name)).match(urlOf(path), { ignoreVary: true })
      if (hit) return hit
    }
  }
  /** 有些伺服器對不存在的檔案回傳首頁（200），不可當成檔案存起來 */
  const usable = (path: string, r: Response) => r.status === 200 && (path.endsWith('.html') || !r.headers.get('content-type')?.includes('text/html'))
  const download = async (path: string, into: string) => {
    // 檔名固定的檔案要略過瀏覽器快取，才會拿到這一版的內容
    const r = await sw.fetch(urlOf(path), { cache: path.startsWith('assets/') ? 'default' : 'reload' })
    if (!usable(path, r)) throw new Error(`${path} ${r.status}`)
    await (await caches.open(into)).put(urlOf(path), r)
  }
  const withDeps = (paths: Iterable<string>) => {
    const all = new Set(paths)
    for (const p of all) build.deps[p]?.forEach((d) => all.add(d))
    return [...all].filter((p) => has(p) && !isShell.has(p))
  }
  const previous = async (): Promise<Record<string, string>> => (await (await find('files.json', [META]))?.json()) ?? {}

  const install = async () => {
    const old = await previous()
    const shells = (await caches.keys()).filter((k) => k.startsWith(`${prefix}shell:`))
    await each(build.shell, async (path) => {
      // 內容沒變的檔案直接沿用上一版的
      const same = old[path] === build.files[path] ? await find(path, [...shells, RUNTIME]) : undefined
      if (same) await (await caches.open(SHELL)).put(urlOf(path), same)
      else await download(path, SHELL)
    })
    // 以前存過的檔案換成新版本。任何一個失敗就不安裝，繼續使用完整的舊版
    const byKey = new Map(Object.entries(build.files).map(([path, key]) => [key, path]))
    const stored = (await caches.has(RUNTIME)) ? (await (await caches.open(RUNTIME)).keys()).flatMap((r) => pathOf(r.url) ?? []) : []
    const wanted = stored.flatMap((path) => (old[path]?.startsWith('#') || !old[path] ? path : byKey.get(old[path])) ?? [])
    await each(withDeps(wanted), async (path) => {
      if (old[path] !== build.files[path] || !stored.includes(path)) await download(path, NEXT)
    })
  }

  const activate = async () => {
    const runtime = await caches.open(RUNTIME), next = await caches.open(NEXT)
    for (const r of await next.keys()) await runtime.put(r.url, (await next.match(r.url, { ignoreVary: true }))!)
    for (const r of await runtime.keys()) {
      const path = pathOf(r.url)
      if (!path || !has(path) || isShell.has(path)) await runtime.delete(r)
    }
    const keep = new Set([SHELL, RUNTIME, META])
    for (const k of await caches.keys()) if (k.startsWith(prefix) && !keep.has(k)) await caches.delete(k)
    await (await caches.open(META)).put(urlOf('files.json'), new Response(JSON.stringify(build.files), { headers: { 'content-type': 'application/json' } }))
    await sw.clients.claim()
  }

  const serve = async (path: string, request: Request, later: (p: Promise<unknown>) => void): Promise<Response> => {
    const hit = await find(path, [SHELL, RUNTIME])
    if (hit) return hit
    const r = await sw.fetch(request)
    if (path !== INDEX && usable(path, r)) {
      const copy = r.clone()
      later(caches.open(RUNTIME).then((c) => c.put(urlOf(path), copy)).catch(() => undefined))
    }
    return r
  }

  /** 直接開啟某一頁的網址，不是清單裡的檔案；回傳 null 代表不處理 */
  const openPage = (path: string, request: Request): Promise<Response> | null => {
    if (path.startsWith('api/')) return null
    // 帶有副檔名的是檔案，不是頁面
    if (build.history) return /\.\w+$/.test(path) ? null : serve(INDEX, new Request(urlOf(INDEX)), () => {})
    // hash 模式下，分享用的入口頁只負責轉址，離線時由這裡代勞
    const slug = /^book\/([a-z0-9-]+)$/.exec(path)?.[1]
    return slug ? sw.fetch(request).catch(() => Response.redirect(`${root}#/book/${slug}`)) : null
  }

  /** 開啟網頁時已經載入、還沒經過這裡的檔案，以及一本書用到的圖片 */
  const keep = (urls: string[]) =>
    each(withDeps(urls.flatMap((u) => pathOf(new URL(u, root).href) ?? [])), async (path) => {
      if (!(await find(path, [SHELL, RUNTIME]))) await download(path, RUNTIME).catch(() => undefined)
    })

  sw.addEventListener('install', (e) => e.waitUntil(install()))
  sw.addEventListener('activate', (e) => e.waitUntil(activate()))
  sw.addEventListener('message', (e) => {
    if (e.data?.type === 'activate') e.waitUntil(sw.skipWaiting())
    if (e.data?.type === 'keep') e.waitUntil(keep(e.data.urls))
  })
  sw.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET' || e.request.headers.has('range')) return
    const path = pathOf(e.request.url)
    if (path === null) return
    if (!has(path)) {
      const page = e.request.mode === 'navigate' && openPage(path, e.request)
      if (page) e.respondWith(page)
      return
    }
    e.respondWith(serve(path, e.request, (p) => e.waitUntil(p)))
  })
}
