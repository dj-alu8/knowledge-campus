/** 交通地圖的主題：每個主題決定國家顏色、圖例、說明與資料來源。沒有資料就回傳 undefined，地圖顯示灰色。 */
import { tr } from '@/core/i18n'
import { BUOYAGE_LABELS, GAUGE_CLASS_LABELS, gaugeClass, gaugeText, isVerified, RAIL_SIDE_LABELS, SIDE_LABELS, SIGN_STANDARD_LABELS, TRAITS, type RuleTopic, type Trait } from '@/core/traffic'
import type { TrafficIndex } from './engine'
import type { MapTheme } from './layers'

const BLUE = '#3f7fbf', ORANGE = '#e08a2e', TEAL = '#3d9c87', PURPLE = '#8d6cb8', YELLOW = '#d8b23c', RED = '#b9503a'
export type TrafficTheme = MapTheme<TrafficIndex>

const PROFILE_SOURCE = tr('各國官方法規；逐項來源列在國家頁面。只有收錄的國家會上色。', 'Official national texts, listed item by item on each country page. Only countries in the atlas are coloured.')
const trait = (id: Trait, name: string, hint: string, colors: string[], topic?: RuleTopic): TrafficTheme => ({
  id, name, hint, source: PROFILE_SOURCE,
  buckets: Object.entries(TRAITS[id].values as Record<string, string>).map(([key, label], i) => ({ id: key, label, color: colors[i] })),
  value: (ix, code) => {
    const c = ix.countryByCode.get(code)
    const bucket = c?.profile?.meta.traits?.[id]
    return bucket ? { bucket, note: topic && ix.rules.find((r) => r.code === code && r.meta.topic === topic)?.summary } : undefined
  },
})

const RAIL_SOURCE = tr('各國鐵路法規、營運規章與路網說明；逐項來源列在國家頁面。沒有官方來源的以淡色顯示並標示待查證。', 'National railway laws, operating rules and network statements, listed on each country page. Items without an official source are pale and marked as unverified.')
const railOf = (ix: TrafficIndex, code: string) => ix.countryByCode.get(code)?.profile?.meta.rail
const inGroup = (group: string, themes: TrafficTheme[]) => themes.map((t) => ({ ...t, group }))

