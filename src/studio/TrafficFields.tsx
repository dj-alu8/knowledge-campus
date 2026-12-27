/** 交通資料的結構化欄位。每種類型只顯示用得到的欄位；所有值寫進 metadata，儲存時由 schema 驗證。 */
import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { MarkingFigure, SignalFigure, SignImage } from '@/atlas/figures'
import { useTraffic } from '@/atlas/useTraffic'
import { toastError } from '@/app/ui'
import { tr } from '@/core/i18n'
import {
  BUOYAGE_LABELS, BUOYAGE_REGIONS, COMPLETENESS, COMPLETENESS_LABELS, LAMP_COLORS, LAMP_SHAPES, MARKING_GROUPS, MARKING_GROUP_LABELS, MARKING_PATTERNS, PAINTS, PERMISSIONS, PERMISSION_LABELS, QUIZ_LEVELS, QUIZ_MODES, QUIZ_MODE_LABELS, RAIL_SIDES, RAIL_SIDE_LABELS, ROAD_CLASSES, ROAD_CLASS_LABELS, RULE_TOPICS, RULE_TOPIC_LABELS,
  SIDES, SIDE_LABELS, SIGNAL_KINDS, SIGNAL_KIND_LABELS, SIGN_CATEGORIES, SIGN_CATEGORY_LABELS, SIGN_COLORS, SIGN_COLOR_LABELS, SIGN_SHAPES, SIGN_SHAPE_LABELS, SIGN_STANDARDS, SIGN_STANDARD_LABELS, SPEED_UNITS, TRAITS, VERIFICATION, VERIFICATION_LABELS,
  type ItemSource, type Lamp, type MarkingMetadata, type Phase, type ProfileMetadata, type QuizMetadata, type SignalMetadata, type SignMetadata, type Trait,
} from '@/core/traffic'
import { DIFFICULTY_LABELS } from '@/core/labels'
import { Field, imageToDataUrl } from './fields'
import { metaFields, unset, type FamilyFieldsProps, type MetaFields } from './metadata'

const same = <T extends string>(list: readonly T[]) => Object.fromEntries(list.map((x) => [x, x])) as unknown as Record<T, string>

