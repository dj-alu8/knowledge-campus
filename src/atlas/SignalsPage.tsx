/** 交通號誌模擬器。 */
import { useTitle } from '@/app/ui'
import { useSearchParams } from 'react-router'
import { tr } from '@/core/i18n'
import { SIGNAL_KINDS, SIGNAL_KIND_LABELS, type SignalKind } from '@/core/traffic'
import { SignalPlayer } from './blocks'
import { Provenance, TrafficFrame } from './common'
import { SignalFigure } from './figures'
import { useTraffic } from './useTraffic'

export default function SignalsPage() {
  useTitle(tr('交通號誌模擬器', 'Traffic Signal Simulator'))
  const ix = useTraffic()
  const [params, setParams] = useSearchParams()
  const codes = [...new Set(ix.signals.map((s) => s.code))]
  const code = codes.includes(params.get('c') ?? '') ? params.get('c')! : (codes[0] ?? '')
  const kinds = SIGNAL_KINDS.filter((k) => ix.signals.some((s) => s.code === code && s.meta.kind === k))
  const kind = kinds.includes(params.get('kind') as SignalKind) ? (params.get('kind') as SignalKind) : kinds[0]
  const signals = ix.signals.filter((s) => s.code === code && s.meta.kind === kind)
  const absent = SIGNAL_KINDS.filter((k) => !kinds.includes(k))
  const others = ix.signals.filter((s) => s.meta.kind === kind && s.code !== code)
  const go = (c: string, k = kind) => setParams({ c, ...(k ? { kind: k } : {}) }, { replace: true })
  return (
    <TrafficFrame crumb={tr('號誌', 'Signals')} title={tr('交通號誌模擬器', 'Traffic Signal Simulator')} intro={tr('選擇國家與號誌種類，逐步查看每一種燈號的意思與駕駛人該做的事。', 'Pick a country and a type of signal, then step through what each light means and what to do.')}>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={tr('國家', 'Country')}>{codes.map((c) => <button key={c} type="button" className="btn" aria-pressed={c === code} onClick={() => go(c)}>{ix.countryByCode.get(c)?.name ?? c}</button>)}</div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={tr('號誌種類', 'Signal type')}>{kinds.map((k) => <button key={k} type="button" className="btn min-h-9" aria-pressed={k === kind} onClick={() => go(code, k)}>{SIGNAL_KIND_LABELS[k]}</button>)}</div>
      {signals.map((s) => <section key={s.id} className="panel mt-6 p-5 sm:p-7"><h2 className="mb-4 text-xl">{s.title}</h2><SignalPlayer signal={s} /><Provenance e={s} /></section>)}
      {absent.length > 0 && <p className="mt-4 text-sm text-ink-2">{tr(`${ix.countryByCode.get(code)?.name ?? code}尚未收錄：`, `Not yet covered for ${ix.countryByCode.get(code)?.name ?? code}: `)}{absent.map((k) => SIGNAL_KIND_LABELS[k]).join(tr('、', ', '))}{tr('。沒有收錄不代表當地沒有。', '. That does not mean they are not used there.')}</p>}
      {others.length > 0 && kind && <><h2 className="mt-10 text-xl">{tr(`其他國家的${SIGNAL_KIND_LABELS[kind]}`, `${SIGNAL_KIND_LABELS[kind]}s elsewhere`)}</h2><div className="mt-3 flex flex-wrap items-end gap-4">{others.map((s) => <button key={s.id} type="button" onClick={() => go(s.code)} className="rounded-xl p-2 text-sm hover:bg-sunken"><SignalFigure signal={s.meta} phase={s.meta.phases?.[0]} className={`mx-auto ${s.meta.layout === 'horizontal' ? 'h-10' : 'h-24'}`} label="" /><span className="mt-2 block">{ix.countryByCode.get(s.code)?.name ?? s.code}</span></button>)}</div></>}
    </TrafficFrame>
  )
}
