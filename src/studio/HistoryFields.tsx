/** 歷史資料的時間、地點與可信度欄位。所有值都寫進 metadata，儲存時由 schema 驗證。 */
import { regions } from 'virtual:kc/history'
import { MapPin, Upload, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Loading, toastError } from '@/app/ui'
import {
  ACCURACIES, ACCURACY_LABELS, BOUNDARY_TYPES, BOUNDARY_TYPE_LABELS, CONFIDENCE, CONFIDENCE_LABELS, DATE_PRECISIONS, EVENT_KIND_LABELS, EVENT_KINDS, formatDate, geometrySchema, parseHistoryDate,
  PRECISION_LABELS, ROUTE_KIND_LABELS, ROUTE_KINDS, type HistoryMetadata,
} from '@/core/history'
import { language, tr } from '@/core/i18n'
import type { BookSummary, KnowledgeType } from '@/core/schema'
import { useStore } from '@/data/store'
import { isGeoJson, parseGeoJson } from '@/history/geojson'
import { Field } from './fields'
import { BookPicker } from './MarkdownEditor'

const MapPicker = lazy(() => import('@/history/MapPicker'))
type Meta = Record<string, unknown>
interface Props { book: { id?: string; type: KnowledgeType; title: string; metadata: Meta }; patch(m: Meta): void }