export function TrafficFields({ book, patch }: FamilyFieldsProps) {
  const ix = useTraffic()
  const meta = book.metadata
  const { set, select, text } = metaFields(meta, patch)
  /** 一行一項 */
  const lines = (label: string, key: string, hint?: string) => <Field label={label} hint={hint}><textarea className="input min-h-16" value={((meta[key] as string[] | undefined) ?? []).join('\n')} onChange={(e) => set({ [key]: e.target.value ? e.target.value.split('\n') : undefined })} /></Field>
  const source = (meta.officialSource ?? {}) as { title?: string; url?: string; locator?: string }
  const setSource = (v: Partial<typeof source>) => { const s = Object.fromEntries(Object.entries({ ...source, ...v }).filter(([, x]) => x)); set({ officialSource: Object.keys(s).length ? s : undefined }) }
  const verified = meta.verification === 'verified'
  const grid = (...items: ReactNode[]) => <div className="grid gap-4 sm:grid-cols-2">{items.map((x, i) => <div key={i} className="contents">{x}</div>)}</div>

  return (
    <fieldset className="space-y-4" data-testid="traffic-fields">
      <legend className="label">{tr('交通資料', 'Traffic data')}</legend>
      {grid(
        <Field label={tr('國家代碼（ISO 三碼）', 'Country code (ISO, 3 letters)')}><input className="input uppercase" list="traffic-countries" maxLength={3} placeholder="TWN" value={(meta.countryCode as string | undefined) ?? ''} onChange={(e) => set({ countryCode: e.target.value.toUpperCase() })} /><datalist id="traffic-countries">{ix.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</datalist></Field>,
        text(tr('適用區域（州、省；全國可留空）', 'Applies in (state or province; blank if national)'), 'jurisdiction'),
      )}
      {!meta.countryCode && <p className="text-sm text-brass-ink">{tr('填了國家代碼，才會出現在地圖、國家頁面與比較中。', 'It appears on the map, country pages and comparisons once it has a country code.')}</p>}
      {book.type === 'traffic-profile' && <ProfileFields meta={meta as ProfileMetadata} set={set} select={select} text={text} lines={lines} />}
      {book.type === 'traffic-sign' && <SignFields title={book.title} meta={meta as SignMetadata} set={set} select={select} text={text} lines={lines} />}
      {book.type === 'traffic-signal' && <SignalFields meta={meta as SignalMetadata} set={set} select={select} text={text} />}
      {book.type === 'road-marking' && <MarkingFields meta={meta as MarkingMetadata} set={set} select={select} text={text} />}
      {book.type === 'traffic-rule' && <>{select(tr('主題', 'Topic'), 'topic', RULE_TOPICS, RULE_TOPIC_LABELS)}{lines(tr('適用車輛', 'Vehicles'), 'applicableVehicles', ONE)}</>}
      {book.type === 'traffic-regulation' && <>{text(tr('版本', 'Version'), 'version')}{text(tr('規範範圍', 'Scope'), 'scope', '', { long: true, max: 2000 })}{lines(tr('主要變更', 'Main changes'), 'changes', ONE)}</>}
      {book.type === 'quiz-question' && <QuizFields meta={meta as QuizMetadata} set={set} select={select} text={text} />}
      {book.type !== 'traffic-profile' && lines(tr('例外規定', 'Exceptions'), 'exceptions', ONE)}
      <div className="space-y-4 rounded-xl bg-sunken p-4">
        {grid(
          <Field label={tr('官方來源名稱', 'Official source')}><input className="input" maxLength={300} value={source.title ?? ''} onChange={(e) => setSource({ title: e.target.value })} /></Field>,
          <Field label={tr('網址', 'URL')}><input className="input" type="url" placeholder="https://" value={source.url ?? ''} onChange={(e) => setSource({ url: e.target.value })} /></Field>,
          <Field label={tr('條文或頁碼', 'Article or page')}><input className="input" maxLength={200} value={source.locator ?? ''} onChange={(e) => setSource({ locator: e.target.value })} /></Field>,
          select(tr('查證狀態', 'Verification'), 'verification', VERIFICATION, VERIFICATION_LABELS),
          <Field label={tr('最近查證日期', 'Last checked')}><input className="input" type="date" value={(meta.lastVerified as string | undefined) ?? ''} onChange={(e) => set({ lastVerified: e.target.value })} /></Field>,
          <Field label={tr('生效日期', 'In force from')}><input className="input" type="date" value={(meta.validFrom as string | undefined) ?? ''} onChange={(e) => set({ validFrom: e.target.value })} /></Field>,
        )}
        <p className={`text-sm ${verified && !source.title ? 'text-coral-ink' : 'text-ink-2'}`}>{verified && !source.title ? tr('標為已查證但沒有官方來源，仍會當作待查證處理。', 'Marked as checked but without an official source, so it still counts as unverified.') : tr('只有標為已查證並附上官方來源的資料才會用來出題。', 'Only entries marked as checked with an official source are used in quizzes.')}</p>
      </div>
    </fieldset>
  )
}
const ONE = tr('一行一項', 'One per line')
interface Sub<M> extends MetaFields {
  meta: M
}
type WithLines<M> = Sub<M> & { lines(label: string, key: string, hint?: string): ReactNode }
const Remove = ({ label, onClick }: { label: string; onClick(): void }) => <button type="button" className="btn btn-ghost btn-icon" aria-label={label} onClick={onClick}><Trash2 size={16} /></button>

/** 去掉空白的欄位；全部清空時回傳 undefined，整個項目就不會寫入 */
const prune = <T extends object>(v: T): T | undefined => { const kept = Object.entries(v).filter(([, x]) => x !== undefined && x !== '' && !(Array.isArray(x) && !x.length)); return kept.length ? Object.fromEntries(kept) as T : undefined }

/** 單一項目的來源與查證狀態 */
function ItemSourceFields({ name, value, onChange }: { name: string; value?: ItemSource; onChange(v?: ItemSource): void }) {
  const source = value?.officialSource
  const setSource = (v: Partial<NonNullable<typeof source>>) => onChange(prune({ ...value, officialSource: prune({ ...source, ...v }) as typeof source }))
  return (
    <div className="grid items-center gap-2 sm:grid-cols-2">
      <input className="input" aria-label={tr(`${name}的官方來源`, `Official source for ${name}`)} placeholder={tr('官方來源名稱', 'Official source')} maxLength={300} value={source?.title ?? ''} onChange={(e) => setSource({ title: e.target.value })} />
      <input className="input" type="url" aria-label={tr(`${name}的來源網址`, `Source URL for ${name}`)} placeholder="https://" value={source?.url ?? ''} onChange={(e) => setSource({ url: e.target.value })} />
      <input className="input" type="date" aria-label={tr(`${name}的查證日期`, `Date ${name} was checked`)} value={value?.lastVerified ?? ''} onChange={(e) => onChange(prune({ ...value, lastVerified: e.target.value }))} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--moss)]" checked={value?.verification === 'verified'} onChange={(e) => onChange({ ...value, verification: e.target.checked ? 'verified' : 'pending' })} />{tr('已查證', 'Checked')}</label>
    </div>
  )
}

