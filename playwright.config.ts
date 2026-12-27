import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// 使用系統已安裝的 Chrome，避免額外下載瀏覽器
const channel = process.env.PW_CHANNEL ?? 'chrome'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // CI 與忙碌的電腦第一次載入地圖資料可能超過預設的 5 秒
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 3,
  reporter: 'list',
  // 由 Service Worker 回應的請求不會經過 page.route；離線功能在 pwa.spec.ts 另外開啟
  use: { baseURL: 'http://localhost:4319', trace: 'off', serviceWorkers: 'block' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel }, testIgnore: /mobile|history-mode/ },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel }, testMatch: /mobile/ },
    // 自架主機的建置：網址沒有 #
    { name: 'history', use: { ...devices['Desktop Chrome'], channel, baseURL: 'http://localhost:4318' }, testMatch: /history-mode/ },
  ],
  webServer: [{
    command: 'npx vite preview --port 4319 --strictPort',
    url: 'http://localhost:4319',
    reuseExistingServer: false,
    // 測試建立的帳號放在暫存資料夾，不碰專案裡的真實帳號
    env: { CAMPUS_ACCOUNTS_DIR: join(tmpdir(), `kc-e2e-accounts-${Date.now()}`) },
  }, {
    command: 'npx vite build --outDir dist-history --emptyOutDir --logLevel error && npx vite preview --outDir dist-history --port 4318 --strictPort --bypass-lock',
    url: 'http://localhost:4318',
    reuseExistingServer: false,
    timeout: 180_000,
    env: { CAMPUS_ROUTER: 'history', CAMPUS_SITE_URL: 'https://campus.test/', CAMPUS_ACCOUNTS_DIR: join(tmpdir(), `kc-e2e-history-${Date.now()}`) },
  }],
})
