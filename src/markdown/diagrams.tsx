import { tr } from '@/core/i18n'
import { useEffect, useId, useState } from 'react'
import { isDark, useIsDark } from '@/app/settings'
import { explainLoadError } from '@/pwa/client'

class LoadError extends Error {}

async function loadMermaid(dark: boolean) {
  const { default: mermaid } = await import('mermaid')
  const css = getComputedStyle(document.documentElement)
  const color = (name: string) => css.getPropertyValue(`--${name}`).trim()
  // 圖表在內文以外量測文字寬度，字型必須明確指定並先載入，否則文字會超出框線
  const fontFamily = getComputedStyle(document.body).fontFamily
  const [ink, line, surface, soft, border] = ['ink', 'ink-3', 'surface', 'moss-soft', 'moss'].map(color)
  // strict：標籤文字會被跳脫，並停用點擊事件
  mermaid.initialize({
    startOnLoad: false, securityLevel: 'strict', theme: 'base', fontFamily,
    flowchart: { padding: 14, nodeSpacing: 36, rankSpacing: 52, curve: 'basis' },
    themeVariables: {
      darkMode: dark, fontFamily, fontSize: '15px', background: surface, textColor: ink, lineColor: line,
      primaryColor: soft, primaryTextColor: ink, primaryBorderColor: border,
      secondaryColor: color('brass-soft'), secondaryTextColor: ink, secondaryBorderColor: color('brass'),
      tertiaryColor: color('sunken'), tertiaryTextColor: ink, tertiaryBorderColor: color('line'),
      edgeLabelBackground: surface, noteBkgColor: color('brass-soft'), noteTextColor: ink, noteBorderColor: color('brass'),
    },
  })
  return mermaid
}
/** 每種圖表的程式在第一次繪製時才下載；先各畫一次，離線時才畫得出來 */
export async function prepareMermaid(codes: string[]) {
  const mermaid = await loadMermaid(isDark())
  for (const [kind, code] of new Map(codes.map((c) => [c.trim().split(/\s/, 1)[0], c]))) await mermaid.render(`prepare-${kind.replace(/\W/g, '')}`, code).catch(() => document.getElementById(`dprepare-${kind.replace(/\W/g, '')}`)?.remove())
}

export function Mermaid({ code }: { code: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const dark = useIsDark()
  const [state, setState] = useState<{ svg?: string; error?: string; missing?: boolean }>({})
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const mermaid = await loadMermaid(dark).catch((e: unknown) => { throw new LoadError(explainLoadError(e).message) })
        await document.fonts.load('15px ' + getComputedStyle(document.body).fontFamily, code).catch(() => undefined)
        const { svg } = await mermaid.render(`m${id}`, code)
        if (alive) setState({ svg })
      } catch (e) {
        document.getElementById(`dm${id}`)?.remove()
        if (alive) setState({ error: e instanceof Error ? e.message : String(e), missing: e instanceof LoadError })
      }
    })()
    return () => {
      alive = false
    }
  }, [code, dark, id])
  if (state.error && state.missing) return <div className="rounded-xl bg-sunken p-4 text-sm text-ink-2">{state.error}</div>
  if (state.error) return <div className="rounded-xl bg-coral-soft p-4 text-sm text-coral-ink"><p className="font-semibold">{tr('圖表語法有誤', 'The diagram has a syntax error')}</p><pre className="mt-2 overflow-auto font-mono text-xs">{state.error}</pre></div>
  if (!state.svg) return <div className="panel p-6 text-center text-sm text-ink-3">{tr('繪製圖表中…', 'Drawing the diagram…')}</div>
  return <div role="img" aria-label={tr('圖表', 'Diagram')} className="panel overflow-x-auto p-4 [&>svg]:mx-auto [&>svg]:max-w-full [&_.node_rect]:[rx:8px]" dangerouslySetInnerHTML={{ __html: state.svg }} />
}

const CELL: Record<string, string> = {
  '*': 'border-brass bg-brass-soft font-bold text-brass-ink',
  '~': 'border-dashed border-line text-ink-3',
  '+': 'border-moss bg-moss-soft text-moss-ink',
}

/**
 * ```diagram-array```：每行以空白分隔一格。
 * *x* 正在處理、~x~ 已排除、+x+ 已完成；` | ` 之後為說明。
 */
export function ArrayDiagram({ code }: { code: string }) {
  const rows = code.split('\n').filter((l) => l.trim()).map((l) => {
    const [cells, note] = l.split(/\s\|\s/, 2)
    return { cells: cells.trim().split(/\s+/), note }
  })
  return (
    <div className="panel space-y-2.5 overflow-x-auto p-4">
      {rows.map((r, i) => (
        <div key={i} className="flex min-w-max items-center gap-4">
          <div className="flex gap-1">
            {r.cells.map((raw, j) => {
              const m = /^([*~+])(.+)\1$/.exec(raw)
              return <span key={j} className={`grid h-9 min-w-9 place-items-center rounded-md border px-1.5 font-mono text-sm ${m ? CELL[m[1]] : 'border-line bg-surface'}`}>{m?.[2] ?? raw}</span>
            })}
          </div>
          {r.note && <span className="text-sm text-ink-2">{r.note}</span>}
        </div>
      ))}
    </div>
  )
}
