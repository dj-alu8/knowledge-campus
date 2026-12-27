import type { Page } from '@playwright/test'
import { expect, openSearch, test } from './helpers'

const palette = (page: Page) => page.getByRole('dialog', { name: '搜尋全部館藏' })
const related = (page: Page) => page.getByTestId('cross-links')

test('全站搜尋：依館分組，方向鍵選擇、展開、Enter 跳轉、ESC 關閉', async ({ page }) => {
  await page.goto('/#/library')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await openSearch(page, '英國')
  const box = palette(page)
  for (const name of ['圖書館', '世界歷史博物館', '世界景觀', '交通圖鑑']) await expect(box.getByRole('group', { name })).toBeVisible()
  const traffic = box.getByRole('group', { name: '交通圖鑑' })
  await expect(traffic.getByRole('option')).toHaveCount(6)

  const selected = box.getByRole('option', { selected: true })
  const input = box.getByRole('combobox', { name: '搜尋知識' })
  const first = await selected.getAttribute('id')
  await expect(input).toHaveAttribute('aria-activedescendant', first!)
  await input.press('ArrowDown')
  await expect(selected).not.toHaveAttribute('id', first!)
  await input.press('ArrowUp')
  await expect(selected).toHaveAttribute('id', first!)

  // 「顯示其他」也是一個選項，用鍵盤就能展開
  const more = traffic.getByRole('option', { name: /^顯示其他 \d+ 筆$/ })
  for (let i = 0; i < 24 && (await more.getAttribute('aria-selected')) !== 'true'; i++) await input.press('ArrowDown')
  await expect(more).toHaveAttribute('aria-selected', 'true')
  await input.press('Enter')
  await expect(more).toHaveCount(0)
  expect(await traffic.getByRole('option').count()).toBeGreaterThan(6)

  await input.press('Escape')
  await expect(box).toHaveCount(0)
  await expect(page).toHaveURL(/#\/library$/)
})

test('全站搜尋：景觀、歷史與交通直接到地圖，標誌到書頁', async ({ page }) => {
  await page.goto('/#/library')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await openSearch(page, '巨石陣')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/atlas\/landmarks\?id=stonehenge$/)
  const panel = page.getByTestId('landmark-panel')
  await expect(panel.getByRole('heading', { level: 2, name: '巨石陣' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^巨石陣/ }).first()).toBeInViewport()

  // 已經在景觀地圖上，再搜尋另一個景點也要移過去
  await openSearch(page, '馬丘比丘')
  await palette(page).getByRole('group', { name: '世界景觀' }).getByRole('option', { name: /馬丘比丘/ }).first().click()
  await expect(panel.getByRole('heading', { level: 2, name: /馬丘比丘/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^馬丘比丘/ }).first()).toBeInViewport()

  await openSearch(page, '日本交通檔案')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/atlas\?c=JPN$/)
  await expect(page.getByTestId('country-panel')).toContainText('日本')

  await openSearch(page, '忽必烈')
  await palette(page).getByRole('group', { name: '世界歷史博物館' }).getByRole('option').first().click()
  await expect(page).toHaveURL(/#\/museum\?/)
  await expect(page.getByRole('complementary', { name: '歷史面板' })).toContainText('忽必烈')

  await openSearch(page, '停車再開（日本）')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/book\//)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('停車再開')
})

test('跨館連結：交通 → 景觀 → 歷史 → 景觀，雙向都找得到', async ({ page }) => {
  await page.goto('/#/atlas?c=GBR')
  await expect(related(page)).toContainText('世界景觀')
  await expect(related(page)).toContainText('世界歷史博物館')
  await expect(related(page)).toContainText('依今日國界歸類')
  // 內文提到英國的書稍後才出現
  await expect(related(page)).toContainText('提到這裡的書')
  await related(page).getByRole('link', { name: /^巨石陣/ }).click()

  await expect(page).toHaveURL(/#\/atlas\/landmarks\?id=stonehenge$/)
  await expect(related(page).getByRole('link', { name: /交通檔案/ })).toHaveAttribute('href', '#/atlas?c=GBR')
  const history = related(page).locator('a[href^="#/museum"]').first()
  const name = (await history.locator('span span').first().textContent())!
  await history.click()

  await expect(page).toHaveURL(/#\/museum\?/)
  const panel = page.getByRole('complementary', { name: '歷史面板' })
  await expect(panel.getByRole('heading', { level: 2 }).first()).toContainText(name)
  const all = related(page).getByRole('button', { name: /^顯示全部/ })
  for (const b of await all.all()) await b.click()
  await expect(related(page).getByRole('link', { name: /^巨石陣/ })).toBeVisible()
})

test('跨館連結：在地圖上快速換國家時，只保留最後選取的國家', async ({ page }) => {
  await page.goto('/#/atlas')
  // 底圖載入前搜尋框只找得到書，選了會離開地圖
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 })
  const search = page.getByRole('combobox', { name: '搜尋國家、地區或標誌' })
  for (const c of ['法國', '埃及', '日本']) { await search.fill(c); await search.press('Enter') }
  await expect(page).toHaveURL(/c=JPN/)
  const links = related(page)
  await expect(links.getByRole('link').first()).toBeVisible()
  await expect(links).not.toContainText('埃及')
  await expect(links).not.toContainText('法國')
})
