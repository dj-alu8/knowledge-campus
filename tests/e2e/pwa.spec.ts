import { createServer, type Server } from 'node:http'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

/** 離線時瀏覽器一定會在主控台列出連線失敗，因此不使用 helpers 的主控台檢查 */
test.use({ serviceWorkers: 'allow' })

const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }
/** 和 GitHub Pages 一樣只提供靜態檔案；override 用來模擬發布新版 */
async function host(base: string) {
  const override = new Map<string, string>(), asked: string[] = []
  let server: Server
  const listen = (port: number) => new Promise<number>((done) => {
    server = createServer((req, res) => void (async () => {
      const path = decodeURI(req.url!.split('?')[0])
      asked.push(path)
      const file = path.startsWith(base) ? path.slice(base.length) || 'index.html' : ''
      try {
        const body = override.get(file) ?? await readFile(join('dist', file))
        res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(body)
      } catch { res.writeHead(404).end('not found') }
    })())
    server.listen(port, 'localhost', () => done((server.address() as AddressInfo).port))
  })
  const port = await listen(0)
  const stop = () => new Promise<void>((done) => { server.closeAllConnections(); server.close(() => done()) })
  return { url: `http://localhost:${port}${base}`, asked, override, stop, resume: () => listen(port) }
}
const cached = (page: Page) => page.evaluate(async () => {
  const names = await caches.keys()
  return { names, urls: (await Promise.all(names.map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat() }
})
const ready = async (page: Page) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  // 第一次造訪時已載入的檔案也要保存完成，最大的是書目
  await expect.poll(async () => (await cached(page)).urls.some((u) => /assets\/zh-/.test(u))).toBe(true)
}

for (const base of ['/', '/knowledge-campus/']) test(`離線：安裝後可以開啟網站與讀過的書（${base}）`, async ({ page }) => {
  const site = await host(base)
  try {
    await page.goto(`${site.url}#/book/grand-canyon`)
    await expect(page.getByRole('heading', { level: 1, name: '大峽谷' })).toBeVisible()
    await ready(page)
    await page.goto(`${site.url}#/book/binary-search`)
    await expect(page.getByRole('heading', { level: 1, name: 'Binary Search' }).or(page.getByRole('heading', { level: 1, name: /二分搜尋/ }))).toBeVisible()
    await expect.poll(async () => (await cached(page)).urls.filter((u) => /landmarks\/photos\/grand-canyon|binary-search/.test(u)).length).toBeGreaterThanOrEqual(2)
    const { names, urls } = await cached(page)
    expect(names.every((n) => n.startsWith(`kc:${base}:`))).toBe(true)
    expect(urls.filter((u) => !u.startsWith(site.url) || u.includes('/api/'))).toEqual([])
    // 所有請求都在這個路徑之下
    expect(site.asked.filter((p) => !p.startsWith(base) && p !== '/favicon.ico')).toEqual([])

    await site.stop()
    await page.context().setOffline(true)
    await page.goto(`${site.url}#/book/binary-search`)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: /Binary Search|二分搜尋/ })).toBeVisible()
    await expect(page.getByTestId('offline-notices')).toContainText('目前離線')
    await page.goto(`${site.url}#/book/grand-canyon`)
    const photo = page.getByTestId('landmark-photo').locator('img')
    await photo.scrollIntoViewIfNeeded()
    await expect.poll(() => photo.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0)
    // 沒讀過的書說明原因，不是壞掉的畫面
    await page.goto(`${site.url}#/book/dijkstra`)
    await expect(page.getByText(/目前離線，而這項內容還沒有存到這台裝置/)).toBeVisible()
    // 恢復連線後自動重試
    await site.resume()
    await page.context().setOffline(false)
    await expect(page.getByRole('heading', { level: 1, name: /Dijkstra/ })).toBeVisible()
  } finally { await site.stop() }
})

