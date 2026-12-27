/** 交通圖層的國家面板。 */
import { ArrowRight, Scale } from 'lucide-react'
import { Link } from 'react-router'
import { tr } from '@/core/i18n'
import { BUOYAGE_LABELS, COMPLETENESS_LABELS, gaugeText, isVerified, RAIL_SIDE_LABELS, ROAD_CLASS_LABELS, SIDE_LABELS, type ItemSource, SIGN_STANDARD_LABELS } from '@/core/traffic'
import { CrossLinks } from '@/links/CrossLinks'
import { Source, Status } from './common'
import type { TrafficIndex } from './engine'
import { Flag, SignImage } from './figures'
import type { LayerPanelProps } from './layers'

const KEY_SIGNS = ['stop', 'give-way', 'no-entry', 'speed-limit', 'children', 'pedestrian-crossing']

export default function TrafficPanel({ data: ix, code, name, theme, year, comparing, onCompare }: LayerPanelProps<TrafficIndex>) {
  const c = ix.countryByCode.get(code)
  const side = ix.sideAt(code, year), w = ix.base.world[code]
  const value = theme.value(ix, code, year)
  const bucket = theme.buckets.find((b) => b.id === value?.bucket)
  const m = c?.profile?.meta
  const cover = ix.coverage(code)
  const shown = [...new Set([theme.semantic, ...KEY_SIGNS])].flatMap((s) => (s ? ix.signFor(code, s) ?? [] : [])).slice(0, 6)
  const limits = m?.speedLimits?.filter((l) => l.road === 'urban' || l.road === 'motorway' || l.road === 'expressway') ?? []
  const rail = m?.rail, buoyage = m?.maritime?.buoyage
  const unverified = (s?: ItemSource) => !isVerified(s) && <span className="ml-2 text-xs text-brass-ink">{tr('待查證', 'unverified')}</span>
  return (
    <div className="space-y-5 text-sm">
      <div>
        <div className="flex items-center gap-3"><Flag country={c} className="h-7" /><h2 className="text-2xl leading-tight">{c?.name ?? name}</h2></div>
        {m?.nativeName && <p className="mt-1 text-ink-2" data-original-name>{m.nativeName}</p>}
        {c?.profile && <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1"><Status verified={c.profile.verified} />{m?.completeness && <span className="text-xs text-ink-2">{COMPLETENESS_LABELS[m.completeness]}</span>}</div>}
      </div>
      <div className="rounded-lg bg-sunken p-3" data-testid="theme-value">
        <p className="text-xs text-ink-2">{theme.name}{year !== undefined && ` · ${year}`}</p>
        <p className="mt-0.5 flex items-center gap-2 font-semibold"><span aria-hidden className="size-3 rounded-full" style={{ background: bucket?.color ?? '#c6c8c2' }} />{bucket?.label ?? tr('沒有資料', 'No data')}</p>
        {value?.pending && <Status verified={false} className="mt-1" />}
        {value?.note && <p className="mt-1 text-ink-2">{value.note}</p>}
      </div>
      <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2">
        <dt className="text-ink-3">{tr('行駛方向', 'Driving side')}</dt><dd>{side ? SIDE_LABELS[side.side] : tr('未知', 'Unknown')}{side?.changed && <span className="block text-xs text-ink-2">{tr(`${side.changed} 起`, `since ${side.changed}`)}</span>}</dd>
        {m?.speedUnit && <><dt className="text-ink-3">{tr('速度單位', 'Speed unit')}</dt><dd>{m.speedUnit}</dd></>}
        <dt className="text-ink-3">{tr('標誌體系', 'Sign system')}</dt><dd>{m?.signStandard ? SIGN_STANDARD_LABELS[m.signStandard] : w?.vienna ? tr(`維也納公約締約方（${w.vienna.slice(0, 4)}）`, `Vienna Convention party (${w.vienna.slice(0, 4)})`) : w?.signed ? tr('已簽署公約，尚未批准', 'Signed the convention, not ratified') : tr('未知', 'Unknown')}</dd>
        {limits.map((l, i) => <div key={i} className="contents"><dt className="text-ink-3">{ROAD_CLASS_LABELS[l.road]}</dt><dd>{l.value ? <span className="font-semibold tabular-nums">{l.value} {l.unit}</span> : tr('沒有全國一致的數值', 'No single national value')}{l.verification === 'pending' && <span className="ml-2 text-xs text-brass-ink">{tr('待查證', 'unverified')}</span>}{l.note && <span className="block text-xs text-ink-2">{l.note}</span>}</dd></div>)}
        {rail?.side && <><dt className="text-ink-3">{tr('火車方向', 'Trains')}</dt><dd>{RAIL_SIDE_LABELS[rail.side]}{unverified(rail.sideSource)}{ix.railOpposite(code) && <span className="block text-xs text-brass-ink">{tr('與汽車方向相反', 'Opposite to cars')}</span>}</dd></>}
        {rail?.gauges && <><dt className="text-ink-3">{tr('軌距', 'Track gauge')}</dt><dd><span className="tabular-nums">{gaugeText(rail.gauges)}</span>{unverified(rail.gaugeSource)}</dd></>}
        {buoyage && <><dt className="text-ink-3">{tr('海上浮標', 'Sea marks')}</dt><dd>{BUOYAGE_LABELS[buoyage]}{buoyage !== 'none' && unverified(m?.maritime?.source)}</dd></>}
      </dl>
      {shown.length > 0 && <ul className="grid grid-cols-3 gap-3">{shown.map((s) => <li key={s.id}><Link to={`/book/${s.slug}`} className="block rounded-lg p-1.5 text-center hover:bg-sunken"><SignImage sign={s} className="size-16" /><span className="mt-1 block text-xs">{s.name}</span></Link></li>)}</ul>}
      {c ? (
        <>
          <p className="text-ink-2">{tr(`收錄 ${cover.signs.length} 個標誌（${cover.verifiedSigns} 個已查證）、${cover.signals.length} 組號誌、${cover.markings.length} 種標線、${cover.rules.length} 條規則。`, `${cover.signs.length} signs (${cover.verifiedSigns} verified), ${cover.signals.length} signals, ${cover.markings.length} markings and ${cover.rules.length} rules.`)}</p>
          <div className="flex flex-wrap gap-2">
            <Link to={`/atlas/country/${code}`} className="btn btn-primary">{tr('完整交通檔案', 'Full traffic profile')}<ArrowRight size={15} aria-hidden /></Link>
            <button type="button" className="btn" aria-pressed={comparing.includes(code)} onClick={() => onCompare(code)}><Scale size={15} aria-hidden />{comparing.includes(code) ? tr('移出比較', 'Remove from comparison') : tr('加入比較', 'Compare')}</button>
          </div>
          {m?.officialSource && <p className="text-xs text-ink-2">{tr('主要來源：', 'Main source: ')}<Source source={m.officialSource} /></p>}
        </>
      ) : <p className="text-ink-2">{tr('這個國家或地區還沒有交通檔案，只顯示行駛方向與公約狀態。', 'There is no traffic profile for this place yet, so only the driving side and treaty status are shown. ')}<Link to={`/studio/new?type=traffic-profile&country=${code}`} className="underline underline-offset-4">{tr('新增國家交通檔案', 'Add a traffic profile')}</Link></p>}
      <CrossLinks own="traffic" codes={[code]} />
    </div>
  )
}
