import { expect, test as base, type Page } from '@playwright/test'

/** 每個測試都監看主控台；出現未預期的錯誤就失敗 */
export const test = base.extend<{ guard: void }>({
  guard: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})
export { expect }

export async function openSearch(page: Page, query: string) {
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: '搜尋知識' }).fill(query)
  return page.getByRole('listbox', { name: '搜尋結果' })
}

/** 用「快速新增」建立一本書，回到閱讀頁 */
export async function quickAdd(page: Page, o: { title: string; english: string; idea: string; collection: string; shelf: string }) {
  await page.goto('/#/studio/new')
  await page.getByLabel('名稱（必填）').fill(o.title)
  await page.getByLabel('英文名稱').fill(o.english)
  await page.getByLabel('一句話核心想法').fill(o.idea)
  await page.getByRole('checkbox', { name: `放入館藏 ${o.collection}` }).check()
  await page.getByRole('checkbox', { name: o.shelf, exact: true }).check()
  await page.getByRole('button', { name: '建立並上架' }).click()
  await expect(page).toHaveURL(/#\/book\//)
  await expect(page.getByRole('heading', { level: 1, name: o.title })).toBeVisible()
}

export async function playViz(page: Page, slug: string) {
  await page.goto(`/#/book/${slug}`)
  await page.getByRole('button', { name: '互動示範' }).click()
  const viz = page.getByTestId('viz')
  await expect(viz).toBeVisible()
  const counter = viz.getByTestId('viz-counter')
  const text = viz.getByTestId('viz-explanation')
  const start = await counter.innerText()
  const firstText = await text.innerText()

  await viz.getByRole('button', { name: '下一步' }).click()
  await expect(counter).not.toHaveText(start)
  await expect(text).not.toHaveText(firstText)
  await viz.getByRole('button', { name: '上一步' }).click()
  await expect(counter).toHaveText(start)

  await viz.getByRole('button', { name: '播放', exact: true }).click()
  await expect(counter).not.toHaveText(start, { timeout: 10_000 })
  const pause = viz.getByRole('button', { name: '暫停' })
  if (await pause.isVisible()) await pause.click()
  await viz.getByRole('button', { name: '重新開始' }).click()
  await expect(counter).toHaveText(start)

  await viz.getByRole('slider', { name: '時間軸' }).press('End')
  await expect(viz.getByRole('button', { name: '下一步' })).toBeDisabled()
  return viz
}

export async function switchToEnglish(page: Page) {
  await page.getByRole('button', { name: 'Switch to English' }).first().click()
  await expect(page.getByRole('button', { name: '切換為中文' }).first()).toBeVisible()
}

export async function playVizEnglish(page: Page, slug: string) {
  await page.goto(`/#/book/${slug}`)
  await page.getByRole('button', { name: 'Interactive demo' }).click()
  const viz = page.getByTestId('viz')
  const counter = viz.getByTestId('viz-counter')
  const start = await counter.innerText()
  await viz.getByRole('button', { name: 'Next step' }).click()
  await expect(counter).not.toHaveText(start)
  await viz.getByRole('slider', { name: 'Timeline' }).press('End')
  await expect(viz.getByRole('button', { name: 'Next step' })).toBeDisabled()
  expect(await viz.innerText()).not.toMatch(/[\u3400-\u9fff]/)
}
