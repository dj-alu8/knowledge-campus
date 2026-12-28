/** 書中投影插圖使用的投影。輸入經緯度（度），輸出平面座標：地球半徑為 1，向北為正。 */
export type Projection = (lon: number, lat: number) => [number, number]
const RAD = Math.PI / 180

export const PROJECTIONS = {
  mercator: (lon, lat) => [lon * RAD, Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2))],
  'gall-peters': (lon, lat) => [(lon * RAD) / Math.SQRT2, Math.SQRT2 * Math.sin(lat * RAD)],
  miller: (lon, lat) => [lon * RAD, 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))],
  // Šavrič 等人（2011）的多項式
  'natural-earth': (lon, lat) => {
    const p = lat * RAD, a = p * p, b = a * a
    return [lon * RAD * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b))), p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b)))]
  },
} satisfies Record<string, Projection>
export type ProjectionName = keyof typeof PROJECTIONS

/** 以 (lon0, lat0) 為中心的等積方位投影：單一國家的真實大小 */
export const trueSize = (lon0: number, lat0: number): Projection => (lon, lat) => {
  const l = (lon - lon0) * RAD, p = lat * RAD, q = lat0 * RAD
  const k = Math.sqrt(2 / (1 + Math.sin(q) * Math.sin(p) + Math.cos(q) * Math.cos(p) * Math.cos(l)))
  return [k * Math.cos(p) * Math.sin(l), k * (Math.cos(q) * Math.sin(p) - Math.sin(q) * Math.cos(p) * Math.cos(l))]
}

/** 地面上的正圓（不可跨越換日線） */
export function circle(lon: number, lat: number, radius: number, steps = 48): [number, number][] {
  const p = lat * RAD, r = radius * RAD
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * 2 * Math.PI
    const q = Math.asin(Math.sin(p) * Math.cos(r) + Math.cos(p) * Math.sin(r) * Math.cos(t))
    return [lon + Math.atan2(Math.sin(t) * Math.sin(r) * Math.cos(p), Math.cos(r) - Math.sin(p) * Math.sin(q)) / RAD, q / RAD]
  })
}

export type FigureLine = { caption: string } & ({ kind: 'world'; projection: ProjectionName } | { kind: 'size'; as: 'mercator' | 'true'; countries: string[] })

/** 每行一張圖：`投影 | 說明`，或 `size mercator|true 國家代碼… | 說明` */
export function parseMapFigures(code: string): FigureLine[] {
  const lines = code.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!lines.length || lines.length > 4) throw new Error('1–4')
  return lines.map((line) => {
    const bar = line.indexOf('|')
    const [name, as, ...countries] = (bar < 0 ? line : line.slice(0, bar)).trim().split(/\s+/)
    const caption = bar < 0 ? '' : line.slice(bar + 1).trim()
    if (name === 'size' && (as === 'mercator' || as === 'true') && countries.length > 0 && countries.length <= 3 && countries.every((c) => /^[A-Z]{3}$/.test(c))) return { kind: 'size', as, countries, caption }
    if (Object.hasOwn(PROJECTIONS, name) && !as) return { kind: 'world', projection: name as ProjectionName, caption }
    throw new Error(line)
  })
}
