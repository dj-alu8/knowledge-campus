---
id: tabby-patterns
slug: tabby-patterns
title: 虎斑花紋的遺傳機制
englishTitle: The Genetics of Tabby Patterns
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 虎斑
  - Taqpep
  - DKK4
  - Agouti
difficulty: intermediate
summary: 虎斑先在胚胎皮膚上畫好底稿，出生後再由毛囊上色。ASIP 決定看不看得到，Taqpep 與 DKK4 決定畫成什麼樣子。
coreIdea: 先打底稿，後上色；每隻貓都有底稿，只是不一定看得見。
cover:
  motif: cat/tabby
  palette: moss
metadata:
  gene: ASIP、LVRN（Taqpep）、DKK4
  locus: Agouti（A）、Tabby（Ta）、Ticked（Ti）
  chromosome: A3、A1、B1
  alleles:
    - A 與 a
    - Taᴹ（鯖魚紋）與 Taᵇ（古典紋）
    - DKK4 的 Ticked 變異
  inheritancePattern: 體染色體；A 與 Taᴹ 為顯性
  genotype:
    - A/– Taᴹ/–
    - A/– Taᵇ/Taᵇ
    - a/a
  phenotype:
    - 鯖魚虎斑
    - 古典虎斑
    - 素色（橘色毛除外）
  relatedGenes:
    - ARHGAP36
    - EDN3
  exceptions:
    - 橘色毛不受 a/a 影響
    - 斑點紋與修飾基因有關，尚未完全解明
relationships:
  - type: prerequisite
    targetId: dominance-epistasis
    note: a/a 遮住花紋是上位作用
  - type: related
    targetId: orange-coat-genetics
    note: 橘貓為什麼總是有斑紋
  - type: related
    label: 圖靈斑圖 Reaction–Diffusion
    note: 以兩種訊號的擴散解釋週期性條紋的數學模型
references:
  - title: Specifying and sustaining pigmentation patterns in domestic and wild cats
    authors: Kaelin, Xu, Hong, David et al.
    year: 2012
    source: Science
    url: https://doi.org/10.1126/science.1220893
    verified: true
  - title: Developmental genetics of color pattern establishment in cats
    authors: Kaelin, McGowan, Barsh
    year: 2021
    source: Nature Communications
    url: https://doi.org/10.1038/s41467-021-25348-2
    verified: true
  - title: "Defining and mapping mammalian coat pattern genes: multiple genomic regions implicated in domestic cat stripes and spots"
    authors: Eizirik, David, Buckley-Beason, Roelke et al.
    year: 2010
    source: Genetics
    url: https://doi.org/10.1534/genetics.109.109629
    verified: true
  - title: Molecular genetics and evolution of melanism in the cat family
    authors: Eizirik, Yuhki, Johnson, Menotti-Raymond et al.
    year: 2003
    source: Current Biology
    url: https://doi.org/10.1016/S0960-9822(03)00128-3
    verified: true
evidence:
  - level: established
    claim: 虎斑的花樣在胚胎時期就已決定，比毛色出現更早。
  - level: established
    claim: 家貓的古典虎斑與王獵豹的大塊花紋，來自同一個基因的變異。
  - level: established
    claim: 每隻貓都帶有虎斑的底稿，素色貓只是沒有顯現出來。
  - level: myth
    claim: 虎斑是一個品種。
    note: 虎斑是一種花紋，許多品種與混種貓都有。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o A/a Tm/tb
    father: o/Y A/a Tm/tb
    locus: T
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

虎斑是先畫好的底稿，毛囊再照著底稿決定深或淺。

## 最值得記住的重點

**每隻貓都有虎斑底稿。** 黑貓在陽光下若隱若現的「鬼紋」就是它。

# 生活中的觀察 {#everyday level=2}

## 認識四種花紋

| 花紋 | 樣子 |
| --- | --- |
| 鯖魚紋 Mackerel | 細長的直條，像魚骨 |
| 古典紋 Blotched | 粗大漩渦，側面像靶心 |
| 斑點 Spotted | 條紋斷成一點一點 |
| 細紋 Ticked | 身體幾乎沒有條紋，每根毛有深淺環帶 |

```cat-figure
mackerel | 鯖魚紋：細直條
blotched | 古典紋：大漩渦
spotted | 斑點紋：斷成圓點
ticked | 細紋：毛上有深淺環帶
```

額頭的「M」字在各種虎斑上都很常見。

## 為什麼看得到

淺色區域的每根毛有深淺交替的環帶，深色區域的毛整根偏深。兩種毛排在一起，就成了條紋。

# 科學原理 {#science level=3}

## 兩個階段

```mermaid
flowchart LR
  A[胚胎皮膚：DKK4 等訊號標出位置] --> B[Taqpep 影響圖案大小]
  B --> C[毛囊記住自己在深區或淺區]
  C --> D[EDN3 等訊號調整色素]
  D --> E[ASIP 讓淺區的毛出現環帶]
```

1. **打底稿**：皮膚上還沒有毛時，細胞已經分成兩種區域。
2. **上色**：毛囊長出後，各區的訊號不同，做出不同比例的黑色素與黃色素。

## a/a 為什麼讓貓變素色

ASIP 負責在毛生長途中暫時改做黃色素，留下環帶。a/a 沒有這個功能，淺區也全是深色，條紋便融入背景。

橘色毛的變異作用在更下游，a/a 管不到它，因此橘貓總是有斑紋。

# 深入研究 {#research level=4}

## 研究發現

- Eizirik 等人（2010）用家系證明至少有三個基因座參與，鯖魚紋對古典紋為顯性，斑點則可能來自修飾基因。
- Kaelin 等人（2012）找到決定鯖魚紋或古典紋的 **Taqpep**（正式符號 LVRN），並發現王獵豹也有同一基因的變異。
- Kaelin 等人（2021）在胚胎皮膚中看到 DKK4 早於毛囊形成就畫出花紋；Ticked 的貓帶有 DKK4 變異。

## 與數學的關係

一個短程活化、一個長程抑制的訊號，就能自發產生規律斑紋，這是圖靈在 1952 年提出的想法。DKK4 是一種會被分泌的抑制因子，研究者認為虎斑的形成與這類模型相符。

## 例外與未解問題

- 斑點紋的修飾基因尚未完全找到。
- 模擬器只計算 A 與 Ta，沒有納入 Ticked 與斑點。
- 左右兩側的花紋通常不完全對稱，說明發育過程也有隨機成分。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「虎斑是品種。」** 牠是花紋。

**「額頭的 M 有特殊意義。」** 傳說很多，但它只是虎斑花紋的一部分。

## 延伸問題

- 野貓為什麼多是虎斑？請看 [[cat-ancestors|家貓的祖先]]。
- 橘色怎麼繞過 agouti？請看 [[orange-coat-genetics|橘色毛色的遺傳機制]]。