function RailMaritimeFields({ meta, set }: Pick<Sub<ProfileMetadata>, 'meta' | 'set'>) {
  const rail = meta.rail ?? {}, sea = meta.maritime ?? {}
  const setRail = (v: Partial<typeof rail>) => set({ rail: prune({ ...rail, ...v }) })
  const setSea = (v: Partial<typeof sea>) => set({ maritime: prune({ ...sea, ...v }) })
  // 逗號打到一半時還不是完整的數字，輸入框保留原文，只寫入解析得出的部分
  const [gauges, setGauges] = useState(rail.gauges?.join(', ') ?? '')
  const group = 'space-y-3 rounded-xl border border-line p-4'
  return (
    <>
      <fieldset className={group} data-testid="rail-fields">
        <legend className="label px-1">{tr('鐵道', 'Railways')}</legend>
        <Field label={tr('火車行駛方向', 'Running side')} hint={tr('傳統鐵路的雙線區間；捷運或高鐵不同時寫在備註', 'Conventional double track; put metros or high-speed lines in the notes')}><select className="input" value={rail.side ?? ''} onChange={(e) => setRail({ side: (e.target.value || undefined) as typeof rail.side })}><option value="">{unset}</option>{RAIL_SIDES.map((x) => <option key={x} value={x}>{RAIL_SIDE_LABELS[x]}</option>)}</select></Field>
        <ItemSourceFields name={tr('火車行駛方向', 'the running side')} value={rail.sideSource} onChange={(sideSource) => setRail({ sideSource })} />
        <Field label={tr('軌距（mm）', 'Track gauges (mm)')} hint={tr('以逗號分隔，主要軌距放第一個', 'Separate with commas, main gauge first')}><input className="input" inputMode="numeric" placeholder="1435, 1067" value={gauges} onChange={(e) => { setGauges(e.target.value); setRail({ gauges: [...new Set((e.target.value.match(/\d+/g) ?? []).map(Number))] }) }} /></Field>
        <ItemSourceFields name={tr('軌距', 'the gauge')} value={rail.gaugeSource} onChange={(gaugeSource) => setRail({ gaugeSource })} />
        <Field label={tr('鐵道備註', 'Railway notes')}><textarea className="input min-h-16" maxLength={2000} value={rail.note ?? ''} onChange={(e) => setRail({ note: e.target.value })} /></Field>
      </fieldset>
      <fieldset className={group} data-testid="maritime-fields">
        <legend className="label px-1">{tr('海上浮標', 'Sea marks')}</legend>
        <Field label={tr('IALA 浮標分區', 'IALA buoyage region')}><select className="input" value={sea.buoyage ?? ''} onChange={(e) => setSea({ buoyage: (e.target.value || undefined) as typeof sea.buoyage })}><option value="">{unset}</option>{BUOYAGE_REGIONS.map((x) => <option key={x} value={x}>{BUOYAGE_LABELS[x]}</option>)}</select></Field>
        {sea.buoyage !== 'none' && <ItemSourceFields name={tr('浮標分區', 'the buoyage region')} value={sea.source} onChange={(source) => setSea({ source })} />}
        <Field label={tr('海運備註', 'Shipping notes')}><textarea className="input min-h-16" maxLength={2000} value={sea.note ?? ''} onChange={(e) => setSea({ note: e.target.value })} /></Field>
      </fieldset>
    </>
  )
}

