/** Wikidata（CC0）查詢工具。使用一般的用戶端名稱，不附帶個人資料；結果快取在 .geo-cache/。 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { politeGet } from '../lib/commons.ts'
import { infobox } from '../lib/wikitext.ts'

mkdirSync('.geo-cache', { recursive: true })
export function cache(name) {
  const path = `.geo-cache/${name}.json`
  const data = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
  return { data, save: () => writeFileSync(path, JSON.stringify(data)) }
}
async function get(url) {
  const res = await politeGet(url, { agent: 'history-import-script/1.0', backoff: (i) => 2 * 2 ** i })
  if (!res) throw new Error(`404 ${url}`)
  return res.json()
}
const chunk = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))

/** QID → { zh, en, claims } */
export async function entities(ids, name = 'wikidata') {
  const c = cache(name)
  for (const part of chunk([...new Set(ids)].filter((q) => q && !c.data[q]), 50)) {
    const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims|sitelinks&languages=zh-tw|zh-hant|zh-hk|zh|zh-cn|en&sitefilter=enwiki|zhwiki&ids=${part.join('|')}`)
    for (const [q, e] of Object.entries(j.entities)) {
      const l = e.labels ?? {}
      const keep = {}
      for (const p of ['P585', 'P580', 'P582', 'P571', 'P576', 'P569', 'P570', 'P625', 'P31', 'P757']) if (e.claims?.[p]) keep[p] = e.claims[p].filter((x) => x.rank !== 'deprecated').map((x) => ({ v: x.mainsnak.datavalue?.value, r: x.rank }))
      c.data[q] = { zh: (l['zh-tw'] ?? l['zh-hant'] ?? l['zh-hk'] ?? l.zh ?? l['zh-cn'])?.value, zhwiki: e.sitelinks?.zhwiki?.title, enwiki: e.sitelinks?.enwiki?.title, en: l.en?.value, claims: keep }
    }
    c.save()
  }
  return c.data
}

/** 英文維基百科條目 → QID（會跟隨重新導向） */
export async function resolveTitles(titles) {
  const c = cache('titles')
  for (const part of chunk([...new Set(titles)].filter((t) => !(t in c.data)), 50)) {
    const j = await get(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item|disambiguation&titles=${encodeURIComponent(part.join('|'))}`)
    const step = new Map()
    for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) step.set(r.from, r.to)
    const pages = new Map(Object.values(j.query.pages).map((p) => [p.title, p]))
    for (const t of part) {
      let k = t
      for (let i = 0; i < 4 && step.has(k); i++) k = step.get(k)
      const p = pages.get(k)
      c.data[t] = p?.pageprops && p.pageprops.disambiguation === undefined ? { q: p.pageprops.wikibase_item, title: k } : null
    }
    c.save()
  }
  return c.data
}

/** 英文維基百科條目的純文字內文，只供核對，不寫入內容 */
export async function extracts(titles) {
  const c = cache('extracts')
  for (const t of [...new Set(titles)].filter((x) => !(x in c.data))) {
    const j = await get(`https://en.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&explaintext=1&titles=${encodeURIComponent(t)}`)
    c.data[t] = Object.values(j.query.pages)[0]?.extract ?? ''
    c.save()
  }
  return c.data
}

/** 英文維基百科資訊框的原始碼（去掉註解與註腳）；沒有資訊框時是空字串 */
export async function infoboxes(titles) {
  const c = cache('infoboxes')
  for (const t of [...new Set(titles)].filter((x) => !(x in c.data))) {
    const j = await get(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=revisions&rvprop=content&rvslots=main&rvsection=0&titles=${encodeURIComponent(t)}`)
    c.data[t] = infobox(j.query.pages[0]?.revisions?.[0]?.slots.main.content ?? '')
    c.save()
  }
  return c.data
}
