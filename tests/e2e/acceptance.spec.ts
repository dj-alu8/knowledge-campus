import { readFile } from 'node:fs/promises'
import { expect, openSearch, playViz, quickAdd, test } from './helpers'

test('1. 從校園點擊建築進入圖書館', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('building-library').click()
  const preview = page.getByTestId('building-preview')
  await expect(preview).toContainText('中央圖書館')
  await preview.getByRole('button', { name: '進入中央圖書館' }).click()
  await expect(page).toHaveURL(/#\/library/)
  await expect(page.getByRole('button', { name: /^二分搜尋/ }).first()).toBeVisible()
})

test('1b. 未開放的建築只提供介紹，快速導覽可直接前往', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-label=lecture]').click()
  const preview = page.getByTestId('building-preview')
  await expect(preview).toContainText('即將開放')
  await expect(preview.getByRole('button', { name: /^進入/ })).toHaveCount(0)
  await page.getByRole('navigation', { name: '快速導覽' }).getByText('個人書房').click()
  await expect(page).toHaveURL(/#\/study/)
})

test('2–5. 建立館藏與書籍、上架、搜尋、重新整理後仍在', async ({ page }) => {
  await page.goto('/#/studio/collections')
  await page.getByRole('button', { name: '新增館藏' }).click()
  const dialog = page.getByRole('dialog', { name: '新增館藏' })
  await dialog.getByLabel('名稱（必填）').fill('分散式系統')
  await dialog.getByLabel('英文名稱').fill('Distributed Systems')
  await dialog.getByLabel('新書架名稱').fill('共識')
  await dialog.getByRole('button', { name: /加入/ }).click()
  await dialog.getByRole('button', { name: '建立館藏' }).click()
  await expect(dialog).toBeHidden()

  await quickAdd(page, { title: '測試用強連通分量', english: 'Test SCC', idea: '一次深度優先搜尋找出所有互相可達的節點', collection: '演算法', shelf: '圖論' })
  await page.goto('/#/library/algorithm')
  const book = page.getByRole('region', { name: '圖論', exact: true }).getByRole('button', { name: /測試用強連通分量/ })
  await expect(book).toBeVisible()
  await expect((await openSearch(page, '強連通')).getByRole('option', { name: /測試用強連通分量/ })).toBeVisible()
  await page.keyboard.press('Escape')

  await page.reload()
  await expect(book).toBeVisible()
  await expect((await openSearch(page, 'Test SCC')).getByRole('option', { name: /測試用強連通分量/ })).toBeVisible()
  await page.keyboard.press('Escape')

  await quickAdd(page, { title: '測試用共識', english: 'Test Consensus', idea: '多數決', collection: '分散式系統', shelf: '共識' })
  await page.goto('/#/library')
  await page.getByRole('link', { name: /分散式系統/ }).first().click()
  await expect(page.getByRole('region', { name: '共識', exact: true }).getByRole('button', { name: /測試用共識/ })).toBeVisible()
})

test('6. 編輯 Markdown、即時預覽、自動儲存與發布', async ({ page }) => {
  await quickAdd(page, { title: '編輯測試', english: 'Edit Test', idea: '測試', collection: '演算法', shelf: '排序' })
  await page.getByRole('link', { name: '編輯' }).first().click()
  const area = page.getByLabel('章節內容（Markdown）')
  await area.fill('這是**粗體重點**與公式 $O(n^2)$\n\n```python\nprint("hi")\n```\n\n<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>\n\n[壞連結](javascript:alert(1))')
  const preview = page.getByRole('region', { name: '即時預覽' })
  await expect(preview.locator('strong')).toHaveText('粗體重點')
  await expect(preview.locator('.katex').first()).toBeVisible()
  await expect(preview.locator('pre')).toContainText('print')
  await expect(preview.locator('a[href^="javascript"]')).toHaveCount(0)
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false)

  await expect(page.getByRole('status').filter({ hasText: /草稿/ }).first()).toBeVisible()
  await page.reload()
  await expect(area).toHaveValue(/粗體重點/)

  // 章節排序
  const titles = page.getByRole('list', { name: '章節排序' }).getByRole('listitem')
  const second = await titles.nth(1).innerText()
  await page.getByRole('button', { name: /^下移/ }).first().click()
  await expect(titles.first()).toHaveText(second)

  await page.getByRole('button', { name: '發布變更' }).click()
  await expect(page.getByRole('button', { name: '發布變更' })).toBeDisabled()
  await page.goto('/#/book/edit-test')
  await page.getByRole('button', { name: '展開全部' }).click()
  await expect(page.locator('strong', { hasText: '粗體重點' })).toBeVisible()
})

