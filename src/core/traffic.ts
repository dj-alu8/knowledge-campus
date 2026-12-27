/**
 * 交通資料模型。國家檔案、標誌、號誌、標線、規則、法規版本與測驗題都是 KnowledgeBook，
 * 結構化資料放在 metadata；這個檔案定義 metadata 的格式、代碼與名稱。
 *
 * 原則：只有對照過官方條文的資料才可以標為 verified；其他一律 pending（待查證），
 * 介面會標示出來，而且不會用來出駕駛判斷題。
 */
import { z } from 'zod'
import { tr } from './i18n.ts'
import type { KnowledgeType, TrafficType } from './schema.ts'

/* ---------- 代碼與名稱 ---------- */
export const SIGN_CATEGORIES = [
  'regulatory', 'prohibitory', 'mandatory', 'warning', 'priority', 'information', 'direction', 'motorway', 'temporary',
  'construction', 'parking', 'railway', 'pedestrian', 'bicycle', 'motorcycle', 'animal', 'supplementary', 'local',
] as const
export type SignCategory = (typeof SIGN_CATEGORIES)[number]
export const SIGN_CATEGORY_LABELS: Record<SignCategory, string> = {
  regulatory: tr('規範標誌', 'Regulatory'), prohibitory: tr('禁制標誌', 'Prohibitory'), mandatory: tr('遵行標誌', 'Mandatory'), warning: tr('警告標誌', 'Warning'), priority: tr('優先權標誌', 'Priority'),
  information: tr('資訊標誌', 'Information'), direction: tr('指示與方向', 'Direction'), motorway: tr('高速公路', 'Motorway'), temporary: tr('臨時標誌', 'Temporary'), construction: tr('施工標誌', 'Construction'),
  parking: tr('停車標誌', 'Parking'), railway: tr('鐵路平交道', 'Railway crossing'), pedestrian: tr('行人標誌', 'Pedestrian'), bicycle: tr('自行車標誌', 'Bicycle'), motorcycle: tr('機車標誌', 'Motorcycle'),
  animal: tr('動物警告', 'Animal warning'), supplementary: tr('附牌', 'Supplementary plate'), local: tr('當地特殊標誌', 'Local special'),
}

export const SIGN_SHAPES = ['octagon', 'triangle-up', 'triangle-down', 'diamond', 'circle', 'square', 'rectangle', 'pentagon', 'pennant', 'crossbuck', 'shield'] as const
export type SignShape = (typeof SIGN_SHAPES)[number]
export const SIGN_SHAPE_LABELS: Record<SignShape, string> = {
  octagon: tr('八角形', 'Octagon'), 'triangle-up': tr('正三角形', 'Triangle, point up'), 'triangle-down': tr('倒三角形', 'Triangle, point down'), diamond: tr('菱形', 'Diamond'), circle: tr('圓形', 'Circle'),
  square: tr('方形', 'Square'), rectangle: tr('長方形', 'Rectangle'), pentagon: tr('五邊形', 'Pentagon'), pennant: tr('旗形', 'Pennant'), crossbuck: tr('叉形', 'Crossbuck'), shield: tr('盾形', 'Shield'),
}
export const SIGN_COLORS = ['red', 'white', 'black', 'yellow', 'blue', 'green', 'orange', 'fluorescent', 'brown', 'grey', 'pink'] as const
export type SignColor = (typeof SIGN_COLORS)[number]
export const SIGN_COLOR_LABELS: Record<SignColor, string> = {
  red: tr('紅', 'Red'), white: tr('白', 'White'), black: tr('黑', 'Black'), yellow: tr('黃', 'Yellow'), blue: tr('藍', 'Blue'), green: tr('綠', 'Green'), orange: tr('橙', 'Orange'),
  fluorescent: tr('螢光黃綠', 'Fluorescent yellow-green'), brown: tr('棕', 'Brown'), grey: tr('灰', 'Grey'), pink: tr('粉紅', 'Pink'),
}

