/**
 * 從 Wikimedia Commons 取得景點照片，縮小後存成 WebP，並記錄作者、授權與原始檔案。
 * 選哪一張寫在 photo-picks.json：景點 id → { file, zh?, en? }，zh／en 是照片拍到哪一部分的說明；
 * 選之前必須親眼確認照片拍的是該景點。沒有合適照片的填 null，不要用其他地方代替。
 * 用法：node scripts/landmarks/photos.mjs（只處理新增或換過的照片）
 */
import fs from 'node:fs'
import { chromium } from 'playwright'
import { commonsFiles, isFree, politeGet, wait } from '../lib/commons.ts'

const get = (url) => politeGet(url, { agent: 'landmark-import-script/1.0' })
const OUT = 'public/landmarks/photos'
const META = 'content/landmarks/photos.json'
/** Commons 預先產生的縮圖寬度之一；不要改成任意數字 */
const WIDTH = 960
/** 下載間隔（毫秒）；Commons 會限制速度，不要調快 */
const PACE = 3000
/** 沒有填作者欄的舊檔案，Commons 會用一句話推定作者，只留名稱 */
const authorName = (s) => s.replace(/^No machine-readable author provided\. (.+?)(~commonswiki)? assumed \(based on copyright claims\)\.$/, '$1').slice(0, 300)

const picks = JSON.parse(fs.readFileSync('scripts/landmarks/photo-picks.json', 'utf8'))
const old = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {}
const next = {}
const problems = []
fs.mkdirSync(OUT, { recursive: true })
const save = () => fs.writeFileSync(META, `${JSON.stringify(Object.fromEntries(Object.entries({ ...next }).sort(([a], [b]) => a.localeCompare(b, 'en'))), null, 1)}\n`)

const todo = []
for (const [id, p] of Object.entries(picks)) {
  if (!p) continue
  const caption = p.zh ? { zh: p.zh, en: p.en } : {}
  if (!p.zh !== !p.en) problems.push(`${id}：zh 與 en 必須同時提供`)
  if (old[id]?.title === p.file && fs.existsSync(`${OUT}/${old[id].file}`)) { const { zh: _z, en: _e, ...rest } = old[id]; next[id] = { ...rest, author: authorName(rest.author), ...caption } }
  else todo.push({ id, file: p.file, caption })
}

if (todo.length) {
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  for (const { id, file, caption } of todo) {
    try {
      const info = (await commonsFiles([file], get, WIDTH)).get(file)
      if (!info) { problems.push(`${id}：找不到 ${file}`); continue }
      const { licence, licenceUrl } = info
      if (!isFree(licence, ['no restrictions'])) { problems.push(`${id}：授權不符（${licence || '不明'}）${file}`); continue }
      const image = await get(info.thumb)
      if (!image) { problems.push(`${id}：縮圖不存在 ${file}`); continue }
      const type = info.thumb.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg'
      const data = Buffer.from(await image.arrayBuffer()).toString('base64')
      const r = await page.evaluate(async ({ src, width }) => {
        const img = new Image()
        img.src = src
        await img.decode()
        const k = Math.min(1, width / img.naturalWidth)
        const c = document.createElement('canvas')
        c.width = Math.round(img.naturalWidth * k)
        c.height = Math.round(img.naturalHeight * k)
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        return { url: c.toDataURL('image/webp', 0.78), width: c.width, height: c.height }
      }, { src: `data:${type};base64,${data}`, width: WIDTH })
      fs.writeFileSync(`${OUT}/${id}.webp`, Buffer.from(r.url.split(',')[1], 'base64'))
      next[id] = { file: `${id}.webp`, title: file, width: r.width, height: r.height, author: authorName(info.author || info.uploader), licence, ...(licenceUrl ? { licenceUrl } : {}), source: info.page, checked: new Date().toISOString().slice(0, 10), ...caption }
      console.log(id, licence, `${r.width}x${r.height}`)
      save()
    } catch (e) { problems.push(`${id}：${e.message}`) }
    await wait(PACE)
  }
  await browser.close()
}
save()
const used = new Set(Object.values(next).map((x) => x.file))
for (const f of fs.readdirSync(OUT)) if (!used.has(f)) { fs.rmSync(`${OUT}/${f}`); console.log('移除未使用的', f) }
console.log(`${used.size} 張照片`)
if (problems.length) { console.log(problems.join('\n')); process.exitCode = 1 }
