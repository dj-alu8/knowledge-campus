import { test as plain } from '@playwright/test'
import { expect, openSearch, test } from './helpers'

/** 自架主機的建置（CAMPUS_ROUTER=history） */
test('沒有 # 的網址可以直接開啟、返回，畫面狀態留在網址', async ({ page }) => {
  await page.goto('/book/grand-canyon')
  await expect(page.getByRole('heading', { level: 1, name: '大峽谷' })).toBeVisible()
  // 照片與程式以絕對路徑引用，多一層路徑也找得到
  const photo = page.locator('img[src^="/landmarks/photos/"]').first()
  await photo.scrollIntoViewIfNeeded()
  await expect.poll(() => photo.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(0)
  const results = await openSearch(page, '二分搜尋')
  await results.getByRole('option').first().click()
  await expect(page).toHaveURL(/\/book\/binary-search$/)
  await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: '大峽谷' })).toBeVisible()

  await page.goto('/atlas?theme=unit')
  await expect(page.locator('canvas').first()).toBeVisible()
  await expect(page).toHaveURL(/\/atlas\?.*theme=unit/)
  await page.goto('/museum?y=1270')
  await expect(page.locator('canvas').first()).toBeVisible()
  await expect(page).toHaveURL(/\/museum\?/)
})

test('以前的 # 網址自動換成新網址', async ({ page }) => {
  await page.goto('/#/book/merge-sort?chapter=x')
  await expect(page.getByRole('heading', { level: 1, name: '合併排序' })).toBeVisible()
  await expect(page).toHaveURL(/\/book\/merge-sort(\?chapter=x)?$/)
  // 網站已經開著時貼上舊網址
  await page.evaluate(() => { location.hash = '#/book/binary-search' })
  await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
  await expect(page).toHaveURL(/\/book\/binary-search$/)
})

test('帳號功能在多層路徑下正常；分享預覽與複製連結', async ({ page, request, context }) => {
  const html = await (await request.get('/book/grand-canyon')).text()
  expect(html).toContain('<meta property="og:title" content="大峽谷" />')
  expect(html).toContain('<meta property="og:image" content="https://campus.test/landmarks/photos/grand-canyon.webp" />')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/book/grand-canyon')
  // 帳號 API 以網站根目錄為準，否則這裡會變成沒有帳號功能
  await expect(page.getByTestId('account-button').first()).toBeVisible()
  await page.getByRole('button', { name: '分享這本書' }).click()
  await expect(page.getByText('已複製這本書的連結')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL('/book/grand-canyon', page.url()).href)
})

// 離線時瀏覽器一定會在主控台列出連線失敗，因此不使用 helpers 的主控台檢查
plain.describe('離線', () => {
  plain.use({ serviceWorkers: 'allow' })
  plain('直接開啟讀過的書', async ({ page, context }) => {
    await page.goto('/book/binary-search')
    await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
    await page.evaluate(() => navigator.serviceWorker.ready)
    // 第一次造訪時已載入的檔案也要保存完成
    await expect.poll(() => page.evaluate(async () => {
      const loaded = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => /\/assets\/[^?]+\.(js|css)$/.test(u))
      const saved = await Promise.all(loaded.map((u) => caches.match(u, { ignoreVary: true })))
      return { some: loaded.some((u) => /assets\/zh-/.test(u)), missing: loaded.filter((_, n) => !saved[n]) }
    })).toEqual({ some: true, missing: [] })
    await page.route('**/api/session', (r) => r.fulfill({ json: { accounts: false } }))
    await context.setOffline(true)
    await page.goto('/book/binary-search')
    await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
  })
})