function ProfileFields({ meta, set, select, text, lines }: WithLines<ProfileMetadata>) {
  const limits = meta.speedLimits ?? []
  const unit = meta.speedUnit ?? 'km/h'
  const change = (i: number, v: Partial<(typeof limits)[number]>) => set({ speedLimits: limits.map((l, j) => (j === i ? { ...l, ...v } : l)) })
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {text(tr('當地名稱', 'Local name'), 'nativeName')}{lines(tr('主要語言', 'Languages'), 'languages', ONE)}
        {select(tr('行駛方向', 'Driving side'), 'drivingSide', SIDES, SIDE_LABELS)}{select(tr('速度單位', 'Speed unit'), 'speedUnit', SPEED_UNITS, same(SPEED_UNITS))}
        {select(tr('標誌體系', 'Sign system'), 'signStandard', SIGN_STANDARDS, SIGN_STANDARD_LABELS)}{select(tr('資料完整度', 'Completeness'), 'completeness', COMPLETENESS, COMPLETENESS_LABELS)}
        {(Object.keys(TRAITS) as Trait[]).map((t) => <Field key={t} label={TRAITS[t].label}><select className="input" value={meta.traits?.[t] ?? ''} onChange={(e) => { const next = { ...meta.traits, [t]: e.target.value }; if (!e.target.value) delete next[t]; set({ traits: Object.keys(next).length ? next : undefined }) }}><option value="">{unset}</option>{Object.entries(TRAITS[t].values).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>)}
      </div>
      <div>
        <span className="label">{tr('速限', 'Speed limits')}</span>
        <ul className="space-y-2">{limits.map((l, i) => (
          <li key={i} className="grid items-center gap-2 sm:grid-cols-[9rem_5rem_1fr_7rem_auto]">
            <select className="input" aria-label={tr('道路', 'Road')} value={l.road} onChange={(e) => change(i, { road: e.target.value as typeof l.road })}>{ROAD_CLASSES.map((r) => <option key={r} value={r}>{ROAD_CLASS_LABELS[r]}</option>)}</select>
            <input className="input" type="number" min={1} max={200} aria-label={tr(`速限（${l.unit}）`, `Limit (${l.unit})`)} value={l.value ?? ''} onChange={(e) => change(i, { value: e.target.value ? Number(e.target.value) : undefined })} />
            <input className="input" aria-label={tr('說明', 'Note')} placeholder={tr('說明', 'Note')} maxLength={400} value={l.note ?? ''} onChange={(e) => change(i, { note: e.target.value || undefined })} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--moss)]" checked={l.verification === 'verified'} onChange={(e) => change(i, { verification: e.target.checked ? 'verified' : 'pending' })} />{tr('已查證', 'Checked')}</label>
            <Remove label={tr('移除速限', 'Remove limit')} onClick={() => set({ speedLimits: limits.filter((_, j) => j !== i) })} />
          </li>
        ))}</ul>
        <button type="button" className="btn mt-2" onClick={() => set({ speedLimits: [...limits, { road: 'urban', unit, verification: 'pending' }] })}><Plus size={16} aria-hidden />{tr('新增速限', 'Add a limit')}</button>
      </div>
      <RailMaritimeFields meta={meta} set={set} />
      {text(tr('特別提醒', 'Special notes'), 'notes', '', { long: true, max: 2000 })}
    </>
  )
}