const ROAD_THEMES: TrafficTheme[] = [
  {
    id: 'side', name: tr('左側與右側通行', 'Driving side'), hint: tr('車輛靠哪一側行駛', 'Which side of the road traffic keeps to'),
    source: tr('Wikidata P1622（CC0）；變更日期只採用有明確日期的紀錄。', 'Wikidata P1622 (CC0). Changes are used only where an exact date is recorded.'),
    buckets: [{ id: 'right', label: SIDE_LABELS.right, color: BLUE }, { id: 'left', label: SIDE_LABELS.left, color: ORANGE }],
    timeline: { from: 1900, events: (ix) => Object.entries(ix.base.world).flatMap(([code, w]) => (w.changed ? [{ code, date: w.changed, label: w.side === 'left' ? tr('改為靠左行駛', 'switched to the left') : tr('改為靠右行駛', 'switched to the right') }] : [])) },
    value: (ix, code, year) => {
      const s = ix.sideAt(code, year)
      if (!s) return undefined
      const note = !s.certain ? tr('顯示現行方向；沒有這一年的查證紀錄', 'Current side shown; no checked record for this year') : s.changed ? tr(`${s.changed} 改變方向`, `Changed on ${s.changed}`) : undefined
      return { bucket: s.side, certain: s.certain, note }
    },
  },
  {
    id: 'standard', name: tr('道路標誌體系', 'Sign systems'), hint: tr('採用哪一種國際或國家標準', 'Which international or national standard is used'),
    source: tr('聯合國條約集 XI-B-20（締約方與日期）；其他體系依各國官方規範。', 'UN Treaty Collection XI-B-20 for parties and dates; other systems from national rules.'),
    buckets: [
      { id: 'vienna', label: SIGN_STANDARD_LABELS.vienna, color: BLUE }, { id: 'vienna-like', label: SIGN_STANDARD_LABELS['vienna-like'], color: '#8fb7de' }, { id: 'mutcd', label: SIGN_STANDARD_LABELS.mutcd, color: ORANGE },
      { id: 'mutcd-like', label: SIGN_STANDARD_LABELS['mutcd-like'], color: '#eebd85' }, { id: 'own', label: SIGN_STANDARD_LABELS.own, color: PURPLE }, { id: 'signed', label: tr('已簽署公約，尚未批准', 'Signed the convention, not ratified'), color: TEAL },
    ],
    timeline: { from: 1968, events: (ix) => Object.entries(ix.base.world).flatMap(([code, w]) => (w.vienna ? [{ code, date: w.vienna, label: tr('成為維也納公約締約方', 'became a party to the Vienna Convention') }] : [])) },
    value: (ix, code, year) => {
      const w = ix.base.world[code], own = ix.countryByCode.get(code)?.profile?.meta.signStandard
      if (w?.vienna && (year === undefined || year >= Number(w.vienna.slice(0, 4)))) return { bucket: 'vienna', note: tr(`${w.vienna.slice(0, 4)} 年加入`, `Party since ${w.vienna.slice(0, 4)}`) }
      if (year !== undefined && w?.vienna) return undefined
      const now = year === undefined
      const bucket = own && own !== 'vienna' ? own : w?.signed ? 'signed' : undefined
      return bucket ? { bucket, certain: now, note: now ? (w?.signed ? tr('已簽署公約，尚未批准', 'Signed, not ratified') : undefined) : tr('顯示現行體系；沒有這一年的查證紀錄', 'Current system shown; no checked record for this year') } : undefined
    },
  },
  {
    id: 'unit', name: tr('速度單位', 'Speed units'), hint: tr('標誌上的速限使用哪一種單位', 'The unit used on speed-limit signs'), source: PROFILE_SOURCE,
    buckets: [{ id: 'km/h', label: tr('公里／小時（km/h）', 'Kilometres per hour (km/h)'), color: TEAL }, { id: 'mph', label: tr('英里／小時（mph）', 'Miles per hour (mph)'), color: RED }],
    value: (ix, code) => { const u = ix.countryByCode.get(code)?.profile?.meta.speedUnit; return u && { bucket: u } },
  },
  {
    id: 'stop', name: tr('停止標誌', 'Stop signs'), hint: tr('停車再開標誌的外形', 'The shape of the stop sign'), source: tr('由收錄的標誌資料推得。', 'Derived from the signs in this atlas.'), semantic: 'stop',
    buckets: [{ id: 'octagon', label: tr('紅色八角形', 'Red octagon'), color: RED }, { id: 'triangle-down', label: tr('紅色倒三角形', 'Red inverted triangle'), color: YELLOW }, { id: 'other', label: tr('其他外形', 'Other shapes'), color: PURPLE }],
    value: (ix, code) => {
      const s = ix.signFor(code, 'stop')
      return s?.meta.shape && { bucket: s.meta.shape === 'octagon' || s.meta.shape === 'triangle-down' ? s.meta.shape : 'other', note: s.name }
    },
  },
  {
    id: 'warning', name: tr('警告標誌形狀', 'Warning sign shapes'), hint: tr('多數警告標誌的外形與底色', 'Shape and background of most warning signs'), source: tr('由收錄的警告標誌推得，取數量最多的樣式。', 'Derived from the warning signs in this atlas, using the most common style.'),
    buckets: [{ id: 'triangle-white', label: tr('白底紅邊三角形', 'White triangle, red border'), color: RED }, { id: 'triangle-yellow', label: tr('黃底三角形', 'Yellow triangle'), color: '#7a9a3a' }, { id: 'diamond-yellow', label: tr('黃底菱形', 'Yellow diamond'), color: YELLOW }, { id: 'other', label: tr('其他樣式', 'Other styles'), color: PURPLE }],
    value: (ix, code) => { const b = ix.warningStyle(code); return b && { bucket: b } },
  },
  trait('centreLine', tr('道路標線制度', 'Road markings'), tr('分隔對向車流的線是什麼顏色', 'The colour of lines between opposing traffic'), [YELLOW, BLUE]),
  trait('signalOrder', tr('交通號誌配置', 'Signal sequence'), tr('紅燈變成綠燈之前會不會亮黃燈', 'Whether amber shows before green'), [TEAL, ORANGE]),
  trait('turnOnRed', tr('紅燈轉彎規則', 'Turning on red'), tr('圓形紅燈時能不能轉彎', 'Whether you may turn on a circular red'), [TEAL, YELLOW, RED, PURPLE], 'turn-on-red'),
]