test('7–8. 收藏、筆記、進度可保存，並能備份到另一個瀏覽器', async ({ page, browser }) => {
  await page.goto('/#/book/merge-sort')
  await page.getByRole('button', { name: '收藏', exact: true }).first().click()
  await page.getByRole('button', { name: '標記為已讀' }).first().click()
  await page.getByRole('tab', { name: /筆記/ }).click()
  await page.getByPlaceholder('寫下你的理解或疑問…').fill('合併需要額外空間')
  await page.getByRole('button', { name: '儲存筆記' }).click()
  await expect(page.getByPlaceholder('寫下你的理解或疑問…')).toHaveValue('')
  const bar = page.getByRole('progressbar', { name: '閱讀進度' }).first()
  await expect(bar).not.toHaveAttribute('aria-valuenow', '0')
  const value = await bar.getAttribute('aria-valuenow')

  await page.reload()
  await expect(page.getByRole('button', { name: '取消收藏' }).first()).toBeVisible()
  await expect(bar).toHaveAttribute('aria-valuenow', value!)
  await page.getByRole('tab', { name: /筆記/ }).click()
  await expect(page.getByText('合併需要額外空間')).toBeVisible()

  await quickAdd(page, { title: '備份測試書', english: 'Backup Book', idea: '測試', collection: '演算法', shelf: '排序' })
  await page.goto('/#/studio/data')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '下載備份' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^knowledge-campus-backup-.*\.json$/)
  const buffer = await readFile(await file.path())

  const other = await browser.newContext()
  const p = await other.newPage()
  await p.goto('http://localhost:4319/#/studio/import')
  await p.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer })
  await p.getByRole('region', { name: '備份內容' }).getByRole('button', { name: '合併到目前資料' }).click()
  // 刻意不等待完成就離開：還原結束後不可把使用者拉回工作室
  await p.goto('http://localhost:4319/#/study')
  await expect(p.getByText('合併需要額外空間')).toBeVisible()
  await p.goto('http://localhost:4319/#/book/backup-book')
  await expect(p.getByRole('heading', { level: 1, name: '備份測試書' })).toBeVisible()
  await p.goto('http://localhost:4319/#/book/merge-sort')
  await expect(p.getByRole('button', { name: '取消收藏' }).first()).toBeVisible()
  await other.close()
})

test('8b. 匯入 Markdown 書籍，可預覽後再確認', async ({ page }) => {
  await page.goto('/#/studio/import')
  const md = '---\nid: imported-one\ntitle: 匯入的書\ntype: concept\ncollectionIds: [algorithm]\ncategoryIds: [algorithm/sorting]\nstatus: published\n---\n\n# 第一章\n\n匯入內容\n'
  await page.locator('input[type=file]').setInputFiles({ name: 'one.md', mimeType: 'text/markdown', buffer: Buffer.from(md) })
  await expect(page.getByRole('region', { name: '匯入預覽' })).toContainText('匯入的書')
  await page.getByRole('button', { name: '匯入 1 本' }).click()
  await expect(page).toHaveURL(/#\/studio\/edit\/imported-one/)
  await expect((await openSearch(page, '匯入的書')).getByRole('option', { name: /匯入的書/ })).toBeVisible()
})

for (const slug of ['binary-search', 'quick-sort', 'dijkstra']) {
  test(`10. ${slug} 動畫可完整操作`, async ({ page }) => {
    const viz = await playViz(page, slug)
    const counter = viz.getByTestId('viz-counter')
    await viz.getByRole('button', { name: '隨機產生' }).click()
    await expect(counter).toBeVisible()
    await viz.getByRole('button', { name: '恢復範例' }).click()
    await expect(viz.getByRole('button', { name: '下一步' })).toBeEnabled()
  })
}

test('動畫會計算使用者自己的輸入', async ({ page }) => {
  await page.goto('/#/book/quick-sort')
  await page.getByRole('button', { name: '互動示範' }).click()
  const viz = page.getByTestId('viz')
  await viz.getByRole('textbox').first().fill('9, 4, 7, 1')
  await viz.getByRole('button', { name: '套用輸入' }).click()
  await viz.getByRole('slider', { name: '時間軸' }).press('End')
  await expect(viz.getByTestId('viz-explanation')).toContainText(/1[,、 ]+4[,、 ]+7[,、 ]+9|完成/)
})

test('深色模式與減少動態效果可正常使用', async ({ browser }) => {
  const c = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'dark' })
  const p = await c.newPage()
  await p.goto('http://localhost:4319/')
  await p.locator('[data-label=library]').click()
  await p.getByRole('button', { name: '進入中央圖書館' }).click()
  await expect(p).toHaveURL(/#\/library/)
  await c.close()
})

test('頁面載入途中開啟的搜尋面板不會被關閉', async ({ page }) => {
  let release = () => {}
  const gate = new Promise<void>((r) => { release = r })
  await page.route(/StudyPage.*\.js/, async (route) => { await gate; await route.continue() })
  await page.goto('/#/library')
  await page.getByRole('navigation', { name: '主要導覽' }).getByRole('link', { name: '書房' }).click()
  await expect(page).toHaveURL(/#\/study/)
  const results = await openSearch(page, 'dijkstra')
  release()
  await expect(page.getByRole('heading', { level: 1, includeHidden: true, name: /書房/ })).toBeAttached()
  await expect(results.getByRole('option').first()).toBeVisible()
  // 選擇結果後面板關閉
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/book\/dijkstra/)
  await expect(results).toBeHidden()
})

test('電腦科學相關館藏收在同一大類，可展開、瀏覽與篩選', async ({ page }) => {
  await page.goto('/#/library')
  const nav = page.getByRole('navigation', { name: '館藏' })
  await expect(nav.getByRole('link', { name: /作業系統/ })).toHaveCount(0)
  await nav.getByRole('button', { name: '展開或收合電腦科學' }).click()
  await expect(nav.getByRole('link', { name: /作業系統/ })).toBeVisible()
  await nav.getByRole('link', { name: /電腦科學/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: '電腦科學' })).toBeVisible()
  await expect(page.getByRole('region', { name: /人工智慧/ })).toBeAttached()
  await expect(page.getByRole('region', { name: /貓咪知識/ })).toHaveCount(0)
  // 清除篩選後仍留在這個大類
  await page.getByPlaceholder('篩選名稱、標籤或想法').fill('Mamba')
  await expect(page.getByRole('region')).toHaveCount(1)
  await page.getByRole('button', { name: '清除' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '電腦科學' })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: /資料結構/ }).first().click()
  await page.getByRole('navigation', { name: '麵包屑' }).getByRole('link', { name: '電腦科學' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '電腦科學' })).toBeVisible()
})
