import type { Page } from '@playwright/test'
import { expect, test } from './helpers'

/** 模擬注音輸入法：組字過程逐步更新，最後送出國字 */
async function bopomofo(page: Page, steps: string[], result: string) {
  const cdp = await page.context().newCDPSession(page)
  for (const text of steps) {
    await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length })
    await page.waitForTimeout(60)
  }
  await cdp.send('Input.insertText', { text: result })
}

for (const [name, path, label] of [['圖書館', '/#/library', '篩選名稱、標籤或想法'], ['景觀地圖', '/#/atlas/landmarks', '搜尋景點或國家']] as const) test(`注音輸入時不重複：${name}`, async ({ page }) => {
  await page.goto(path)
  const input = page.getByPlaceholder(label)
  await input.click()
  await bopomofo(page, ['ㄕ', 'ㄕㄢ', '山'], '山')
  await expect(input).toHaveValue('山')
  await bopomofo(page, ['ㄏ', 'ㄏㄜ', 'ㄏㄜˊ', '河'], '河')
  await expect(input).toHaveValue('山河')
  await expect(page).toHaveURL(/q=%E5%B1%B1%E6%B2%B3/)
  // 組字以外的操作照常
  await input.press('Backspace')
  await expect(page).toHaveURL(/q=%E5%B1%B1(&|$)/)
  await input.pressSequentially('abcdef', { delay: 10 })
  await expect(input).toHaveValue('山abcdef')
  // 網址由別處改變時跟著更新
  await page.evaluate(() => { location.hash = location.hash.replace(/q=[^&]*/, 'q=xyz') })
  await expect(input).toHaveValue('xyz')
  await input.fill('')
  await expect(page).not.toHaveURL(/q=/)
})