test('可以安裝：manifest 與圖示完整', async ({ page }) => {
  const site = await host('/knowledge-campus/')
  try {
    await page.goto(site.url)
    const m = await page.evaluate(async () => {
      const link = document.querySelector<HTMLLinkElement>('link[rel=manifest]')!
      const data = await (await fetch(link.href)).json() as { start_url: string; scope: string; display: string; icons: { src: string; sizes: string; type: string; purpose?: string }[] }
      const at = (p: string) => new URL(p, link.href).href
      const icons = await Promise.all(data.icons.filter((i) => i.type === 'image/png').map((i) => new Promise<string>((done) => { const img = new Image(); img.onload = () => done(`${img.naturalWidth}x${img.naturalHeight}` === i.sizes ? 'ok' : i.src); img.onerror = () => done(i.src); img.src = at(i.src) })))
      return { start: at(data.start_url), scope: at(data.scope), display: data.display, icons, maskable: data.icons.some((i) => i.purpose === 'maskable') }
    })
    expect(m).toEqual({ start: site.url, scope: site.url, display: 'standalone', icons: ['ok', 'ok', 'ok'], maskable: true })
    const cdp = await page.context().newCDPSession(page)
    const { errors } = await cdp.send('Page.getAppManifest')
    expect(errors).toEqual([])
  } finally { await site.stop() }
})

test('發布新版後：背景下載、提示更新，更新前舊版照常使用', async ({ page }) => {
  const site = await host('/knowledge-campus/')
  try {
    await page.goto(`${site.url}#/library`)
    await ready(page)
    const [html, worker] = [await readFile('dist/index.html', 'utf8'), await readFile('dist/sw.js', 'utf8')]
    site.override.set('index.html', html.replace('<head>', '<head><meta name="edition" content="2">'))
    const version = /version:[`"'](\w+)/.exec(worker)![1], digest = /"index\.html":[`"'](#\w+)/.exec(worker)![1]
    site.override.set('sw.js', worker.replaceAll(version, 'secondversion').replace(digest, '#second'))
    await page.reload()
    const edition = page.locator('meta[name=edition]')
    await expect(page.getByTestId('offline-notices')).toContainText('網站有新版本')
    await expect(edition).toHaveCount(0)
    await page.getByTestId('offline-notices').getByRole('button', { name: '立即更新' }).click()
    await expect(edition).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByTestId('offline-notices')).toHaveCount(0)
    expect((await cached(page)).names.filter((n) => n.includes('shell'))).toEqual(['kc:/knowledge-campus/:shell:secondversion'])
  } finally { await site.stop() }
})

test('登入者離線時仍是自己的帳號；離線作答在連線後同步', async ({ page }) => {
  test.slow()
  const username = `off${Date.now().toString(36)}`
  await page.goto('/#/account')
  await page.getByRole('button', { name: '建立新帳號' }).click()
  await page.getByLabel('帳號名稱').fill(username)
  await page.getByLabel('密碼', { exact: true }).fill('pass1234')
  await page.getByLabel('再輸入一次密碼').fill('pass1234')
  await page.getByRole('button', { name: '建立帳號並登入' }).click()
  await expect(page.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()
  await page.goto('/#/quiz')
  await expect(page.getByTestId('deck-side').getByText(/\d+ 題，答過 0 題/)).toBeVisible()
  await ready(page)
  await expect.poll(async () => (await cached(page)).urls.some((u) => u.endsWith('history/base.json'))).toBe(true)
  expect((await cached(page)).urls.filter((u) => u.includes('/api/'))).toEqual([])

  await page.context().setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: '開始靠左還是靠右' }).click()
  await page.getByRole('group', { name: '選項' }).getByRole('button', { name: '靠左' }).click()
  await page.getByRole('button', { name: '結束' }).click()
  await expect(page.getByTestId('accuracy')).toContainText('答過 1 次')
  await expect(page.getByTestId('offline-notices')).toContainText('1 筆紀錄會在連線後補傳')
  const server = () => page.evaluate(async () => ((await (await fetch('api/me/data')).json()) as { data: { quiz: { key: string; seen: number }[] } }).data.quiz)
  await page.goto('/#/account')
  await expect(page.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()

  await page.context().setOffline(false)
  await expect(page.getByTestId('offline-notices')).toHaveCount(0)
  expect(await server()).toMatchObject([{ seen: 1 }])
})

test('分享用的網址轉到同一本書，並帶有預覽資訊', async ({ page }) => {
  const site = await host('/knowledge-campus/')
  try {
    site.override.set('book/grand-canyon', await readFile('dist/book/grand-canyon.html', 'utf8'))
    expect(site.override.get('book/grand-canyon')).toContain('<meta property="og:title" content="大峽谷" />')
    await page.route(`${site.url}book/*`, async (r) => r.fulfill({ contentType: 'text/html', body: site.override.get('book/grand-canyon') }))
    await page.goto(`${site.url}book/grand-canyon`)
    await expect(page).toHaveURL(`${site.url}#/book/grand-canyon`)
    await expect(page.getByRole('heading', { level: 1, name: '大峽谷' })).toBeVisible()
  } finally { await site.stop() }
})