export function HistoryFields({ book, patch }: Props) {
  const meta = book.metadata as HistoryMetadata
  const [map, setMap] = useState<'point' | 'path'>()
  const set = (values: Meta) => {
    const next: Meta = { ...book.metadata, ...values }
    for (const k of Object.keys(values)) if (next[k] === undefined || next[k] === '' || (Array.isArray(next[k]) && !(next[k] as unknown[]).length)) delete next[k]
    patch(next)
  }
  const select = <T extends string>(label: string, key: string, options: readonly T[], names: Record<T, string>, empty: string) => (
    <Field label={label}><select className="input" value={(book.metadata[key] as string | undefined) ?? ''} onChange={(e) => set({ [key]: e.target.value || undefined })}><option value="">{empty}</option>{options.map((o) => <option key={o} value={o}>{names[o]}</option>)}</select></Field>
  )
  const text = (label: string, key: string, placeholder = '', long = false) => {
    const props = { className: `input ${long ? 'min-h-16' : ''}`, placeholder, maxLength: key === 'dateUncertainty' || key === 'disputed' || key === 'source' ? 1000 : 200, value: (book.metadata[key] as string | undefined) ?? '' }
    return <Field label={label}>{long ? <textarea {...props} onChange={(e) => set({ [key]: e.target.value })} /> : <input {...props} onChange={(e) => set({ [key]: e.target.value })} />}</Field>
  }
  const unset = tr('未指定', 'Not set')
  const known = new Set(regions.map((r) => r.id))
  const chosen = new Set(meta.regionIds ?? [])
  const route = book.type === 'historical-route', boundary = book.type === 'historical-boundary'

  const importGeometry = async (file: File) => {
    const json = JSON.parse(await file.text()) as unknown
    const first = isGeoJson(json) ? parseGeoJson(file.name, withDates(json, meta)).find((r) => 'raw' in r) : undefined
    const m = first && 'raw' in first ? (first.raw.metadata as Meta) : {}
    const r = geometrySchema.safeParse(m.geometry)
    if (!r.success) throw new Error(tr('檔案裡找不到可用的 Polygon 或 MultiPolygon（經緯度、每圈至少 4 點）', 'No usable Polygon or MultiPolygon found (longitude/latitude, at least 4 points per ring)'))
    set({ geometry: r.data, source: meta.source ?? m.source, license: meta.license ?? m.license })
  }

  return (
    <fieldset className="space-y-4" data-testid="history-fields">
      <legend className="label">{tr('時間與地點', 'Time and place')}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField label={boundary ? tr('適用起始', 'Valid from') : tr('開始', 'Start')} value={meta.startDate} onChange={(startDate) => set({ startDate })} />
        <DateField label={boundary ? tr('適用結束', 'Valid to') : tr('結束（可留空）', 'End (optional)')} value={meta.endDate} onChange={(endDate) => set({ endDate })} />
        {select(tr('年代精度', 'Date precision'), 'datePrecision', DATE_PRECISIONS, PRECISION_LABELS, unset)}
        {select(tr('可信度', 'Confidence'), 'confidence', CONFIDENCE, CONFIDENCE_LABELS, unset)}
      </div>
      {!meta.startDate && <p className="text-sm text-brass-ink">{tr('填了開始年代，才會出現在地圖與時間軸上。', 'It appears on the map and timelines once it has a start date.')}</p>}
      {text(tr('年代說明', 'About the dates'), 'dateUncertainty', tr('例如：史料記載不一，學界多採此年', 'For example: sources disagree; most scholars use this year'))}
      <div>
        <span className="label">{tr('地區', 'Regions')}</span>
        <div className="flex flex-wrap gap-1.5">{regions.map((r) => (
          <button key={r.id} type="button" aria-pressed={chosen.has(r.id)} onClick={() => set({ regionIds: chosen.has(r.id) ? [...chosen].filter((x) => x !== r.id) : [...chosen, r.id] })} className={`rounded-md border px-2.5 py-1 text-sm ${chosen.has(r.id) ? 'border-moss bg-moss-soft font-medium text-moss-ink' : 'border-line hover:border-ink-3'}`}>{language === 'en' ? r.englishName : r.name}</button>
        ))}</div>
        {[...chosen].some((x) => !known.has(x)) && <p className="mt-1 text-xs text-ink-3">{tr('另有：', 'Also: ')}{[...chosen].filter((x) => !known.has(x)).join(', ')}</p>}
      </div>

      {route ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn" onClick={() => setMap('path')}><MapPin size={16} aria-hidden />{tr('在地圖上畫路線', 'Draw the route on the map')}</button>
          <span className="text-sm text-ink-2">{meta.path ? tr(`已有 ${meta.path.length} 個站點`, `${meta.path.length} points`) : tr('尚未畫出路線', 'No route yet')}</span>
        </div>
      ) : boundary ? (
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn cursor-pointer focus-within:border-moss"><Upload size={16} aria-hidden />{tr('匯入疆界 GeoJSON', 'Import boundary GeoJSON')}<input type="file" className="sr-only" accept=".geojson,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importGeometry(f).catch(toastError) }} /></label>
          <span className="text-sm text-ink-2">{meta.geometry ? tr(`${meta.geometry.type}，${points(meta.geometry)} 個頂點`, `${meta.geometry.type}, ${points(meta.geometry)} vertices`) : tr('尚未匯入幾何', 'No geometry yet')}</span>
          {meta.geometry && <button type="button" className="btn btn-ghost" onClick={() => setMap('point')}><MapPin size={16} aria-hidden />{tr('在地圖上檢查', 'Check on the map')}</button>}
        </div>
      ) : (
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <NumberField label={tr('經度', 'Longitude')} limit={180} value={meta.coordinates?.[0]} onChange={(v) => set({ coordinates: v === undefined ? undefined : [v, meta.coordinates?.[1] ?? 0] })} />
          <NumberField label={tr('緯度', 'Latitude')} limit={90} value={meta.coordinates?.[1]} onChange={(v) => set({ coordinates: v === undefined ? undefined : [meta.coordinates?.[0] ?? 0, v] })} />
          <button type="button" className="btn col-span-2 sm:col-span-1" onClick={() => setMap('point')}><MapPin size={16} aria-hidden />{tr('在地圖上選', 'Pick on the map')}</button>
        </div>
      )}
      {!route && !boundary && text(tr('地點名稱', 'Place name'), 'placeName')}

      <div className="grid gap-4 sm:grid-cols-2">
        {book.type === 'historical-event' && select(tr('事件類型', 'Kind of event'), 'kind', EVENT_KINDS, EVENT_KIND_LABELS, unset)}
        {route && select(tr('路線類型', 'Kind of route'), 'routeKind', ROUTE_KINDS, ROUTE_KIND_LABELS, unset)}
        {boundary && select(tr('疆界性質', 'Kind of boundary'), 'boundaryType', BOUNDARY_TYPES, BOUNDARY_TYPE_LABELS, unset)}
        {boundary && select(tr('精確程度', 'Accuracy'), 'accuracy', ACCURACIES, ACCURACY_LABELS, unset)}
        <Field label={tr('在地圖上的重要程度', 'Prominence on the map')}><select className="input" value={meta.importance ?? ''} onChange={(e) => set({ importance: e.target.value ? Number(e.target.value) : undefined })}><option value="">{unset}</option><option value={1}>{tr('世界地圖就顯示', 'Shown on the world map')}</option><option value={2}>{tr('一般', 'Normal')}</option><option value={3}>{tr('放大後才顯示', 'Shown when zoomed in')}</option></select></Field>
        {text(tr('原文名稱', 'Original name'), 'originalName')}
      </div>
      {boundary
        ? <><EntityPicker label={tr('所屬政權', 'Polity')} single ids={meta.polityId ? [meta.polityId] : []} types={['historical-polity', 'dynasty', 'civilization']} exclude={book.id} onChange={(x) => set({ polityId: x[0] })} />{text(tr('資料來源', 'Source'), 'source', tr('疆界從哪裡來？沒有來源的疆界請註明', 'Where does this boundary come from? Say so if there is no source'))}{text(tr('授權', 'Licence'), 'license', 'CC BY 4.0')}</>
        : <><EntityPicker label={tr('相關政權與王朝', 'Polities and dynasties')} ids={meta.polityIds ?? []} types={['historical-polity', 'dynasty']} exclude={book.id} onChange={(polityIds) => set({ polityIds })} /><EntityPicker label={tr('相關文明', 'Civilizations')} ids={meta.civilizationIds ?? []} types={['civilization']} exclude={book.id} onChange={(civilizationIds) => set({ civilizationIds })} /></>}
      {text(tr('爭議', 'Disputes'), 'disputed', tr('領土、年代或敘事的不同說法（選填）', 'Competing claims about territory, dates or narrative (optional)'), true)}

      {map && (
        <Suspense fallback={<Loading label={tr('載入地圖…', 'Loading the map…')} />}>
          <MapPicker mode={map} title={book.title} meta={meta} onClose={() => setMap(undefined)} readOnly={boundary}
            onDone={(v) => {
              setMap(undefined)
              // 還沒選地區時，依點選位置所在的現代國家補上最小的地區
              const region = v.country && !chosen.size ? regions.filter((r) => r.countries.includes(v.country!)).sort((a, b) => a.countries.length - b.countries.length)[0]?.id : undefined
              set({ ...(v.path ? { path: v.path } : { coordinates: v.point }), ...(region ? { regionIds: [region] } : {}) })
            }} />
        </Suspense>
      )}
    </fieldset>
  )
}

