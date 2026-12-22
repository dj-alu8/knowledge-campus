---
id: male-calico
slug: male-calico
title: 為什麼公三花非常少見
englishTitle: Why Male Calicos Are So Rare
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
  - cat/fun-facts
tags:
  - 公三花
  - XXY
  - 克氏症候群
  - 嵌合體
difficulty: intermediate
summary: 普通公貓只有一條 X，不能同時有 O 和 o。公三花通常帶有額外的 X 染色體（XXY），或由兩種細胞組成。
coreIdea: 兩種顏色需要兩條 X；公貓要有兩條 X，必須發生罕見的意外。
cover:
  motif: cat/dilute-calico
  palette: night
metadata:
  gene: ARHGAP36
  locus: Orange（O）
  chromosome: X
  inheritancePattern: 染色體數目異常、嵌合或鑲嵌，通常不遺傳
  genotype:
    - 39,XXY（O/o/Y）
    - 38,XY/38,XY 嵌合體
    - 38,XX/38,XY 等鑲嵌或嵌合
  phenotype:
    - 公玳瑁或公三花，多數不孕
  exceptions:
    - 嵌合體公貓可能有正常的 XY 生殖細胞而具生育力
relationships:
  - type: prerequisite
    targetId: calico-tortoiseshell
    note: 先知道三花需要 O 與 o
  - type: related
    targetId: x-inactivation
    note: XXY 的細胞同樣會關閉一條 X
  - type: related
    label: 減數分裂 Meiosis
    note: 染色體沒有正常分開會產生多一條 X 的配子
references:
  - title: "An animal model for the XXY Klinefelter's syndrome in man: tortoiseshell and calico male cats"
    authors: Centerwall, Benirschke
    year: 1975
    source: American Journal of Veterinary Research
    url: https://pubmed.ncbi.nlm.nih.gov/1163864/
    verified: true
  - title: Male tortoiseshell and calico (T-C) cats. Animal models of sex chromosome mosaics, aneuploids, polyploids, and chimerics
    authors: Centerwall, Benirschke
    year: 1973
    source: Journal of Heredity
    url: https://doi.org/10.1093/oxfordjournals.jhered.a108410
    verified: true
  - title: "A tortoiseshell male cat: chromosome analysis and histologic examination of the testis"
    authors: Pedersen, Berg, Almstrup, Thomsen
    year: 2014
    source: Cytogenetic and Genome Research
    url: https://doi.org/10.1159/000356466
    verified: true
  - title: A deletion at the X-linked ARHGAP36 gene locus is associated with the orange coloration of tortoiseshell and calico cats
    authors: Toh, Au Yeung, Unoki, Matsumoto et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.03.075
    verified: true
evidence:
  - level: established
    claim: 公三花或公玳瑁多半帶有額外的 X 染色體，或由兩種細胞系組成。
  - level: established
    claim: XXY 的公玳瑁貓通常不孕。
  - level: supported
    claim: 在一份整理 25 隻公玳瑁與公三花的報告中，16 隻的細胞含有 XXY。
    note: 這些是被送檢的個案，不能直接當成所有公三花的比例。
  - level: myth
    claim: 公三花極為珍貴，可以用來繁殖出更多公三花。
    note: 多數公三花不孕，而且這種狀態通常不會遺傳給後代。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o ws/w
    father: O/Y ws/w
    locus: O
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

三花需要 O 與 o，也就是兩條 X。公貓通常只有一條，所以只能是橘色或黑色其中一種。

## 最值得記住的重點

公三花不是新品種，而是染色體或胚胎發育的罕見意外。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

網路上常寫「三花公貓三千分之一」。這個數字流傳很廣，但本書沒有找到可靠的原始調查，因此標為**待確認**。可以確定的是它非常少見。

## 認錯的情況

- 橘白虎斑的公貓，斑紋深淺分明，容易被看成三花。
- 黑色或棕色虎斑加白，身上帶點暖色，也常被誤認。
- 小貓太小，性別看錯。

```cat-figure
calico | 三花
orange-white | 橘白虎斑：容易被認成三花
```

確認要靠獸醫檢查性別，必要時做染色體分析。

# 科學原理 {#science level=3}

## 多一條 X 怎麼來

形成精子或卵子時，性染色體有時沒有分開，稱為**不分離**（Nondisjunction）。

```mermaid
flowchart LR
  A[卵帶有兩條 X：O 與 o] --> C[受精卵 XXY]
  B[精子帶 Y] --> C
  C --> D[公貓，39 條染色體]
  D --> E[每個細胞關閉一條 X]
  E --> F[橘色與黑色並存]
```

Y 染色體讓牠發育成公貓，兩條 X 讓牠同時擁有兩種顏色。人類的對應情況稱為**克氏症候群**（Klinefelter syndrome）。

## 其他途徑

| 原因 | 說明 |
| --- | --- |
| XXY | 額外的 X，最常被報告 |
| 嵌合體 | 兩個胚胎早期融合，一群細胞帶 O，一群帶 o |
| 鑲嵌 | 同一胚胎中部分細胞的染色體不同 |
| 體細胞突變 | 少數細胞在發育中改變，通常只有小塊異色 |

# 深入研究 {#research level=4}

## 研究發現

Centerwall 與 Benirschke 在 1975 年整理 25 隻公玳瑁與公三花，其中 16 隻的細胞含有 XXY，幾乎全部不孕。其餘包含各種鑲嵌與嵌合。

Pedersen 等人在 2014 年報告一隻 39,XXY 的公玳瑁，睪丸組織中沒有正常的精子生成。

## 為什麼不孕

額外的 X 會干擾精子的形成。嵌合體則不同，如果睪丸來自正常的 XY 細胞，牠可能有生育力，後代毛色也只反映那一群細胞的基因。

## 模擬器為什麼不計算

本館的模擬器只處理 XX 與 XY。公三花取決於染色體分離錯誤，發生率沒有足夠可靠的數據，硬給一個數字會造成誤解。

## 例外與未解問題

- 實際發生率仍缺乏大規模的調查。
- XXY 也可能出現在單色公貓身上，只是外表看不出來，所以容易被低估。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「公三花能賣天價。」** 稀有不代表有繁殖價值，多數個體不孕。

**「公三花一定體弱。」** 證據有限，不能一概而論。照顧方式與其他貓相同，有疑慮時請獸醫評估。

## 延伸問題

- 為什麼母貓不需要意外就能有兩種顏色？請看 [[x-inactivation|X 染色體失活]]。
- 橘色基因的真面目？請看 [[orange-coat-genetics|橘色毛色的遺傳機制]]。
