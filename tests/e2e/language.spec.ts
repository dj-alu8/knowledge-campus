import { expect, playVizEnglish, switchToEnglish, test } from './helpers'

const HAN = /[\u3400-\u9fff]/

test('切換為英文後仍在原頁，重新整理後保留，並可切回中文', async ({ page }) => {
  await page.goto('/#/book/binary-search')
  await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
  await switchToEnglish(page)
  await expect(page).toHaveURL(/#\/book\/binary-search/)
  await expect(page.getByRole('heading', { level: 1, name: 'Binary Search' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Binary Search' })).toBeVisible()
  await page.getByRole('button', { name: '切換為中文' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: '二分搜尋' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
})

test('英文模式下主要頁面與書籍沒有殘留中文', async ({ page }) => {
  await page.goto('/')
  await switchToEnglish(page)
  for (const path of ['/', '/atlas/landmarks?id=grand-canyon', '/atlas/landmarks?view=list', '/library/world-landmarks', '/book/grand-canyon', '/library', '/library?domain=algorithm', '/library/algorithm', '/book/dijkstra', '/book/tarjan-scc', '/study', '/quiz', '/studio', '/studio/new', '/studio/import', '/studio/collections', '/studio/tags', '/studio/edit/kmp', '/library/world-history', '/book/roman-empire', '/museum', '/museum?region=japan&y=1550', '/museum?e=black-death', '/museum/compare', '/museum/graph/world-war-i', '/museum/sources', '/studio/new?type=historical-event', '/library/world-traffic', '/atlas', '/atlas?c=TWN', '/atlas?c=GBR&theme=stop', '/atlas/signs', '/atlas/signs?same=stop', '/atlas/signals', '/atlas/markings', '/atlas/country/USA', '/atlas/country/TWN', '/atlas/compare', '/atlas/compare?mode=sign', '/atlas/compare?mode=signal', '/atlas/compare?mode=marking', '/atlas/sources', '/arena', '/book/sign-jp-330', '/studio/new?type=traffic-sign']) {
    await page.goto(`/#${path}`)
    await expect(page.getByRole('heading').first()).toBeAttached()
    if (path.startsWith('/book')) await page.getByRole('button', { name: 'Expand all' }).click()
    await page.waitForLoadState('networkidle')
    const left = await page.evaluate((re) => {
      const out: string[] = []
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const texts = n instanceof Element
          ? ['aria-label', 'title', 'placeholder', 'alt'].map((a) => n.getAttribute(a) ?? '')
          : [n.nodeValue ?? '']
        const el = n instanceof Element ? n : n.parentElement!
        if (!el.closest('[lang="zh-Hant"], [data-original-name], script, style')) out.push(...texts.filter((t) => new RegExp(re).test(t)))
      }
      return out
    }, HAN.source)
    expect(left, path).toEqual([])
  }
  await page.goto('/#/studio')
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText('CampusContent Studio')
})

test('英文搜尋可用英文內文或中文書名找到書', async ({ page }) => {
  // 不從圖書館開始：Playwright 的無障礙快照要走訪背後上千本書的封面，有時超過 15 秒
  await page.goto('/#/study')
  await switchToEnglish(page)
  for (const query of ['Dijkstra', '最短路徑']) {
    await page.keyboard.press('Control+k')
    await page.getByRole('combobox').fill(query)
    await expect(page.getByRole('option', { name: /Dijkstra/ }).first()).toBeVisible()
    await page.keyboard.press('Escape')
  }
})

test('英文模式操作動畫', async ({ page }) => {
  await page.goto('/')
  await switchToEnglish(page)
  await playVizEnglish(page, 'quick-sort')
})

test('筆記跨語言共用；尚未儲存的文字在切換前會先確認', async ({ page }) => {
  await page.goto('/#/book/kmp')
  await page.getByRole('tab', { name: /筆記/ }).click()
  const box = page.getByPlaceholder('寫下你的理解或疑問…')
  await box.fill('共用的筆記')
  await page.getByRole('button', { name: 'Switch to English' }).first().click()
  const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'))
  await expect(dialog).toContainText('尚未儲存')
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(box).toHaveValue('共用的筆記')
  await page.getByRole('button', { name: '儲存筆記' }).click()
  await switchToEnglish(page)
  await page.getByRole('tab', { name: /Notes/ }).click()
  await expect(page.getByText('共用的筆記')).toBeVisible()
})

test('編輯器切換語言不會遺失剛輸入的草稿，只有中文的書會提示', async ({ page }) => {
  await page.goto('/#/studio/new')
  await page.getByLabel('名稱（必填）').fill('我的中文書')
  await page.getByLabel('英文名稱').fill('My Chinese Book')
  await page.getByLabel('一句話核心想法').fill('這是一本只有中文內容的書')
  await page.getByRole('button', { name: '建立並上架' }).click()
  await expect(page).toHaveURL(/#\/book\//)
  await page.getByRole('link', { name: '編輯這本書' }).click()
  await expect(page).toHaveURL(/#\/studio\/edit\//)
  // 輸入後立刻切換，不等自動儲存
  await page.getByLabel('章節內容（Markdown）').fill('剛剛輸入、還沒自動儲存的內容')
  await switchToEnglish(page)
  await expect(page.getByLabel('Chapter content (Markdown)')).toHaveValue('剛剛輸入、還沒自動儲存的內容')
  await page.getByRole('button', { name: 'Publish changes' }).click()
  await expect(page.getByRole('button', { name: 'Publish changes' })).toBeDisabled()
  await page.goto('/#/book/my-chinese-book')
  await expect(page.getByText('This book is only available in Chinese for now.')).toBeVisible()
})
