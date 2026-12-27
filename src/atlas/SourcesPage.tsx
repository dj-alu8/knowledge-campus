/** 交通資料的來源、涵蓋範圍、圖片授權與已知缺口。 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useTitle } from '@/app/ui'
import { tr } from '@/core/i18n'
import { COMPLETENESS_LABELS, isVerified, type OfficialSource, type ProfileMetadata } from '@/core/traffic'
import { Source, TrafficFrame } from './common'
import { assetUrl } from './figures'
import { useTraffic } from './useTraffic'

interface Asset { title: string; source: string; author: string; licence: string; licenceUrl?: string; country: string; code: string; checked: string }
const GAPS = [
  tr('標誌逐一對照官方條文的範圍是臺灣、日本、韓國、英國、美國與德國。其他國家的標誌只有樣式與一般意義，全部標為待查證。', 'Signs were checked against the official text one by one for Taiwan, Japan, South Korea, the UK, the US and Germany. Signs from other countries show only their design and general meaning and are all marked as unverified.'),
  tr('對照的內容是編號、名稱與條文意義；例外規定可能不完整，請以官方條文為準。', 'The check covers code, name and meaning. Exceptions may be incomplete, so rely on the official text.'),
  tr('新加坡、泰國、越南、馬來西亞與紐西蘭的速限沒有找到可以對照的官方頁面，標為待查證或留白。', 'No official page was found to check speed limits for Singapore, Thailand, Vietnam, Malaysia and New Zealand, so they are unverified or blank.'),
  tr('美國、加拿大與澳洲的規則由各州或省決定。頁面會列出適用區域，不會寫成全國統一。', 'Rules in the US, Canada and Australia are set by states or provinces. Pages name the area a rule applies to instead of calling it national.'),
  tr('行駛方向的歷史只收錄 Wikidata 有明確日期的變更，其他國家在過去年份以淡色顯示現行方向。', 'Past driving sides include only changes with an exact date in Wikidata. For past years, other countries show their current side in a pale colour.'),
  tr('鐵道資料的查證狀態逐項標示。中國、日本、韓國、義大利、比利時等國的火車行駛方向，以及日本、中國、美國、加拿大等國的軌距，沒有讀到官方條文，標為待查證；越南與巴西的火車行駛方向留白。', 'Railway items are checked one by one. No official text was read for the running side in China, Japan, South Korea, Italy, Belgium and others, or for the gauge in Japan, China, the US, Canada and others, so they are unverified. The running side in Vietnam and Brazil is blank.'),
  tr('印度、葡萄牙與奧地利只收錄速限，還沒有其他交通規則。西班牙、葡萄牙、比利時、瑞典、奧地利、俄羅斯與印度還沒有標誌圖。', 'India, Portugal and Austria have speed limits only and no other rules yet. Spain, Portugal, Belgium, Sweden, Austria, Russia and India have no sign images yet.'),
  tr('IALA 分區圖的資訊以 2010 年 3 月為準，只供了解制度，不可用於航行。', 'The IALA regional map dates from March 2010. It is here to explain the system and must not be used for navigation.'),
  tr('標線圖與沒有圖檔的標誌是本站繪製的示意圖，不是官方圖樣，也不會用來出題。號誌的播放秒數只供示範。', 'Marking diagrams, and signs without an image file, are sketches made for this site. They are not official artwork; sketched signs are never used in quizzes. Signal playback timing is only a demonstration.'),
]

export default function SourcesPage() {
  useTitle(tr('交通資料來源', 'Traffic data sources'))
  const ix = useTraffic()
  const [assets, setAssets] = useState<Record<string, Asset> | null>(null)
  const [country, setCountry] = useState('')
  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}traffic/assets.json`).then((r) => r.json()).then((d: { assets: Record<string, Asset> }) => alive && setAssets(d.assets), () => alive && setAssets({}))
    return () => { alive = false }
  }, [])
  const official = useMemo(() => {
    const m = new Map<string, { source: OfficialSource; n: number }>()
    const add = (s?: OfficialSource) => { if (!s?.url) return; const old = m.get(s.url); if (old) old.n++; else m.set(s.url, { source: { title: s.title, url: s.url }, n: 1 }) }
    for (const e of ix.byId.values()) {
      const meta = e.meta as ProfileMetadata
      if (e.verified) add(meta.officialSource)
      for (const s of [meta.rail?.sideSource, meta.rail?.gaugeSource, meta.maritime?.source]) if (isVerified(s)) add(s!.officialSource)
    }
    return [...m.values()].sort((a, b) => b.n - a.n)
  }, [ix])
  const files = Object.entries(assets ?? {})
  const shown = files.filter(([, a]) => a.country === country)
  return (
    <TrafficFrame crumb={tr('來源', 'Sources')} title={tr('交通資料來源與限制', 'Traffic data: sources and limits')} intro={tr('每一筆法規資料都標示是否對照過官方條文。對照過的才會出現在測驗。', 'Every legal entry shows whether it was checked against the official text. Only checked entries appear in the quiz.')}>
      <h2 className="mt-10 text-2xl">{tr('涵蓋範圍', 'Coverage')}</h2>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[40rem] text-left text-sm tabular-nums"><thead><tr className="border-b border-line text-ink-3">{[tr('國家', 'Country'), tr('標誌', 'Signs'), tr('已查證', 'Checked'), tr('有圖檔', 'With image'), tr('號誌', 'Signals'), tr('標線', 'Markings'), tr('規則', 'Rules'), tr('完整度', 'Completeness')].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
        <tbody>{ix.countries.map((c) => { const v = ix.coverage(c.code); const level = c.profile?.meta.completeness; return <tr key={c.code} className="border-b border-line"><td className="py-2 pr-4"><Link to={`/atlas/country/${c.code}`} className="font-medium hover:underline">{c.name}</Link></td><td>{v.signs.length}</td><td>{v.verifiedSigns}</td><td>{v.signs.filter((s) => s.meta.image).length}</td><td>{v.signals.length}</td><td>{v.markings.length}</td><td>{v.rules.length}</td><td className="text-ink-2">{level && COMPLETENESS_LABELS[level]}</td></tr> })}</tbody></table></div>
      <h2 className="mt-12 text-2xl">{tr('官方文件', 'Official texts')}</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line text-sm">{official.map(({ source, n }) => <li key={source.url} className="flex justify-between gap-4 py-2.5"><span><Source source={source} /></span><span className="shrink-0 text-ink-2">{tr(`${n} 筆`, `${n} entries`)}</span></li>)}</ul>
      <p className="mt-3 text-sm text-ink-2">{tr('行駛方向取自 Wikidata（CC0），公約締約方與日期取自聯合國條約集。', 'Driving sides come from Wikidata (CC0); treaty parties and dates from the UN Treaty Collection.')}</p>
      <h2 className="mt-12 text-2xl">{tr('已知的缺口與限制', 'Known gaps and limits')}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-2">{GAPS.map((g) => <li key={g}>{g}</li>)}</ul>
      <h2 className="mt-12 text-2xl">{tr('圖片與授權', 'Images and licences')}</h2>
      <p className="mt-2 text-ink-2">{assets ? tr(`共 ${files.length} 個圖檔，全部取自維基共享資源，只採用公有領域或自由授權的檔案。選擇國家查看每個圖檔的作者、授權與來源。`, `${files.length} image files, all from Wikimedia Commons and all public domain or freely licensed. Pick a country to see the author, licence and source of each.`) : tr('載入中…', 'Loading…')}</p>
      <select className="input mt-3 max-w-xs" aria-label={tr('圖片國家', 'Images by country')} value={country} onChange={(e) => setCountry(e.target.value)}><option value="">{tr('選擇國家', 'Pick a country')}</option>{ix.countries.map((c) => <option key={c.code} value={c.code}>{c.name}（{files.filter(([, a]) => a.country === c.code).length}）</option>)}</select>
      <ul className="mt-4 divide-y divide-line text-sm" data-testid="asset-list">{shown.map(([file, a]) => <li key={file} className="flex items-center gap-4 py-2.5"><img src={assetUrl(file)} alt="" className="size-10 object-contain" loading="lazy" /><span className="min-w-0 flex-1"><a href={a.source} target="_blank" rel="noreferrer" className="break-words underline underline-offset-4">{a.title}</a><span className="block text-xs text-ink-2">{a.author} · {a.licenceUrl ? <a href={a.licenceUrl} target="_blank" rel="noreferrer" className="underline">{a.licence}</a> : a.licence} · {a.checked}</span></span><span className="shrink-0 text-xs text-ink-3">{a.code === 'flag' ? tr('旗幟', 'Flag') : a.code}</span></li>)}</ul>
    </TrafficFrame>
  )
}
