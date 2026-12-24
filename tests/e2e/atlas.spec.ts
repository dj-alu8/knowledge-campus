import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { expect, openSearch, switchToEnglish, test } from './helpers'

const ready = async (page: Page) => {
  await expect(page.getByRole('button', { name: '放大', exact: true })).toBeVisible()
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 })
}
/** 地圖中心與縮放（世界座標） */
const view = (page: Page) => page.evaluate(() => {
  const map = document.querySelector('[role=application]')!
  const pins = [...map.querySelectorAll<HTMLElement>('div')].find((x) => x.style.getPropertyValue('--k'))!
  const k = Number(pins.style.getPropertyValue('--k'))
  const [x, y] = pins.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number)
  return { k, x: (map.clientWidth / 2 - x) / k, y: (map.clientHeight / 2 - y) / k }
})

test('世界知識地圖：從校園進入，切換主題、搜尋國家並比較', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-label=atlas]').click()
  await page.getByTestId('building-preview').getByRole('button', { name: /^進入/ }).click()
  await expect(page).toHaveURL(/#\/atlas/)
  await ready(page)
  const legend = page.getByTestId('legend')
  await expect(legend.getByRole('button', { name: /^靠左行駛/ })).toBeVisible()
  await expect(legend).toContainText('沒有資料')
  const search = page.getByRole('combobox', { name: '搜尋國家、地區或標誌' })
  await search.fill('日本')
  await page.getByRole('option', { name: /日本/ }).first().click()
  const panel = page.getByTestId('country-panel')
  await expect(panel.getByRole('heading', { name: '日本' })).toBeVisible()
  await expect(panel.getByTestId('theme-value')).toContainText('靠左行駛')
  await panel.getByRole('button', { name: '加入比較' }).click()
  await page.getByLabel('地圖主題').selectOption({ label: '速度單位' })
  await expect(panel.getByTestId('theme-value')).toContainText('km/h')
  await search.fill('英國')
  await page.getByRole('option', { name: /英國/ }).first().click()
  await expect(panel.getByTestId('theme-value')).toContainText('mph')
  await panel.getByRole('button', { name: '加入比較' }).click()
  await page.getByTestId('compare-tray').getByRole('link', { name: '比較' }).click()
  const table = page.getByTestId('compare-table')
  await expect(table).toContainText('日本')
  await expect(table).toContainText('英國')
  await expect(page.getByTestId('difference-summary')).toContainText('速度單位')
})

