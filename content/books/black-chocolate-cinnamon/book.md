---
id: black-chocolate-cinnamon
slug: black-chocolate-cinnamon
title: 黑色、巧克力色與肉桂色
englishTitle: Black, Chocolate and Cinnamon
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - TYRP1
  - 真黑素
  - 巧克力色
  - 肉桂色
difficulty: intermediate
summary: 黑、巧克力與肉桂是同一個 TYRP1 基因的三種版本，依序由顯性到隱性。
coreIdea: 三種顏色用的是同一種真黑素，差別在色素做得多深。
cover:
  motif: cat/chocolate
  palette: terracotta
metadata:
  gene: TYRP1
  locus: Brown（B）
  chromosome: D4
  alleles:
    - B：黑色
    - b：巧克力色
    - bˡ：肉桂色
  inheritancePattern: 體染色體，多重等位基因
  genotype:
    - B/B、B/b、B/bˡ
    - b/b、b/bˡ
    - bˡ/bˡ
  phenotype:
    - 黑色
    - 巧克力色
    - 肉桂色
  dominance: B > b > bˡ
  relatedGenes:
    - MLPH
    - ASIP
    - ARHGAP36
  exceptions:
    - 橘色毛沒有真黑素，看不出 B 基因座的差別
relationships:
  - type: prerequisite
    targetId: dominance-epistasis
    note: 三個等位基因依序排列的顯性關係
  - type: related
    targetId: dilution-gene
    note: 再加上 d/d 會變成灰、淡紫與淺黃褐
  - type: related
    targetId: tabby-patterns
    note: 黑貓能否素色由 ASIP 決定
  - type: related
    label: 全序關係 Total Order
    note: B > b > bˡ 可以排成一條線，配對時取最前者
references:
  - title: "Chocolate coated cats: TYRP1 mutations for brown color in domestic cats"
    authors: Lyons, Foe, Rah, Grahn
    year: 2005
    source: Mammalian Genome
    url: https://doi.org/10.1007/s00335-004-2455-4
    verified: true
  - title: Tyrosinase and tyrosinase related protein 1 alleles specify domestic cat coat color phenotypes of the albino and brown loci
    authors: Schmidt-Küntzel, Eizirik, O'Brien, Menotti-Raymond
    year: 2005
    source: Journal of Heredity
    url: https://doi.org/10.1093/jhered/esi066
    verified: true
  - title: Molecular genetics and evolution of melanism in the cat family
    authors: Eizirik, Yuhki, Johnson, Menotti-Raymond et al.
    year: 2003
    source: Current Biology
    url: https://doi.org/10.1016/S0960-9822(03)00128-3
    verified: true
evidence:
  - level: established
    claim: 黑色、巧克力色與肉桂色由同一個 TYRP1 基因的不同版本決定。
  - level: established
    claim: 家貓要全身素黑，通常還需要兩份失去功能的 ASIP（a/a）。
  - level: supported
    claim: 黑色素型變異在貓科多個物種中各自獨立出現。
    note: 已找到部分物種的基因變異；黑色是否帶來生存優勢仍在討論。
  - level: myth
    claim: 黑貓帶來厄運。
    note: 黑色只是常見的毛色基因組合，與運氣或個性無關。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o a/a B/b
    father: o/Y a/a B/bl
    locus: B
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

同一個基因有三種版本：B 做出黑色，b 做出巧克力色，bˡ 做出肉桂色。

## 最值得記住的重點

顯性順序是 **B > b > bˡ**。只要有一份 B，貓就是黑色系。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 黑貓在陽光下帶一點紅褐色。長期日曬會讓毛色變淡，這和巧克力基因是兩回事。
- 巧克力色與肉桂色在一般街貓中少見，多半出現在特定品種。
- 巧克力色虎斑的條紋是深棕，黑色虎斑的條紋是黑色。

```cat-figure
black | 黑色 B
chocolate | 巧克力色 b
cinnamon | 肉桂色 bˡ
```

## 為什麼會這樣

三種版本都會製造真黑素，但成熟程度不同。像同樣的咖啡豆，烘焙深淺不同。

# 科學原理 {#science level=3}

## 色素怎麼變黑

色素在色素細胞的**黑素體**（Melanosome）中製造。TYRP1 蛋白參與真黑素的後段合成，也協助維持結構。它的功能減弱時，色素看起來偏棕；幾乎失去時，就更淺、更偏紅棕。

| 基因型 | 顏色 | 加上 d/d |
| --- | --- | --- |
| B/– | 黑 Black | 藍灰 Blue |
| b/b 或 b/bˡ | 巧克力 Chocolate | 淡紫 Lilac |
| bˡ/bˡ | 肉桂 Cinnamon | 淺黃褐 Fawn |

## 全黑還需要另一個條件

B 只決定深色色素的色調。毛要整根都是深色，還需要 **a/a**。有一份 A 的貓會出現虎斑，也就是棕虎斑。

## 算一次

B/b 與 B/bˡ 的父母，小貓有 $\frac14$ 的機率是 b/bˡ，外觀是巧克力色。兩隻黑貓就這樣生出巧克力小貓。

# 深入研究 {#research level=4}

## 研究發現

Lyons 等人在 2005 年確認 TYRP1 的等位順序。肉桂色來自一個 C298T 無義突變，讓蛋白質提早終止；巧克力色則與影響 RNA 剪接的變異有關。Schmidt-Küntzel 等人同年把 TYRP1 定位在 D4 染色體。

Eizirik 等人在 2003 年發現，家貓的素黑來自 ASIP 基因中兩個鹼基的缺失。貓科 37 個物種中，有 11 種出現黑色型，而且由不同變異各自產生。

## 例外與未解問題

- 全橘的貓仍然帶有 B 基因座，只是看不出來，會在後代中現身。
- 重點色的貓也有巧克力或肉桂版本，顏色只在末端出現。
- 僅靠照片難以區分淺巧克力與肉桂，基因檢測比較可靠。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「黑貓不吉利。」** 這是文化傳說。

**「黑貓曬紅了就是巧克力貓。」** 日曬褪色不改變基因，新長出的毛仍是黑色。

## 延伸問題

- 灰貓是第四種顏色嗎？不是，請看 [[dilution-gene|毛色稀釋基因]]。
- 黑貓身上隱約的「鬼紋」是什麼？請看 [[tabby-patterns|虎斑花紋的遺傳機制]]。
