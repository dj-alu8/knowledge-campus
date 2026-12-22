/** 在名稱表寫入每個政權在資料集中的最早與最晚年份（歷史紀年），供搜尋跳轉使用。 */
import { readFileSync, writeFileSync } from 'node:fs'

const dir = 'public/history/boundaries'
const index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8'))
for (const x of index.names) { delete x.a; delete x.b }
for (const c of index.chunks) {
  for (const g of JSON.parse(readFileSync(`${dir}/${c.file}`, 'utf8')).objects.p.geometries) {
    const x = index.names[g.properties.i]
    x.a = Math.min(x.a ?? Infinity, g.properties.a)
    x.b = Math.max(x.b ?? -Infinity, g.properties.b)
  }
}
writeFileSync(`${dir}/index.json`, JSON.stringify(index))
console.log('spans', index.names.filter((x) => x.a !== undefined).length, '/', index.names.length)