export const SIDES = ['right', 'left'] as const
export const SIDE_LABELS: Record<(typeof SIDES)[number], string> = { right: tr('靠右行駛', 'Drives on the right'), left: tr('靠左行駛', 'Drives on the left') }
export const SPEED_UNITS = ['km/h', 'mph'] as const

export const SIGN_STANDARDS = ['vienna', 'vienna-like', 'mutcd', 'mutcd-like', 'own'] as const
export const SIGN_STANDARD_LABELS: Record<(typeof SIGN_STANDARDS)[number], string> = {
  vienna: tr('維也納公約締約方', 'Vienna Convention party'), 'vienna-like': tr('非締約方，樣式接近維也納公約', 'Not a party; close to the Vienna style'), mutcd: tr('MUTCD（美國標準）', 'MUTCD (US standard)'),
  'mutcd-like': tr('樣式接近 MUTCD', 'Close to the MUTCD style'), own: tr('本國標準，混合多種樣式', 'National standard with mixed styles'),
}

export const RULE_TOPICS = ['turn-on-red', 'priority', 'roundabout', 'turning', 'pedestrian', 'parking', 'marking', 'signal', 'speed', 'railway', 'motorcycle', 'bicycle', 'special'] as const
export type RuleTopic = (typeof RULE_TOPICS)[number]
export const RULE_TOPIC_LABELS: Record<RuleTopic, string> = {
  'turn-on-red': tr('紅燈轉彎', 'Turning on red'), priority: tr('優先通行權', 'Priority'), roundabout: tr('圓環', 'Roundabouts'), turning: tr('轉彎', 'Turning'), pedestrian: tr('行人優先', 'Pedestrian priority'), parking: tr('停車', 'Parking and stopping'),
  marking: tr('道路標線', 'Road markings'), signal: tr('號誌', 'Signals'), speed: tr('速限', 'Speed limits'), railway: tr('鐵路平交道', 'Railway crossings'), motorcycle: tr('機車', 'Motorcycles'), bicycle: tr('自行車', 'Bicycles'), special: tr('特殊規定', 'Special rules'),
}

export const ROAD_CLASSES = ['urban', 'residential', 'rural', 'dual', 'expressway', 'motorway', 'other'] as const
export type RoadClass = (typeof ROAD_CLASSES)[number]
export const ROAD_CLASS_LABELS: Record<RoadClass, string> = {
  urban: tr('市區道路', 'Built-up areas'), residential: tr('住宅區或小路', 'Residential or minor roads'), rural: tr('市區以外', 'Outside built-up areas'), dual: tr('分隔車道', 'Dual carriageways'), expressway: tr('快速公路', 'Expressways'), motorway: tr('高速公路', 'Motorways'), other: tr('其他', 'Other'),
}

/** 傳統鐵路雙線區間的行駛方向；捷運與高速鐵路可能不同，寫在備註 */
export const RAIL_SIDES = ['left', 'right', 'mixed'] as const
export type RailSide = (typeof RAIL_SIDES)[number]
export const RAIL_SIDE_LABELS: Record<RailSide, string> = { left: tr('靠左行駛', 'Runs on the left'), right: tr('靠右行駛', 'Runs on the right'), mixed: tr('依路線而異', 'Differs by line') }

export const GAUGE_CLASSES = ['standard', 'russian', 'broad', 'narrow'] as const
export type GaugeClass = (typeof GAUGE_CLASSES)[number]
export const GAUGE_CLASS_LABELS: Record<GaugeClass, string> = { standard: tr('標準軌（1435 mm）', 'Standard gauge (1435 mm)'), russian: tr('1520 mm 寬軌', '1520 mm broad gauge'), broad: tr('其他寬軌', 'Other broad gauges'), narrow: tr('窄軌', 'Narrow gauge') }
/** 1524 mm 與 1520 mm 屬於同一系統，車輛可以通行 */
export const gaugeClass = (mm: number): GaugeClass => (mm === 1435 ? 'standard' : mm === 1520 || mm === 1524 ? 'russian' : mm > 1435 ? 'broad' : 'narrow')

export const gaugeText = (list: readonly number[]): string => `${list.join(tr('、', ', '))} mm`

