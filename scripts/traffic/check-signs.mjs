/** 檢查標誌清單：語意代碼存在、檔名在 Commons 清單內、編號不重複、形狀與顏色齊全。 */
import fs from 'node:fs'
import { parse } from 'yaml'
import { CACHE, signRows } from './signs.mjs'

const semantics = parse(fs.readFileSync('content/traffic/semantics.yaml', 'utf8'))
const defaults = {}
for (const f of fs.readdirSync('content/traffic/signs')) {
  const doc = parse(fs.readFileSync(`content/traffic/signs/${f}`, 'utf8'))
  for (const c of Array.isArray(doc) ? doc : [doc]) defaults[c.country] = c.defaults ?? {}
}
const known = new Set()
for (const f of fs.existsSync(CACHE) ? fs.readdirSync(CACHE).filter((x) => /^[gh]-/.test(x)) : [])
  for (const l of fs.readFileSync(`${CACHE}/${f}`, 'utf8').split('\n')) known.add(l.split(' | ')[0].replace(/_/g, ' ').trim())

const problems = []
const count = {}
const seen = new Set()
for (const s of signRows()) {
  const at = `${s.country} ${s.code}`
  count[s.country] = (count[s.country] ?? 0) + 1
  const meaning = semantics[s.semantic]
  if (!meaning) problems.push(`${at}: 沒有語意 ${s.semantic}`)
  if (known.size && !known.has(s.file.replace(/_/g, ' '))) problems.push(`${at}: 清單沒有檔案 ${s.file}`)
  if (seen.has(at)) problems.push(`${at}: 編號重複`)
  seen.add(at)
  if (s.local !== null && typeof s.local !== 'string') problems.push(`${at}: 當地名稱不是文字`)
  if (typeof s.opts !== 'object') problems.push(`${at}: 選項格式錯誤`)
  const base = defaults[s.country][s.opts.cat ?? meaning?.[0]] ?? defaults[s.country][meaning?.[0]]
  if (!(s.opts.shape ?? base?.[0]) || !(s.opts.colors ?? base?.[1])) problems.push(`${at}: 缺形狀或顏色（${s.opts.cat ?? meaning?.[0]}）`)
}
console.log(count, '合計', seen.size)
console.log(problems.length ? problems.join('\n') : '沒有問題')
process.exitCode = problems.length ? 1 : 0
