/** Natural Earth（公有領域）→ 地理底圖：現代國家、河流、湖泊、地形與海洋名稱、現代城市。 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Converter } from 'opencc-js'
import { topology } from 'topojson-server'
import { presimplify, simplify } from 'topojson-simplify'
import { quantize as q } from 'topojson-client'

const read = (f) => JSON.parse(readFileSync(`.geo-cache/${f}.geojson`, 'utf8')).features
const tw = Converter({ from: 'cn', to: 'twp' })
const FIX = { 大漠: '戈壁沙漠', 印度尼西亞: '印尼' }
const zh = (p) => {
  // 轉換工具會把譯名裡的「里」誤轉為「裡」
  const t = tw(p.NAME_ZHT || p.name_zht || p.NAME_ZH || p.name_zh || '').replace(/裡(?=[亞多斯約奧])/g, '里')
  return FIX[t] ?? t
}
const r2 = (n) => Math.round(n * 100) / 100

const NAMES = {
  TWN: ['台灣', 'Taiwan'], CHN: ['中國', 'China'], KOR: ['韓國', 'South Korea'], PRK: ['北韓', 'North Korea'], USA: ['美國', 'United States'], GBR: ['英國', 'United Kingdom'],
  MNG: ['蒙古', 'Mongolia'], CYN: ['北賽普勒斯', 'Northern Cyprus'], SAH: ['西撒哈拉', 'Western Sahara'], LAO: ['寮國', 'Laos'], VNM: ['越南', 'Vietnam'],
  COD: ['剛果民主共和國', 'DR Congo'], COG: ['剛果共和國', 'Congo'], CAF: ['中非', 'Central African Republic'], ARE: ['阿聯', 'United Arab Emirates'], DOM: ['多明尼加', 'Dominican Republic'],
  PSX: ['巴勒斯坦', 'Palestine'], FSM: ['密克羅尼西亞', 'Micronesia'], ATF: ['法屬南部領地', 'French Southern Lands'],
  HKG: ['香港', 'Hong Kong'], MAC: ['澳門', 'Macao'],
}
const DISPUTED = new Set(['TWN', 'KOS', 'SOL', 'CYN', 'SAH', 'PSX', 'KAS'])

const countries = read('ne_50m_admin_0_countries').filter((f) => f.properties.ADM0_A3 !== 'ATA').map((f) => {
  const p = f.properties, id = p.ADM0_A3
  const [z, e] = NAMES[id] ?? [zh(p).replace(/(共和國|聯邦|王國|公國)$/, (m, _, at) => (at >= 2 ? '' : m)), p.NAME_EN]
  return { type: 'Feature', id, properties: { z, e, x: r2(p.LABEL_X), y: r2(p.LABEL_Y), r: p.LABELRANK, c: p.CONTINENT, s: p.SUBREGION, ...(DISPUTED.has(id) ? { d: 1 } : {}) }, geometry: f.geometry }
})
const lakes = read('ne_50m_lakes').filter((f) => f.properties.scalerank <= 3).map((f) => ({ type: 'Feature', properties: {}, geometry: f.geometry }))
const rivers = read('ne_50m_rivers_lake_centerlines').filter((f) => f.geometry && f.properties.scalerank <= 6).map((f) => ({ type: 'Feature', properties: { r: f.properties.scalerank }, geometry: f.geometry }))
const fc = (features) => ({ type: 'FeatureCollection', features })
let t = topology({ countries: fc(countries), lakes: fc(lakes), rivers: fc(rivers) })
t = q(simplify(presimplify(t), 0.0012), 36000)

// 名稱標籤：取多邊形外框中心，只用於文字位置
const centre = (g) => {
  const rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((c) => c[0])
  const big = rings.sort((a, b) => b.length - a.length)[0]
  const xs = big.map((c) => c[0]), ys = big.map((c) => c[1])
  return [r2((Math.min(...xs) + Math.max(...xs)) / 2), r2((Math.min(...ys) + Math.max(...ys)) / 2)]
}
const title = (s) => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase())
const labels = [
  ...read('ne_50m_geography_regions_polys').filter((f) => /Range|Desert|Plateau|Basin|Plain|Peninsula/.test(f.properties.FEATURECLA) && f.properties.SCALERANK <= 3 && f.properties.REGION !== 'Antarctica')
    .map((f) => ({ k: 'land', z: zh(f.properties), e: title(f.properties.NAME_EN || f.properties.NAME), p: centre(f.geometry), r: f.properties.SCALERANK })),
  ...read('ne_50m_geography_marine_polys').filter((f) => f.properties.scalerank <= 3 && f.geometry)
    .map((f) => ({ k: 'sea', z: zh(f.properties), e: title(f.properties.name_en || f.properties.name), p: centre(f.geometry), r: f.properties.scalerank })),
].filter((l) => l.z && l.e)
const cities = read('ne_50m_populated_places').filter((f) => f.properties.SCALERANK <= 3).map((f) => {
  const p = f.properties
  return { z: zh(p), e: p.NAME_EN || p.NAME, p: [r2(p.LONGITUDE), r2(p.LATITUDE)], r: p.SCALERANK, c: p.ADM0_A3 }
})
mkdirSync('public/history', { recursive: true })
const text = JSON.stringify({ topology: t, labels, cities })
writeFileSync('public/history/base.json', text)
console.log((text.length / 1024).toFixed(0), 'KB', countries.length, labels.length, cities.length)
console.log(countries.map((c) => c.id + c.properties.z).filter((x) => x.length > 7 || x.length < 5).join(' '))
console.log(labels.map((l) => l.z).join(' '))
