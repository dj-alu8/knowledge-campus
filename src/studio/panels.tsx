import { tr } from '@/core/i18n'
import { Plus, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { toastError } from '@/app/ui'
import { BookCover } from '@/covers/BookCover'
import { motifFor, MOTIFS, PALETTES } from '@/covers/generate'
import { DIFFICULTY_LABELS, EVIDENCE_LABELS, TYPE_LABELS } from '@/core/labels'
import { RELATION_LABELS } from '@/core/relationships'
import { DIFFICULTIES, EVIDENCE_LEVELS, isHistory, isLandmark, isScience, isTraffic, KNOWLEDGE_TYPES, RELATION_TYPES, type Difficulty, type KnowledgeBook, type KnowledgeType, type Reference, type Relationship, type RelationType } from '@/core/schema'
import { useStore } from '@/data/store'
import { pluginIds } from '@/viz/registry'
import { Field, imageToDataUrl, ShelfPicker, TagInput } from './fields'
import { HistoryFields } from './HistoryFields'
import { LandmarkFields } from './LandmarkFields'
import { TrafficFields } from './TrafficFields'
import { BookPicker } from './MarkdownEditor'

export interface PanelProps { book: KnowledgeBook; patch: (p: Partial<KnowledgeBook>) => void }
const orUndefined = (s: string) => s || undefined

export function DetailsPanel({ book, patch }: PanelProps) {
  const meta = book.metadata
  const time = (meta.timeComplexity ?? {}) as Record<string, string | undefined>
  const setMeta = (k: string, v: unknown) => {
    const next = { ...meta, [k]: v }
    if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete next[k]
    patch({ metadata: next })
  }
  const input = (label: string, key: 'title' | 'englishTitle' | 'slug', hint?: string) => <Field label={label} hint={hint}><input className="input" value={book[key]} onChange={(e) => patch({ [key]: key === 'slug' ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') : e.target.value })} /></Field>
  return (
    <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
      <div className="space-y-5">
        {input(tr('名稱', 'Name'), 'title')}{input(tr('英文名稱', 'English name'), 'englishTitle')}{input(tr('網址代稱', 'URL slug'), 'slug', tr('小寫英數與連字號；變更後舊連結會失效', 'Lowercase letters, digits and hyphens. Old links stop working if you change it'))}
        <Field label={tr('一句話核心想法', 'Core idea in one sentence')}><textarea className="input min-h-20" maxLength={1000} value={book.coreIdea} onChange={(e) => patch({ coreIdea: e.target.value })} /></Field>
        <Field label={tr('簡介', 'Summary')}><textarea className="input min-h-24" maxLength={2000} value={book.summary} onChange={(e) => patch({ summary: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={tr('知識類型', 'Knowledge type')}><select className="input" value={book.type} onChange={(e) => patch({ type: e.target.value as KnowledgeType })}>{KNOWLEDGE_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}</select></Field>
          <Field label={tr('難度', 'Difficulty')}><select className="input" value={book.difficulty} onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}>{DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}</select></Field>
        </div>
        <div><span className="label">{tr('標籤', 'Tags')}</span><TagInput value={book.tags} onChange={(tags) => patch({ tags })} /></div>
      </div>
      <div className="space-y-5">
        <div><span className="label">{tr('書架', 'Shelves')}</span><ShelfPicker collectionIds={book.collectionIds} categoryIds={book.categoryIds} onChange={patch} /></div>
        {(book.type === 'algorithm' || book.type === 'data-structure') && (
          <fieldset className="grid grid-cols-2 gap-4">
            <legend className="label">{tr('複雜度', 'Complexity')}</legend>
            {book.type === 'algorithm' && ([['best', tr('最佳時間', 'Best time')], ['average', tr('平均時間', 'Average time')], ['worst', tr('最壞時間', 'Worst time')]] as const).map(([k, l]) => <Field key={k} label={l}><input className="input" placeholder="O(n log n)" value={time[k] ?? ''} onChange={(e) => { const t = { ...time, [k]: orUndefined(e.target.value) }; setMeta('timeComplexity', Object.values(t).some(Boolean) ? t : undefined) }} /></Field>)}
            <Field label={tr('空間', 'Space')}><input className="input" placeholder="O(1)" value={typeof meta.spaceComplexity === 'string' ? meta.spaceComplexity : ''} onChange={(e) => setMeta('spaceComplexity', e.target.value)} /></Field>
          </fieldset>
        )}
        {isHistory(book.type) && <HistoryFields book={book} patch={(metadata) => patch({ metadata })} />}
        {isTraffic(book.type) && <TrafficFields book={book} patch={(metadata) => patch({ metadata })} />}
        {isLandmark(book.type) && <LandmarkFields book={book} patch={(metadata) => patch({ metadata })} />}
        {isScience(book.type) && <EvidenceEditor book={book} patch={patch} />}
        <div className="grid grid-cols-2 gap-4">
          <Field label={tr('互動示範', 'Interactive demo')}><select className="input" value={book.visualization?.pluginId ?? ''} onChange={(e) => patch({ visualization: e.target.value ? { ...book.visualization, pluginId: e.target.value } : undefined })}><option value="">{tr('不使用', 'None')}</option>{pluginIds.map((p) => <option key={p}>{p}</option>)}</select></Field>
          {book.visualization && <Field label={tr('顯示於章節', 'Show in chapter')}><select className="input" value={book.visualization.chapterId ?? ''} onChange={(e) => patch({ visualization: { ...book.visualization!, chapterId: orUndefined(e.target.value) } })}><option value="">{tr('自動', 'Automatic')}</option>{book.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></Field>}
        </div>
        <MetadataJson key={book.type} value={meta} onChange={(metadata) => patch({ metadata })} />
      </div>
    </div>
  )
}

function EvidenceEditor({ book, patch }: PanelProps) {
  const list = book.evidence ?? []
  const set = (evidence: typeof list) => patch({ evidence: evidence.length ? evidence : undefined })
  const change = (i: number, v: Partial<(typeof list)[number]>) => set(list.map((e, j) => (j === i ? { ...e, ...v } : e)))
  return (
    <fieldset className="space-y-3">
      <legend className="label">{tr('重要說法與證據程度', 'Key claims and how strong the evidence is')}</legend>
      {list.map((e, i) => (
        <div key={i} className="panel space-y-2 p-3">
          <div className="flex gap-2"><select className="input" aria-label={tr('證據程度', 'Evidence level')} value={e.level} onChange={(x) => change(i, { level: x.target.value as typeof e.level })}>{EVIDENCE_LEVELS.map((l) => <option key={l} value={l}>{EVIDENCE_LABELS[l].name}</option>)}</select><button type="button" className="btn btn-ghost shrink-0" onClick={() => set(list.filter((_, j) => j !== i))}>{tr('移除', 'Remove')}</button></div>
          <input className="input" aria-label={tr('說法', 'Claim')} placeholder={tr('說法', 'Claim')} value={e.claim} onChange={(x) => change(i, { claim: x.target.value })} />
          <input className="input" aria-label={tr('補充說明', 'Note')} placeholder={tr('限制或補充（可留空）', 'Limits or notes (optional)')} value={e.note ?? ''} onChange={(x) => change(i, { note: orUndefined(x.target.value) })} />
        </div>
      ))}
      <button type="button" className="btn" onClick={() => set([...list, { level: 'supported', claim: tr('新的說法', 'New claim') }])}>{tr('新增說法', 'Add a claim')}</button>
      <Field label={tr('最後審閱日期', 'Last reviewed')}><input className="input" type="date" value={book.lastReviewed ?? ''} onChange={(x) => patch({ lastReviewed: orUndefined(x.target.value) })} /></Field>
    </fieldset>
  )
}

function MetadataJson({ value, onChange }: { value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  const [text, setText] = useState<string>()
  const [error, setError] = useState('')
  return (
    <details className="panel p-3" onToggle={(e) => setText(e.currentTarget.open ? JSON.stringify(value, null, 2) : undefined)}>
      <summary className="text-sm font-medium text-ink-2">{tr('進階：編輯 Metadata（JSON）', 'Advanced: edit metadata (JSON)')}</summary>
      {text !== undefined && <textarea aria-label="Metadata JSON" spellCheck={false} className="input mt-3 min-h-48 font-mono text-sm" value={text} onChange={(e) => {
        setText(e.target.value)
        try {
          const v = JSON.parse(e.target.value) as unknown
          if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error(tr('必須是物件', 'It must be an object'))
          setError('')
          onChange(v as Record<string, unknown>)
        } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
      }} />}
      {error && <p role="alert" className="mt-1 text-sm text-coral-ink">{tr('尚未套用：', 'Not applied yet: ')}{error}</p>}
    </details>
  )
}

export function CoverPanel({ book, patch }: PanelProps) {
  const set = (p: Partial<KnowledgeBook['cover']>) => patch({ cover: { ...book.cover, ...p } })
  const current = motifFor(book)
  return (
    <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
      <div className="space-y-3 md:sticky md:top-20 md:self-start">
        <div className="mx-auto w-48 overflow-hidden rounded-r-md shadow-lift md:w-full"><BookCover book={book} /></div>
        <label className="btn w-full cursor-pointer focus-within:border-moss"><Upload size={16} />{tr('上傳圖片', 'Upload an image')}<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) imageToDataUrl(f, 900).then((image) => set({ image }), toastError) }} /></label>
        {(book.cover.image || book.cover.motif || book.cover.palette) && <button type="button" className="btn btn-ghost w-full" onClick={() => patch({ cover: {} })}>{tr('恢復自動封面', 'Back to the generated cover')}</button>}
      </div>
      <div className="space-y-6">
        {book.cover.image && <p className="rounded-lg bg-brass-soft px-4 py-2 text-sm text-brass-ink">{tr('目前使用上傳的圖片。選擇下方任一配色或圖樣會改回產生的封面。', 'Using an uploaded image. Choosing a palette or motif below switches back to a generated cover.')}</p>}
        <div><h3 className="text-base">{tr('配色', 'Palette')}</h3><div className="mt-2 flex flex-wrap gap-2">{Object.entries(PALETTES).map(([k, p]) => <button key={k} type="button" aria-pressed={book.cover.palette === k} onClick={() => set({ palette: k, image: undefined })} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${book.cover.palette === k ? 'border-moss bg-moss-soft' : 'border-line hover:border-ink-3'}`}><span className="flex overflow-hidden rounded">{[p.bg, p.main, p.pop].map((c) => <span key={c} className="h-5 w-3" style={{ background: c }} />)}</span>{p.name}</button>)}</div></div>
        <div><h3 className="text-base">{tr('圖樣', 'Motif')}</h3><div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-3">{Object.entries(MOTIFS).map(([k, m]) => <button key={k} type="button" aria-pressed={current === k} onClick={() => set({ motif: k, image: undefined })} className={`rounded-lg border p-2 text-sm ${current === k ? 'border-moss bg-moss-soft' : 'border-line hover:border-ink-3'}`}><span className="mb-1 block overflow-hidden rounded-sm"><BookCover book={{ ...book, cover: { motif: k, palette: book.cover.palette } }} /></span>{m.label}</button>)}</div></div>
      </div>
    </div>
  )
}

export function LinksPanel({ book, patch }: PanelProps) {
  const { bookById } = useStore()
  const [picking, setPicking] = useState<number>()
  const setRel = (i: number, p: Partial<Relationship>) => patch({ relationships: book.relationships.map((r, j) => (j === i ? { ...r, ...p } : r)) })
  const setRef = (i: number, p: Partial<Reference>) => patch({ references: book.references.map((r, j) => (j === i ? { ...r, ...p } : r)) })
  const trash = (label: string, run: () => void) => <button type="button" className="btn btn-ghost btn-icon" aria-label={label} onClick={run}><Trash2 size={16} /></button>
  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-xl">{tr('知識關聯', 'Related knowledge')}</h2>
        <p className="text-sm text-ink-2">{tr('會自動出現在閱讀頁底部。先備知識不能互相循環。', 'Shown automatically at the end of the book. Prerequisites cannot form a cycle.')}</p>
        <ul className="mt-3 space-y-2">
          {book.relationships.map((r, i) => (
            <li key={i} className="panel grid items-center gap-2 p-3 sm:grid-cols-[9rem_1fr_1.4fr_auto]">
              <select aria-label={tr('關聯類型', 'Relationship type')} className="input" value={r.type} onChange={(e) => setRel(i, { type: e.target.value as RelationType })}>{RELATION_TYPES.map((t) => <option key={t} value={t}>{RELATION_LABELS[t].out}</option>)}</select>
              <button type="button" className="btn justify-start truncate" onClick={() => setPicking(i)}>{r.targetId ? bookById.get(r.targetId)?.title ?? r.targetId : <>{r.label}<span className="text-ink-3">{tr('（尚未收錄）', ' (not in the library yet)')}</span></>}</button>
              <input aria-label={tr('關聯說明', 'Relationship note')} className="input" placeholder={tr('為什麼有關？（選填）', 'Why are they related? (optional)')} value={r.note ?? ''} onChange={(e) => setRel(i, { note: orUndefined(e.target.value) })} />
              {trash(tr('移除關聯', 'Remove relationship'), () => patch({ relationships: book.relationships.filter((_, j) => j !== i) }))}
              {isHistory(book.type) && (
                <div className="grid gap-2 sm:col-span-4 sm:grid-cols-2">
                  <input aria-label={tr('觀點', 'Perspective')} className="input" maxLength={500} placeholder={tr('這是誰的看法？有爭議時請註明（選填）', 'Whose view is this? Say so if it is debated (optional)')} value={r.perspective ?? ''} onChange={(e) => setRel(i, { perspective: orUndefined(e.target.value) })} />
                  <input aria-label={tr('關聯的依據', 'Source for this link')} className="input" maxLength={500} placeholder={tr('依據的來源（選填）', 'Source (optional)')} value={r.source ?? ''} onChange={(e) => setRel(i, { source: orUndefined(e.target.value) })} />
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={() => setPicking(-1)}><Plus size={16} />{tr('連結館藏中的書', 'Link a book in the library')}</button>
          <PlaceholderForm onAdd={(label) => patch({ relationships: [...book.relationships, { type: 'related', label }] })} />
        </div>
        {picking !== undefined && <BookPicker title={tr('選擇關聯的書籍', 'Choose a related book')} exclude={book.id} onClose={() => setPicking(undefined)} onPick={(b) => {
          if (picking >= 0) setRel(picking, { targetId: b.id, label: undefined })
          else patch({ relationships: [...book.relationships, { type: 'related', targetId: b.id }] })
          setPicking(undefined)
        }} />}
      </section>
      <section>
        <h2 className="text-xl">{tr('參考資料', 'References')}</h2>
        <p className="text-sm text-ink-2">{tr('未勾選「已查證」的項目，閱讀頁會標示「待確認」。', 'Items not marked “Verified” are labelled “Unverified” in the reader.')}</p>
        <ul className="mt-3 space-y-3">
          {book.references.map((r, i) => (
            <li key={i} className="panel grid gap-2 p-3 sm:grid-cols-6">
              <input aria-label={tr('標題', 'Title')} className="input sm:col-span-4" placeholder={tr('標題（必填）', 'Title (required)')} value={r.title} onChange={(e) => setRef(i, { title: e.target.value })} />
              <input aria-label={tr('作者', 'Authors')} className="input sm:col-span-2" placeholder={tr('作者', 'Authors')} value={r.authors ?? ''} onChange={(e) => setRef(i, { authors: orUndefined(e.target.value) })} />
              <input aria-label={tr('出處', 'Source')} className="input sm:col-span-2" placeholder={tr('期刊、出版社', 'Journal or publisher')} value={r.source ?? ''} onChange={(e) => setRef(i, { source: orUndefined(e.target.value) })} />
              <input aria-label={tr('年份', 'Year')} className="input" type="number" placeholder={tr('年份', 'Year')} value={r.year ?? ''} onChange={(e) => setRef(i, { year: e.target.value ? Number(e.target.value) : undefined })} />
              <input aria-label={tr('網址', 'URL')} className="input sm:col-span-3" type="url" placeholder="https://" value={r.url ?? ''} onChange={(e) => setRef(i, { url: orUndefined(e.target.value.trim()) })} />
              <label className="flex min-h-10 items-center gap-2 text-sm sm:col-span-5"><input type="checkbox" className="size-4 accent-[var(--moss)]" checked={r.verified} onChange={(e) => setRef(i, { verified: e.target.checked })} />{tr('已查證書目資料', 'Citation verified')}</label>
              <div className="justify-self-end">{trash(tr('移除參考資料', 'Remove reference'), () => patch({ references: book.references.filter((_, j) => j !== i) }))}</div>
            </li>
          ))}
        </ul>
        <button type="button" className="btn mt-3" onClick={() => patch({ references: [...book.references, { title: '', verified: false }] })}><Plus size={16} />{tr('新增參考資料', 'Add a reference')}</button>
      </section>
    </div>
  )
}

function PlaceholderForm({ onAdd }: { onAdd: (label: string) => void }) {
  const [v, setV] = useState('')
  return <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAdd(v.trim()); setV('') }}><input aria-label={tr('尚未收錄的知識名稱', 'Name of knowledge not in the library yet')} className="input w-52" maxLength={120} placeholder={tr('尚未收錄的知識名稱', 'Name of knowledge not in the library yet')} value={v} onChange={(e) => setV(e.target.value)} /><button className="btn" disabled={!v.trim()}>{tr('加入', 'Add')}</button></form>
}
