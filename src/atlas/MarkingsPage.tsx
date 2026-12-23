/** 道路標線瀏覽器。 */
import { useSearchParams } from 'react-router'
import { Empty, useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { MARKING_GROUPS, MARKING_GROUP_LABELS } from '@/core/traffic'
import { liveParams } from '@/history/useHistory'
import { MarkingCard } from './blocks'
import { TrafficFrame } from './common'
import { useTraffic } from './useTraffic'

export default function MarkingsPage() {
  useTitle(tr('道路標線', 'Road Markings'))
  const ix = useTraffic()
  const [params, setParams] = useSearchParams()
  const code = params.get('c') ?? '', group = params.get('group') ?? '', kind = params.get('kind') ?? ''
  const set = (k: string, v: string) => setParams(() => { const n = liveParams(); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  const codes = [...new Set(ix.markings.map((m) => m.code))]
  const list = ix.markings.filter((m) => (!code || m.code === code) && (!group || m.meta.group === group) && (!kind || m.meta.semanticId === kind))
  const kinds = [...ix.markingsByKind.keys()].filter((k) => !group || ix.markingsByKind.get(k)![0].meta.group === group)
  // 沒有指定國家時，把相同種類的標線排在一起，方便跨國比較
  const order = [...ix.markingsByKind.keys()]
  const rows = code ? list : [...list].sort((a, b) => order.indexOf(a.meta.semanticId ?? '') - order.indexOf(b.meta.semanticId ?? ''))
  return (
    <TrafficFrame wide crumb={tr('標線', 'Markings')} title={tr('道路標線', 'Road Markings')} intro={tr('圖是依法規描述繪製的俯瞰示意圖，不是實際比例。汽車依照該國的行駛方向擺放。', 'The pictures are top-down diagrams drawn from the regulations, not to scale. Cars are placed on the side each country drives on.')}>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <label className="text-sm"><span className="label">{tr('國家', 'Country')}</span><select className="input" value={code} onChange={(e) => set('c', e.target.value)}><option value="">{tr('全部國家', 'All countries')}</option>{codes.map((c) => <option key={c} value={c}>{ix.countryByCode.get(c)?.name ?? c}</option>)}</select></label>
        <label className="text-sm"><span className="label">{tr('分類', 'Group')}</span><select className="input" value={group} onChange={(e) => setParams(() => { const n = liveParams(); n.delete('kind'); if (e.target.value) n.set('group', e.target.value); else n.delete('group'); return n }, { replace: true })}><option value="">{tr('全部', 'All')}</option>{MARKING_GROUPS.map((g) => <option key={g} value={g}>{MARKING_GROUP_LABELS[g]}</option>)}</select></label>
        <label className="text-sm"><span className="label">{tr('種類', 'Kind')}</span><select className="input" value={kind} onChange={(e) => set('kind', e.target.value)}><option value="">{tr('全部', 'All')}</option>{kinds.map((k) => <option key={k} value={k}>{ix.base.markingKinds.get(k) ?? k}</option>)}</select></label>
      </div>
      <p className="mt-4 text-sm text-ink-2" role="status">{tr(`${rows.length} 種標線`, `${rows.length} markings`)}</p>
      {rows.length ? <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="marking-grid">{rows.map((m) => <MarkingCard key={m.id} ix={ix} m={m} />)}</div> : <div className="mt-4"><Empty title={tr('沒有符合條件的標線', 'No markings match')} /></div>}
    </TrafficFrame>
  )
}
