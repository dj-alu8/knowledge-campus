/** 世界景觀：類型、metadata 格式與預設書架。位置與世界遺產編號來自 Wikidata，由 scripts/landmarks/verify.mjs 核對。 */
import { z } from 'zod'
import { tr } from './i18n.ts'

export const LANDMARK_COLLECTION = 'world-landmarks'
export const NATURAL_KINDS = ['landform', 'volcano', 'water', 'coast', 'karst', 'ecosystem'] as const
export const CULTURAL_KINDS = ['ancient', 'palace', 'sacred', 'modern', 'engineering', 'mega-engineering', 'science-facility'] as const
export const LANDMARK_KINDS = [...NATURAL_KINDS, ...CULTURAL_KINDS] as const
export type LandmarkKind = (typeof LANDMARK_KINDS)[number]
export const isNatural = (k: LandmarkKind | undefined): boolean => (NATURAL_KINDS as readonly unknown[]).includes(k)
export const LANDMARK_CONTINENTS = ['asia', 'europe', 'africa', 'americas', 'oceania'] as const
export type LandmarkContinent = (typeof LANDMARK_CONTINENTS)[number]

/** 類型的名稱、標記顏色與圖示（24×24 的線條路徑，沒有時畫成圓點）；名稱與同名書架一致。地圖標記、圖例與清單共用 */
export interface KindInfo { name: string; color: string; glyph?: string }
export const KIND_INFO: Record<LandmarkKind, KindInfo> = {
  landform: { name: tr('山岳與地形', 'Mountains and landforms'), color: '#8a5a2b' },
  volcano: { name: tr('火山與地熱', 'Volcanoes and hot springs'), color: '#b3371f' },
  water: { name: tr('瀑布、湖泊與冰川', 'Waterfalls, lakes and glaciers'), color: '#1f6f9c' },
  coast: { name: tr('海岸與珊瑚礁', 'Coasts and reefs'), color: '#0f766e' },
  karst: { name: tr('洞穴與喀斯特', 'Caves and karst'), color: '#5b5f73' },
  ecosystem: { name: tr('沙漠、雨林與草原', 'Deserts, forests and grasslands'), color: '#4c7a2a' },
  ancient: { name: tr('古代遺址', 'Ancient sites'), color: '#93600f' },
  palace: { name: tr('宮殿與城堡', 'Palaces and castles'), color: '#7a3e86' },
  sacred: { name: tr('宗教建築', 'Religious buildings'), color: '#a83a68' },
  modern: { name: tr('近現代地標', 'Modern landmarks'), color: '#3b4fa0' },
  engineering: { name: tr('水利與文化地景', 'Waterworks and cultural landscapes'), color: '#356b52' },
  // 拱橋
  'mega-engineering': { name: tr('超級工程', 'Mega-engineering'), color: '#b04a00', glyph: 'M2 18h20M4 18a8 11 0 0 1 16 0M9.5 18V9M14.5 18V9' },
  // 碟形天線
  'science-facility': { name: tr('科學設施', 'Science facilities'), color: '#5a35b0', glyph: 'M4 10a7.3 7.3 0 0 0 10 10ZM9 15l3-3M17 13a6 6 0 0 0-6-6M21 13A10 10 0 0 0 11 3' },
}

/** 語言無關的欄位：作者與授權名稱在兩種語言下都保留原文 */
export const LANDMARK_VERBATIM: readonly string[] = ['photo']
/** 照片檔只能是專案內的檔案，不接受外部網址 */
export const landmarkPhoto = z.strictObject({
  src: z.string().regex(/^landmarks\/photos\/[a-z0-9-]+\.webp$/, tr('照片必須是專案內的檔案', 'The photo must be a file in this project')),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  author: z.string().min(1).max(300),
  licence: z.string().min(1).max(60),
  licenceUrl: z.url({ protocol: /^https?$/ }).optional(),
  /** 原始檔案頁 */
  source: z.url({ protocol: /^https?$/ }),
})
export type LandmarkPhotoData = z.infer<typeof landmarkPhoto>

const short = z.string().max(400).optional()
/** 編輯到一半時可以留白；沒有數值的規格不顯示 */
export const landmarkSpec = z.strictObject({ label: z.string().max(60), value: z.string().max(120) })
export type LandmarkSpec = z.infer<typeof landmarkSpec>
export const landmarkMetadata = z.looseObject({
  kind: z.enum(LANDMARK_KINDS).optional(),
  continent: z.enum(LANDMARK_CONTINENTS).optional(),
  /** [經度, 緯度]；有座標才會出現在地圖上 */
  coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).optional(),
  /** 底圖（public/history/base.json）的國家代碼；多數等同 ISO 3166-1 alpha-3，例外如 PSX（巴勒斯坦） */
  countryCodes: z.array(z.string().regex(/^[A-Z]{3}$/, tr('國家代碼為三個大寫字母', 'Country codes are three capital letters'))).max(20).optional(),
  country: short,
  /** 形成或建造的時間，一句話 */
  formed: short,
  /** 核心規格，例如長度、高度、口徑；依重要程度排列 */
  specs: z.array(landmarkSpec).max(8).optional(),
  /** 一句話看點 */
  highlight: short,
  /** 聯合國教科文組織世界遺產編號 */
  unescoId: z.number().int().positive().optional(),
  importance: z.number().int().min(1).max(3).optional(),
  photo: landmarkPhoto.optional(),
  /** 照片拍到的是哪一部分；沒有時以景點名稱說明 */
  photoCaption: short,
})
export type LandmarkMetadata = z.infer<typeof landmarkMetadata>
export const landmarkShelf = (type: string): string | undefined => (type === 'landmark' ? `${LANDMARK_COLLECTION}/landform` : undefined)
