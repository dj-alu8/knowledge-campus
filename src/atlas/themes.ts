/** 交通地圖的主題：每個主題決定國家顏色、圖例、說明與資料來源。沒有資料就回傳 undefined，地圖顯示灰色。 */
import { tr } from '@/core/i18n'
import { SIDE_LABELS, SIGN_STANDARD_LABELS, TRAITS, type RuleTopic, type Trait } from '@/core/traffic'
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

export const TRAFFIC_THEMES: TrafficTheme[] = [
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
