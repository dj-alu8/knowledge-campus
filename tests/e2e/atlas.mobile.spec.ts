import { expect, test } from './helpers'

test('手機：知識地圖選國家、進入圖鑑與測驗', async ({ page }) => {
  await page.goto('/#/atlas')
  await expect(page.locator('canvas').first()).toBeVisible()
  await page.getByRole('combobox', { name: '搜尋國家、地區或標誌' }).fill('台灣')
  await page.getByRole('option', { name: /臺灣|台灣/ }).first().tap()
  const panel = page.getByTestId('country-panel')
  await expect(panel).toBeInViewport()
  await expect(panel.getByTestId('theme-value')).toContainText('靠右行駛')
  await page.getByRole('navigation', { name: '交通圖鑑導覽' }).getByText('測驗').tap()
  await page.getByRole('button', { name: /^開始/ }).tap()
  await page.getByRole('group', { name: '選項' }).getByRole('button').first().tap()
  await expect(page.getByText(/^答對了。|^答錯了/)).toBeVisible()
})
