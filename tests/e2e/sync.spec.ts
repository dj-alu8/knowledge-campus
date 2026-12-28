import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { strFromU8, unzipSync } from 'fflate'
import { expect, quickAdd, test } from './helpers'

const signIn = async (page: Page, username: string, create: boolean) => {
  await page.goto('/#/account')
  if (create) await page.getByRole('button', { name: '建立新帳號' }).click()
  await page.getByLabel('帳號名稱').fill(username)
  await page.getByLabel('密碼', { exact: true }).fill('pass1234')
  if (create) await page.getByLabel('再輸入一次密碼').fill('pass1234')
  await page.getByRole('button', { name: create ? '建立帳號並登入' : '登入', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()
}
/** 書籍列表有一千多本，逐一比對名稱很慢；同步狀態在工作室的每一頁都有，改用內容少的頁面 */
const synced = async (page: Page) => {
  await page.goto('/#/studio/trash')
  const s = page.getByTestId('sync-status')
  await s.getByRole('button', { name: '立即同步' }).click()
  await expect(s).toHaveAttribute('data-phase', 'idle')
  await expect(s).toHaveAttribute('data-pending', '0')
}
/** 在書籍列表只顯示自己的書，再開啟編輯 */
const own = async (page: Page) => {
  await page.goto('/#/studio')
  await page.getByPlaceholder('搜尋書籍').fill('版本')
}
const edit = async (page: Page) => {
  await page.goto('/#/book/synced-book')
  await expect(page.getByRole('heading', { level: 1, name: book.title })).toBeVisible()
  const id = await page.evaluate(async () => {
    const dbs = (await indexedDB.databases()).map((d) => d.name!).filter((n) => n.startsWith('knowledge-campus@'))
    return new Promise<string>((resolve) => { const o = indexedDB.open(dbs[0]); o.onsuccess = () => { const r = o.result.transaction('books').objectStore('books').getAllKeys(); r.onsuccess = () => { o.result.close(); resolve(String(r.result[0])) } } })
  })
  await page.goto(`/#/studio/edit/${id}`)
  await expect(page.getByRole('tab', { name: '基本資料' })).toBeVisible()
}
/** 編輯目前開啟的書名並發布 */
const rename = async (page: Page, title: string) => {
  await page.getByRole('tab', { name: '基本資料' }).click()
  await page.getByLabel(/^名稱/).first().fill(title)
  await page.getByRole('button', { name: '發布變更' }).click()
  await expect(page.getByText(`《${title}》已發布`)).toBeVisible()
}
const book = { title: '同步測試書', english: 'Synced Book', idea: '測試', collection: '演算法', shelf: '排序' }

test('同步：訪客的書可併入帳號，出現在另一台裝置；兩邊都改時保留衝突副本', async ({ page, browser }) => {
  test.slow()
  const username = `sync${Date.now().toString(36)}`
  await quickAdd(page, book)
  await signIn(page, username, true)
  // 訪客的書不會自動搬進帳號
  const offer = page.getByRole('complementary', { name: '訪客書籍' })
  await expect(offer).toContainText('1 本')
  await offer.getByRole('button', { name: '併入帳號' }).click()
  await expect(offer).toBeHidden()
  await synced(page)

  const other = await browser.newContext()
  const phone = await other.newPage()
  await signIn(phone, username, false)
  await phone.goto('/#/book/synced-book')
  await expect(phone.getByRole('heading', { level: 1, name: book.title })).toBeVisible()

  // 手機離線修改，電腦同時也改
  await edit(phone)
  await phone.route('**/api/**', (r) => r.abort())
  await rename(phone, '手機的版本')
  await edit(page)
  await rename(page, '電腦的版本')
  await synced(page)
  await phone.unroute('**/api/**')
  await synced(phone)
  await own(phone)
  await expect(phone.getByRole('link', { name: '電腦的版本', exact: true })).toBeVisible()
  await expect(phone.getByRole('link', { name: '手機的版本（衝突副本）', exact: true })).toBeVisible()
  await synced(page)
  await own(page)
  await expect(page.getByRole('link', { name: '手機的版本（衝突副本）', exact: true })).toBeVisible()

  // 登出後是訪客：看得到訪客自己的書，看不到帳號的版本
  await page.goto('/#/account')
  await page.getByRole('button', { name: '登出', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: '登入' })).toBeVisible()
  await page.goto('/#/book/synced-book')
  await expect(page.getByRole('heading', { level: 1, name: book.title })).toBeVisible()
  await other.close()
})

test('沒有伺服器時：不送出帳號或同步請求，工作室照常使用', async ({ page }) => {
  const calls: string[] = []
  // 模擬 GitHub Pages：api/session 得到 HTML
  await page.route('**/api/**', (r) => { calls.push(new URL(r.request().url()).pathname); return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }) })
  const scripts: string[] = []
  page.on('request', (r) => { if (r.url().includes('library-sync')) scripts.push(r.url()) })
  await quickAdd(page, book)
  await page.goto('/#/studio/data')
  await expect(page.getByRole('checkbox', { name: new RegExp(book.title) })).toBeChecked()
  await expect(page.getByTestId('sync-status')).toHaveCount(0)
  await expect(page.getByTestId('account-button')).toHaveCount(0)
  expect([...new Set(calls)]).toEqual(['/api/session'])
  expect(scripts).toEqual([])
})