function SignFields({ title, meta, set, select, text, lines }: WithLines<SignMetadata> & { title: string }) {
  const ix = useTraffic()
  const colors = meta.colors ?? []
  return (
    <>
      <div className="flex gap-4">
        <SignImage sign={{ meta, name: title }} className="size-24" />
        <div className="flex-1 space-y-2">
          <label className="btn cursor-pointer focus-within:border-moss">{tr('上傳圖片', 'Upload an image')}<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void readImage(f).then((image) => set({ image }), toastError) }} /></label>
          {meta.image && <button type="button" className="btn btn-ghost ml-2" onClick={() => set({ image: undefined, illustration: undefined })}>{tr('移除', 'Remove')}</button>}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--moss)]" checked={!!meta.illustration} onChange={(e) => set({ illustration: e.target.checked || undefined })} />{tr('這是自己畫的示意圖，不是官方圖樣', 'This is my own sketch, not official artwork')}</label>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr('共同意義', 'Shared meaning')} hint={tr('選了才會和其他國家的同義標誌連在一起', 'Links it with the same sign in other countries')}><input className="input" list="traffic-semantics" value={meta.semanticId ?? ''} onChange={(e) => set({ semanticId: e.target.value })} /><datalist id="traffic-semantics">{[...ix.base.semantics].map(([id, s]) => <option key={id} value={id}>{s.name}</option>)}</datalist></Field>
        {text(tr('官方編號', 'Official code'), 'officialCode')}{text(tr('當地名稱', 'Local name'), 'localName')}
        {select(tr('分類', 'Category'), 'category', SIGN_CATEGORIES, SIGN_CATEGORY_LABELS)}{select(tr('外形', 'Shape'), 'shape', SIGN_SHAPES, SIGN_SHAPE_LABELS)}{text(tr('圖案', 'Symbol'), 'symbol')}
      </div>
      <div><span className="label">{tr('顏色', 'Colours')}</span><div className="flex flex-wrap gap-1.5">{SIGN_COLORS.map((c) => <button key={c} type="button" aria-pressed={colors.includes(c)} onClick={() => set({ colors: colors.includes(c) ? colors.filter((x) => x !== c) : [...colors, c] })} className={`rounded-md border px-2.5 py-1 text-sm ${colors.includes(c) ? 'border-moss bg-moss-soft font-medium text-moss-ink' : 'border-line hover:border-ink-3'}`}>{SIGN_COLOR_LABELS[c]}</button>)}</div></div>
      <p className="text-sm text-ink-2">{tr('標誌的意義寫在「簡介」，該採取的行動寫在「一句話核心想法」。', 'Put the meaning in “Summary” and what drivers should do in “Core idea”.')}</p>
      {lines(tr('適用車輛', 'Vehicles'), 'applicableVehicles', ONE)}{text(tr('使用情境', 'Where it is used'), 'usageContext', '', { long: true, max: 2000 })}
      <div className="grid gap-4 sm:grid-cols-2">{text(tr('圖片授權', 'Image licence'), 'license', 'CC0')}<Field label={tr('圖片來源網址', 'Image source URL')}><input className="input" type="url" placeholder="https://" value={meta.imageSource?.url ?? ''} onChange={(e) => set({ imageSource: e.target.value ? { title: meta.imageSource?.title ?? e.target.value, url: e.target.value } : undefined })} /></Field></div>
    </>
  )
}

