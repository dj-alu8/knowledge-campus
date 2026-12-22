/**
 * 以 Wikidata（CC0）逐筆核對 content/history 的年代與座標，寫入 content/history/verified.json。
 * dates: true 代表開始年（以及有資料時的結束年）在容許誤差內相符；不符與查無資料的條目保持未確認。
 * 用法：node scripts/history/verify.mjs（結果快取在 .geo-cache/；刪除快取即可重新下載）
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'yaml'
import { entities, extracts, resolveTitles } from './wikidata.mjs'

const FILES = ['events', 'people', 'polities', 'periods', 'places', 'routes']
const rows = FILES.flatMap((f) => parse(readFileSync(`content/history/${f}.yaml`, 'utf8')).map((e) => ({ ...e, f })))
const year = (d) => (typeof d === 'number' ? d : /BCE/.test(d) ? -Number(d.match(/^\d+/)[0]) : Number(d.match(/^\d+/)[0]))
/** 西元前後相減時跳過不存在的 0 年 */
const gap = (a, b) => Math.abs((a < 0 ? a + 1 : a) - (b < 0 ? b + 1 : b))
const TOLERANCE = { day: 0, month: 0, year: 1, decade: 30, century: 150, millennium: 3000 }

const titles = await resolveTitles(rows.flatMap((e) => (e.wiki ? [e.wiki] : [])))
const data = await entities(rows.flatMap((e) => titles[e.wiki]?.q ?? []))
const out = {}, report = { ok: 0, partial: [], differs: [], nodata: [], nopage: [], place: [] }
for (const e of rows) {
  const t = titles[e.wiki]
  if (!t) { report.nopage.push(`${e.id}\t${e.wiki ?? '（未指定）'}`); continue }
  const d = data[t.q] ?? {}
  const years = (...ps) => ps.flatMap((p) => (d.claims?.[p] ?? []).flatMap((x) => (x.v?.time ? [Number(x.v.time.match(/^[+-]\d+/)[0])] : [])))
  const person = e.f === 'people'
  const [from, to] = person ? [years('P569'), years('P570')] : [years('P580', 'P585', 'P571'), years('P582', 'P585', 'P576')]
  const p = e.p ?? (/-\d+-\d+/.test(String(e.d[0])) ? 'day' : 'year')
  const tol = TOLERANCE[p] + (e.u && p === 'year' ? 2 : 0) + (p === 'year' || p === 'day' || p === 'month' ? 0 : 0)
  const near = (y, list) => list.some((x) => gap(x, y) <= tol)
  const s = year(e.d[0]), f = e.d.length > 1 ? year(e.d[1]) : null
  const row = { q: t.q, enwiki: t.title, ...(d.zhwiki ? { zhwiki: d.zhwiki } : {}) }
  const startOk = from.length ? near(s, from) : null, endOk = f === null || !to.length ? null : near(f, to)
  if (startOk && endOk !== false) { row.dates = true; report.ok++ }
  else if (startOk === null && endOk === null) report.nodata.push(`${e.id}\t${e.d.join('–')}`)
  else report.differs.push(`${e.id}\t${e.d.join('–')}\tWikidata ${from.join('/') || '?'} – ${to.join('/') || '?'}\t${t.title}`)
  const at = (d.claims?.P625 ?? [])[0]?.v
  if (at && e.at && ['events', 'places'].includes(e.f)) {
    const off = Math.hypot((at.longitude - e.at[0]) * Math.cos((e.at[1] * Math.PI) / 180), at.latitude - e.at[1])
    if (off <= 1.2) row.place = true
    else report.place.push(`${e.id}\t${e.at}\tWikidata ${at.longitude.toFixed(2)},${at.latitude.toFixed(2)}`)
  }
  out[e.id] = row
}
// 第二層：Wikidata 沒有年代或定義不同時，改看維基百科條目內文是否寫有同一個開始年與結束年
// 逐筆看過上下文後，年份只是碰巧出現在內文、並不支持該條目的，不列為已確認
const COINCIDENCE = new Set(['xiongnu', 'european-integration', 'modern-middle-east', 'maya-civilization', 'aksum-city', 'nineveh-city'])
const pending = rows.filter((e) => out[e.id] && !out[e.id].dates)
const text = await extracts(pending.map((e) => out[e.id].enwiki))
const context = []
for (const e of pending) {
  const body = text[out[e.id].enwiki] ?? ''
  const find = (d) => {
    const y = year(d), n = Math.abs(y)
    const grouped = n >= 10000 ? `(?:${n}|${n.toLocaleString('en-US')})` : String(n)
    const m = new RegExp(y < 0 ? `(?<![\\d,.])${grouped}(?:\\s*[–-]\\s*\\d+)?\\s*(?:BCE|BC)` : `(?<![\\d,.])${grouped}(?![\\d,.]*\\d)(?!\\s*(?:BC|km|m\\b|people|years|soldiers))`).exec(body)
    return m && body.slice(Math.max(0, m.index - 70), m.index + 50).replace(/\s+/g, ' ')
  }
  const hits = e.d.map(find)
  if (hits.every(Boolean) && !COINCIDENCE.has(e.id)) out[e.id].text = true
  context.push(`${hits.every(Boolean) ? '✓' : '✗'} ${e.id}\t${e.d.map((d, i) => `${d}: ${hits[i] ?? '—'}`).join('\n      ')}`)
}
report.context = context
writeFileSync('content/history/verified.json', `${JSON.stringify(out, null, 1)}\n`)
console.log(`共 ${rows.length} 筆；年代相符 ${report.ok}`)
for (const [k, label] of [['differs', '年代不符'], ['nodata', 'Wikidata 沒有年代'], ['nopage', '找不到條目'], ['place', '座標不符'], ['context', '維基百科內文核對']]) console.log(`\n== ${label} ${report[k].length}\n${report[k].join('\n')}`)