test('備份提醒、差異預覽與完整覆蓋、匯出 Repo ZIP', async ({ page }) => {
  test.slow()
  await quickAdd(page, book)
  await page.goto('/#/studio/trash')
  const reminder = page.getByRole('complementary', { name: '備份提醒' })
  await expect(page.getByRole('heading', { level: 1, name: '回收桶' })).toBeVisible()
  await expect(reminder).toHaveCount(0)
  await page.goto('/#/studio/data')
  let download = page.waitForEvent('download')
  await page.getByRole('button', { name: '下載備份' }).click()
  const buffer = await readFile(await (await download).path())

  download = page.waitForEvent('download')
  await page.getByRole('button', { name: /^匯出為 Repo 格式/ }).click()
  const zip = unzipSync(await readFile(await (await download).path()))
  expect(Object.keys(zip)).toHaveLength(1)
  const [path] = Object.keys(zip)
  expect(path).toMatch(/^content\/books\/u-synced-book-[a-z0-9]+\/book\.md$/)
  expect(strFromU8(zip[path])).toContain(`id: ${path.split('/')[2]}`)

  // 備份之後又改了超過 5 筆
  await page.goto('/#/studio/import')
  const more = Array.from({ length: 6 }, (_, i) => ({ id: `extra-${i}`, title: `額外 ${i}`, type: 'concept' }))
  await page.locator('input[type=file]').setInputFiles({ name: 'more.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(more)) })
  await expect(page.getByRole('region', { name: '匯入預覽' })).toContainText('新增 6 本、覆蓋 0 本、略過 0 本')
  await page.getByRole('button', { name: '匯入 6 本' }).click()
  await page.goto('/#/studio/trash')
  await expect(reminder).toContainText('有 6 筆修改還沒有備份')
  await reminder.getByRole('button', { name: '7 天後再提醒' }).click()
  await expect(reminder).toHaveCount(0)

  await page.goto('/#/studio/import')
  await page.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer })
  const summary = page.getByTestId('restore-summary')
  await expect(summary).toContainText('新增 0 筆、覆蓋 0 筆、刪除 0 筆')
  await page.getByRole('radio', { name: /完整覆蓋/ }).check()
  await expect(summary).toContainText('刪除 6 筆')
  download = page.waitForEvent('download')
  await page.getByRole('button', { name: '下載目前資料並完整覆蓋' }).click()
  expect((await download).suggestedFilename()).toMatch(/^knowledge-campus-before-restore-/)
  await page.getByRole('dialog').getByRole('button', { name: '完整覆蓋' }).click()
  await expect(page).toHaveURL(/#\/studio$/)
  await page.getByRole('button', { name: /^自己建立/ }).click()
  await expect(page.getByRole('link', { name: /^編輯 / })).toHaveCount(1)
})
