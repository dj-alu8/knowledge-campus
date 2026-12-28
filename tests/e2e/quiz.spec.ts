import type { Page } from '@playwright/test'
import { expect, test } from './helpers'

const deck = (page: Page, name: string) => page.getByRole('button', { name: `開始${name}` })
const open = async (page: Page) => {
  await page.goto('/#/quiz')
  await expect(page.getByRole('heading', { level: 1, name: '知識小測驗' })).toBeVisible()
}

test('小測驗：靠左靠右快問快答，紀錄正確率與錯題集，錯題可以重做', async ({ page }) => {
  await page.goto('/#/study')
  await page.getByRole('link', { name: /知識小測驗/ }).click()
  await deck(page, '靠左還是靠右').click()
  let right = 0, total = 0
  const heading = page.getByTestId('quiz-question').getByRole('heading', { level: 1 })
  while (await page.getByTestId('quiz-question').isVisible()) {
    const title = await heading.textContent()
    // 一律用鍵盤選靠左：有對有錯
    await page.keyboard.press('ArrowLeft')
    total++
    const next = page.getByRole('button', { name: /^下一題|^看結果/ })
    await expect(page.getByText(/^答對了。|^答錯了/)).toBeVisible()
    if (await next.isVisible()) await next.click()
    else {
      right++
      // 答對自動換題
      // 一次讀完畫面：分兩次讀時，最後一題可能剛好在中間換成結果頁
      await expect.poll(async () => (await heading.allTextContents())[0] !== title).toBe(true)
      await expect(page.getByTestId('quiz-question').or(page.getByTestId('quiz-result'))).toBeVisible()
    }
  }
  expect(total).toBe(12)
  await expect(page.getByTestId('quiz-result')).toContainText(`答對 ${right} / 12 題`)
  await page.getByRole('button', { name: '回到小測驗' }).click()
  await page.reload()
  await expect(page.getByTestId('accuracy')).toContainText('答過 12 次')
  await expect(page.getByTestId('wrong-list').getByRole('listitem')).toHaveCount(12 - right)
  await page.getByTestId('deck-side').getByRole('button', { name: `重做錯題（${12 - right}）` }).click()
  // 錯題都是靠右的國家
  await page.getByRole('group', { name: '選項' }).getByRole('button', { name: '靠右' }).click()
  await expect(page.getByText(/^答對了。/)).toBeVisible()
  await page.getByRole('button', { name: '結束', exact: true }).click()
  await expect(page.getByTestId('wrong-list').getByRole('listitem')).toHaveCount(11 - right)
  // 競技場的交通正確率不受影響
  await page.goto('/#/arena')
  await expect(page.getByText('作答後，這裡會顯示正確率與錯題。')).toBeVisible()
})

for (const [id, name] of [['heritage', '世界遺產配對'], ['boundary', '歷史疆界配對']]) test(`小測驗：${name}`, async ({ page }) => {
  await open(page)
  await deck(page, name).click()
  const pictures = page.getByRole('group', { name: '圖片' }).getByRole('button'), names = page.getByRole('group', { name: '名稱' })
  await expect(pictures).toHaveCount(4)
  if (id === 'heritage') for (const img of await pictures.locator('img').all()) await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0)
  const keys = await pictures.evaluateAll((l) => l.map((e) => e.getAttribute('data-key')!))
  // 第一張先配錯：不算分，但可以繼續
  await pictures.nth(0).click()
  await names.locator(`[data-key="${keys[1]}"]`).click()
  await expect(page.getByText(/再試一次/)).toBeVisible()
  for (const k of keys) {
    await page.getByRole('group', { name: '圖片' }).locator(`[data-key="${k}"]`).click()
    await names.locator(`[data-key="${k}"]`).click()
    await expect(page.getByText(/^配對成功/)).toBeVisible()
  }
  await expect(page.getByRole('button', { name: /^下一組|^看結果/ })).toBeVisible()
  await page.getByRole('button', { name: '結束', exact: true }).click()
  await expect(page.getByTestId('accuracy')).toContainText('答過 4 次，正確率 75%')
  await expect(page.getByTestId('wrong-list').getByRole('listitem')).toHaveCount(1)
})

test('小測驗：標誌辨識與競技場共用紀錄；內部代碼不出現在畫面上', async ({ page }) => {
  await open(page)
  await deck(page, '交通標誌辨識').click()
  await page.getByRole('group', { name: '選項' }).getByRole('button').first().click()
  await expect(page.getByText(/^答對了。|^答錯了/)).toBeVisible()
  await page.getByRole('button', { name: '結束', exact: true }).click()
  await expect(page.getByTestId('accuracy')).toContainText('答過 1 次')
  await expect(page.locator('main')).not.toContainText(/sign-meaning|driving-side|heritage-match/)
  await page.goto('/#/arena')
  await expect(page.getByTestId('accuracy')).toContainText('答過 1 次')
})
