---
id: felidae-evolution
slug: felidae-evolution
title: 貓科動物的演化
englishTitle: The Evolution of the Cat Family
type: species
collectionIds:
  - cat
categoryIds:
  - cat/evolution
  - cat/anatomy
tags:
  - 貓科
  - 演化樹
  - 支系
  - 雜交
difficulty: advanced
summary: 現代貓科動物在約一千一百萬年內分成八個支系，從獅子到家貓都來自同一棵樹。
coreIdea: 家貓與獅子是遠親，不是祖孫。
cover:
  motif: cat/family-tree
  palette: moss
metadata:
  scientificName: Felidae
  classification: 動物界、脊索動物門、哺乳綱、食肉目、貓科
  distribution: 除澳洲與南極洲外，各大洲都有原生的野生貓科
  timeline:
    - 不到 1,100 萬年前：現代貓科開始分化
    - 之後：至少十次跨洲遷徙
    - 約 590 萬年前：美洲獅與猞猁支系的祖先可能經白令陸橋進入美洲（2016 年研究的估計）
  characteristics:
    - 高度特化的肉食牙齒
    - 多數具有可伸縮的爪
    - 以伏擊與短距離追捕為主
  conservationStatus: 依物種而異，許多野生貓科受到棲地喪失與盜獵威脅；現況請查 IUCN 紅色名錄
relationships:
  - type: related
    targetId: cat-ancestors
    note: 家貓支系中的野貓
  - type: related
    targetId: cat-tongue
    note: 甜味基因的失去也見於其他貓科
  - type: related
    targetId: cat-domestication
    note: 最近一萬年的故事
  - type: related
    targetId: recursion
    note: 樹的每個分支本身也是一棵樹
  - type: related
    label: 樹狀結構 Tree Structure
    note: 演化樹是有根的樹，節點代表共同祖先
references:
  - title: "The late Miocene radiation of modern Felidae: a genetic assessment"
    authors: Johnson, Eizirik, Pecon-Slattery, Murphy et al.
    year: 2006
    source: Science
    url: https://doi.org/10.1126/science.1122277
    verified: true
  - title: Phylogenomic evidence for ancient hybridization in the genomes of living cats (Felidae)
    authors: Li, Davis, Eizirik, Murphy
    year: 2016
    source: Genome Research
    url: https://doi.org/10.1101/gr.186668.114
    verified: true
  - title: Pseudogenization of a sweet-receptor gene accounts for cats' indifference toward sugar
    authors: Li, Li, Wang, Cao et al.
    year: 2005
    source: PLOS Genetics
    url: https://doi.org/10.1371/journal.pgen.0010003
    verified: true
  - title: The Near Eastern origin of cat domestication
    authors: Driscoll, Menotti-Raymond, Roca, Hupe et al.
    year: 2007
    source: Science
    url: https://doi.org/10.1126/science.1139518
    verified: true
evidence:
  - level: supported
    claim: 現代貓科動物可以分成八個支系。
    note: 依 2006 年的遺傳研究；分支年代有誤差範圍。
  - level: supported
    claim: 貓科動物的祖先曾多次跨越大陸遷徙。
    note: 研究推估至少十次，依賴化石校正與模型。
  - level: myth
    claim: 劍齒虎是現代老虎的祖先。
    note: 劍齒虎屬於已經滅絕的另一個分支，現代老虎屬於豹屬。
lastReviewed: 2026-12-20
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

現代貓科動物有共同祖先，在約一千一百萬年內分成八個支系。

## 最值得記住的重點

演化是一棵**分枝的樹**，不是從小貓走向獅子的一條直線。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 家貓與獅子都會伏低、潛行、撲擊。
- 老虎也會用臉頰磨蹭。
- 獵豹跑得很快，卻和其他大型貓科長得不同。

## 為什麼會這樣

這些相似處多半來自共同祖先。差異則是各支系在不同環境中累積的結果。

| 動物 | 所屬支系 |
| --- | --- |
| 獅、虎、豹、雪豹 | 豹屬支系 |
| 獵豹、美洲獅 | 美洲獅支系 |
| 猞猁 | 猞猁支系 |
| 豹貓、漁貓 | 豹貓支系 |
| 家貓、野貓、沙漠貓 | 家貓支系 |

# 科學原理 {#science level=3}

## 讀懂演化樹

```mermaid
flowchart TD
  R[現代貓科的共同祖先] --> P[豹屬支系]
  R --> N1[其他貓科]
  N1 --> C[獰貓支系]
  N1 --> O[虎貓支系]
  N1 --> B[金貓支系]
  N1 --> L[猞猁支系]
  N1 --> U[美洲獅支系]
  N1 --> N2[較近的共同祖先]
  N2 --> A[豹貓支系]
  N2 --> F[家貓支系]
```

這是簡化圖。豹屬支系最早分開，豹貓與家貓支系彼此最接近。中間幾個支系並排，是因為不同研究畫出的順序並不一致，其中金貓支系的位置最有爭議。一個節點直接分出許多分支，常表示「先後順序尚未確定」。

三個閱讀規則：

1. **節點**是共同祖先，不是現存的物種。
2. 兩個物種的親疏，看牠們**最近的共同祖先**有多近。
3. 左右順序沒有意義。任何節點的兩個分支都可以對調。

## 與資料結構的關係

演化樹就是**有根樹**。尋找兩個物種的最近共同祖先，等同於資料結構中的 LCA 問題。每個分支本身也是一棵樹，因此適合用 [[recursion|遞迴]] 處理。

# 深入研究 {#research level=4}

## 研究發現

Johnson 等人（2006）分析貓科動物的 DNA，並用化石校正時間。結果顯示：

- 現代貓科在約一千一百萬年內快速分化為八個支系。
- 期間至少有十次跨洲遷徙，部分可能發生在海平面較低、陸橋露出時。

因為分化快速，各分支之間的 DNA 差異很少，順序不容易確定。

## 當樹變成網

Li 等人（2016）比較更多基因體，發現不同 DNA 區段會畫出不同的樹，原因之一是**古代雜交**。物種分開後仍偶爾交換基因，所以單純的樹有時不足以描述歷史，需要加上橫向連線。

## 例外與未解問題

- 分支年代是估計值，會隨化石與模型改變。
- 貓科的物種數因分類意見而不同，常見說法約四十種。
- 獵豹的爪只有部分能收起，提醒我們「典型特徵」也有例外。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「家貓是最原始的貓科。」** 家貓支系其實是較晚分出的支系。而且每個現存物種都演化了同樣長的時間，沒有誰「比較原始」。

**「黑豹是一個物種。」** 黑豹是黑色型態的豹或美洲豹。

## 延伸問題

- 家貓支系中，誰是你家貓的祖先？請看 [[cat-ancestors|家貓的祖先]]。
- 如果刪掉「化石校正」，我們還能知道先後順序嗎？能知道多少時間？
