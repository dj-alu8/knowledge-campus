/** ```line-chart``` 的格式：x、y 各一行，之後每行一條線；選用的 note 是圖下說明。 */
export interface LineChartSpec { x: string; y: string; log: boolean; logY: boolean; at: number[]; series: { name: string; values: number[] }[]; note?: string }

const numbers = (s: string) => s.trim().split(/\s+/).map(Number)
export function parseLineChart(code: string): LineChartSpec {
  const rows = code.split('\n').map((l) => l.trim()).filter(Boolean)
  const spec: LineChartSpec = { x: '', y: '', log: false, logY: false, at: [], series: [] }
  for (const row of rows) {
    const colon = row.indexOf(':')
    const key = row.slice(0, colon).trim(), value = row.slice(colon + 1).trim()
    if (colon < 1 || !value) throw new Error(row)
    if (key === 'x' || key === 'x log') {
      const bar = value.lastIndexOf('|')
      Object.assign(spec, { x: value.slice(0, bar).trim(), at: numbers(value.slice(bar + 1)), log: key !== 'x' })
    } else if (key === 'y' || key === 'y log') Object.assign(spec, { y: value, logY: key !== 'y' })
    else if (key === 'note') spec.note = value
    else spec.series.push({ name: key, values: numbers(value) })
  }
  const { at, series } = spec
  if (at.length < 2 || at.length > 60 || at.some((v, i) => !Number.isFinite(v) || (i > 0 && v <= at[i - 1]) || (spec.log && v <= 0))) throw new Error('x')
  if (!series.length || series.length > 3) throw new Error('1–3')
  for (const s of series) if (s.values.length !== at.length || !s.values.every((v) => Number.isFinite(v) && (!spec.logY || v > 0))) throw new Error(s.name)
  return spec
}

/** 對數軸的刻度：由 1、2、5 的倍數包住整個範圍 */
export function logTicks(min: number, max: number): number[] {
  const all = Array.from({ length: 24 }, (_, i) => i - 12).flatMap((e) => [1, 2, 5].map((m) => Number((m * 10 ** e).toPrecision(3))))
  const from = all.findLastIndex((t) => t <= min), to = all.findIndex((t) => t >= max)
  return all.slice(Math.max(0, from), to < 0 ? undefined : to + 1)
}

/** 整齊的刻度：1、2、5 的倍數 */
export function ticks(max: number, count = 4): number[] {
  const raw = max / count, unit = 10 ** Math.floor(Math.log10(raw))
  const step = unit * ([1, 2, 5, 10].find((m) => m * unit >= raw * 0.999) ?? 10)
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => Number((i * step).toPrecision(12)))
}
