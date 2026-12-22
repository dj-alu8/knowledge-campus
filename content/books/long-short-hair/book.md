---
id: long-short-hair
slug: long-short-hair
title: 長毛與短毛的遺傳
englishTitle: The Genetics of Long and Short Hair
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
  - cat/breeds
tags:
  - FGF5
  - 長毛
  - 隱性遺傳
  - 毛髮週期
difficulty: beginner
summary: 長毛是隱性的。FGF5 原本負責通知毛髮停止生長，失去功能後，毛就長得更久、更長。
coreIdea: 長毛不是長得比較快，而是比較晚停下來。
cover:
  motif: cat/orange-longhair
  palette: plum
metadata:
  gene: FGF5
  locus: Long hair（L）
  chromosome: B1
  alleles:
    - L：短毛
    - l：失去功能的版本，至少四種突變
  inheritancePattern: 體染色體隱性
  genotype:
    - L/L
    - L/l
    - l/l
  phenotype:
    - 短毛
    - 短毛，帶有長毛
    - 長毛
  dominance: L 對 l 為顯性
  exceptions:
    - 兩種不同的 l 突變各一份，仍然是長毛
    - 捲毛與無毛由其他基因造成
relationships:
  - type: prerequisite
    targetId: cat-genetics-basics
    note: 長毛是隱性遺傳的日常例子
  - type: related
    targetId: coat-gene-interactions
    note: 毛長與毛色可以一起計算
references:
  - title: Four independent mutations in the feline fibroblast growth factor 5 gene determine the long-haired phenotype in domestic cats
    authors: Kehler, David, Schäffer, Bajema et al.
    year: 2007
    source: Journal of Heredity
    url: https://doi.org/10.1093/jhered/esm072
    verified: true
  - title: Mutations within the FGF5 gene are associated with hair length in cats
    authors: Drögemüller, Rüfenacht, Wichert, Leeb
    year: 2007
    source: Animal Genetics
    url: https://doi.org/10.1111/j.1365-2052.2007.01590.x
    verified: true
evidence:
  - level: established
    claim: 長毛是隱性特徵，所以兩隻短毛貓可以生出長毛小貓。
  - level: established
    claim: 貓的長毛至少由 FGF5 基因的四種不同突變造成。
  - level: myth
    claim: 長毛貓怕熱，夏天應該剃光。
    note: 毛也能隔熱與防曬，多數貓不需要剃毛；保持梳理、通風與飲水更重要。嚴重打結時請找獸醫或專業美容。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o L/l
    father: o/Y L/l
    locus: L
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

FGF5 是毛髮的「停止生長」訊號。訊號失效，毛就繼續長。

## 最值得記住的重點

長毛需要**兩份 l**。長毛配長毛，小貓通常全是長毛；短毛配短毛，仍可能出現長毛。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 一胎短毛小貓中，突然有一隻毛茸茸。
- 長毛貓的尾巴、頸部與後腿的毛特別長。
- 同一隻長毛貓，冬天比夏天蓬鬆。

```cat-figure
tabby | 短毛：至少一份 L
long-tabby | 長毛：l/l
```

## 為什麼會這樣

每根毛都有自己的週期：生長、過渡、休息，然後脫落。長毛貓的生長期比較久，所以毛更長。季節換毛則是另一套受日照影響的調節。

# 科學原理 {#science level=3}

## 毛髮週期

```mermaid
flowchart LR
  A[生長期 Anagen] -->|FGF5：該停了| B[退化期 Catagen]
  B --> C[休止期 Telogen]
  C --> D[脫落，長出新毛]
  D --> A
```

FGF5 蛋白在生長期後段增加，推動毛囊進入退化期。l/l 的貓沒有正常的 FGF5，毛囊晚一點才停。

## 算一次

| 父母 | 長毛的機率 |
| --- | --- |
| L/L × 任何 | 0 |
| L/l × L/l | 1/4 |
| L/l × l/l | 1/2 |
| l/l × l/l | 1 |

## 反推父母

短毛貓只要生過一隻長毛小貓，就能確定牠是 L/l。這是從表現型反推基因型的好例子。

# 深入研究 {#research level=4}

## 研究發現

Kehler 等人在 2007 年找到四種 FGF5 突變，分布在不同品種中。帶有兩種**不同**突變的貓也是長毛，因為兩份都失去功能，這稱為**複合異型合子**。同年 Drögemüller 等人獨立得到一致的結論。

FGF5 在小鼠、狗等動物中同樣與毛長有關，是少數在許多哺乳動物中作用相近的外觀基因。

## 例外與未解問題

- 「半長毛」與「長毛」的差別不只由 FGF5 決定，修飾基因的細節尚未完全清楚。
- 無毛與捲毛影響毛的結構，不是長度的開關。
- 模擬器把所有突變合併成一個 l，也假設 L 與 KIT 獨立。兩者實際上在同一條染色體上。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「剃毛後會長得更長。」** 剃毛不改變毛囊的基因。

**「短毛貓不掉毛。」** 短毛也會脫落，只是每根較短。

## 照顧提醒

長毛貓較容易打結，需要固定梳理。以下情況請就醫：突然大量掉毛、局部禿塊、皮膚紅腫，或貓不再理毛。

## 延伸問題

- 貓自己怎麼梳毛？請看 [[cat-tongue|貓咪舌頭的特殊構造]]。
- 毛長與毛色怎麼一起算？請看 [[coat-gene-interactions|毛色基因之間的交互作用]]。
