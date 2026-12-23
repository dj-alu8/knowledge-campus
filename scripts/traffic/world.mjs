/**
 * 全球基本資料：行駛方向（Wikidata P1622，CC0，含起訖時間）與《維也納道路標誌公約》締約狀態（聯合國條約集 XI-B-20）。
 * 輸出 content/traffic/world.json：{ ISO 三碼: { side?, was?: [[方向, 起, 迄]], vienna? } }
 */
import fs from 'node:fs'
import { CACHE } from './signs.mjs'

const UA = { 'User-Agent': 'traffic-import-script/1.0', Accept: 'application/sparql-results+json' }
const raw = `${CACHE}/driving.json`
if (!fs.existsSync(raw)) {
  const query = `SELECT ?iso ?name ?side ?start ?end ?rank WHERE {
    ?c wdt:P298 ?iso ; rdfs:label ?name . FILTER(LANG(?name)="en")
    ?c p:P1622 ?s . ?s ps:P1622 ?side ; wikibase:rank ?rank .
    OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end } }`
  const r = await fetch(`https://query.wikidata.org/sparql?${new URLSearchParams({ query, format: 'json' })}`, { headers: UA })
  if (!r.ok) throw new Error(`Wikidata ${r.status}`)
  fs.writeFileSync(raw, await r.text())
}
const SIDE = { Q11920728: 'left', Q13196750: 'left', Q14565199: 'right' }
const rows = JSON.parse(fs.readFileSync(raw, 'utf8')).results.bindings.map((b) => ({ iso: b.iso.value, name: b.name.value, q: b.side.value.split('/').pop(), start: b.start?.value.slice(0, 10), end: b.end?.value.slice(0, 10), rank: b.rank.value.split('#').pop() })).filter((r) => r.rank !== 'DeprecatedRank')
const out = {}
const names = {}
for (const r of rows) {
  const side = SIDE[r.q]
  if (!side) { console.log('不認得的值', r); continue }
  names[r.iso] = r.name
  const o = (out[r.iso] ??= { spans: [] })
  if (!o.spans.some((s) => s[0] === side && s[1] === r.start && s[2] === r.end)) o.spans.push([side, r.start ?? null, r.end ?? null])
}
for (const [iso, o] of Object.entries(out)) {
  // 截止日期加上另一個方向＝改道；起始日期沒有記錄時，以另一個方向的截止日期補上
  const spans = o.spans
  const starts = spans.filter((x) => x[1]).map((x) => x[1]), ends = spans.filter((x) => x[2]).map((x) => x[2])
  const now = [...new Set(spans.filter((x) => !x[2]).map((x) => x[0]))]
  if (now.length === 1) o.side = now[0]
  else console.log('目前方向不明確', iso, JSON.stringify(spans))
  // 只收「全國同一天改道」的紀錄；多個日期（例如加拿大各省）不能當成全國的歷史
  const changes = [...new Set([...starts, ...ends])].filter((d) => !d.endsWith('-01-01'))
  const nearby = changes.length === 2 && Math.abs(Date.parse(changes[0]) - Date.parse(changes[1])) < 3 * 864e5
  // 荷蘭王國 1975 年的紀錄是蘇利南獨立，不是荷蘭本土改道
  if (iso !== 'NLD' && now.length === 1 && (changes.length === 1 || nearby)) o.changed = changes.sort().at(-1)
  delete o.spans
}

const ALIAS = {
  'Iran (Islamic Republic of)': 'IRN', 'Netherlands (Kingdom of the)': 'NLD', 'Republic of Korea': 'KOR', 'Republic of Moldova': 'MDA', 'Russian Federation': 'RUS', 'Viet Nam': 'VNM',
  'United Kingdom of Great Britain and Northern Ireland': 'GBR', 'Venezuela (Bolivarian Republic of)': 'VEN', 'Türkiye': 'TUR', "Côte d'Ivoire": 'CIV', 'Holy See': 'VAT', 'Czech Republic': 'CZE',
}
const byName = new Map(Object.entries(names).map(([iso, n]) => [n, iso]))
const html = fs.readFileSync(`${CACHE}/un.html`, 'utf8')
const plain = (x) => x.replace(/<sup[\s\S]*?<\/sup>|<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/\s+/g, ' ').trim()
let started = false
const extra = { Albania: 'ALB' }
for (const [, row] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
  const c = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => plain(m[1]))
  if (c[0] === 'Albania') started = true
  if (!started || c.length !== 3 || !/^(\d+ \w{3} \d{4}|)$/.test(c[1])) continue
  const name = c[0].replace(/[\s,\d]+$/, '')
  const iso = ALIAS[name] ?? extra[name] ?? byName.get(name)
  if (!iso) { console.log('公約名單找不到代碼', name); continue }
  const d = /^(\d+ \w{3} \d{4})/.exec(c[2])
  const o = (out[iso] ??= {})
  if (d) o.vienna = new Date(`${d[1]} UTC`).toISOString().slice(0, 10)
  else o.signed = true
}
const sorted = Object.fromEntries(Object.entries(out).filter(([, o]) => Object.keys(o).length).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync('content/traffic/world.json', `{\n${Object.entries(sorted).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`)
const n = (f) => Object.values(sorted).filter(f).length
console.log({ 國家: Object.keys(sorted).length, 靠左: n((o) => o.side === 'left'), 靠右: n((o) => o.side === 'right'), 締約: n((o) => o.vienna), 僅簽署: n((o) => o.signed) })
console.log('改道', Object.entries(sorted).filter(([, o]) => o.changed).map(([k, o]) => `${k} ${o.side} ${o.changed}`).join('；'))
