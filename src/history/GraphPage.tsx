/** 歷史關聯：往左追溯背景，往右看影響。只呈現資料中明寫的關聯，不由時間先後推論。 */
import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { TopBar } from '@/app/Shell'
import { Empty, useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { TYPE_LABELS } from '@/core/labels'
import { RELATION_LABELS } from '@/core/relationships'
import { useStore } from '@/data/store'
import { flows, FORWARD, type HistoryIndex } from './engine'
import { spanOf, typeOf } from './panels'
import { useHistoryIndex } from './useHistory'

/** 節點與說明成對顯示；depth 控制往外展開幾層 */
function Branch({ index, id, side, depth, seen }: { index: HistoryIndex; id: string; side: 'before' | 'after'; depth: number; seen: ReadonlySet<string> }) {
  const list = flows(index, id)[side].filter((f) => !seen.has(f.other.id))
  if (!list.length) return null
  return (
    <ul className={`space-y-3 ${seen.size > 1 ? 'mt-3 border-l border-line pl-4' : ''}`}>
      {list.map(({ edge, other }) => {
        const next = new Set([...seen, other.id])
        return (
          <li key={other.id}>
            <div className="panel p-3.5">
              <p className="text-xs font-semibold text-brass-ink">{RELATION_LABELS[edge.type][edge.from === id ? 'out' : 'in']}</p>
              <Link to={`/museum/graph/${other.id}`} className="mt-0.5 block font-semibold hover:underline">{other.title}</Link>
              <p className="text-xs text-ink-3">{typeOf(other)} · {spanOf(other)}</p>
              {edge.note && <p className="mt-1.5 text-sm text-ink-2">{edge.note}</p>}
              {edge.perspective && <p className="mt-1.5 rounded bg-brass-soft px-2 py-1 text-xs text-brass-ink">{tr('觀點：', 'Viewpoint: ')}{edge.perspective}</p>}
              <p className="mt-1.5 text-xs text-ink-3">{edge.source ? tr(`來源：${edge.source}`, `Source: ${edge.source}`) : tr('館藏整理，尚未附專門來源（待確認）', 'Compiled for this library; no specific source yet (unconfirmed)')}</p>
            </div>
            {depth > 1 && <Branch index={index} id={other.id} side={side} depth={depth - 1} seen={next} />}
          </li>
        )
      })}
    </ul>
  )
}

export default function GraphPage() {
  const { id = '' } = useParams()
  const index = useHistoryIndex()
  const { bookById } = useStore()
  const [depth, setDepth] = useState(2)
  const e = index.byId.get(id)
  useTitle(e ? tr(`${e.title}的因果與關聯`, `Causes and links of ${e.title}`) : tr('歷史關聯', 'Historical links'))
  const { before, after } = useMemo(() => flows(index, id), [index, id])
  const others = useMemo(() => {
    const groups = new Map<string, string[]>()
    for (const x of index.edgesOf(id)) {
      if (FORWARD.includes(x.type) || x.type === 'succeeds') continue
      const out = x.from === id
      const label = RELATION_LABELS[x.type][out ? 'out' : 'in']
      const other = out ? x.to : x.from
      if (!groups.get(label)?.includes(other)) groups.set(label, [...(groups.get(label) ?? []), other])
    }
    return [...groups]
  }, [index, id])

  const crumbs = [{ label: tr('校園', 'Campus'), to: '/' }, { label: tr('世界歷史博物館', 'World History Museum'), to: '/museum' }, { label: tr('因果與關聯', 'Causes and links') }]
  if (!e) return <><TopBar crumbs={crumbs} /><div className="p-6"><Empty title={tr('找不到這個歷史條目', 'Entry not found')}><Link to="/museum" className="underline">{tr('回到博物館', 'Back to the museum')}</Link></Empty></div></>
  const column = (side: 'before' | 'after', title: string, none: string) => (
    <section aria-label={title}>
      <h2 className="mb-3 text-lg">{title}</h2>
      {(side === 'before' ? before : after).length ? <Branch key={`${id}${depth}`} index={index} id={id} side={side} depth={depth} seen={new Set([id])} /> : <p className="text-sm text-ink-3">{none}</p>}
    </section>
  )
  return (
    <>
      <TopBar crumbs={crumbs} />
      <div className="px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><h1 className="text-3xl">{e.title}</h1><p className="mt-1 text-ink-2">{typeOf(e)} · {spanOf(e)}</p></div>
          <label className="flex items-center gap-2 text-sm text-ink-2">{tr('展開層數', 'Levels')}<select className="input min-h-9 w-auto py-1" value={depth} onChange={(x) => setDepth(Number(x.target.value))}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
          <Link to={`/museum?e=${e.id}`} className="btn">{tr('在地圖上看', 'See on map')}</Link>
          <Link to={`/book/${e.id}`} className="btn btn-primary">{tr('閱讀', 'Read')}</Link>
        </div>
        <p className="mt-3 max-w-3xl text-sm text-ink-3">{tr('這裡只列出資料中明確寫下的關聯。時間先後不等於因果，「促成」表示眾多因素之一。', 'Only links written explicitly in the data are listed. Earlier does not mean cause, and “contributed to” means one factor among many.')}</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_minmax(16rem,0.8fr)_1fr]">
          {column('before', tr('背景與成因', 'Background and causes'), tr('尚未記錄背景。', 'No background recorded yet.'))}
          <section className="lg:pt-10">
            <div className="rounded-xl border-2 border-moss bg-moss-soft p-5">
              <p className="flex items-center gap-1 text-sm font-semibold text-moss-ink">{tr('目前條目', 'This entry')}<ArrowRight size={14} aria-hidden /></p>
              <p className="mt-1 leading-relaxed">{e.summary}</p>
            </div>
            {others.map(([label, ids]) => (
              <div key={label} className="mt-5">
                <h3 className="text-sm font-semibold text-ink-2">{label}</h3>
                <div className="mt-1.5 flex flex-wrap gap-1.5">{ids.flatMap((x) => bookById.get(x) ?? []).map((b) => <Link key={b.id} to={index.byId.has(b.id) ? `/museum/graph/${b.id}` : `/book/${b.id}`} title={TYPE_LABELS[b.type]} className="rounded-md border border-line bg-surface px-2.5 py-1 text-sm hover:border-ink-3">{b.title}</Link>)}</div>
              </div>
            ))}
          </section>
          {column('after', tr('影響與後續', 'Effects and aftermath'), tr('尚未記錄後續影響。', 'No effects recorded yet.'))}
        </div>
      </div>
    </>
  )
}
