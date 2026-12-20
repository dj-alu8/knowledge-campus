import type { GridView } from '../types'
import { MARKS } from './marks'

/** 交叉表。空格代表還沒算到 */
export function GridRenderer({ view }: { view: GridView }) {
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-separate border-spacing-1.5 text-center">
        <thead>
          <tr><td /><th scope="colgroup" colSpan={view.cols.length} className="pb-1 text-sm font-medium text-ink-2">{view.colTitle}</th></tr>
          <tr><td className="max-w-24 pr-2 text-right text-sm text-ink-2">{view.rowTitle}</td>{view.cols.map((c, i) => <th key={i} scope="col" className="min-w-20 rounded-lg bg-sunken px-2 py-1.5 font-mono">{c}</th>)}</tr>
        </thead>
        <tbody>
          {view.rows.map((r, i) => (
            <tr key={i}>
              <th scope="row" className="rounded-lg bg-sunken px-3 py-1.5 font-mono font-bold">{r}</th>
              {view.cells[i].map((c, j) => {
                const m = MARKS[c.mark ?? 'none']
                return <td key={j} className="h-14 min-w-20 rounded-lg px-2" style={{ background: m.fill, border: `${Math.min(m.width, 2.5)}px ${m.dash ? 'dashed' : 'solid'} ${m.stroke}`, color: m.text }}><span className="block font-mono font-semibold">{c.text}</span>{c.note && <span className="block text-xs text-ink-2">{c.note}</span>}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
