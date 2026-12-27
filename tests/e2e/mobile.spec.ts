import { expect, playViz, quickAdd, switchToEnglish, test } from './helpers'

test('11. 手機：從校園點進圖書館並開始閱讀', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-label=library]').tap()
  await page.getByRole('button', { name: '進入中央圖書館' }).tap()
  await page.getByRole('button', { name: /^二分搜尋/ }).first().tap()
  await page.getByRole('button', { name: /開始閱讀/ }).tap()
  await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
  await page.getByRole('button', { name: '目錄與筆記' }).tap()
  await page.getByRole('tab', { name: /筆記/ }).tap()
  const panel = page.getByRole('dialog')
  await panel.getByPlaceholder('寫下你的理解或疑問…').fill('手機筆記')
  await panel.getByRole('button', { name: '儲存筆記' }).tap()
  await expect(panel.getByText('手機筆記')).toBeVisible()
})

for (const english of [false, true]) test(`11b. 手機：各頁面沒有水平溢出（${english ? '英文' : '中文'}）`, async ({ page }) => {
  if (english) {
    await page.goto('/')
    await switchToEnglish(page)
  }
  for (const path of ['/', '/atlas/landmarks?id=grand-canyon', '/atlas/landmarks?view=list', '/library/world-landmarks', '/book/grand-canyon', '/library', '/library?domain=algorithm', '/library/algorithm', '/library/cat', '/cat-academy', '/laboratory', '/laboratory/cat-genetics', '/book/dijkstra', '/book/calico-tortoiseshell', '/study', '/quiz', '/studio', '/studio/new', '/studio/import', '/studio/collections', '/studio/tags', '/studio/trash', '/studio/data', '/studio/edit/dijkstra', '/studio/edit/cat-tongue', '/library/world-history', '/book/french-revolution', '/museum', '/museum?region=taiwan&y=1700', '/museum/compare', '/museum/graph/world-war-i', '/museum/sources', '/studio/new?type=historical-event', '/library/world-traffic', '/atlas', '/atlas?c=TWN', '/atlas?c=GBR&theme=stop', '/atlas/signs', '/atlas/signs?same=stop', '/atlas/signals', '/atlas/markings', '/atlas/country/USA', '/atlas/country/TWN', '/atlas/compare', '/atlas/compare?mode=sign', '/atlas/compare?mode=signal', '/atlas/compare?mode=marking', '/atlas/sources', '/arena', '/book/sign-jp-330', '/studio/new?type=traffic-sign', '/studio/edit/battle-of-sekigahara']) {
    await page.goto(`/#${path}`)
    await expect(page.getByRole('heading').first()).toBeAttached()
    if (path.startsWith('/book')) await page.getByRole('button', { name: english ? 'Expand all' : '展開全部' }).tap()
    await page.waitForLoadState('networkidle')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
  }
})

test('11c. 手機：操作動畫', async ({ page }) => {
  await playViz(page, 'dijkstra')
})

test('11d. 手機：新增書籍', async ({ page }) => {
  await quickAdd(page, { title: '手機新增', english: 'Phone Book', idea: '隨手記下', collection: '演算法', shelf: '排序' })
})
