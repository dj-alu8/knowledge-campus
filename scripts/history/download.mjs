/** 下載原始資料到 .geo-cache/（不進版本控制）。轉換後的檔案在 public/history/。 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson'
const FILES = {
  // Natural Earth：公有領域
  ...Object.fromEntries(['ne_50m_admin_0_countries', 'ne_50m_lakes', 'ne_50m_rivers_lake_centerlines', 'ne_50m_geography_regions_polys', 'ne_50m_geography_marine_polys', 'ne_50m_populated_places'].map((f) => [`${f}.geojson`, `${NE}/${f}.geojson`])),
  'SR_50M.zip': 'https://naciscdn.org/naturalearth/50m/raster/SR_50M.zip',
  // Cliopatria v0.2.2：CC BY 4.0
  'cliopatria.geojson.zip': 'https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.2/cliopatria.geojson.zip',
}
mkdirSync('.geo-cache', { recursive: true })
for (const [name, url] of Object.entries(FILES)) {
  const path = `.geo-cache/${name}`
  if (existsSync(path)) continue
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  writeFileSync(path, Buffer.from(await res.arrayBuffer()))
  if (name.endsWith('.zip')) execFileSync('tar', ['-xf', name], { cwd: '.geo-cache' })
  console.log(name)
}