/** IALA 海上浮標制度的分區；none 為沒有海岸的內陸國 */
export const BUOYAGE_REGIONS = ['A', 'B', 'none'] as const
export type BuoyageRegion = (typeof BUOYAGE_REGIONS)[number]
export const BUOYAGE_LABELS: Record<BuoyageRegion, string> = { A: tr('A 區：左紅右綠', 'Region A: red to port, green to starboard'), B: tr('B 區：左綠右紅', 'Region B: green to port, red to starboard'), none: tr('內陸國，不適用', 'Landlocked, not applicable') }

/** 國家之間可以直接比較的特徵；沒有查證的特徵不填，地圖顯示灰色 */
export const TRAITS = {
  centreLine: { label: tr('對向車流分隔線', 'Line between opposing traffic'), values: { yellow: tr('黃色', 'Yellow'), white: tr('白色', 'White') } },
  signalOrder: { label: tr('紅燈變綠燈前', 'Before red turns green'), values: { direct: tr('直接變綠燈', 'Straight to green'), 'red-amber': tr('紅燈加黃燈', 'Red and amber together') } },
  turnOnRed: { label: tr('圓形紅燈時轉彎', 'Turning on a circular red'), values: { allowed: tr('可以（須先讓行），除非標誌禁止', 'Allowed after giving way, unless signed'), 'sign-only': tr('有標誌或箭頭才可以', 'Only with a sign or arrow'), no: tr('不可以', 'Not allowed'), varies: tr('各州或省不同', 'Differs by state or province') } },
} as const
export type Trait = keyof typeof TRAITS

export const SIGNAL_KINDS = ['vehicle', 'arrow', 'flashing', 'pedestrian', 'bicycle', 'bus', 'lane', 'railway'] as const
export type SignalKind = (typeof SIGNAL_KINDS)[number]
export const SIGNAL_KIND_LABELS: Record<SignalKind, string> = {
  vehicle: tr('車輛號誌', 'Vehicle signal'), arrow: tr('箭頭號誌', 'Arrow signal'), flashing: tr('閃光號誌', 'Flashing signal'), pedestrian: tr('行人號誌', 'Pedestrian signal'), bicycle: tr('自行車號誌', 'Bicycle signal'), bus: tr('公車與電車號誌', 'Bus and tram signal'),
  lane: tr('車道管制號誌', 'Lane-control signal'), railway: tr('鐵路平交道號誌', 'Railway crossing signal'),
}
export const LAMP_COLORS = ['red', 'yellow', 'green', 'white'] as const
export const LAMP_SHAPES = ['circle', 'left', 'right', 'straight', 'down', 'cross', 'diagonal', 'stand', 'walk', 'bicycle', 'bus', 'bar'] as const

export const MARKING_GROUPS = ['centre', 'lane', 'edge', 'stop', 'crossing', 'junction', 'parking', 'reserved', 'arrow', 'channel'] as const
export type MarkingGroup = (typeof MARKING_GROUPS)[number]
export const MARKING_GROUP_LABELS: Record<MarkingGroup, string> = {
  centre: tr('分向線', 'Centre lines'), lane: tr('車道線', 'Lane lines'), edge: tr('路面邊線', 'Edge lines'), stop: tr('停止與讓路', 'Stop and give way'), crossing: tr('行人穿越道', 'Crossings'), junction: tr('路口淨空區', 'Box junctions'),
  parking: tr('路緣與停車管制', 'Kerbs and parking'), reserved: tr('專用車道', 'Reserved lanes'), arrow: tr('指向線', 'Lane arrows'), channel: tr('槽化線', 'Channelizing lines'),
}
export const PERMISSIONS = ['yes', 'no', 'conditional', 'n/a'] as const
export type Permission = (typeof PERMISSIONS)[number]
export const PERMISSION_LABELS: Record<Permission, string> = { yes: tr('可以', 'Yes'), no: tr('不可以', 'No'), conditional: tr('有條件', 'With conditions'), 'n/a': tr('不適用', 'Not applicable') }
export const PAINTS = ['white', 'yellow', 'red', 'blue', 'green', 'orange', 'pink'] as const
export const MARKING_PATTERNS = ['longitudinal', 'edge', 'stop', 'give-way', 'crosswalk', 'box', 'hatch', 'arrow', 'reserved', 'kerb', 'zigzag', 'symbol', 'triangles', 'waiting-box'] as const

