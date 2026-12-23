/**
 * 將標誌編號（與官方名稱）逐一對照官方條文，寫出 content/traffic/signs-checked.json：{ 國家: { 編號: 條文位置 } }。
 * 只有列在這個檔案裡的標誌會標示為「已查證」。需要 .geo-cache/traffic/ 裡的官方文字。
 */
import fs from 'node:fs'
import { CACHE, signRows } from './signs.mjs'

const read = (f) => fs.readFileSync(`${CACHE}/${f}`, 'utf8')
/** 全形英數與符號轉半形，去除空白 */
const norm = (s) => s.replace(/[０-９Ａ-Ｚａ-ｚ．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/○|〇/g, '0').replace(/\s+/g, '')

/* 臺灣：依「第 N 條」切開，找出含「警N」的條文 */
const tw = norm(read('tw.txt')).split(/(?=第\d+(?:-\d+|條之\d+)?條)/)
/** 條文只有圖例、沒有寫出編號的標誌，以名稱對照 */
const TW_BY_NAME = { 警11: '岔路標誌' }
const TW = (s) => {
  if (TW_BY_NAME[s.code]) return `第 ${/^第(\d+)條/.exec(tw.find((a) => a.includes(TW_BY_NAME[s.code]) && /^第\d+條/.test(a) && a.indexOf(TW_BY_NAME[s.code]) < 80))?.[1]} 條`
  const code = s.code.replace(/-/g, '之')
  for (const a of tw) {
    if (a.includes(`「${s.code}」`) || a.includes(`「${code}」`) || a.includes(`${s.code}`) && /^(施工|附牌|通學)/.test(s.code)) {
      const n = /^第(\d+(?:-\d+)?)條/.exec(a)
      if (n && (!s.local || a.includes(norm(s.local)) || a.includes(norm(s.local).slice(0, 4)))) return `第 ${n[1]} 條`
    }
  }
}
/* 日本：別表第一的番号 */
const jp = new Map(read('jp-codes.txt').split('\n').filter(Boolean).map((l) => { const [, c, name] = l.split('|'); return [norm(c ?? '').replace(/の/g, '-').replace(/[―－‐ー]/g, '-'), norm(name ?? '')] }))
const jpAll = new Set(jp.keys())
for (const m of norm(read('jp-s.txt')).replace(/の/g, '-').replace(/[―－‐]/g, '-').matchAll(/（(\d{3}(?:-\d+)*)-([A-Z])[～・]([A-Z])）/g)) {
  jpAll.add(m[1])
  for (let c = m[2].charCodeAt(0); c <= m[3].charCodeAt(0); c++) jpAll.add(`${m[1]}-${String.fromCharCode(c)}`)
}
for (const m of norm(read('jp-s.txt')).replace(/の/g, '-').matchAll(/（(\d{3}(?:-\d+)*)）/g)) jpAll.add(m[1])
const JP = (s) => (jpAll.has(s.code) || jpAll.has(`${s.code}-A`) ? `別表第一 ${s.code}` : undefined)
/* 韓國：별표 6 */
const kr = read('kr/s6.txt'), krFlat = kr.replace(/\s+/g, '')
const KR = (s) => {
  const code = s.code.replace(/-/g, '의')
  const [base, sub] = code.split('의')
  // 「138의2」在表格中會斷成兩行：「138 교 량 …」與「-의2 …」
  const named = sub && kr.split('\n').some((l) => l.replace(/\s/g, '').startsWith(`${base}${s.local.slice(0, 3)}`))
  if (sub ? !named && !new RegExp(`^ *${base} [^\\n]*\\n *의${sub}`, 'm').test(kr) : !new RegExp(`(^|[^0-9])${code}([^0-9의]|$)`, 'm').test(kr)) return
  if (new RegExp(`${code}[^0-9]{0,6}삭제`).test(krFlat)) return
  return `별표 6 ${code}`
}
/* 英國：TSRGD 2016 的 diagram 編號 */
const uk = read('uk.txt')
const GB = (s) => (new RegExp(`(^|[^0-9.])${s.code.replace(/\./g, '\\.')}(?![0-9]|\\.\\d|[A-Z](?![a-z-]))`, 'm').test(uk) ? `diagram ${s.code}` : undefined)
/* 美國：MUTCD 第 11 版的章節標題 */
const us = read('us.txt').replace(/\r/g, '').replace(/\.{5,}.*$/gm, '')
const heads = [...us.matchAll(/^ *Section (\d[A-Z]\.\d+)\s+([^\n]*(?:\n(?! *(?:Section|Standard|Guidance|Option|Support))[^\n]+)?)/gm)].map((m) => ({ at: m.index, n: m[1], t: m[2].replace(/\s+/g, ' ') }))
const CHAPTER = { R: /^2B/, W: /^2C/, S: /^7B/, R15: /^8B/, W10: /^8B/, D: /^2[DHI]/, E: /^2E/, M: /^(2D|6)/, G: /^6/, W11: /^2C/ }
const US = (s) => {
  const code = s.code
  const chapter = CHAPTER[code.split('-')[0]] ?? CHAPTER[code[0]]
  const exact = new RegExp(`(^|[^A-Z0-9-])${code}(?![0-9])[a-z]?(?=[^0-9]|$)`)
  const h = heads.find((x) => chapter?.test(x.n) && exact.test(x.t))
  if (h) return `Section ${h.n}`
  for (const x of heads) {
    const r = /\b([A-Z])(\d+)-(\d+)[a-zA-Z]* (?:through|to) \1\2-(\d+)/.exec(x.t)
    const c = /^([A-Z])(\d+)-(\d+)/.exec(code)
    if (r && c && r[1] === c[1] && r[2] === c[2] && +c[3] >= +r[3] && +c[3] <= +r[4]) return `Section ${x.n}`
  }
  const body = new RegExp(`\\(${code}[a-zA-Z]*[,)]`)
  for (let i = 0; i < heads.length; i++) if (chapter?.test(heads[i].n) && body.test(us.slice(heads[i].at, heads[i + 1]?.at))) return `Section ${heads[i].n}`
  const other = heads.find((x) => exact.test(x.t))
  if (other) return `Section ${other.n}`
  const m = us.search(new RegExp(`\\(${code}[a-zA-Z]*[,)]`))
  if (m >= 0) { const b = heads.filter((x) => x.at < m).at(-1); if (b) return `Section ${b.n}` }
  if (new RegExp(`(^|\\s)${code}(\\s|$)`, 'm').test(us)) return `Chapter ${{ R: '2B', W: '2C', S: '7B' }[code[0]] ?? ''}`
}
/* 德國：StVO Anlage 1–3 的 Zeichen 編號 */
const de = read('off/de.txt').replace(/\s+/g, ' ')
const DE = (s) => {
  const c = s.code.replace(/-\d+$/, '')
  if (!new RegExp(`Zeichen ${c.replace('.', '\\.')}(?![0-9.]\\d*)`).test(de)) return
  return `StVO, Zeichen ${c}`
}

const check = { TWN: TW, JPN: JP, KOR: KR, GBR: GB, USA: US, DEU: DE }
const out = {}
const miss = []
for (const s of signRows()) {
  const f = check[s.country]
  if (!f || s.opts.status === 'pending') continue
  const at = f(s)
  if (at) (out[s.country] ??= {})[s.code] = at
  else miss.push(`${s.country} ${s.code} ${s.local ?? ''}`)
}
fs.writeFileSync('content/traffic/signs-checked.json', JSON.stringify(out, null, 1) + '\n')
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.keys(v).length])))
console.log('未對上：', miss.length, '\n' + miss.join('\n'))
