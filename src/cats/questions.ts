import { tr } from '@/core/i18n'
import type { Locus } from './genetics'

/** 引導問題：載入一組父母，再用模型的計算結果回答。單元測試會用引擎核對每個結論 */
export interface Question { id: string; ask: string; mother: string; father: string; locus: Locus; answer: string; book: string }
export const QUESTIONS: Question[] = [
  {
    id: 'orange-mother', ask: tr('母橘貓的爸爸一定是橘色嗎？', 'Must the father of an orange female be orange?'), mother: 'O/o', father: 'O/Y', locus: 'O', book: 'orange-coat-genetics',
    answer: tr('通常是。全橘的母貓需要 O/O，其中一個 O 來自父親，所以父親必定帶有 O/Y。例外是父親同時帶有顯性白：基因是 O/Y，外表卻是白貓。試著把父親改成 o/Y，女兒就不再出現全橘。', 'Usually. A fully orange female is O/O and one O comes from her father, so he must be O/Y. The exception is a father with dominant white: genetically O/Y, yet white to look at. Change the father to o/Y and no fully orange daughters remain.'),
  },
  {
    id: 'orange-son', ask: tr('公橘貓的橘色基因來自哪一方？', 'Where does an orange male get his orange gene?'), mother: 'O/o', father: 'o/Y', locus: 'O', book: 'x-linked-inheritance',
    answer: tr('來自母親。父親給兒子的是 Y 染色體，上面沒有這個基因。這組父母中父親並不是橘貓，兒子仍有一半機率是橘貓。', 'From his mother. A father gives his sons a Y chromosome, which does not carry this gene. The father here is not orange, yet half of the sons are expected to be.'),
  },
  {
    id: 'calico', ask: tr('為什麼三花貓大部分是母貓？', 'Why are most calico cats female?'), mother: 'O/O ws/w', father: 'o/Y w/w', locus: 'O', book: 'calico-tortoiseshell',
    answer: tr('同時有橘色與黑色毛，需要 O 和 o 各一份，也就是兩條 X 染色體。一般公貓只有一條 X，只能有其中一種。這組父母的女兒全部是 O/o，有白斑的就是三花；兒子全部是 O/Y。', 'Having both orange and black fur takes one O and one o, which means two X chromosomes. A typical male has one X and can carry only one of them. All daughters of this pair are O/o, and those with white spotting are calico; all sons are O/Y.'),
  },
  {
    id: 'grey', ask: tr('黑貓有可能生出灰色小貓嗎？', 'Can black cats have grey kittens?'), mother: 'o/o D/d', father: 'o/Y D/d', locus: 'D', book: 'dilution-gene',
    answer: tr('可能，只要雙方都帶有一份隱性的 d。兩隻 D/d 的黑貓，每隻小貓有 1/4 機率是 d/d，也就是灰色（藍色）。只有一方帶 d 時，子代不會是灰色。', 'Yes, if both carry one recessive d. With two black D/d parents, each kitten has a 1/4 chance of being d/d, which is grey (blue). If only one parent carries d, no kittens are grey.'),
  },
  {
    id: 'white', ask: tr('白貓為什麼可能帶有其他毛色基因？', 'Why can a white cat carry genes for other colours?'), mother: 'O/o D/d WD/w', father: 'o/Y D/d w/w', locus: 'W', book: 'white-and-spotting',
    answer: tr('顯性白 Wᴰ 讓毛色基因的效果看不見，但基因還在，也照樣遺傳。這隻白色母貓是 O/o、D/d，沒有拿到 Wᴰ 的小貓就會露出橘、黑或稀釋的顏色。', 'Dominant white Wᴰ hides the effect of the colour genes, but they are still there and still inherited. This white mother is O/o and D/d, so kittens that do not receive Wᴰ show orange, black or diluted colours.'),
  },
]