export const QUIZ_MODES = ['sign-meaning', 'sign-country', 'country-sign', 'signal-meaning', 'marking-meaning', 'similar-signs', 'scenario'] as const
export type QuizMode = (typeof QUIZ_MODES)[number]
export const QUIZ_MODE_LABELS: Record<QuizMode, string> = {
  'sign-meaning': tr('看標誌猜意思', 'What does this sign mean?'), 'sign-country': tr('看標誌猜國家', 'Which country uses this sign?'), 'country-sign': tr('看國家選標誌', 'Pick the right sign for the country'), 'signal-meaning': tr('判斷號誌意義', 'Read the signal'),
  'marking-meaning': tr('判斷道路標線', 'Read the road marking'), 'similar-signs': tr('比較相似標誌', 'Tell similar signs apart'), scenario: tr('交通情境', 'Traffic scenarios'),
}
export const QUIZ_LEVELS = ['beginner', 'intermediate', 'advanced'] as const

export const VERIFICATION = ['verified', 'pending'] as const
export const VERIFICATION_LABELS: Record<(typeof VERIFICATION)[number], string> = { verified: tr('已對照官方資料', 'Checked against the official text'), pending: tr('待查證', 'Not yet verified') }
export const COMPLETENESS = ['core', 'partial', 'full'] as const
export const COMPLETENESS_LABELS: Record<(typeof COMPLETENESS)[number], string> = { core: tr('只有核心資料', 'Core data only'), partial: tr('主要資料，仍有缺漏', 'Main data, with gaps'), full: tr('常用資料齊全', 'Common data complete') }

/* ---------- metadata 格式 ---------- */
const refId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/)
const short = z.string().max(200).optional()
const text = z.string().max(2000).optional()
const lines = z.array(z.string().max(600)).max(50).optional()
const refs = z.array(refId).max(200).optional()
const httpUrl = z.string().max(2048).regex(/^https?:\/\//i, tr('網址必須以 http(s):// 開頭', 'URLs must start with http(s)://'))
const isoDate = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, tr('日期格式為 2026、2026-04 或 2026-04-01', 'Use 2026, 2026-04 or 2026-04-01')).refine((v) => !Number.isNaN(Date.parse(v)), tr('日期不存在', 'No such date'))
export const countryCodeSchema = z.string().regex(/^[A-Z]{3}$/, tr('國家代碼為 ISO 3166-1 三碼大寫，例如 TWN', 'Use the three-letter ISO 3166-1 code, such as TWN'))
/** 內建圖片為 public/traffic/signs/ 內的檔名；使用者可用 https 圖片或 data URL */
export const trafficImageSchema = z.string().max(3_000_000).regex(/^([a-z0-9-]+\.svg|https:\/\/\S+|data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+)$/, tr('圖片需為 https 網址或 PNG、JPEG、WebP、SVG 的 data URL', 'Images must be an https URL or a PNG, JPEG, WebP or SVG data URL'))
export const officialSourceSchema = z.object({ title: z.string().min(1).max(300), url: httpUrl.optional(), locator: short })
export type OfficialSource = z.infer<typeof officialSourceSchema>

/** 單一項目的來源與查證狀態。國家檔案標為已查證，不代表其中的鐵道與海運資料也查證過 */
const itemSourceSchema = z.object({ officialSource: officialSourceSchema.optional(), verification: z.enum(VERIFICATION).optional(), lastVerified: isoDate.optional() })
export type ItemSource = z.infer<typeof itemSourceSchema>
/** 標為已查證，而且附有官方來源 */
export const isVerified = (s?: ItemSource): boolean => s?.verification === 'verified' && !!s.officialSource

