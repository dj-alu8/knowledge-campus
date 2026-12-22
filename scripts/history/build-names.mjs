/** 為 Cliopatria 的政權名稱補上中文。來源：Wikidata 標籤（CC0）；人工修正寫在 polity-names.json。 */
import { readFileSync, writeFileSync } from 'node:fs'
import { Converter } from 'opencc-js'
import { entities } from './wikidata.mjs'

const file = 'public/history/boundaries/index.json'
const index = JSON.parse(readFileSync(file, 'utf8'))
const manual = JSON.parse(readFileSync('scripts/history/polity-names.json', 'utf8'))
const data = await entities(index.names.map((x) => x.q))
const tw = Converter({ from: 'cn', to: 'twp' })
const plain = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/^the /, '').normalize('NFKD').replace(/[^a-z ]/g, '').trim()
const HAN = /[\u3400-\u9fff]/
const missing = [], differs = []
for (const x of index.names) {
  const e = data[x.q] ?? {}
  const label = [e.zh, e.zhwiki].find((s) => s && HAN.test(s))
  const bare = x.n.replace(/^\((.*)\)$/, '$1')
  delete x.z
  if (manual[bare]) x.z = manual[bare]
  else if (label) {
    x.z = tw(label).replace(/\s*[（(].*?[)）]$/, '').replace(/裡/g, '里')
    if (plain(bare) !== plain(x.w || '')) differs.push(`${x.n}\t${x.w}\t${x.z}`)
  } else missing.push(`${x.n}\t${x.w}\t${x.q}`)
}
writeFileSync(file, JSON.stringify(index))
writeFileSync('.geo-cache/names-missing.txt', missing.join('\n'))
writeFileSync('.geo-cache/names-differs.txt', differs.join('\n'))
console.log('names', index.names.length, 'missing', missing.length, 'differs', differs.length)
await import('./build-spans.mjs')
