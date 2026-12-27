/**
 * Building Registry：校園建築的唯一登記處。
 * 新增建築＝在 models.tsx 寫一個模型，並在這裡加一筆；場景、標籤、預覽與快速導覽都會自動更新。
 */
import { tr } from '@/core/i18n'
import type { ComponentType } from 'react'
import type { Footprint } from './iso'
import { AcademyModel, ArenaModel, AtlasModel, GardenModel, LabModel, LectureModel, LibraryModel, MuseumModel, ResearchModel, StudioModel, StudyModel, type Growth } from './models'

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
  /** 標籤水平位移（世界座標），避免與鄰近建築的標籤重疊 */
  labelShift?: number
  model: ComponentType<{ growth: Growth }>
}

export const BUILDINGS: Building[] = [
  {
    id: 'library', name: tr('中央圖書館', 'Central Library'), englishName: 'Central Library', tagline: tr('所有知識之書的家', 'Home of every book of knowledge'), status: 'open', route: '/library', color: '#3f7a6a',
    description: tr('依館藏與書架瀏覽、比較，打開一本書，從一分鐘的核心直覺一路讀到證明與實作。', 'Browse and compare by collection and shelf, then open a book and read from a one-minute core idea all the way to proofs and code.'),
    footprint: { x0: 6, y0: 6, x1: 14, y1: 14.2 }, height: 9.4, model: LibraryModel,
  },
  {
    id: 'studio', name: tr('內容工作室', 'Content Studio'), englishName: 'Content Studio', tagline: tr('寫書、編輯與匯入', 'Write, edit and import books'), status: 'open', route: '/studio', color: '#b5634a',
    description: tr('不必修改程式碼就能建立館藏、書架與書籍，用 Markdown 撰寫並即時預覽，也能匯入匯出與備份。', 'Create collections, shelves and books without touching code. Write in Markdown with a live preview, and import, export or back up your work.'),
    footprint: { x0: 22, y0: 30, x1: 27, y1: 34.2 }, height: 3.8, model: StudioModel,
  },
  {
    id: 'study', name: tr('個人書房', 'Personal Study'), englishName: 'Personal Study', tagline: tr('你的閱讀、收藏與筆記', 'Your reading, favorites and notes'), status: 'open', route: '/study', color: '#8a5d37',
    description: tr('接續上次讀到的地方，整理收藏、已讀完的書、書籤與自己寫下的筆記。', 'Pick up where you left off, and look after your favorites, finished books, bookmarks and notes.'),
    footprint: { x0: 31, y0: 30, x1: 35, y1: 34 }, height: 4.6, labelBelow: true, model: StudyModel,
  },
  {
    id: 'lecture', name: tr('演講廳', 'Lecture Hall'), englishName: 'Lecture Hall', tagline: tr('循序漸進的導讀課程', 'Guided courses, one step at a time'), status: 'coming-soon', color: '#5b6f86',
    description: tr('把書串成有順序的導讀，適合第一次接觸某個主題的人。', 'Strings books into an ordered guide, for anyone meeting a topic for the first time.'),
    planned: [tr('依先備知識排出學習路徑', 'Learning paths ordered by prerequisites'), tr('逐步講解模式', 'A step-by-step lecture mode'), tr('把館藏的章節組成一堂課', 'Lessons assembled from chapters in the library')],
    footprint: { x0: 22, y0: 3, x1: 30, y1: 9 }, height: 5.6, model: LectureModel,
  },
  {
    id: 'museum', name: tr('世界歷史博物館', 'World History Museum'), englishName: 'World History Museum', tagline: tr('把歷史放回地圖與時間上', 'History, back in its place and time'), status: 'open', route: '/museum', color: '#8a5a2b',
    description: tr('一張可以移動年份的歷史地圖：看疆界變化、事件與路線，並排比較不同地區同時發生的事，再打開書細讀。', 'A historical map you can move through time: watch borders change, follow events and routes, compare regions side by side, then open a book to read more.'),
    footprint: { x0: 19.8, y0: 10.2, x1: 24.6, y1: 15.8 }, height: 6.4, model: MuseumModel,
  },
  {
    id: 'laboratory', name: tr('互動實驗室', 'Laboratory'), englishName: 'Laboratory', tagline: tr('動手操作與觀察', 'Hands-on experiments'), status: 'open', route: '/laboratory', color: '#4d8a88',
    description: tr('把書中的互動示範集中起來：改變輸入、一步一步觀察，從演算法到貓咪毛色遺傳。', 'All the interactive demos from the books in one place: change the input and watch each step, from algorithms to cat coat genetics.'),
    footprint: { x0: 28, y0: 10, x1: 33, y1: 15 }, height: 4.8, labelBelow: true, model: LabModel,
  },
  {
    id: 'cat-academy', name: tr('貓咪學院', 'Cat Academy'), englishName: 'Cat Academy', tagline: tr('用科學認識貓咪', 'Cats, explained by science'), status: 'open', route: '/cat-academy', color: '#b5683f',
    description: tr('從毛色遺傳、行為、感官到演化。兩隻貓咪館員在裡面值班，還有一座可以配對父母貓的遺傳模擬器。', 'Coat genetics, behaviour, senses and evolution. Two resident cats are on duty, and a genetics simulator lets you pair up parents.'),
    footprint: { x0: 31.2, y0: 21, x1: 36.6, y1: 27.2 }, height: 4.9, model: AcademyModel,
  },
  {
    id: 'research', name: tr('研究中心', 'Research Center'), englishName: 'Research Center', tagline: tr('論文與進階主題', 'Papers and advanced topics'), status: 'coming-soon', color: '#54648a',
    description: tr('閱讀論文、整理引用，追蹤一個想法如何從原始文獻走到今日的實作。', 'Read papers, organize citations, and trace how an idea travelled from its original source to today’s implementations.'),
    planned: [tr('論文閱讀筆記範本', 'Templates for paper reading notes'), tr('引用脈絡整理', 'Citation context'), tr('研究問題與待確認清單', 'Lists of research questions and claims to verify')],
    footprint: { x0: 4, y0: 29, x1: 9, y1: 34 }, height: 6.8, model: ResearchModel,
  },
  {
    id: 'garden', name: tr('知識花園', 'Knowledge Garden'), englishName: 'Knowledge Garden', tagline: tr('知識之間的關聯圖', 'A map of how ideas connect'), status: 'coming-soon', color: '#4f8a63',
    description: tr('把所有書之間的先備、延伸與比較關係，種成一座可以漫步的知識圖譜。', 'Grows the prerequisites, extensions and comparisons between all books into a knowledge graph you can stroll through.'),
    planned: [tr('跨館藏的互動知識圖譜', 'An interactive knowledge graph across collections'), tr('找出先備知識的缺口', 'Finding gaps in prerequisites'), tr('探索相鄰主題', 'Exploring neighboring topics')],
    footprint: { x0: 4, y0: 21, x1: 10, y1: 26 }, height: 4, labelShift: 45, model: GardenModel,
  },
  {
    id: 'arena', name: tr('挑戰競技場', 'Challenge Arena'), englishName: 'Challenge Arena', tagline: tr('用標誌、疆界與世界遺產考考自己', 'Test yourself on signs, borders and heritage'), status: 'open', route: '/arena', color: '#a8452c',
    description: tr('從標誌、號誌、標線與交通情境出題，另有世界遺產、歷史疆界與行車方向的知識小測驗，只用查證過的資料。沒有體力限制，也不會強迫每天報到；答錯的題目隨時可以重做。', 'Questions on signs, signals, markings and road scenarios, plus a Quick Quiz on World Heritage, historical borders and driving sides, using checked data only. No energy limits and no forced daily check-ins, and you can retry anything you got wrong.'),
    footprint: { x0: 22.3, y0: 20.3, x1: 29.7, y1: 27.7 }, height: 2.9, model: ArenaModel,
  },
  {
    id: 'atlas', name: tr('世界知識地圖', 'World Atlas'), englishName: 'World Knowledge Atlas', tagline: tr('各國怎麼開車、怎麼過馬路', 'How each country drives and crosses the road'), status: 'open', route: '/atlas', color: '#2f7f8f',
    description: tr('在同一張世界地圖上切換知識圖層。交通圖層收錄各國標誌、號誌、標線與規則，可以並排比較，也能看同一個意思在別的國家怎麼表示。', 'One world map with switchable layers of knowledge. The traffic layer covers signs, signals, markings and rules by country. Compare them side by side and see how others show the same meaning.'),
    footprint: { x0: 11.2, y0: 32.8, x1: 15.4, y1: 36.4 }, height: 5.6, labelBelow: true, model: AtlasModel,
  },
]
