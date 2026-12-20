/**
 * 校園貓咪設定檔：學院導覽員與校園裡散步的貓共用這一份。
 * 想換成自己家的貓（例如沐沐與摸摸），只要改這裡的名字、個性、台詞與 look；
 * look 的每一個欄位說明在 look.ts 的 CatLook。
 */
import { tr } from '@/core/i18n'
import { tint } from './illustration'
import { LOOKS, type CatLook } from './look'

export interface Mascot {
  id: string
  name: string
  role: string
  personality: string
  look: CatLook
  /** 校園動畫：身形倍率、走路速度（像素／秒）、休息時睡著的機率 */
  fat: number
  speed: number
  lazy: number
  /** 打招呼時的台詞 */
  lines: string[]
  /** 說出一則知識前的開場白 */
  intro: string
}

export const MASCOTS: Mascot[] = [
  {
    id: 'steady', name: tr('麻糬', 'Mochi'), role: tr('學院館長', 'Head of the academy'), personality: tr('圓潤的灰虎斑，沉穩、不趕時間，喜歡把一件事慢慢講清楚。', 'A round grey tabby. Calm, unhurried, and fond of explaining one thing properly.'),
    look: { ...LOOKS.tabby, base: '#98a0ad', build: 1.4, white: 1, eyes: '#c9a845', seed: 'mochi' }, fat: 1.28, speed: 22, lazy: 0.72, intro: tr('慢慢聽我說……', 'Let me explain, slowly…'),
    lines: [tr('喵……今天也適合慢慢讀一頁。', 'Meow… a fine day to read one slow page.'), tr('（翻身，繼續睡）', '(rolls over, goes back to sleep)'), tr('不急，書又不會跑掉。', 'No rush. The books are not going anywhere.'), tr('呼嚕呼嚕……', 'Purr, purr…')],
  },
  {
    id: 'lively', name: tr('可可', 'Cocoa'), role: tr('田野觀察員', 'Field observer'), personality: tr('沒有虎斑的巧克力色加白貓，好動、愛搗蛋，什麼都想先碰一下。', 'A solid chocolate cat with white. Restless, mischievous, and quick to poke at everything.'),
    look: { ...LOOKS.chocolate, build: 0.9, white: 1, eyes: '#7fae66', nose: '#d98d84', seed: 'cocoa' }, fat: 0.92, speed: 62, lazy: 0.16, intro: tr('欸欸，你知道嗎！', 'Hey hey, did you know!'),
    lines: [tr('喵！我剛剛追到一片葉子！', 'Meow! I just caught a leaf!'), tr('你有看到麻糬嗎？牠又睡著了。', 'Have you seen Mochi? Asleep again.'), tr('噴水池的水……是涼的！', 'The fountain water… is cold!'), tr('喵嗚！要不要去圖書館？', 'Mrrow! Shall we go to the library?')],
  },
]

/** 校園小圖使用的顏色，全部由 look 推得，兩邊的貓不會長得不一樣 */
export function campusFur(m: Mascot) {
  const fur = m.look.base ?? m.look.orange ?? '#8a8580'
  return { fur, dark: tint(fur, -0.28), belly: m.look.white ? '#f6f3ea' : tint(fur, 0.3), tabby: m.look.tabby !== 'none' }
}
