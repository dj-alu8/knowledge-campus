/** 景觀景點的類型、位置與形成時間。所有值都寫進 metadata，儲存時由 schema 驗證。 */
import { MapPin, Plus, Trash2 } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Loading } from '@/app/ui'
import { CONTINENTS } from '@/atlas/layers'
import { tr } from '@/core/i18n'
import { KIND_INFO, LANDMARK_CONTINENTS, LANDMARK_KINDS, type LandmarkKind, type LandmarkMetadata, type LandmarkSpec } from '@/core/landmark'
import { Field } from './fields'
import { metaFields, type FamilyFieldsProps } from './metadata'

const KIND_NAMES = Object.fromEntries(LANDMARK_KINDS.map((k) => [k, KIND_INFO[k].name])) as Record<LandmarkKind, string>
const MAX_SPECS = 8
/** 核心規格：一列一項，名稱與數值都自由填寫 */
function Specs({ value, onChange }: { value: LandmarkSpec[]; onChange(v: LandmarkSpec[]): void }) {
  const change = (i: number, v: Partial<LandmarkSpec>) => onChange(value.map((s, j) => (j === i ? { ...s, ...v } : s)))
  return (
    <div>
      <span className="label">{tr('核心規格（選填）', 'Key figures (optional)')}</span>
      <ul className="space-y-2">{value.map((s, i) => (
        <li key={i} className="flex items-center gap-2">
          <input className="input min-w-0" aria-label={tr(`規格 ${i + 1} 的名稱`, `Name of figure ${i + 1}`)} placeholder={tr('名稱，例如全長', 'Name, such as length')} maxLength={60} value={s.label} onChange={(e) => change(i, { label: e.target.value })} />
          <input className="input min-w-0" aria-label={tr(`規格 ${i + 1} 的數值`, `Value of figure ${i + 1}`)} placeholder={tr('數值與單位', 'Value and unit')} maxLength={120} value={s.value} onChange={(e) => change(i, { value: e.target.value })} />
          <button type="button" className="btn btn-ghost btn-icon" aria-label={tr(`移除規格 ${i + 1}`, `Remove figure ${i + 1}`)} onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
        </li>
      ))}</ul>
      {value.length < MAX_SPECS && <button type="button" className="btn mt-2" onClick={() => onChange([...value, { label: '', value: '' }])}><Plus size={16} aria-hidden />{tr('新增規格', 'Add a figure')}</button>}
    </div>
  )
}
const MapPicker = lazy(() => import('@/history/MapPicker'))

export function LandmarkFields({ book, patch }: FamilyFieldsProps) {
  const m = book.metadata as LandmarkMetadata
  const [map, setMap] = useState(false)
  const { set, select, text } = metaFields(book.metadata, patch)
  const axis = (i: 0 | 1, label: string, limit: number) => (
    <Field label={label}><input className="input" type="number" step="any" min={-limit} max={limit} value={m.coordinates?.[i] ?? ''} onChange={(e) => {
      if (e.target.value === '') return set({ coordinates: undefined })
      const v = Math.max(-limit, Math.min(limit, Number(e.target.value)))
      set({ coordinates: i ? [m.coordinates?.[0] ?? 0, v] : [v, m.coordinates?.[1] ?? 0] })
    }} /></Field>
  )
  return (
    <fieldset className="space-y-4" data-testid="landmark-fields">
      <legend className="label">{tr('景觀資料', 'Landmark facts')}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {select(tr('景觀類型', 'Kind of landmark'), 'kind', LANDMARK_KINDS, KIND_NAMES)}
        {select(tr('洲', 'Continent'), 'continent', LANDMARK_CONTINENTS, CONTINENTS)}
        {text(tr('所在國家', 'Country'), 'country', '', { max: 400 })}
        {text(tr('形成或建造時間', 'When it formed or was built'), 'formed', '', { max: 400 })}
      </div>
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        {axis(0, tr('經度', 'Longitude'), 180)}{axis(1, tr('緯度', 'Latitude'), 90)}
        <button type="button" className="btn col-span-2 sm:col-span-1" onClick={() => setMap(true)}><MapPin size={16} aria-hidden />{tr('在地圖上選', 'Pick on the map')}</button>
      </div>
      {!m.coordinates && <p className="text-sm text-brass-ink">{tr('填了座標，才會出現在景觀地圖上。', 'It appears on the landmarks map once it has coordinates.')}</p>}
      {text(tr('一句話看點（選填）', 'What to look for, in one sentence (optional)'), 'highlight', '', { max: 400 })}
      <Specs value={m.specs ?? []} onChange={(specs) => set({ specs })} />
      <Field label={tr('世界遺產編號（選填）', 'World Heritage number (optional)')}><input className="input" type="number" min={1} step={1} value={m.unescoId ?? ''} onChange={(e) => set({ unescoId: e.target.value ? Math.max(1, Math.trunc(Number(e.target.value))) : undefined })} /></Field>
      {map && (
        <Suspense fallback={<Loading label={tr('載入地圖…', 'Loading the map…')} />}>
          <MapPicker mode="point" title={book.title} meta={{ coordinates: m.coordinates }} onClose={() => setMap(false)} onDone={(v) => { setMap(false); set({ coordinates: v.point }) }} />
        </Suspense>
      )}
    </fieldset>
  )
}
