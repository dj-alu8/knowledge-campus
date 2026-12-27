/**
 * 核對 content/landmarks，寫入 content/landmarks/verified.json。
 * - 座標與世界遺產編號取自 Wikidata（CC0），編號再與 UNESCO 官方開放資料對照並記下登錄名稱；編號不在本條目時，改查 un 指定的條目或 QID；un: none 表示該項目不在名錄內。
 * - text: true 代表英文版出現的每一個數字都能在英文維基百科條目內文找到；規格（sp）的數字也可以在條目的資訊框找到。這不是逐句查核。
 * 用法：node scripts/landmarks/verify.mjs（結果快取在 .geo-cache/；刪除快取即可重新下載）
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'yaml'
import { entities, extracts, infoboxes, resolveTitles } from '../history/wikidata.mjs'

const DIR = 'content/landmarks'
const rows = readdirSync(DIR).filter((f) => f.endsWith('.yaml')).sort().flatMap((f) => parse(readFileSync(`${DIR}/${f}`, 'utf8')))
/** 數字不在該條目，但已在另一個條目核對過：id → { 數字: 條目名稱 } */
const ELSEWHERE = JSON.parse(readFileSync('scripts/landmarks/elsewhere.json', 'utf8'))
const isQ = (s) => /^Q\d+$/.test(s)
const titles = await resolveTitles(rows.flatMap((e) => [e.wiki, ...(e.un && !isQ(e.un) && e.un !== 'none' ? [e.un] : [])]))
const data = await entities([...Object.values(titles).flatMap((t) => (t ? [t.q] : [])), ...rows.flatMap((e) => (isQ(e.un ?? '') ? [e.un] : []))], 'landmarks')
const pages = await extracts([...rows.flatMap((e) => titles[e.wiki]?.title ?? []), ...Object.values(ELSEWHERE).flatMap((x) => Object.values(x))])
const boxes = await infoboxes(rows.filter((e) => e.sp).flatMap((e) => titles[e.wiki]?.title ?? []))

const strip = (s) => s.replace(/(\d)[,\u00a0\u202f ](?=\d{3}(?!\d))/g, '$1')
const numbers = (s) => [...new Set(strip(s).match(/\d+(?:\.\d+)?/g) ?? [])]
const has = (page, n) => new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?!\\d)${n.includes('.') ? '' : '(?:\\.\\d+)?'}`).test(strip(page))
const unesco = (q) => Number(/^\d+/.exec(data[q]?.claims.P757?.[0]?.v ?? '')?.[0]) || undefined

const LIST = '.geo-cache/unesco-whc.json'
if (!existsSync(LIST)) {
  const r = await fetch('https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/exports/json?select=id_no,name_en')
  if (!r.ok) throw new Error(`UNESCO 名錄下載失敗：${r.status}`)
  writeFileSync(LIST, await r.text())
}
const sites = new Map(JSON.parse(readFileSync(LIST, 'utf8')).map((s) => [Number(s.id_no), s.name_en]))

const out = {}, report = []
for (const e of rows) {
  const t = titles[e.wiki]
  if (!t) { report.push(`${e.id}\t找不到條目 ${e.wiki}`); continue }
  const at = data[t.q]?.claims.P625?.[0]?.v
  const un = e.un === 'none' ? undefined : unesco(t.q) ?? unesco(isQ(e.un ?? '') ? e.un : titles[e.un]?.q)
  const page = pages[t.title] ?? ''
  const found = (n) => has(page, n) || has(pages[ELSEWHERE[e.id]?.[n]] ?? '', n)
  const missing = [
    ...numbers([e.D, e.S, e.O, e.L, e.N ?? ''].join(' ')).filter((n) => !found(n)),
    ...numbers((e.sp ?? []).map((x) => x[3].replace(/[²³]/g, '')).join(' ； ')).filter((n) => !found(n) && !has(boxes[t.title] ?? '', n)),
  ]
  out[e.id] = {
    q: t.q, enwiki: t.title, ...(data[t.q]?.zhwiki ? { zhwiki: data[t.q].zhwiki } : {}),
    ...(at ? { at: [at.longitude, at.latitude].map((v) => Math.round(v * 1e4) / 1e4) } : {}), ...(un ? { unesco: un, ...(sites.has(un) ? { site: sites.get(un) } : {}) } : {}), ...(missing.length ? {} : { text: true }),
  }
  if (missing.length) report.push(`${e.id}\t內文沒有的數字：${missing.join('、')}`)
  if (!at && !e.at) report.push(`${e.id}\tWikidata 沒有座標，請填 at`)
  if (un && !sites.has(un)) report.push(`${e.id}\tUNESCO 名錄沒有編號 ${un}`)
  if (e.un && e.un !== 'none' && !un) report.push(`${e.id}\t${e.un} 沒有世界遺產編號`)
}
writeFileSync(`${DIR}/verified.json`, `${JSON.stringify(out, null, 1)}\n`)
console.log(`共 ${rows.length} 筆；數字全部相符 ${Object.values(out).filter((x) => x.text).length}，有世界遺產編號 ${Object.values(out).filter((x) => x.unesco).length}\n${report.join('\n')}`)
