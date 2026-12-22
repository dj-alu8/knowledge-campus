---
id: coat-gene-interactions
slug: coat-gene-interactions
title: 毛色基因之間的交互作用
englishTitle: How Coat Genes Interact
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 上位作用
  - 組合數學
  - 毛色預測
  - 基因型
difficulty: advanced
summary: 一隻貓的外觀由多個基因座逐層決定。學會判讀順序，就能從基因型推出毛色，也能從毛色反推部分基因型。
coreIdea: 先問有沒有白色遮住，再問橘或黑，最後才問濃淡與花紋。
cover:
  motif: bio/punnett
  palette: mustard
metadata:
  gene: ARHGAP36、ASIP、TYRP1、MLPH、KIT、LVRN、TYR、FGF5
  locus: O、A、B、D、W、Ta、C、L
  chromosome: X、A3、D4、C1、B1、A1、D1、B1
  inheritancePattern: 多基因座；O 為性聯，其他為體染色體
  genotype:
    - O/o a/a D/d Wˢ/w
    - o/Y A/– Taᵇ/Taᵇ d/d
  phenotype:
    - 黑色三花
    - 藍色古典虎斑公貓
  relatedGenes:
    - DKK4
    - MC1R
  exceptions:
    - KIT 與 FGF5 在同一條染色體上，不完全獨立
    - 修飾基因會改變深淺與範圍
relationships:
  - type: prerequisite
    targetId: calico-tortoiseshell
    note: 性聯與白斑的組合
  - type: prerequisite
    targetId: dilution-gene
    note: 稀釋作用於兩種色素
  - type: prerequisite
    targetId: tabby-patterns
    note: 花紋顯現的條件
  - type: related
    targetId: black-chocolate-cinnamon
    note: 黑色系的三種底色
  - type: related
    targetId: colorpoint-temperature
    note: 決定哪裡有顏色
  - type: related
    targetId: long-short-hair
    note: 毛長獨立於毛色
  - type: related
    label: 組合數學 Combinatorics
    note: 用乘法原理計算基因型的總數
  - type: related
    label: 決策樹 Decision Tree
    note: 毛色判讀就是一棵逐層提問的樹
references:
  - title: A deletion at the X-linked ARHGAP36 gene locus is associated with the orange coloration of tortoiseshell and calico cats
    authors: Toh, Au Yeung, Unoki, Matsumoto et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.03.075
    verified: true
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
  - title: Specifying and sustaining pigmentation patterns in domestic and wild cats
    authors: Kaelin, Xu, Hong, David et al.
    year: 2012
    source: Science
    url: https://doi.org/10.1126/science.1220893
    verified: true
  - title: Mutation in the melanocortin 1 receptor is associated with amber colour in the Norwegian Forest Cat
    authors: Peterschmitt, Grain, Arnaud, Deléage et al.
    year: 2009
    source: Animal Genetics
    url: https://doi.org/10.1111/j.1365-2052.2009.01864.x
    verified: true
evidence:
  - level: established
    claim: 同一種外觀可以對應許多不同的基因型。
  - level: established
    claim: 即使是全白的貓，也能用牠生下的小貓推測牠隱藏的毛色基因。
  - level: myth
    claim: 知道父母的外觀，就能準確預測小貓的毛色。
    note: 外觀看不出隱性基因，所以只能估計機率；基因檢測能提供更多資訊。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o A/a B/b D/d ws/w Tm/tb
    father: o/Y A/a B/b D/d w/w Tm/tb
    locus: O
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

毛色像一疊透明片：最上層的白色先決定能不能往下看，再一層一層讀出顏色與花紋。

## 最值得記住的重點

依照 **白 → 橘或黑 → 濃淡 → 花紋 → 毛長** 的順序，就能讀懂大部分的貓。

# 生活中的觀察 {#everyday level=2}

## 練習看一隻貓

一隻灰白相間、身上有漩渦花紋的短毛貓：

```cat-figure
grey-white-blotched | 灰白古典虎斑短毛貓
```

1. 有白色，但不是全白 → 帶有白斑 Wˢ。
2. 沒有橘色 → 公貓是 o/Y，母貓是 o/o。
3. 灰色 → 黑色系加上 d/d。
4. 看得到花紋 → 至少一份 A。
5. 花紋是漩渦 → Taᵇ/Taᵇ。
6. 短毛 → 至少一份 L，另一份看不出來。

## 為什麼不能完全反推

只要是顯性，就藏著一個問號。寫成 A/– 的橫線，意思是「另一份不知道」。

# 科學原理 {#science level=3}

## 判讀流程

```mermaid
flowchart TD
  W{Wᴰ？} -- 有 --> WW[全白]
  W -- 無 --> O{O 基因座}
  O -- "O/O、O/Y" --> OR[橘色，有斑紋]
  O -- "O/o" --> TO[玳瑁]
  O -- "o/o、o/Y" --> BL[黑色系：B 決定黑、巧克力、肉桂]
  OR --> D{d/d？}
  TO --> D
  BL --> D
  D --> P{重點色 cˢ/cˢ？}
  P --> S{Wˢ？加上白斑}
```

A 只影響黑色系的毛。玳瑁貓若是 a/a，橘色區有條紋，黑色區沒有。

## 乘法原理

母親 O/o A/a D/d，父親 o/Y A/a D/d。女兒是**素色稀釋玳瑁**的機率：

$$\frac12\,(O/o)\times\frac14\,(a/a)\times\frac14\,(d/d)=\frac1{32}$$

# 深入研究 {#research level=4}

## 有多少種基因型

$n$ 種等位基因在體染色體上有 $\frac{n(n+1)}2$ 種基因型。模擬器的八個基因座：

| 基因座 | 等位基因數 | 母貓 | 公貓 |
| --- | --- | --- | --- |
| O | 2 | 3 | 2 |
| B、W | 各 3 | 各 6 | 各 6 |
| A、D、Ta、C、L | 各 2 | 各 3 | 各 3 |

母貓共 $3\times6^2\times3^5=26{,}244$ 種，公貓共 $2\times6^2\times3^5=17{,}496$ 種。看得出來的外觀少得多，因為許多基因型長得一樣。

## 獨立只是近似

KIT 與 FGF5 都在 B1。若距離夠近，某些白色與毛長的組合會一起傳下去，乘法就不準確。模擬器仍採獨立假設，並在說明中標示。

## 例外與未解問題

- 銀色、煙色、Ticked、斑點與緬甸型沒有納入模擬器。
- 某些品種有自己的變異。挪威森林貓的琥珀色來自 MC1R 變異，會讓黑色隨年齡轉為金黃。
- 修飾基因影響橘色深淺與白斑範圍，大多尚未找到。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「看父母就知道小貓。」** 隱性等位基因看不見，只能算機率。

**「同一胎的小貓有同一個爸爸。」** 一胎可以有多個父親，這會讓從毛色推測父親更複雜。

## 延伸問題

- 把這裡的流程交給電腦會怎樣？打開貓咪學院的毛色遺傳模擬器，試著讓一對父母生出稀釋三花。
- 機率的基礎在哪裡？請回到 [[cat-genetics-basics|貓咪遺傳學基礎]]。
