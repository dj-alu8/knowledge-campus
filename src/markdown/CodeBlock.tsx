import { tr } from '@/core/i18n'
import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from '@/app/ui'
import { highlight } from './highlight'

const NAMES: Record<string, string> = { c: 'C', cpp: 'C++', 'c++': 'C++', python: 'Python', py: 'Python', javascript: 'JavaScript', js: 'JavaScript', typescript: 'TypeScript', ts: 'TypeScript', text: tr('文字', 'Text'), '': tr('文字', 'Text'), pseudocode: tr('虛擬碼', 'Pseudocode') }
const nameOf = (lang: string) => NAMES[lang] ?? lang

function CopyButton({ code }: { code: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-ghost min-h-8 px-2 text-xs"
      onClick={() => navigator.clipboard.writeText(code).then(
        () => { setDone(true); setTimeout(() => setDone(false), 1600) },
        () => toast(tr('瀏覽器不允許存取剪貼簿，請手動選取複製', 'The browser blocked clipboard access. Please select and copy the code by hand'), { tone: 'error' }),
      )}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}{done ? tr('已複製', 'Copied') : tr('複製', 'Copy')}
    </button>
  )
}

function Code({ code, lang }: { code: string; lang: string }) {
  const [html, setHtml] = useState<{ key: string; html: string | null }>()
  const key = `${lang}\n${code}`
  useEffect(() => {
    let alive = true
    highlight(code, lang).then((h) => alive && setHtml({ key, html: h }), () => {})
    return () => {
      alive = false
    }
  }, [key, code, lang])
  const box = 'overflow-x-auto px-4 py-3 font-mono text-[0.86rem] leading-relaxed [&_pre]:font-mono'
  // Shiki 會跳脫所有原始碼文字，輸出只包含 span
  return html?.key === key && html.html
    ? <div className={box} tabIndex={0} dangerouslySetInnerHTML={{ __html: html.html }} />
    : <div className={box} tabIndex={0}><pre>{code}</pre></div>
}

let preferred = 'cpp'

export function CodeBlock({ items }: { items: { lang: string; code: string }[] }) {
  const [lang, setLang] = useState(() => (items.find((i) => i.lang === preferred) ?? items[0]).lang)
  const item = items.find((i) => i.lang === lang) ?? items[0]
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-sunken/60 px-2 py-1">
        {items.length > 1 ? (
          <div role="tablist" aria-label={tr('程式語言', 'Programming language')} className="flex gap-1">
            {items.map((i) => (
              <button key={i.lang} type="button" role="tab" aria-selected={i === item} onClick={() => { preferred = i.lang; setLang(i.lang) }} className={`min-h-8 rounded-md px-3 text-sm ${i === item ? 'bg-surface font-semibold text-moss-ink shadow-soft' : 'text-ink-2 hover:text-ink'}`}>{nameOf(i.lang)}</button>
            ))}
          </div>
        ) : <span className="px-2 text-xs text-ink-2">{nameOf(item.lang)}</span>}
        <CopyButton code={item.code} />
      </div>
      <Code code={item.code} lang={item.lang} />
    </div>
  )
}