const RAIL_THEMES: TrafficTheme[] = [
  {
    id: 'rail-side', name: tr('火車行駛方向', 'Which side trains run on'), hint: tr('傳統鐵路在雙線區間靠哪一側行駛；捷運與高速鐵路可能不同', 'The side conventional trains keep to on double track; metros and high-speed lines may differ'), source: RAIL_SOURCE,
    buckets: [{ id: 'right', label: RAIL_SIDE_LABELS.right, color: BLUE }, { id: 'left', label: RAIL_SIDE_LABELS.left, color: ORANGE }, { id: 'mixed', label: RAIL_SIDE_LABELS.mixed, color: PURPLE }],
    value: (ix, code) => { const r = railOf(ix, code); return r?.side && { bucket: r.side, pending: !isVerified(r.sideSource), note: r.note } },
  },
  {
    id: 'rail-opposite', name: tr('火車與汽車的方向', 'Trains compared with cars'), hint: tr('火車與汽車是否靠同一側行駛，由兩者的行駛方向比對得出', 'Whether trains and cars keep to the same side, worked out from the two directions'), source: RAIL_SOURCE,
    buckets: [{ id: 'opposite', label: tr('方向相反', 'Opposite sides'), color: RED }, { id: 'same', label: tr('方向相同', 'Same side'), color: TEAL }, { id: 'mixed', label: tr('依路線而異', 'Differs by line'), color: PURPLE }],
    value: (ix, code) => {
      const r = railOf(ix, code), opposite = ix.railOpposite(code)
      const bucket = r?.side === 'mixed' ? 'mixed' : opposite === undefined ? undefined : opposite ? 'opposite' : 'same'
      return bucket && { bucket, pending: !isVerified(r?.sideSource), note: r?.note }
    },
  },
  {
    id: 'gauge', name: tr('主要軌距', 'Main track gauge'), hint: tr('傳統鐵路最主要的軌距；同一國家可能並用多種', 'The main gauge of conventional railways; a country may use several'), source: RAIL_SOURCE,
    buckets: [{ id: 'standard', label: GAUGE_CLASS_LABELS.standard, color: BLUE }, { id: 'russian', label: GAUGE_CLASS_LABELS.russian, color: RED }, { id: 'broad', label: GAUGE_CLASS_LABELS.broad, color: YELLOW }, { id: 'narrow', label: GAUGE_CLASS_LABELS.narrow, color: TEAL }],
    value: (ix, code) => { const r = railOf(ix, code); return r?.gauges && { bucket: gaugeClass(r.gauges[0]), pending: !isVerified(r.gaugeSource), note: gaugeText(r.gauges) } },
  },
]

const MARITIME_THEMES: TrafficTheme[] = [
  {
    id: 'buoyage', name: tr('IALA 浮標分區', 'IALA buoyage regions'), hint: tr('進港時，航道左右兩側浮標的顏色；A 區與 B 區正好相反。地圖以整個國家上色，海外領地可能屬於另一區', 'The colours of the marks on each side of a channel when entering from the sea; Regions A and B are the reverse of each other. Whole countries are coloured, so overseas territories may belong to the other region'),
    source: tr('IALA 建議書 R1001（2.0 版）的分區圖；圖中資訊以 2010 年 3 月為準，不可用於航行。', 'Regional map in IALA Recommendation R1001 (Ed. 2.0). The map information dates from March 2010 and is not to be used for navigation.'),
    buckets: [{ id: 'A', label: BUOYAGE_LABELS.A, color: RED }, { id: 'B', label: BUOYAGE_LABELS.B, color: TEAL }, { id: 'none', label: BUOYAGE_LABELS.none, color: '#a99b80' }],
    value: (ix, code) => { const m = ix.countryByCode.get(code)?.profile?.meta.maritime; return m?.buoyage && { bucket: m.buoyage, pending: m.buoyage !== 'none' && !isVerified(m.source), note: m.note } },
  },
]

export const TRAFFIC_THEMES: TrafficTheme[] = [
  ...inGroup(tr('公路', 'Roads'), ROAD_THEMES), ...inGroup(tr('鐵道', 'Railways'), RAIL_THEMES), ...inGroup(tr('海運', 'Shipping'), MARITIME_THEMES),
]
