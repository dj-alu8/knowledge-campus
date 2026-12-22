import { expect, test } from './helpers'

test('手機：博物館可操作地圖與面板', async ({ page }) => {
  await page.goto('/#/museum?region=taiwan&y=1700')
  await expect(page.locator('canvas').first()).toBeVisible()
  await page.getByRole('button', { name: /查看「台灣」/ }).tap()
  const panel = page.getByRole('complementary', { name: '歷史面板' })
  await expect(panel).toBeInViewport()
  await panel.getByRole('button', { name: /^清治時期/ }).tap()
  await expect(page.getByRole('textbox', { name: '範圍開始' })).toHaveValue('1683')
  await page.getByRole('button', { name: '單一時間點' }).tap()
  await page.getByRole('button', { name: '下一個事件' }).tap()
  await expect(page.getByTestId('current-year')).not.toHaveText('1789 年')
})
