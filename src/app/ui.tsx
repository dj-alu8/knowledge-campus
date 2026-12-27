import { locale, tr } from '@/core/i18n'
import { X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { DIFFICULTY_LABELS } from '@/core/labels'
import { DIFFICULTIES, type Difficulty } from '@/core/schema'

/** 原生 <dialog>：焦點鎖定、Esc 關閉與背景 inert 都由瀏覽器處理 */
export function Dialog({ onClose, label, className = '', children }: { onClose: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onPointerDown={(e) => e.target === ref.current && onClose()}
      className={`max-h-[88dvh] w-[min(92vw,32rem)] overflow-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-lift ${className}`}
    >
      {children}
    </dialog>
  )
}

export function DialogHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 pt-4">
      <h2 className="text-xl">{title}</h2>
      <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label={tr('關閉', 'Close')}><X size={18} /></button>
    </div>
  )
}

/* ---------- 全域回饋：toast 與確認對話框 ---------- */
interface Toast { id: number; text: string; tone: 'ok' | 'error'; action?: { label: string; run: () => void } }
interface Ask { title: string; body: string; action: string; danger?: boolean; resolve: (ok: boolean) => void }
let feedback: { toasts: Toast[]; ask: Ask | null } = { toasts: [], ask: null }
let seq = 0
const listeners = new Set<() => void>()
const emit = (next: Partial<typeof feedback>) => {
  feedback = { ...feedback, ...next }
  listeners.forEach((l) => l())
}

export function toast(text: string, opts: { tone?: Toast['tone']; action?: Toast['action'] } = {}) {
  const id = ++seq
  emit({ toasts: [...feedback.toasts.slice(-2), { id, text, tone: opts.tone ?? 'ok', action: opts.action }] })
  setTimeout(() => emit({ toasts: feedback.toasts.filter((t) => t.id !== id) }), opts.tone === 'error' || opts.action ? 8000 : 3500)
}
export const toastError = (e: unknown) => toast(e instanceof Error ? e.message : String(e), { tone: 'error' })
export const confirmDialog = (ask: Omit<Ask, 'resolve'>) => new Promise<boolean>((resolve) => emit({ ask: { ...ask, resolve } }))

export function Feedback() {
  const { toasts, ask } = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => feedback)
  const answer = (ok: boolean) => {
    ask?.resolve(ok)
    emit({ ask: null })
  }
  return (
    <>
      <div role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 lg:bottom-6">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex max-w-xl items-center gap-3 whitespace-pre-line rounded-xl px-4 py-2.5 text-sm shadow-lift ${t.tone === 'error' ? 'bg-coral-soft text-coral-ink' : 'bg-ink text-paper'}`}>
            {t.text}
            {t.action && <button type="button" className="shrink-0 font-semibold underline underline-offset-4" onClick={t.action.run}>{t.action.label}</button>}
          </div>
        ))}
      </div>
      {ask && (
        <Dialog label={ask.title} onClose={() => answer(false)} className="max-w-md">
          <div className="p-6">
            <h2 className="text-xl">{ask.title}</h2>
            <p className="mt-2 whitespace-pre-line text-ink-2">{ask.body}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn" onClick={() => answer(false)}>{tr('取消', 'Cancel')}</button>
              <button type="button" className={`btn ${ask.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => answer(true)}>{ask.action}</button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}

/* ---------- 小元件 ---------- */
export function DifficultyMark({ value }: { value: Difficulty }) {
  const n = DIFFICULTIES.indexOf(value) + 1
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-ink-2">
      <span className="flex gap-0.5" aria-hidden>
        {DIFFICULTIES.map((d, i) => <span key={d} className={`h-2.5 w-1 rounded-full ${i < n ? 'bg-brass' : 'bg-line'}`} />)}
      </span>
      {DIFFICULTY_LABELS[value]}
    </span>
  )
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  const pct = Math.round(value * 100)
  return (
    <div role="progressbar" aria-label={tr('閱讀進度', 'Reading progress')} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={`h-1.5 overflow-hidden rounded-full bg-sunken ${className}`}>
      <div className="h-full rounded-full bg-moss transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <p className="font-display text-lg font-bold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-ink-2">{children}</div>}
    </div>
  )
}

export function Loading({ label = tr('載入中…', 'Loading…') }: { label?: string }) {
  return <div role="status" className="grid min-h-[40vh] place-items-center text-ink-3">{label}</div>
}

export function useDebounced<T>(value: T, ms: number): T {
  const [v, set] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => set(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? tr(`${title} — 知識校園`, `${title} — Knowledge Campus`) : tr('Knowledge Campus — 知識校園', 'Knowledge Campus')
  }, [title])
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
export const formatDateTime = (iso: string) => new Date(iso).toLocaleString(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
