---
id: colorpoint-temperature
slug: colorpoint-temperature
title: 重點色與溫度敏感性
englishTitle: Colourpoint and Temperature
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 重點色
  - 暹羅貓
  - 酪胺酸酶
  - 溫度敏感
difficulty: intermediate
summary: 暹羅貓的臉、耳、腳與尾較深，因為牠們的色素酵素怕熱，只在較冷的部位工作。
coreIdea: 重點色是一張貓咪體表溫度的地圖。
cover:
  motif: cat/colorpoint
  palette: cream
metadata:
  gene: TYR
  locus: Colour（C）
  chromosome: D1
  alleles:
    - C：酵素正常
    - cˢ：暹羅型，溫度敏感
    - cᵇ：緬甸型，部分溫度敏感
  inheritancePattern: 體染色體隱性
  genotype:
    - C/–
    - cˢ/cˢ
    - cᵇ/cᵇ
    - cᵇ/cˢ
  phenotype:
    - 全身有色
    - 重點色，藍眼
    - 深褐色，末端更深
    - 介於兩者之間（Mink）
  dominance: C 對其他為顯性；cᵇ 與 cˢ 同時存在時外觀居中
  relatedGenes:
    - TYRP1
    - MLPH
    - ARHGAP36
  exceptions:
    - 年齡、體溫與環境會改變深淺
relationships:
  - type: prerequisite
    targetId: dominance-epistasis
    note: 需要兩份隱性等位基因
  - type: related
    targetId: white-and-spotting
    note: 兩種不同的「變白」原因
  - type: related
    label: 酵素動力學 Enzyme Kinetics
    note: 溫度改變酵素活性是基本原理
references:
  - title: Tyrosinase mutations associated with Siamese and Burmese patterns in the domestic cat (Felis catus)
    authors: Lyons, Imes, Rah, Grahn
    year: 2005
    source: Animal Genetics
    url: https://doi.org/10.1111/j.1365-2052.2005.01253.x
    verified: true
  - title: Tyrosinase and tyrosinase related protein 1 alleles specify domestic cat coat color phenotypes of the albino and brown loci
    authors: Schmidt-Küntzel, Eizirik, O'Brien, Menotti-Raymond
    year: 2005
    source: Journal of Heredity
    url: https://doi.org/10.1093/jhered/esi066
    verified: true
  - title: Temperature-sensitive tyrosinase associated with peripheral pigmentation in oculocutaneous albinism
    authors: King, Townsend, Oetting, Summers et al.
    year: 1991
    source: Journal of Clinical Investigation
    url: https://doi.org/10.1172/JCI115064
    verified: true
evidence:
  - level: established
    claim: 暹羅貓的臉、耳、腳與尾巴較深，是因為那些部位溫度較低，色素酵素才能工作。
  - level: established
    claim: 重點色小貓出生時幾乎全白，因為母體內溫暖而且溫度均勻。
  - level: myth
    claim: 只有暹羅貓才有重點色。
    note: 許多品種與混種貓只要有兩份 cˢ，都會是重點色。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o a/a C/cs
    father: o/Y a/a C/cs
    locus: C
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

重點色的貓有一個**怕熱的色素酵素**：暖的地方不工作，冷的地方才上色。

## 最值得記住的重點

耳、臉、腳與尾離身體核心較遠，溫度較低，所以顏色最深。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 剛出生的暹羅小貓幾乎全白，過幾週末端才變深。
- 同一隻貓年紀愈大，身體愈深。
- 剃毛或手術後，長出來的毛比周圍深，之後換毛又恢復。

## 為什麼會這樣

毛的顏色在**長出來的當下**決定。剃毛後皮膚失去保溫，溫度下降，新毛就比較深。

```cat-figure
colorpoint | 海豹重點色：末端最冷、顏色最深
blue-point | 藍色重點色：再加上稀釋
```

# 科學原理 {#science level=3}

## 酵素與溫度

酪胺酸酶（Tyrosinase，TYR）負責色素合成的第一步。沒有它，黑色素與橘色素都做不出來。

cˢ 改變了一個胺基酸，讓酵素在接近核心體溫時不穩定。

```mermaid
flowchart TD
  A[cˢ/cˢ 的毛囊] --> B{皮膚溫度}
  B -- 較高：軀幹 --> C[酵素失去活性] --> D[淺色]
  B -- 較低：耳、臉、腳、尾 --> E[酵素仍可工作] --> F[深色]
```

## 末端是什麼顏色

| 其他基因 | 末端顏色 |
| --- | --- |
| B/– D/– | 海豹色 Seal（黑褐） |
| b/b D/– | 巧克力色 |
| B/– d/d | 藍色 |
| O/Y 或 O/O | 紅色，常帶條紋 |

重點色只決定「哪裡有顏色」，其他基因仍決定「是什麼顏色」。

## 藍眼睛的由來

虹膜位在溫暖的體內，缺少色素，光線散射後看起來是藍色。這與天空偏藍都和短波長的散射有關，眼睛本身沒有藍色素。

# 深入研究 {#research level=4}

## 研究發現

Lyons 等人與 Schmidt-Küntzel 等人在 2005 年分別找到暹羅型與緬甸型的 TYR 變異。兩篇論文對暹羅型使用的胺基酸編號不同（G302R 與 G301R），指的是同一類變化；緬甸型都寫為 G227W。

1991 年，King 等人在一位眼皮膚白化症患者身上找到另一種溫度敏感的酪胺酸酶，活性在 35–37 °C 以上消失。患者較冷的四肢毛髮有顏色，作者直接把它與暹羅貓相比。

## 例外與未解問題

- 貓的酵素在各溫度下的完整活性曲線，本書沒有查到可引用的數值，因此不列出確切門檻。
- 發燒、包紮或寒冷的環境可能改變新毛的深淺，但個體差異很大。
- 白化是完全沒有酵素活性的另一類等位基因，模擬器沒有納入。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「讓暹羅貓受涼，牠會變漂亮。」** 請不要這樣做。毛色會隨年齡自然改變，刻意降溫只會讓貓不舒服。

**「重點色貓都是純種。」** 兩份 cˢ 就足夠。

## 延伸問題

- 白貓是同一種機制嗎？不是，請看 [[white-and-spotting|顯性白與白斑基因]]。
- 其他顏色怎麼搭配？請看 [[coat-gene-interactions|毛色基因之間的交互作用]]。