test('畫面重繪前連續操作，前一個選擇不會被蓋掉', async ({ page }) => {
  await page.goto('/#/atlas?c=JPN')
  await ready(page)
  await expect(page.getByTestId('country-panel').getByRole('button', { name: '加入比較' })).toBeVisible()
  await page.evaluate(() => {
    const click = [...document.querySelectorAll<HTMLButtonElement>('[data-testid=country-panel] button')].find((b) => b.textContent === '加入比較')!
    const theme = document.querySelector<HTMLSelectElement>('select[aria-label=地圖主題]')!
    click.click()
    theme.value = 'unit'
    theme.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(page.getByTestId('theme-value')).toContainText('km/h')
  await expect(page.getByTestId('compare-tray')).toContainText('日本')
})

test('年份只在有可靠紀錄的主題出現，瑞典 1967 年前後不同', async ({ page }) => {
  await page.goto('/#/atlas?c=SWE&y=1960')
  await ready(page)
  await expect(page.getByTestId('theme-value')).toContainText('靠左行駛')
  await page.goto('/#/atlas?c=SWE&y=1970')
  await expect(page.getByTestId('theme-value')).toContainText('靠右行駛')
  await page.getByLabel('地圖主題').selectOption({ label: '速度單位' })
  await expect(page.getByRole('button', { name: /過去年份|回到現行/ })).toHaveCount(0)
})

test('切換知識圖層時保留地圖位置與縮放', async ({ page }) => {
  await page.goto('/#/atlas')
  await ready(page)
  await page.waitForTimeout(300)
  const start = await view(page)
  await page.getByRole('button', { name: '放大', exact: true }).click()
  await page.getByRole('button', { name: '放大', exact: true }).click()
  await page.waitForTimeout(900)
  const before = await view(page)
  expect(before.k).toBeGreaterThan(start.k)
  await page.getByRole('button', { name: /^知識圖層/ }).click()
  await page.getByRole('link', { name: /^歷史/ }).click()
  await expect(page).toHaveURL(/#\/museum/)
  await ready(page)
  await page.waitForTimeout(300)
  const after = await view(page)
  expect(after.k).toBeCloseTo(before.k, 1)
  expect(Math.abs(after.x - before.x)).toBeLessThan(2)
  expect(Math.abs(after.y - before.y)).toBeLessThan(2)
})

test('標誌圖鑑：篩選、閱讀，並看其他國家怎麼表示', async ({ page }) => {
  await page.goto('/#/atlas/signs')
  const grid = page.getByTestId('sign-grid')
  await page.getByRole('combobox', { name: /^國家/ }).selectOption('JPN')
  await page.getByRole('textbox', { name: '搜尋' }).fill('330')
  await expect(grid.getByRole('link').first()).toContainText('日本330')
  await grid.getByRole('link').first().click()
  await expect(page.getByTestId('traffic-card')).toContainText('330')
  await page.getByTestId('other-countries').getByRole('link', { name: /^全部/ }).click()
  await expect(page).toHaveURL(/same=/)
  await page.getByRole('link', { name: '並排比較' }).click()
  await expect(page.getByTestId('compare-table')).toBeVisible()
  const list = await openSearch(page, '停車再開')
  await expect(list.getByRole('option').first()).toBeVisible()
})

test('號誌模擬器：逐步與播放，並標明是示範時間', async ({ page }) => {
  await page.goto('/#/atlas/signals?country=GBR')
  const player = page.getByTestId('signal-player').first()
  const label = player.getByTestId('phase-label')
  const first = await label.innerText()
  await player.getByRole('button', { name: '下一步' }).click()
  await expect(label).not.toHaveText(first)
  await player.getByRole('button', { name: '上一步' }).click()
  await expect(label).toHaveText(first)
  await player.getByRole('button', { name: '播放' }).click()
  await expect(label).not.toHaveText(first, { timeout: 15_000 })
  await player.getByRole('button', { name: '暫停' }).click()
  await expect(page.locator('main')).toContainText('示範')
})

test('交通測驗：作答、解說、正確率與錯題本', async ({ page }) => {
  await page.goto('/#/arena?mode=marking-meaning')
  await page.getByRole('button', { name: /^開始/ }).click()
  const seen: boolean[] = []
  for (let i = 0; i < 40 && await page.getByTestId('quiz-question').isVisible(); i++) {
    const options = page.getByRole('group', { name: '選項' }).getByRole('button')
    await options.first().click()
    seen.push((await options.first().getAttribute('data-right')) === 'true')
    await expect(page.getByText(/^答對了。|^答錯了/)).toBeVisible()
    await page.getByRole('button', { name: /^下一題|^看結果/ }).click()
  }
  const right = seen.filter(Boolean).length
  await expect(page.getByTestId('quiz-result')).toContainText(`答對 ${right} / ${seen.length} 題`)
  await page.getByRole('button', { name: '回到競技場' }).click()
  await page.reload()
  await expect(page.getByTestId('accuracy')).toContainText(`答過 ${seen.length} 次`)
  await expect(page.getByRole('button', { name: `重做錯題（${seen.length - right}）` })).toBeVisible()
})

test('在內容工作室新增國家後，地圖、國家頁面與比較自動更新', async ({ page }) => {
  await page.goto('/#/studio/new?type=traffic-profile&country=FIN')
  await page.getByLabel('名稱（必填）').fill('芬蘭交通')
  await page.getByLabel('英文名稱').fill('Finland Traffic')
  await page.getByLabel('一句話核心想法').fill('只為測試而寫的檔案')
  await page.getByTestId('traffic-fields').getByRole('combobox', { name: /^速度單位/ }).selectOption('km/h')
  await page.getByRole('button', { name: '建立並上架' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '芬蘭交通' })).toBeVisible()
  await expect(page.getByTestId('traffic-card')).toContainText('待查證')
  await page.goto('/#/atlas?c=FIN&theme=unit')
  await ready(page)
  await expect(page.getByTestId('theme-value')).toContainText('km/h')
  await page.getByRole('link', { name: '完整交通檔案' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('芬蘭')
  await page.goto('/#/atlas/compare?c=FIN,TWN')
  await expect(page.getByTestId('compare-table')).toContainText('芬蘭')
})

test('交通資料可匯出 JSON，修改後批次匯入', async ({ page }) => {
  await page.goto('/#/studio/data')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^匯出全部交通資料/ }).click()])
  const text = await readFile((await download.path())!, 'utf8')
  const data = JSON.parse(text) as { books: ({ id: string; slug: string; title: string; type: string; relations: unknown[] })[] }
  expect(data.books.length).toBeGreaterThan(900)
  const signs = data.books.filter((b) => b.type === 'traffic-sign').slice(0, 2)
  const books = signs.map((b, i) => ({ ...b, id: `test-sign-${i}`, slug: `test-sign-${i}`, title: `測試標誌 ${i}`, relations: [] }))
  await page.goto('/#/studio/import')
  await page.locator('input[type=file]').setInputFiles({ name: 'signs.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...data, books })) })
  await page.getByRole('button', { name: '匯入 2 本' }).click()
  await expect(page).not.toHaveURL(/import/)
  await page.goto('/#/atlas/signs?q=測試標誌')
  await expect(page.getByTestId('sign-grid').getByRole('link')).toHaveCount(2)
})

test('世界知識地圖英文介面', async ({ page }) => {
  await page.goto('/#/atlas?c=GBR')
  await switchToEnglish(page)
  await expect(page.getByTestId('theme-value')).toContainText('Drives on the left')
  await page.getByRole('link', { name: 'Full traffic profile' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'United Kingdom' })).toBeVisible()
})

test('景觀地圖：篩選、搜尋、看清單，從標記進入書籍再回到地圖', async ({ page }) => {
  await page.goto('/#/atlas')
  await ready(page)
  await page.getByRole('button', { name: /^知識圖層/ }).click()
  await page.getByRole('link', { name: /^景觀/ }).click()
  await expect(page).toHaveURL(/#\/atlas\/landmarks/)
  await ready(page)
  const count = page.getByTestId('landmark-count')
  await expect(count).toHaveText(/^\d{3} 個景點$/)
  const legend = page.getByTestId('legend')
  await legend.getByRole('button', { name: /^火山與地熱/ }).click()
  await expect(count).toHaveText(/^\d{1,2} 個景點$/)
  await page.getByRole('searchbox', { name: '搜尋景點或國家' }).fill('富士')
  await expect(count).toHaveText('1 個景點')
  await page.getByRole('button', { name: /^富士山/ }).click()
  const panel = page.getByTestId('landmark-panel')
  await expect(panel.getByRole('heading', { name: '富士山' })).toBeVisible()
  await panel.getByRole('link', { name: '讀它的成因' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '富士山' })).toBeVisible()
  await page.getByTestId('landmark-card').getByRole('link', { name: '在地圖上看' }).click()
  await expect(panel.getByRole('heading', { name: '富士山' })).toBeVisible()
  await page.getByRole('button', { name: '關閉面板' }).click()
  await page.getByLabel('洲', { exact: true }).selectOption({ label: '非洲' })
  await page.getByRole('button', { name: '看清單' }).click()
  await expect(page.getByTestId('landmark-list')).toContainText('維多利亞瀑布')
  await expect(page.getByTestId('landmark-list')).not.toContainText('富士山')
  await page.getByRole('button', { name: '清除篩選' }).click()
  await expect(count).toHaveText(/^\d{3} 個景點$/)
})
