/**
 * Building Registry：校園建築的唯一登記處。
 * 新增建築＝在 models.tsx 寫一個模型，並在這裡加一筆；場景、標籤、預覽與快速導覽都會自動更新。
 */
import type { ComponentType } from 'react'
import type { Footprint } from './iso'
import { ArenaModel, GardenModel, LabModel, LectureModel, LibraryModel, ResearchModel, StudioModel, StudyModel, type Growth } from './models'

export interface Building {
  id: string
  name: string
  englishName: string
  tagline: string
  description: string
  status: 'open' | 'coming-soon'
  /** 開放中的建築必須有路由 */
  route?: string
  /** 尚未開放的建築列出規劃內容 */
  planned?: string[]
  color: string
  footprint: Footprint
  height: number
  /** 標籤放在建築下方，避免遮住後面的建築 */
  labelBelow?: boolean
  model: ComponentType<{ growth: Growth }>
}

export const BUILDINGS: Building[] = [
  {
    id: 'library', name: '中央圖書館', englishName: 'Central Library', tagline: '所有知識之書的家', status: 'open', route: '/library', color: '#3f7a6a',
    description: '依館藏與書架瀏覽、比較，打開一本書，從一分鐘的核心直覺一路讀到證明與實作。',
    footprint: { x0: 6, y0: 6, x1: 14, y1: 14.2 }, height: 9.4, model: LibraryModel,
  },
  {
    id: 'studio', name: '內容工作室', englishName: 'Content Studio', tagline: '寫書、編輯與匯入', status: 'open', route: '/studio', color: '#b5634a',
    description: '不必修改程式碼就能建立館藏、書架與書籍，用 Markdown 撰寫並即時預覽，也能匯入匯出與備份。',
    footprint: { x0: 22, y0: 30, x1: 27, y1: 34.2 }, height: 3.8, model: StudioModel,
  },
  {
    id: 'study', name: '個人書房', englishName: 'Personal Study', tagline: '你的閱讀、收藏與筆記', status: 'open', route: '/study', color: '#8a5d37',
    description: '接續上次讀到的地方，整理收藏、已讀完的書、書籤與自己寫下的筆記。',
    footprint: { x0: 31, y0: 30, x1: 35, y1: 34 }, height: 4.6, labelBelow: true, model: StudyModel,
  },
  {
    id: 'lecture', name: '演講廳', englishName: 'Lecture Hall', tagline: '循序漸進的導讀課程', status: 'coming-soon', color: '#5b6f86',
    description: '把書串成有順序的導讀，適合第一次接觸某個主題的人。',
    planned: ['依先備知識排出學習路徑', '逐步講解模式', '把館藏的章節組成一堂課'],
    footprint: { x0: 22, y0: 3, x1: 30, y1: 9 }, height: 5.6, model: LectureModel,
  },
  {
    id: 'laboratory', name: '演算法實驗室', englishName: 'Laboratory', tagline: '動手操作與觀察', status: 'coming-soon', color: '#4d8a88',
    description: '把書中的互動視覺化集中起來，用自己的資料做實驗、並排比較。',
    planned: ['多個演算法並排執行同一份輸入', '操作次數與成長曲線比較', '沿用書中的視覺化外掛'],
    footprint: { x0: 28, y0: 10, x1: 33, y1: 15 }, height: 4.8, labelBelow: true, model: LabModel,
  },
  {
    id: 'research', name: '研究中心', englishName: 'Research Center', tagline: '論文與進階主題', status: 'coming-soon', color: '#54648a',
    description: '閱讀論文、整理引用，追蹤一個想法如何從原始文獻走到今日的實作。',
    planned: ['論文閱讀筆記範本', '引用脈絡整理', '研究問題與待確認清單'],
    footprint: { x0: 4, y0: 29, x1: 9, y1: 34 }, height: 6.8, model: ResearchModel,
  },
  {
    id: 'garden', name: '知識花園', englishName: 'Knowledge Garden', tagline: '知識之間的關聯圖', status: 'coming-soon', color: '#4f8a63',
    description: '把所有書之間的先備、延伸與比較關係，種成一座可以漫步的知識圖譜。',
    planned: ['跨館藏的互動知識圖譜', '找出先備知識的缺口', '探索相鄰主題'],
    footprint: { x0: 4, y0: 21, x1: 10, y1: 26 }, height: 4, model: GardenModel,
  },
  {
    id: 'arena', name: '挑戰競技場', englishName: 'Challenge Arena', tagline: '練習與自我測驗', status: 'coming-soon', color: '#a8452c',
    description: '用題目檢查自己是否真的理解，沒有體力限制，也不會強迫每天報到。',
    planned: ['依書籍產生的觀念題', '追蹤步驟與預測結果', '整理需要重讀的章節'],
    footprint: { x0: 22.3, y0: 20.3, x1: 29.7, y1: 27.7 }, height: 2.9, model: ArenaModel,
  },
]
