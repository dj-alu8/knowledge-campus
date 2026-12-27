/** 由 public/favicon.svg 產生安裝用的 PNG 圖示，以及分享連結時的預設預覽圖 share.png。修改 favicon 後執行：node scripts/pwa/icons.mjs */
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const svg = await readFile('public/favicon.svg', 'utf8')
const out = 'public/icons'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' })
/** maskable 會被裁成圓形等外形，主體要留在中央 80% 內；iOS 不支援透明背景 */
for (const [name, size, share, background] of [['icon-192', 192, 0.94, ''], ['icon-512', 512, 0.94, ''], ['maskable-512', 512, 0.6, '#f6f7f1'], ['apple-touch-icon', 180, 0.76, '#f6f7f1']]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:${background || 'transparent'}}svg{width:${share * 100}vw}</style>${svg}`)
  await page.screenshot({ path: `${out}/${name}.png`, omitBackground: !background })
  await page.close()
}
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(`<style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;gap:64px;background:#f6f7f1;color:#24352c;font-family:'Noto Serif TC','Microsoft JhengHei','PingFang TC',serif}svg{width:300px;flex:none}h1{margin:0;font-size:104px;line-height:1.1}p{margin:18px 0 0;font-size:42px;color:#3f7058}</style>${svg}<div><h1>知識校園</h1><p>Knowledge Campus</p></div>`)
await page.screenshot({ path: `${out}/share.png` })
await browser.close()
