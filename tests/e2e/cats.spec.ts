import { expect, playViz, test } from './helpers'

test('貓咪學院：從校園進入、導覽貓說話、換冷知識、走到書架', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('building-cat-academy').click()
  await page.getByTestId('building-preview').getByRole('button', { name: '進入貓咪學院' }).click()
  await expect(page).toHaveURL(/#\/cat-academy/)
  await expect(page.getByTestId('daily')).toBeVisible()

  const guides = page.getByTestId('guides')
  await guides.getByRole('button', { name: /說一則知識/ }).first().click()
  await expect(guides.getByRole('status').getByRole('link')).toBeVisible()

  const fact = page.getByTestId('trivia').locator('[aria-live]')
  const before = await fact.innerText()
  await page.getByTestId('trivia').getByRole('button', { name: '換一則' }).click()
  await expect(fact).not.toHaveText(before)

  await expect(page.getByTestId('shelves').getByRole('listitem')).toHaveCount(12)
  await page.getByTestId('shelves').getByRole('link', { name: /感官系統/ }).click()
  await expect(page).toHaveURL(/#\/library\/cat\?shelf=/)
  await page.getByRole('button', { name: /^貓咪眼中的世界/ }).first().click()
  await expect(page.getByRole('button', { name: /開始閱讀/ })).toBeVisible()
})

test('貓咪書籍：圖書館與搜尋都找得到，閱讀器顯示證據程度、迷思與審閱日期', async ({ page }) => {
  await page.goto('/#/library')
  await expect(page.getByRole('link', { name: /貓咪知識/ }).first()).toBeVisible()
  const box = page.getByRole('combobox', { name: '搜尋知識' })
  // 快捷鍵在頁面載入完成前可能還沒註冊，按到面板出現為止
  await expect(async () => { if (!(await box.isVisible())) await page.keyboard.press('Control+k'); await expect(box).toBeVisible({ timeout: 1000 }) }).toPass()
  await box.fill('翻正反射')
  await page.getByRole('listbox', { name: '搜尋結果' }).getByRole('option').first().click()
  await page.goto('/#/book/cat-tongue')
  await expect(page.getByRole('heading', { level: 1, name: '貓咪舌頭的特殊構造' })).toBeVisible()
  const main = page.getByRole('main')
  await expect(main.getByText('已有充分證據').first()).toBeVisible()
  await expect(main.getByText('常見迷思').first()).toBeVisible()
  await expect(main.getByText(/最後查核日期/).first()).toBeVisible()
})

test('遺傳模擬器：引導問題、外觀模式', async ({ page }) => {
  await page.goto('/#/laboratory')
  await page.getByTestId('experiments').getByRole('link', { name: /遺傳/ }).click()
  const sim = page.getByTestId('cat-simulator')
  await expect(sim.getByTestId('kittens').getByRole('listitem').first()).toBeVisible()
  const before = await sim.getByTestId('kittens').innerText()
  await sim.getByRole('button', { name: /三花/ }).first().click()
  await expect(sim.getByRole('status').first()).toBeVisible()
  await expect(sim.getByTestId('kittens')).not.toHaveText(before)
  await sim.getByRole('button', { name: '外觀模式' }).click()
  await expect(sim.getByTestId('observed-female')).toBeVisible()
  await expect(sim.getByTestId('observed-male')).toBeVisible()
})

test('工作室：新增貓咪書籍時採用五層模板，證據與審閱日期會保存', async ({ page }) => {
  await page.goto('/#/studio/new?shelf=cat/behavior')
  await page.getByRole('radio', { name: /使用模板/ }).click()
  await page.getByLabel('名稱（必填）').fill('測試用踏踏')
  await page.getByLabel('知識類型').selectOption('behavior')
  await page.getByRole('button', { name: '建立並開始撰寫' }).click()
  await expect(page).toHaveURL(/#\/studio\/edit\//)
  const open = async () => {
    const add = page.getByRole('button', { name: '新增說法' })
    if (!(await add.isVisible())) await page.getByRole('tab', { name: '基本資料' }).first().click()
    return add
  }
  await (await open()).click()
  await page.getByLabel('說法', { exact: true }).fill('貓會踏踏')
  await page.getByLabel('證據程度').selectOption('hypothesis')
  await page.getByLabel('最後審閱日期').fill('2026-12-20')
  await expect(page.getByText('草稿已自動儲存').first()).toBeVisible()
  await page.reload()
  await open()
  await expect(page.getByLabel('說法', { exact: true })).toHaveValue('貓會踏踏')
  await expect(page.getByLabel('證據程度')).toHaveValue('hypothesis')
})

test('既有的演算法館藏不受影響', async ({ page }) => {
  await page.goto('/#/library/algorithm')
  await expect(page.getByRole('region', { name: '圖論', exact: true }).getByRole('button').first()).toBeVisible()
  await playViz(page, 'quick-sort')
})

test('互動實驗室：依類別分類與篩選', async ({ page }) => {
  await page.goto('/#/laboratory')
  const list = page.getByTestId('experiments')
  await expect(list.getByRole('heading', { name: '排序' })).toBeVisible()
  await page.getByRole('group', { name: '類別' }).getByRole('button', { name: /作業系統/ }).click()
  await expect(list.getByRole('heading', { level: 2 })).toHaveCount(1)
  await expect(page).toHaveURL(/c=operating-system/)
  await list.getByRole('link').first().click()
  await page.goBack()
  await expect(list.getByRole('heading', { level: 2 })).toHaveCount(1)
})
