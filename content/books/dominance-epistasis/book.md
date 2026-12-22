---
id: dominance-epistasis
slug: dominance-epistasis
title: 顯性、隱性與上位作用
englishTitle: Dominance, Recessiveness and Epistasis
type: scientific-concept
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 顯性
  - 隱性
  - 上位作用
  - 等位基因
difficulty: beginner
summary: 顯性是同一個基因的兩個版本之間的關係；上位作用是一個基因遮住另一個基因。分清楚兩者，就能理解白貓與橘貓的例外。
coreIdea: 顯性發生在同一基因座之內，上位作用發生在不同基因座之間。
cover:
  motif: bio/layers
  palette: plum
metadata:
  definition: 顯性等位基因只要一份就能表現；上位作用指一個基因座的基因型遮蓋另一基因座的效果。
  keyTerms:
    - 完全顯性 Complete dominance
    - 隱性 Recessive
    - 上位作用 Epistasis
    - 外顯率 Penetrance
  examples:
    - D 對 d 為顯性
    - 顯性白遮蓋所有毛色
    - 橘色毛不受 a/a 影響
relationships:
  - type: prerequisite
    targetId: chromosomes-genes-alleles
    note: 需要先分清基因座與等位基因
  - type: application
    targetId: white-and-spotting
    note: 顯性白是上位作用最清楚的例子
  - type: application
    targetId: coat-gene-interactions
    note: 把多個基因座的上位關係排成順序
references:
  - title: Endogenous retrovirus insertion in the KIT oncogene determines white and white spotting in domestic cats
    authors: David, Menotti-Raymond, Wallace, Roelke et al.
    year: 2014
    source: "G3: Genes, Genomes, Genetics"
    url: https://doi.org/10.1534/g3.114.013425
    verified: true
  - title: A homozygous single-base deletion in MLPH causes the dilute coat color phenotype in the domestic cat
    authors: Ishida, David, Eizirik, Schäffer et al.
    year: 2006
    source: Genomics
    url: https://doi.org/10.1016/j.ygeno.2006.06.006
    verified: true
  - title: Molecular genetics and evolution of melanism in the cat family
    authors: Eizirik, Yuhki, Johnson, Menotti-Raymond et al.
    year: 2003
    source: Current Biology
    url: https://doi.org/10.1016/S0960-9822(03)00128-3
    verified: true
  - title: Molecular and genetic characterization of sex-linked orange coat color in the domestic cat
    authors: Kaelin, McGowan, Trotman, Koroma et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.04.055
    verified: true
evidence:
  - level: established
    claim: 顯性白的貓仍然帶有其他毛色基因，而且會照常傳給小貓。
  - level: established
    claim: 隱性特徵要兩份相同類型的等位基因才會出現，所以可以隱藏好幾代。
  - level: myth
    claim: 顯性的特徵比較常見，也比較健康。
    note: 顯性只描述一份等位基因能否表現，與常見程度或健康無關；顯性白就與先天性耳聾有關。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o A/a WD/w
    father: O/Y A/a w/w
    locus: W
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

**顯性**是同一個基因的兩個版本在比較；**上位作用**是一個基因把另一個基因的效果遮住。

## 最值得記住的重點

白貓不一定「沒有顏色基因」。牠可能帶著橘色、虎斑和稀釋基因，只是被顯性白蓋住。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 黑貓與灰貓生下的小貓全是黑色：黑色的 D 對灰色的 d 是顯性。
- 純白的貓媽媽生出橘色、黑色的小貓：白色遮住了顏色，沒有刪除它。
- 橘貓幾乎都看得到斑紋，黑貓卻可以全身素色。

```cat-figure
white | 白色遮住底下的顏色
orange | 小貓可能是橘色
black | 也可能是黑色
```

## 用燈光來想

顯性像同一盞燈的兩個開關，只要一個打開，燈就亮。上位作用像總電源，總電源一關，每盞燈的開關怎麼撥都沒有用。

# 科學原理 {#science level=3}

## 同一基因座：顯性與隱性

| 基因型 | 外觀 |
| --- | --- |
| D/D | 正常濃度 |
| D/d | 正常濃度，但帶有 d |
| d/d | 稀釋 |

D 能做出足夠的功能性蛋白，所以一份就夠。這是隱性最常見的原因：隱性版本失去了功能，而另一份還撐得住。

## 不同基因座：上位作用

```mermaid
flowchart TD
  W{有顯性白 Wᴰ？} -- 有 --> X[全白，其他毛色基因看不見]
  W -- 沒有 --> O{毛囊使用 O？}
  O -- 是 --> R[橘色，斑紋總是可見]
  O -- 否 --> A{有 A？}
  A -- 有 --> T[黑色系虎斑]
  A -- 沒有 --> S[黑色系素色]
```

每往下一層，都是前一層沒有遮住時才看得到。

# 深入研究 {#research level=4}

## 上位作用的分子原因

- **顯性白**：KIT 基因的變異讓色素細胞無法正常分布到皮膚。沒有色素細胞，決定「做哪種色素」的基因便無從表現。
- **橘色對 agouti**：ASIP 透過 Mc1r 受體調節黑色與橘色素的切換。橘色變異作用在 Mc1r 的**下游**，所以不論上游是 A 或 a/a，毛囊都做橘色素。

## 上位會改變後代比例

兩隻 Wᴰ/w 的白貓交配，白色與非白色的比例是 3:1。剩下的 1/4 才會依其他基因座分出顏色，所以小貓可能突然出現父母身上看不到的毛色。

## 例外與未解問題

- **不完全外顯**：顯性白的白毛幾乎一定出現，但耳聾與藍眼不一定。為什麼同一基因型有的聽得見、有的聽不見，目前仍未完全清楚。
- 白斑的範圍連續變化，不是單純的顯性或隱性可以描述。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「顯性就是比較強、比較常見。」** 等位基因的常見程度取決於族群歷史。顯性白是顯性，但大多數的貓不是全白。

## 延伸問題

- 白貓與耳聾的關係是什麼？請看 [[white-and-spotting|顯性白與白斑基因]]。
- 所有毛色基因的完整順序？請看 [[coat-gene-interactions|毛色基因之間的交互作用]]。