const points = (g: NonNullable<HistoryMetadata['geometry']>) => (g.type === 'Polygon' ? g.coordinates : g.coordinates.flat()).reduce((n, r) => n + r.length, 0)
/** 只借用 GeoJSON 解析取得幾何；年代以表單為準，因此檔案沒有年代也能匯入 */
function withDates(json: Record<string, unknown>, meta: HistoryMetadata): Record<string, unknown> {
  const fill = (f: Record<string, unknown>) => ({ ...f, properties: { title: 'boundary', ...(f.properties as object | null), startDate: meta.startDate ?? 1 } })
  if (json.type === 'FeatureCollection') return { ...json, features: (Array.isArray(json.features) ? json.features : []).map(fill) }
  return fill(json.type === 'Feature' ? json : { type: 'Feature', geometry: json })
}

/** 能解讀才寫回；格式錯誤時保留輸入並說明 */
function DateField({ label, value, onChange }: { label: string; value: unknown; onChange(v: string | undefined): void }) {
  const [text, setText] = useState(value === undefined ? '' : String(value))
  useEffect(() => setText((t) => (value === undefined ? (parseHistoryDate(t) ? '' : t) : String(value))), [value])
  const date = parseHistoryDate(/^-\d+$/.test(text.trim()) ? Number(text) : text)
  const bad = !!text.trim() && !date
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className={`input ${bad ? 'border-coral' : ''}`} aria-invalid={bad} placeholder={tr('前221、1492、1945-08-15', '221 BCE, 1492, 1945-08-15')} value={text}
        onChange={(e) => {
          const t = e.target.value
          setText(t)
          const s = t.trim()
          if (!s) onChange(undefined)
          else if (/^-\d+$/.test(s) && Number(s) !== 0) onChange(`${-Number(s)} BCE`)
          else if (parseHistoryDate(s)) onChange(s)
        }} />
      <span className={`mt-1 block text-xs ${bad ? 'text-coral-ink' : 'text-ink-3'}`}>{bad ? tr('看不懂這個年代，尚未套用。沒有西元 0 年', 'Not a readable date, so not applied. There is no year 0') : date ? formatDate(date) : tr('西元前可寫「前221」或「221 BCE」', 'Write BCE years as “221 BCE”')}</span>
    </label>
  )
}

function NumberField({ label, limit, value, onChange }: { label: string; limit: number; value?: number; onChange(v: number | undefined): void }) {
  return <Field label={label}><input className="input" type="number" step="any" min={-limit} max={limit} value={value ?? ''} onChange={(e) => { const v = e.target.value === '' ? undefined : Number(e.target.value); if (v === undefined || (Number.isFinite(v) && Math.abs(v) <= limit)) onChange(v) }} /></Field>
}

function EntityPicker({ label, ids, types, exclude, single, onChange }: { label: string; ids: string[]; types: KnowledgeType[]; exclude?: string; single?: boolean; onChange(ids: string[]): void }) {
  const { bookById } = useStore()
  const [open, setOpen] = useState(false)
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {ids.map((id) => <span key={id} className="chip text-sm">{bookById.get(id)?.title ?? id}<button type="button" className="-mr-1 grid size-6 place-items-center rounded hover:text-coral-ink" aria-label={tr(`移除 ${bookById.get(id)?.title ?? id}`, `Remove ${bookById.get(id)?.title ?? id}`)} onClick={() => onChange(ids.filter((x) => x !== id))}><X size={13} /></button></span>)}
        <button type="button" className="btn min-h-9" onClick={() => setOpen(true)}>{tr('選擇', 'Choose')}</button>
      </div>
      {open && <BookPicker title={label} exclude={exclude} filter={(b: BookSummary) => types.includes(b.type) && !ids.includes(b.id)} onClose={() => setOpen(false)} onPick={(b) => { setOpen(false); onChange(single ? [b.id] : [...ids, b.id]) }} />}
    </div>
  )
}
