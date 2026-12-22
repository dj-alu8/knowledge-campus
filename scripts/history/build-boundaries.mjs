/**
 * Cliopatria（CC BY 4.0）→ 依年代分塊的 TopoJSON。
 * 先執行 `node scripts/history/download.mjs`，再執行 `node --max-old-space-size=8000 scripts/history/build-boundaries.mjs`。
 *
 * 只做三種轉換：移除 RELATION（關係而非領土）、化簡座標、切成年代區塊。
 * 疆界的起訖年份完全沿用原資料，不做任何內插。
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { topology } from 'topojson-server'
import { presimplify, simplify, sphericalTriangleArea, filter, filterWeight } from 'topojson-simplify'

const OUT = 'public/history/boundaries'
/** 每塊的起始年（歷史紀年，負數為西元前）；資料密集的年代切得較細 */
const STARTS = [-3400, -1500, -750, -400, -200, 1, 250, 450, 650, 850, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1870, 1914, 1946]
const END = 2024
const DIGITS = 100 // 0.01 度，約 1 公里
/** 化簡門檻：三角形面積（球面度）。約等於 6 公里見方以下的轉折 */
const WEIGHT = 9e-7

const src = JSON.parse(readFileSync('.geo-cache/cliopatria.geojson', 'utf8')).features
const rows = src.filter((f) => f.properties.Type === 'POLITY')
const round = (c) => (typeof c[0] === 'number' ? [Math.round(c[0] * DIGITS) / DIGITS, Math.round(c[1] * DIGITS) / DIGITS] : c.map(round))
const features = rows.map((f, i) => {
  // 括號名稱是聯盟、帝國等「上層組合」，其成員另外成列
  const { Name, FromYear, ToYear, Wikipedia, Wikidata, MemberOf } = f.properties
  return { type: 'Feature', id: i, properties: { n: Name, a: FromYear, b: ToYear, w: Wikipedia, q: Wikidata, m: MemberOf }, geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) } }
})
console.log('rows', src.length, '→', features.length)

// 名稱表：同一名稱共用一筆
const names = new Map()
for (const f of features) {
  const { n, w, q } = f.properties
  if (!names.has(n)) names.set(n, { n, w, q })
}
const nameList = [...names.values()]
const nameIndex = new Map(nameList.map((x, i) => [x.n, i]))

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const manifest = []
for (const [i, from] of STARTS.entries()) {
  const to = (STARTS[i + 1] ?? END + 1) - 1
  const mine = features.filter((f) => f.properties.a <= to && f.properties.b >= from)
  let topo = topology({ p: { type: 'FeatureCollection', features: mine } })
  topo = simplify(presimplify(topo, sphericalTriangleArea), WEIGHT)
  // 去掉化簡後小到看不見、又不與鄰國共用邊界的碎島；保留每筆資料至少一個環
  topo = filter(topo, filterWeight(topo, WEIGHT * 1.5, (r) => Math.abs(ringArea(r))))
  // 量化並做差分編碼（TopoJSON 標準格式）
  const packed = pack(topo)
  const merged = mergeRows(packed.objects.p.geometries)
  const out = { type: 'Topology', transform: packed.transform, objects: { p: { type: 'GeometryCollection', geometries: merged } }, arcs: packed.arcs }
  const file = `${from < 0 ? `bc${-from}` : from}.json`
  const text = JSON.stringify(out)
  writeFileSync(`${OUT}/${file}`, text)
  manifest.push({ file, from, to })
  console.log(file, mine.length, '→', merged.length, (text.length / 1024).toFixed(0), 'KB')
}
writeFileSync(`${OUT}/index.json`, JSON.stringify({ chunks: manifest, names: nameList.map((x) => ({ n: x.n, w: x.w, q: x.q })) }))

function ringArea(r) {
  let s = 0
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1])
  return (s / 2) * (Math.PI / 180) ** 2 * Math.cos((r[0][1] * Math.PI) / 180)
}

function pack(t) {
  const [x0, y0] = [-180, -90]
  const k = 1 / DIGITS
  const arcs = t.arcs.map((arc) => {
    let px = 0, py = 0
    const out = []
    for (const p of arc) {
      const x = Math.round((p[0] - x0) / k), y = Math.round((p[1] - y0) / k)
      if (out.length && x === px && y === py) continue
      out.push(out.length ? [x - px, y - py] : [x, y])
      px = x
      py = y
    }
    if (out.length < 2) out.push([0, 0])
    return out
  })
  return { ...t, transform: { scale: [k, k], translate: [x0, y0] }, arcs }
}

/** 相鄰年份、幾何完全相同的列合併，減少體積；年份範圍的聯集不變 */
function mergeRows(geoms) {
  const out = []
  const last = new Map()
  for (const g of geoms.filter((x) => x.type && x.arcs?.length).sort((a, b) => a.properties.a - b.properties.a)) {
    const { n, a, b, m } = g.properties
    const key = `${n}|${m}|${JSON.stringify(g.arcs)}`
    const prev = last.get(key)
    if (prev && prev.properties.b + 1 >= a) {
      prev.properties.b = Math.max(prev.properties.b, b)
      continue
    }
    const item = { type: g.type, arcs: g.arcs, properties: { i: nameIndex.get(n), a, b, ...(m ? { m: m.split(';').map((x) => nameIndex.get(x)).filter((x) => x !== undefined && x !== nameIndex.get(n)) } : {}) } }
    out.push(item)
    last.set(key, item)
  }
  return out
}
