import type { Page } from '@playwright/test'
import { expect, test } from './helpers'

async function register(page: Page, username: string, password: string) {
  await page.goto('/#/account')
  await page.getByRole('button', { name: '建立新帳號' }).click()
  await page.getByLabel('帳號名稱').fill(username)
  await page.getByLabel('密碼', { exact: true }).fill(password)
  await page.getByLabel('再輸入一次密碼').fill(password)
  await page.getByRole('button', { name: '建立帳號並登入' }).click()
  await expect(page.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()
}

test('帳號：讀書紀錄跟著帳號走，換一個瀏覽器登入也看得到', async ({ page, browser }) => {
  const username = `reader${Date.now().toString(36)}`
  // 訪客時看得到登入入口
  await page.goto('/#/study')
  await page.getByTestId('account-button').first().click()
  await expect(page.getByRole('heading', { level: 1, name: '登入' })).toBeVisible()

  await register(page, username, 'pass1234')
  await page.goto('/#/book/merge-sort')
  await page.getByRole('button', { name: '收藏', exact: true }).first().click()
  await page.getByRole('button', { name: '標記為已讀' }).first().click()
  await expect(page.getByRole('progressbar', { name: '閱讀進度' }).first()).not.toHaveAttribute('aria-valuenow', '0')

  // 另一台裝置：先是訪客，看不到這份紀錄；登入後就有
  const other = await browser.newContext()
  const phone = await other.newPage()
  await phone.goto('/#/history')
  await expect(phone.getByText('還沒有打開過任何一本書')).toBeVisible()
  await phone.goto('/#/account')
  await phone.getByLabel('帳號名稱').fill(username)
  await phone.getByLabel('密碼', { exact: true }).fill('wrong-password')
  await phone.getByRole('button', { name: '登入', exact: true }).click()
  await expect(phone.getByRole('alert')).toHaveText('帳號或密碼不正確')
  await phone.getByLabel('密碼', { exact: true }).fill('pass1234')
  await phone.getByRole('button', { name: '登入', exact: true }).click()
  await expect(phone.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()
  await phone.getByRole('link', { name: '查看讀書紀錄' }).click()
  const list = phone.getByRole('list', { name: '讀過的書' })
  await expect(list.getByRole('link', { name: '合併排序' })).toBeVisible()
  await expect(list).toContainText('最近讀到')
  await phone.goto('/#/book/merge-sort')
  await expect(phone.getByRole('button', { name: '取消收藏' }).first()).toBeVisible()

  // 在第二台裝置留下的筆記，回到第一台後會自動出現
  await phone.getByRole('tab', { name: /筆記/ }).click()
  await phone.getByPlaceholder('寫下你的理解或疑問…').fill('兩台裝置共用筆記')
  await phone.getByRole('button', { name: '儲存筆記' }).click()
  await page.goto('/#/study')
  await expect(page.getByText('兩台裝置共用筆記')).toBeVisible()

  // 登出後回到訪客，訪客的瀏覽器資料與帳號分開
  await phone.goto('/#/account')
  await phone.getByRole('button', { name: '登出', exact: true }).click()
  await expect(phone.getByRole('heading', { level: 1, name: '登入' })).toBeVisible()
  await phone.goto('/#/history')
  await expect(phone.getByText('還沒有打開過任何一本書')).toBeVisible()
  await other.close()
})

test('帳號：在帳號頁登出另一台裝置', async ({ page, browser }) => {
  const username = `device${Date.now().toString(36)}`
  await register(page, username, 'pass1234')
  const other = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' })
  const phone = await other.newPage()
  await phone.goto('/#/account')
  await phone.getByLabel('帳號名稱').fill(username)
  await phone.getByLabel('密碼', { exact: true }).fill('pass1234')
  await phone.getByRole('button', { name: '登入', exact: true }).click()
  await expect(phone.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()

  await page.reload()
  const list = page.getByRole('list', { name: '已登入的裝置' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(list.getByRole('listitem').first()).toContainText('這台裝置')
  await list.getByRole('button', { name: '登出 iPhone 上的 Safari' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '登出' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await phone.reload()
  await expect(phone.getByRole('heading', { level: 1, name: '登入' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: `你好，${username}` })).toBeVisible()
  await other.close()
})

test('帳號：可以把登入前的訪客紀錄併入帳號', async ({ page }) => {
  await page.goto('/#/book/binary-search')
  await page.getByRole('button', { name: '標記為已讀' }).first().click()
  await expect(page.getByRole('progressbar', { name: '閱讀進度' }).first()).not.toHaveAttribute('aria-valuenow', '0')

  await register(page, `guest${Date.now().toString(36)}`, 'pass1234')
  await expect(page.getByText(/讀過 0 本書/)).toBeVisible()
  await page.getByRole('button', { name: '併入這個帳號' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '併入帳號' }).click()
  await expect(page.getByText(/讀過 1 本書/)).toBeVisible()
  await page.goto('/#/history')
  await expect(page.getByRole('list', { name: '讀過的書' }).getByRole('link', { name: '二分搜尋' })).toBeVisible()
})
