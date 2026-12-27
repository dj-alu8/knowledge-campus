/**
 * GeoJSON 匯入：每個 Feature 轉成一筆歷史資料，再交給 parseBook 驗證。
 * Polygon／MultiPolygon → 歷史疆界，LineString／MultiLineString → 歷史路線（第一段是主線，其餘是支線），Point → 歷史地點（有 kind 時為事件）。
 * 座標必須是 WGS84 經緯度；缺少名稱或年代會列為錯誤，不會自行補上。
 */
import { historyShelf, HISTORY_COLLECTION, parseHistoryDate } from '../core/history.ts'
import { tr } from '../core/i18n.ts'
import { slugify, uniqueId } from '../core/ids.ts'
import { HISTORY_TYPES, type HistoryType } from '../core/schema.ts'

type Obj = Record<string, unknown>
export type GeoResult = { source: string; raw: Obj } | { source: string; error: string }

const GEOMETRIES = ['Point', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon']
const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
export const isGeoJson = (v: unknown): v is Obj => isObject(v) && (v.type === 'FeatureCollection' || v.type === 'Feature' || (GEOMETRIES.includes(String(v.type)) && 'coordinates' in v))

/** 常見欄位名稱；第一個有值的為準 */
const pick = (p: Obj, ...keys: string[]): unknown => keys.map((k) => p[k]).find((v) => v !== undefined && v !== null && v !== '')
const text = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined)
/** GeoJSON 常以負數表示西元前；數字字串也一併接受 */
const date = (v: unknown): string | number | undefined => (typeof v === 'string' && /^-?\d+$/.test(v.trim()) ? Number(v) : typeof v === 'string' || typeof v === 'number' ? v : undefined)
const strings = (v: unknown): string[] | undefined => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(/[,，、;]/).map((x) => x.trim()).filter(Boolean) : undefined)
const clean = (o: Obj): Obj => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))

export function parseGeoJson(name: string, json: Obj): GeoResult[] {
  const features = json.type === 'FeatureCollection' ? (Array.isArray(json.features) ? json.features : []) : [json.type === 'Feature' ? json : { type: 'Feature', properties: { title: name.replace(/\.[^.]+$/, '') }, geometry: json }]
  if (!features.length) return [{ source: name, error: tr('檔案裡沒有任何 Feature', 'The file has no features') }]
  const used: string[] = []
  return features.map((f: unknown, i): GeoResult => {
    const p = isObject(f) && isObject(f.properties) ? f.properties : {}
    const title = text(pick(p, 'title', 'name', 'NAME', 'Name'))
    const source = `${name} #${i + 1}${title ? ` ${title}` : ''}`
    const g = isObject(f) && isObject(f.geometry) ? f.geometry : null
    if (!g || !GEOMETRIES.includes(String(g.type))) return { source, error: tr(`不支援的幾何類型：${String(g?.type ?? '空白')}。可用 ${GEOMETRIES.join('、')}`, `Unsupported geometry: ${String(g?.type ?? 'none')}. Use ${GEOMETRIES.join(', ')}`) }
    if (!title) return { source, error: tr('缺少名稱：properties 需要 title 或 name', 'Missing name: properties needs “title” or “name”') }
    const start = date(pick(p, 'startDate', 'validFrom', 'start', 'from', 'year', 'FromYear')), end = date(pick(p, 'endDate', 'validTo', 'end', 'to', 'ToYear'))
    if (start === undefined || !parseHistoryDate(start)) return { source, error: tr('缺少可辨識的開始年代：properties 需要 startDate 或 validFrom（例如 "221 BCE" 或 -221；沒有西元 0 年）', 'Missing a readable start date: properties needs “startDate” or “validFrom”, such as "221 BCE" or -221. There is no year 0') }

    const line = g.type === 'LineString' || g.type === 'MultiLineString'
    const area = g.type === 'Polygon' || g.type === 'MultiPolygon'
    const fallback: HistoryType = area ? 'historical-boundary' : line ? 'historical-route' : p.kind ? 'historical-event' : 'historical-place'
    const type = (HISTORY_TYPES as readonly unknown[]).includes(p.type) ? (p.type as HistoryType) : fallback
    const englishTitle = text(pick(p, 'englishTitle', 'englishName', 'name_en', 'NAME_EN')) ?? ''
    const id = uniqueId(`u-${slugify(`${englishTitle || title} ${start}`) || slugify(name.replace(/\.[^.]+$/, '')) || 'geojson'}`, used)
    used.push(id)
    const summary = text(pick(p, 'summary', 'description')) ?? ''
    const src = text(p.source)
    return {
      source,
      raw: {
        id, type, title, englishTitle, summary, collectionIds: [HISTORY_COLLECTION], categoryIds: [historyShelf(type)!], tags: strings(p.tags) ?? [],
        chapters: summary ? [{ id: 'thirty-seconds', title: tr('30 秒認識', '30-Second Overview'), level: 1, content: summary }] : [],
        references: src ? [{ title: src, ...(text(p.url) ? { url: text(p.url) } : {}), verified: false }] : [],
        metadata: clean({
          startDate: start, endDate: end, datePrecision: p.datePrecision, dateUncertainty: text(p.dateUncertainty), regionIds: strings(p.regionIds), polityIds: strings(p.polityIds), polityId: text(p.polityId),
          kind: p.kind, confidence: p.confidence, importance: p.importance, disputed: text(p.disputed), placeName: text(p.placeName), source: src, license: text(p.license),
          boundaryType: area ? p.boundaryType : undefined, accuracy: area ? p.accuracy : undefined, routeKind: p.routeKind,
          ...(area ? { geometry: { type: g.type, coordinates: g.coordinates } } : line ? routeOf(g) : { coordinates: flat([g.coordinates])[0] }),
        }),
      },
    }
  })
}
const routeOf = (g: Obj): Obj => {
  if (g.type === 'LineString') return { path: flat(g.coordinates) }
  const [path = [], ...branches] = (Array.isArray(g.coordinates) ? g.coordinates : []).map(flat)
  return { path, ...(branches.length ? { branches } : {}) }
}
/** 去掉高度，只留經緯度 */
const flat = (v: unknown): unknown[] => (Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? x.slice(0, 2) : x)) : [])