const railSchema = z.object({
  /** 軌距（mm），第一個是主要軌距 */
  gauges: z.array(z.number().int().min(300).max(3000)).min(1).max(8).optional(),
  gaugeSource: itemSourceSchema.optional(),
  side: z.enum(RAIL_SIDES).optional(),
  sideSource: itemSourceSchema.optional(),
  note: text,
})
export type RailInfo = z.infer<typeof railSchema>
const maritimeSchema = z.object({ buoyage: z.enum(BUOYAGE_REGIONS).optional(), source: itemSourceSchema.optional(), note: text })
export type MaritimeInfo = z.infer<typeof maritimeSchema>

/** 每一種交通資料都有的欄位 */
const common = {
  countryCode: countryCodeSchema.optional(),
  /** 州、省或其他適用區域；省略代表全國 */
  jurisdiction: short,
  officialSource: officialSourceSchema.optional(),
  validFrom: isoDate.optional(),
  validTo: isoDate.optional(),
  lastVerified: isoDate.optional(),
  verification: z.enum(VERIFICATION).optional(),
  exceptions: lines,
}

export const profileMetadata = z.looseObject({
  ...common,
  nativeName: short,
  languages: lines,
  drivingSide: z.enum(SIDES).optional(),
  speedUnit: z.enum(SPEED_UNITS).optional(),
  signStandard: z.enum(SIGN_STANDARDS).optional(),
  signStandardNote: text,
  speedLimits: z.array(z.object({
    road: z.enum(ROAD_CLASSES), value: z.number().int().min(1).max(200).optional(), unit: z.enum(SPEED_UNITS), note: z.string().max(400).optional(),
    jurisdiction: short, verification: z.enum(VERIFICATION).optional(),
  })).max(60).optional(),
  traits: z.partialRecord(z.enum(Object.keys(TRAITS) as [Trait, ...Trait[]]), z.string().max(40)).optional(),
  completeness: z.enum(COMPLETENESS).optional(),
  notes: text,
  rail: railSchema.optional(),
  maritime: maritimeSchema.optional(),
})
export type ProfileMetadata = z.infer<typeof profileMetadata>

export const signMetadata = z.looseObject({
  ...common,
  /** 同一種意義在各國共用；見 content/traffic/semantics.yaml */
  semanticId: refId.optional(),
  officialCode: short,
  /** 官方原文名稱或牌面文字 */
  localName: short,
  category: z.enum(SIGN_CATEGORIES).optional(),
  shape: z.enum(SIGN_SHAPES).optional(),
  colors: z.array(z.enum(SIGN_COLORS)).max(6).optional(),
  symbol: short,
  image: trafficImageSchema.optional(),
  /** 自行繪製、不是官方圖樣 */
  illustration: z.boolean().optional(),
  /** 省略時使用書籍的摘要與核心理念 */
  meaning: text,
  requiredAction: text,
  applicableVehicles: lines,
  usageContext: text,
  similarSigns: refs,
  relatedSigns: refs,
  imageSource: officialSourceSchema.optional(),
  license: short,
})
export type SignMetadata = z.infer<typeof signMetadata>

const lampSchema = z.object({ id: z.string().min(1).max(20), color: z.enum(LAMP_COLORS), shape: z.enum(LAMP_SHAPES).default('circle') })
export type Lamp = z.infer<typeof lampSchema>
const phaseSchema = z.object({
  lit: z.array(z.string().max(20)).max(12), flash: z.array(z.string().max(20)).max(12).optional(),
  /** 交替閃爍（例如平交道的兩個紅燈） */
  alternate: z.boolean().optional(),
  /** 示範用的秒數，不是真實秒數 */
  seconds: z.number().min(0.5).max(60),
  label: z.string().min(1).max(120), meaning: z.string().min(1).max(1000), action: z.string().max(1000).optional(),
})
export type Phase = z.infer<typeof phaseSchema>
export const signalMetadata = z.looseObject({
  ...common,
  kind: z.enum(SIGNAL_KINDS).optional(),
  layout: z.enum(['vertical', 'horizontal']).optional(),
  lamps: z.array(lampSchema).min(1).max(12).optional(),
  phases: z.array(phaseSchema).min(1).max(20).optional(),
  /** 真實秒數或時制的說明 */
  timingNote: text,
}).superRefine((m, ctx) => {
  const ids = new Set(m.lamps?.map((l) => l.id))
  m.phases?.forEach((p, i) => [...p.lit, ...(p.flash ?? [])].forEach((x) => ids.has(x) || ctx.addIssue({ code: 'custom', path: ['phases', i], message: tr(`沒有這個燈：${x}`, `No such lamp: ${x}`) })))
})
export type SignalMetadata = z.infer<typeof signalMetadata>

