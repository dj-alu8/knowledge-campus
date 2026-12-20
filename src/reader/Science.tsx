import { Stethoscope } from 'lucide-react'
import { tr } from '@/core/i18n'
import { EVIDENCE_LABELS, metadataFacts } from '@/core/labels'
import { EVIDENCE_LEVELS, type EvidenceLevel, type KnowledgeBook } from '@/core/schema'

const TONES: Record<EvidenceLevel, string> = {
  established: 'bg-moss-soft text-moss-ink', supported: 'bg-brass-soft text-brass-ink', hypothesis: 'bg-sunken text-ink-2', myth: 'bg-coral-soft text-coral-ink',
}

/** 依知識類型填寫的欄位；沒有填的就不佔版面 */
export function Facts({ book }: { book: KnowledgeBook }) {
  const facts = metadataFacts(book).filter((f) => f.key !== 'seekVetWhen')
  if (!facts.length) return null
  return (
    <details className="panel mt-5 p-4 text-sm">
      <summary className="font-semibold">{tr('知識卡：關鍵欄位', 'Fact sheet')}</summary>
      <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
        {facts.map((f) => (
          <div key={f.key} className="contents">
            <dt className="text-ink-3">{f.label}</dt>
            <dd className="-mt-2 sm:mt-0">{Array.isArray(f.value) ? <ul className="list-disc space-y-1 pl-4">{f.value.map((v) => <li key={v}>{v}</li>)}</ul> : f.value}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

/** 一般知識與醫療判斷分開：列出需要找獸醫的情況 */
export function VetNotice({ book }: { book: KnowledgeBook }) {
  const when = book.metadata.seekVetWhen
  if (!Array.isArray(when) || !when.length) return null
  return (
    <section aria-labelledby="vet-title" className="mt-5 rounded-xl bg-coral-soft px-4 py-3 text-sm">
      <h2 id="vet-title" className="flex items-center gap-2 font-sans text-sm font-bold text-coral-ink"><Stethoscope size={16} aria-hidden />{tr('出現這些情況，請找獸醫', 'See a vet if you notice any of these')}</h2>
      <ul className="mt-1.5 list-disc space-y-0.5 pl-5">{when.map((w) => <li key={String(w)}>{String(w)}</li>)}</ul>
      <p className="mt-2 text-ink-2">{tr('本書是一般知識教育，不能取代獸醫診斷與治療。', 'This book is general education. It does not replace a veterinary diagnosis or treatment.')}</p>
    </section>
  )
}

/** 每個重要說法有多可靠 */
export function Evidence({ book }: { book: KnowledgeBook }) {
  if (!book.evidence?.length) return null
  return (
    <section aria-labelledby="evidence-title" className="mt-14">
      <h2 id="evidence-title" className="text-2xl">{tr('證據強度', 'How strong is the evidence')}</h2>
      <div className="mt-4 space-y-5">
        {EVIDENCE_LEVELS.map((level) => {
          const items = book.evidence!.filter((e) => e.level === level)
          return items.length > 0 && (
            <div key={level}>
              <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm"><span className={`chip font-semibold ${TONES[level]}`}>{EVIDENCE_LABELS[level].name}</span><span className="font-normal text-ink-3">{EVIDENCE_LABELS[level].hint}</span></h3>
              <ul className="mt-2 space-y-2 text-[0.95rem]">{items.map((e) => <li key={e.claim} className="border-l-2 border-line pl-3">{e.claim}{e.note && <span className="block text-sm text-ink-2">{e.note}</span>}</li>)}</ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}