function SignalFields({ meta, set, select, text }: Sub<SignalMetadata>) {
  const lamps = meta.lamps ?? [], phases = meta.phases ?? []
  const setLamp = (i: number, v: Partial<Lamp>) => set({ lamps: lamps.map((l, j) => (j === i ? { ...l, ...v } : l)) })
  const setPhase = (i: number, v: Partial<Phase>) => set({ phases: phases.map((p, j) => (j === i ? { ...p, ...v } : p)) })
  const toggle = (list: string[] = [], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  /** 移除燈時，一併從各個燈號中拿掉 */
  const drop = (id: string) => set({ lamps: lamps.filter((l) => l.id !== id), phases: phases.map((p) => ({ ...p, lit: p.lit.filter((x) => x !== id), ...(p.flash ? { flash: p.flash.filter((x) => x !== id) } : {}) })) })
  const next = () => { let n = lamps.length + 1; while (lamps.some((l) => l.id === `l${n}`)) n++; return `l${n}` }
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">{select(tr('號誌種類', 'Signal type'), 'kind', SIGNAL_KINDS, SIGNAL_KIND_LABELS)}{select(tr('排列', 'Layout'), 'layout', ['vertical', 'horizontal'] as const, { vertical: tr('直立', 'Vertical'), horizontal: tr('橫式', 'Horizontal') })}</div>
      <div>
        <span className="label">{tr('燈（由上至下，或由左至右）', 'Lamps (top to bottom, or left to right)')}</span>
        <ul className="space-y-2">{lamps.map((l, i) => <li key={l.id} className="flex items-center gap-2"><select className="input" aria-label={tr('顏色', 'Colour')} value={l.color} onChange={(e) => setLamp(i, { color: e.target.value as Lamp['color'] })}>{LAMP_COLORS.map((c) => <option key={c} value={c}>{SIGN_COLOR_LABELS[c]}</option>)}</select><select className="input" aria-label={tr('圖案', 'Shape')} value={l.shape} onChange={(e) => setLamp(i, { shape: e.target.value as Lamp['shape'] })}>{LAMP_SHAPES.map((c) => <option key={c} value={c}>{LAMP_NAMES[c]}</option>)}</select><Remove label={tr('移除這個燈', 'Remove lamp')} onClick={() => drop(l.id)} /></li>)}</ul>
        <button type="button" className="btn mt-2" onClick={() => set({ lamps: [...lamps, { id: next(), color: (['red', 'yellow', 'green'] as const)[lamps.length % 3], shape: 'circle' }] })}><Plus size={16} aria-hidden />{tr('新增燈', 'Add a lamp')}</button>
      </div>
      {lamps.length > 0 && (
        <div>
          <span className="label">{tr('燈號（依播放順序）', 'Phases (in order)')}</span>
          <ul className="space-y-3">{phases.map((p, i) => (
            <li key={i} className="panel flex gap-3 p-3">
              <SignalFigure signal={meta} phase={p} className={meta.layout === 'horizontal' ? 'h-9' : 'h-24'} label={p.label} />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex gap-2"><input className="input" aria-label={tr('燈號名稱', 'Phase name')} placeholder={tr('燈號名稱，例如圓形紅燈', 'Phase name, such as circular red')} value={p.label} maxLength={120} onChange={(e) => setPhase(i, { label: e.target.value })} /><input className="input w-20" type="number" min={0.5} max={60} step={0.5} aria-label={tr('示範秒數', 'Demo seconds')} value={p.seconds} onChange={(e) => setPhase(i, { seconds: Number(e.target.value) || 1 })} /><Remove label={tr('移除燈號', 'Remove phase')} onClick={() => set({ phases: phases.filter((_, j) => j !== i) })} /></div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{lamps.map((l, k) => <span key={l.id} className="flex items-center gap-2">{k + 1}. {SIGN_COLOR_LABELS[l.color]}<label className="flex items-center gap-1"><input type="checkbox" checked={p.lit.includes(l.id)} onChange={() => setPhase(i, { lit: toggle(p.lit, l.id), flash: p.flash?.filter((x) => x !== l.id || !p.lit.includes(l.id)) })} />{tr('亮', 'On')}</label><label className="flex items-center gap-1"><input type="checkbox" disabled={!p.lit.includes(l.id)} checked={!!p.flash?.includes(l.id)} onChange={() => setPhase(i, { flash: toggle(p.flash, l.id) })} />{tr('閃', 'Flash')}</label></span>)}</div>
                <input className="input" aria-label={tr('意義', 'Meaning')} placeholder={tr('意義', 'Meaning')} maxLength={1000} value={p.meaning} onChange={(e) => setPhase(i, { meaning: e.target.value })} />
                <input className="input" aria-label={tr('用路人該做的事', 'What to do')} placeholder={tr('用路人該做的事', 'What to do')} maxLength={1000} value={p.action ?? ''} onChange={(e) => setPhase(i, { action: e.target.value || undefined })} />
              </div>
            </li>
          ))}</ul>
          <button type="button" className="btn mt-2" onClick={() => set({ phases: [...phases, { lit: [lamps[phases.length % lamps.length].id], seconds: 3, label: tr(`燈號 ${phases.length + 1}`, `Phase ${phases.length + 1}`), meaning: tr('待補', 'To be written') }] })}><Plus size={16} aria-hidden />{tr('新增燈號', 'Add a phase')}</button>
        </div>
      )}
      {text(tr('真實時制說明', 'Real timing'), 'timingNote', '', { long: true, max: 2000 })}
    </>
  )
}
const LAMP_NAMES: Record<Lamp['shape'], string> = { circle: tr('圓形', 'Circle'), left: tr('左箭頭', 'Left arrow'), right: tr('右箭頭', 'Right arrow'), straight: tr('直行箭頭', 'Straight arrow'), down: tr('向下箭頭', 'Down arrow'), cross: tr('叉形', 'Cross'), diagonal: tr('斜箭頭', 'Diagonal arrow'), stand: tr('站立行人', 'Standing person'), walk: tr('行走行人', 'Walking person'), bicycle: tr('自行車', 'Bicycle'), bus: tr('公車', 'Bus'), bar: tr('橫線', 'Bar') }
const PATTERN_NAMES: Record<(typeof MARKING_PATTERNS)[number], string> = { longitudinal: tr('縱向線', 'Longitudinal line'), edge: tr('邊線', 'Edge line'), stop: tr('停止線', 'Stop line'), 'give-way': tr('讓路線', 'Give-way line'), crosswalk: tr('行人穿越道', 'Crossing'), box: tr('網狀線', 'Box'), hatch: tr('斜紋', 'Hatching'), arrow: tr('箭頭', 'Arrows'), reserved: tr('專用車道', 'Reserved lane'), kerb: tr('路緣線', 'Kerb line'), zigzag: tr('鋸齒線', 'Zig-zag'), symbol: tr('路面圖案', 'Road symbol'), triangles: tr('三角形讓路線', 'Give-way triangles'), 'waiting-box': tr('停等區', 'Waiting box') }