const paintSchema = z.object({ color: z.enum(PAINTS), style: z.enum(['solid', 'dashed']) })
export const markingMetadata = z.looseObject({
  ...common,
  semanticId: refId.optional(),
  officialCode: short,
  localName: short,
  group: z.enum(MARKING_GROUPS).optional(),
  pattern: z.enum(MARKING_PATTERNS).optional(),
  /** 由左至右（橫向標線為由近至遠） */
  lines: z.array(paintSchema).min(1).max(4).optional(),
  meaning: text,
  usageContext: text,
  crossing: z.enum(PERMISSIONS).optional(),
  crossingNote: text,
  parking: z.enum(PERMISSIONS).optional(),
  parkingNote: text,
})
export type MarkingMetadata = z.infer<typeof markingMetadata>

export const ruleMetadata = z.looseObject({ ...common, topic: z.enum(RULE_TOPICS).optional(), rule: text, driverAction: text, applicableVehicles: lines })
export type RuleMetadata = z.infer<typeof ruleMetadata>

export const regulationMetadata = z.looseObject({ ...common, version: short, supersedes: refs, changes: lines, scope: text })
export type RegulationMetadata = z.infer<typeof regulationMetadata>

export const quizMetadata = z.looseObject({
  ...common,
  mode: z.enum(QUIZ_MODES).optional(),
  level: z.enum(QUIZ_LEVELS).optional(),
  category: z.string().max(40).optional(),
  prompt: text,
  image: trafficImageSchema.optional(),
  options: z.array(z.string().min(1).max(400)).min(2).max(6).optional(),
  /** 正確選項的位置，由 0 起算 */
  answer: z.number().int().min(0).max(5).optional(),
  explanation: text,
  relatedIds: refs,
}).superRefine((m, ctx) => {
  if (m.options && m.answer !== undefined && m.answer >= m.options.length) ctx.addIssue({ code: 'custom', path: ['answer'], message: tr('答案不在選項內', 'The answer is not one of the options') })
})
export type QuizMetadata = z.infer<typeof quizMetadata>

/* ---------- 館藏位置 ---------- */
export const TRAFFIC_COLLECTION = 'world-traffic'
const SHELF: Record<TrafficType, string> = {
  'traffic-profile': 'countries', 'traffic-sign': 'signs', 'traffic-signal': 'signals', 'road-marking': 'markings', 'traffic-rule': 'rules', 'traffic-regulation': 'regulations', 'quiz-question': 'quiz',
}
export const trafficShelf = (type: KnowledgeType): string | undefined => (type in SHELF ? `${TRAFFIC_COLLECTION}/${SHELF[type as TrafficType]}` : undefined)

/** 保留原文、不需翻譯的欄位 */
export const TRAFFIC_VERBATIM: readonly string[] = ['nativeName', 'officialCode', 'localName', 'officialSource']

/* ---------- 建置時產生的共用資料（virtual:kc/traffic） ---------- */
export interface Semantic { name: string; category: SignCategory; meaning: string; similar: string[] }
export interface CountryInfo { code: string; iso2: string; name: string; continent: string; flag?: string; profile: string }
/** world.json：行駛方向與公約狀態 */
export interface WorldEntry { side?: 'left' | 'right'; changed?: string; vienna?: string; signed?: boolean }

export const DISCLAIMER = tr('這裡的內容只供學習。實際駕駛時，請遵守當地最新法規、警察指揮與現場標誌。', 'This is for learning only. When you drive, follow current local law, police directions and the signs on the road.')
