/**
 * 從 Wikimedia Commons 下載標誌 SVG，並記錄每個檔案的來源、作者與授權。
 * 只收可自由使用的授權；其他檔案列為「拒收」，標誌會改以文字呈現。
 * 用法：node scripts/traffic/download.mjs
 */
import fs from 'node:fs'
import { CACHE, signRows } from './signs.mjs'

const UA = { 'User-Agent': 'traffic-import-script/1.0' }
const OUT = 'public/traffic/signs'
/** 下載間隔（毫秒）；Commons 會限制速度，不要調快 */
const PACE = 15000
const META = `${CACHE}/commons.json`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const FREE = /^(public domain|pd\b|pd-|cc0|cc[ -]by([ -]sa)?[ -]\d|ogl|open government|attribution|gfdl|kogl)/i

async function get(url, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA })
      if (r.ok) return r
      if (r.status === 404) return null
      const after = Math.max(Number(r.headers.get('retry-after')) || 0, 20 * (i + 1))
      console.log(`  ${r.status}，等待 ${after} 秒`)
      await wait(after * 1000)
    } catch (e) {
      console.log('  連線失敗', e.message)
      await wait(5000 * (i + 1))
    }
  }
  throw new Error(`無法取得 ${url}`)
}

/** extmetadata 的作者欄是 HTML，只留文字。 */
const plain = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;|&gt;/g, '').replace(/\s+/g, ' ').trim()

const slug = (country, file) => {
  let h = 5381
  for (const ch of file) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0
  return `${country.toLowerCase()}-${h.toString(36)}.svg`
}

const extra = fs.existsSync('content/traffic/images.json') ? JSON.parse(fs.readFileSync('content/traffic/images.json', 'utf8')) : []
const rows = [...signRows(), ...extra]
fs.mkdirSync(OUT, { recursive: true })
const meta = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {}
const files = [...new Set(rows.map((r) => r.file))]

const missing = files.filter((f) => !meta[f])
for (let i = 0; i < missing.length; i += 25) {
  const part = missing.slice(i, i + 25)
  const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'imageinfo', iiprop: 'url|size|user|extmetadata',
    iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit|AttributionRequired|License|UsageTerms',
    titles: part.map((f) => `File:${f}`).join('|'),
  })
  const q = (await (await get(url)).json()).query
  const chain = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map((x) => [x.from, x.to]))
  const byTitle = new Map(q.pages.map((p) => [p.title, p]))
  for (const f of part) {
    let t = `File:${f}`
    for (let n = 0; n < 4 && chain.has(t); n++) t = chain.get(t)
    const info = byTitle.get(t)?.imageinfo?.[0]
    if (!info) { console.log('找不到', f); continue }
    const e = info.extmetadata ?? {}
    meta[f] = {
      title: t.slice(5), url: info.url, page: info.descriptionurl, size: info.size, uploader: info.user,
      author: plain(e.Artist?.value), credit: plain(e.Credit?.value), licence: plain(e.LicenseShortName?.value) || plain(e.UsageTerms?.value), licenceUrl: e.LicenseUrl?.value ?? null,
    }
  }
  fs.writeFileSync(META, JSON.stringify(meta, null, 1))
  console.log('中繼資料', Math.min(i + 25, missing.length), '/', missing.length)
  await wait(1500)
}

const today = new Date().toISOString().slice(0, 10)
const old = fs.existsSync('public/traffic/assets.json') ? JSON.parse(fs.readFileSync('public/traffic/assets.json', 'utf8')).assets : {}
const assets = {}
const refused = []
let n = 0
const save = () => fs.writeFileSync('public/traffic/assets.json', JSON.stringify({ assets: Object.fromEntries(Object.entries({ ...old, ...assets }).filter(([k]) => fs.existsSync(`${OUT}/${k}`)).sort(([a], [b]) => a.localeCompare(b))) }, null, 1) + '\n')
// 先下載國旗與各國共通的核心標誌，中斷時才不會只有單一國家有圖
const CORE = ['stop', 'give-way', 'no-entry', 'speed-limit', 'pedestrian-crossing-ahead', 'children', 'no-overtaking', 'no-parking', 'no-stopping', 'signal-ahead', 'slippery-road', 'roundabout', 'roundabout-ahead', 'road-works', 'motorway', 'one-way', 'no-u-turn', 'level-crossing-gated', 'priority-road', 'two-way-traffic']
const MAIN = ['TWN', 'JPN', 'KOR', 'USA', 'GBR']
const rank = (r) => (r.code === 'flag' ? 0 : CORE.includes(r.semantic) ? 1 + CORE.indexOf(r.semantic) : MAIN.includes(r.country) ? 50 : 60)
rows.sort((a, b) => rank(a) - rank(b))
for (const r of rows) {
  const m = meta[r.file]
  if (!m) { refused.push([r.country, r.code, r.file, '找不到檔案']); continue }
  if (!FREE.test(m.licence)) { refused.push([r.country, r.code, r.file, m.licence || '沒有授權資訊']); continue }
  const name = slug(r.country, r.file)
  const path = `${OUT}/${name}`
  if (!fs.existsSync(path)) {
    const res = await get(m.url)
    const text = res ? await res.text() : ''
    if (!/<svg[\s>]/i.test(text)) { refused.push([r.country, r.code, r.file, '不是 SVG']); continue }
    fs.writeFileSync(path, text)
    if (++n % 10 === 0) { console.log(new Date().toTimeString().slice(0, 8), '已下載', n); save() }
    await wait(PACE)
  }
  assets[name] = {
    title: m.title, source: m.page, author: m.author || m.uploader, licence: m.licence, ...(m.licenceUrl ? { licenceUrl: m.licenceUrl } : {}),
    country: r.country, code: r.code, checked: old[name]?.checked ?? today,
  }
}
save()
const lic = {}
for (const a of Object.values(assets)) lic[a.licence] = (lic[a.licence] ?? 0) + 1
console.log('完成', Object.keys(assets).length, '檔；授權', lic)
console.log('拒收', refused.length, refused.map((x) => x.join(' | ')).join('\n'))