function MarkingFields({ meta, set, select, text }: Sub<MarkingMetadata>) {
  const ix = useTraffic()
  const rows = meta.lines ?? []
  return (
    <>
      <MarkingFigure marking={meta} side={ix.sideAt(meta.countryCode ?? '')?.side} className="w-full max-w-64" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr('共同種類', 'Shared kind')} hint={tr('選了才會和其他國家的同類標線一起比較', 'Compares it with the same kind in other countries')}><select className="input" value={meta.semanticId ?? ''} onChange={(e) => set({ semanticId: e.target.value })}><option value="">{unset}</option>{[...ix.base.markingKinds].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {text(tr('當地名稱', 'Local name'), 'localName')}{select(tr('分類', 'Group'), 'group', MARKING_GROUPS, MARKING_GROUP_LABELS)}{select(tr('畫法', 'Drawing'), 'pattern', MARKING_PATTERNS, PATTERN_NAMES)}
      </div>
      <div><span className="label">{tr('線條（由左至右）', 'Lines (left to right)')}</span>
        <ul className="space-y-2">{rows.map((l, i) => <li key={i} className="flex gap-2"><select className="input" aria-label={tr('顏色', 'Colour')} value={l.color} onChange={(e) => set({ lines: rows.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)) })}>{PAINTS.map((p) => <option key={p} value={p}>{SIGN_COLOR_LABELS[p]}</option>)}</select><select className="input" aria-label={tr('線型', 'Style')} value={l.style} onChange={(e) => set({ lines: rows.map((x, j) => (j === i ? { ...x, style: e.target.value } : x)) })}><option value="solid">{tr('實線', 'Solid')}</option><option value="dashed">{tr('虛線', 'Dashed')}</option></select><Remove label={tr('移除線條', 'Remove line')} onClick={() => set({ lines: rows.filter((_, j) => j !== i) })} /></li>)}</ul>
        {rows.length < 4 && <button type="button" className="btn mt-2" onClick={() => set({ lines: [...rows, { color: 'white', style: 'solid' }] })}><Plus size={16} aria-hidden />{tr('新增線條', 'Add a line')}</button>}</div>
      <div className="grid gap-4 sm:grid-cols-2">{select(tr('可以跨越嗎', 'May you cross it?'), 'crossing', PERMISSIONS, PERMISSION_LABELS)}{text(tr('跨越說明', 'About crossing'), 'crossingNote')}{select(tr('可以停車嗎', 'May you park?'), 'parking', PERMISSIONS, PERMISSION_LABELS)}{text(tr('停車說明', 'About parking'), 'parkingNote')}</div>
    </>
  )
}

function QuizFields({ meta, set, select, text }: Sub<QuizMetadata>) {
  const options = meta.options ?? []
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">{select(tr('題型', 'Question type'), 'mode', QUIZ_MODES, QUIZ_MODE_LABELS)}{select(tr('難度', 'Level'), 'level', QUIZ_LEVELS, DIFFICULTY_LABELS)}</div>
      {text(tr('題目', 'Question'), 'prompt', '', { long: true, max: 2000 })}
      <div role="radiogroup" aria-label={tr('選項與正確答案', 'Options and answer')}><span className="label">{tr('選項（圈選正確答案）', 'Options (mark the right one)')}</span>
        <ul className="space-y-2">{options.map((o, i) => <li key={i} className="flex items-center gap-2"><input type="radio" name="quiz-answer" className="size-4 accent-[var(--moss)]" aria-label={tr(`選項 ${i + 1} 是正確答案`, `Option ${i + 1} is correct`)} checked={meta.answer === i} onChange={() => set({ answer: i })} /><input className="input" aria-label={tr(`選項 ${i + 1}`, `Option ${i + 1}`)} maxLength={400} value={o} onChange={(e) => set({ options: options.map((x, j) => (j === i ? e.target.value : x)) })} /><Remove label={tr('移除選項', 'Remove option')} onClick={() => set({ options: options.filter((_, j) => j !== i), answer: meta.answer === undefined || meta.answer === i ? undefined : meta.answer > i ? meta.answer - 1 : meta.answer })} /></li>)}</ul>
        {options.length < 6 && <button type="button" className="btn mt-2" onClick={() => set({ options: [...options, tr(`選項 ${options.length + 1}`, `Option ${options.length + 1}`)] })}><Plus size={16} aria-hidden />{tr('新增選項', 'Add an option')}</button>}</div>
      {text(tr('解說', 'Explanation'), 'explanation', '', { long: true, max: 2000 })}
    </>
  )
}

/** SVG 保留向量，其他圖片沿用封面的縮圖流程 */
async function readImage(file: File): Promise<string> {
  if (file.type !== 'image/svg+xml') return imageToDataUrl(file, 512)
  if (file.size > 250_000) throw new Error(tr('SVG 不可超過 250 KB', 'SVG files must be under 250 KB'))
  const bytes = new Uint8Array(await file.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return `data:image/svg+xml;base64,${btoa(s)}`
}
