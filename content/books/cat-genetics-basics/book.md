---
id: cat-genetics-basics
slug: cat-genetics-basics
title: 貓咪遺傳學基礎
englishTitle: Cat Genetics Basics
type: scientific-concept
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 遺傳學
  - 基因型
  - 表現型
  - 機率
difficulty: beginner
summary: 小貓從父母各拿到一半的遺傳資訊。認識基因型、表現型與遺傳機率，是讀懂所有毛色書的起點。
coreIdea: 基因型是貓帶著什麼，表現型是我們看到什麼；兩者相關，但不是一對一。
cover:
  motif: bio/helix
  palette: moss
metadata:
  definition: 遺傳學研究性狀如何由親代傳給子代，以及基因如何影響外觀與生理。
  keyTerms:
    - 基因型 Genotype：一隻貓帶有的等位基因組合
    - 表現型 Phenotype：實際表現出來的特徵
    - 配子 Gamete：精子或卵，只帶一半的染色體
    - 攜帶者 Carrier：帶有隱性等位基因但外觀看不出來
  examples:
    - 兩隻短毛貓生出長毛小貓
    - 兩隻黑貓生出灰色小貓
  limitations:
    - 多數性狀受多個基因與環境共同影響，不能用單一基因解釋
relationships:
  - type: related
    targetId: chromosomes-genes-alleles
    note: 下一步認識染色體、基因與等位基因的關係
  - type: application
    targetId: coat-gene-interactions
    note: 把機率法則用在多個毛色基因
  - type: related
    label: 機率論 Probability
    note: 配子的組合是獨立事件，後代比例就是機率計算
  - type: related
    label: 笛卡兒積 Cartesian Product
    note: Punnett 方格就是雙方配子集合的笛卡兒積
references:
  - title: "DNA mutations of the cat: the good, the bad and the ugly"
    authors: Leslie A. Lyons
    year: 2015
    source: Journal of Feline Medicine and Surgery
    url: https://doi.org/10.1177/1098612X15571878
    verified: true
  - title: A new domestic cat genome assembly based on long sequence reads empowers feline genomic medicine and identifies a novel gene for dwarfism
    authors: Buckley, Davis, Brashear, Farias et al.
    year: 2020
    source: PLOS Genetics
    url: https://doi.org/10.1371/journal.pgen.1008926
    verified: true
evidence:
  - level: established
    claim: 小貓的每一對體染色體，一條來自母親，一條來自父親。
  - level: established
    claim: 貓的基因體已完成定序，科學家已找出七十多種造成外觀或疾病的 DNA 變異。
  - level: myth
    claim: 1/4 的機率代表四隻小貓中一定有一隻。
    note: 1/4 是每一隻小貓各自的機率；一胎四隻可能一隻都沒有，也可能有好幾隻。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o a/a D/d L/l
    father: o/Y a/a D/d L/l
    locus: D
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

小貓從父母各拿到一份遺傳資訊，兩份合起來決定牠**可能**長成什麼樣子。

看得到的特徵叫**表現型**（Phenotype），例如灰色的毛。背後的組合叫**基因型**（Genotype），例如 d/d。

## 最值得記住的重點

外表一樣的兩隻貓，基因型可以不同。這就是兩隻黑貓能生出灰色小貓的原因。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 一胎小貓的毛色差很多。
- 父母都是短毛，小貓卻有長毛。
- 小貓長得像祖父母，不像父母。

```cat-figure
orange | 同一胎：橘色
tortoiseshell | 同一胎：玳瑁
black | 同一胎：黑色
long-tabby | 同一胎：長毛虎斑
```

## 為什麼會這樣

每隻小貓都是一次新的抽籤。母親的卵只帶走她一半的染色體，父親的精子也是，所以同一對父母能給出很多種組合。

有些等位基因是**隱性**的，只帶一份時看不出來。帶著它的貓稱為**攜帶者**。兩隻攜帶者生育時，隱性的特徵可能重新出現，看起來就像「隔代遺傳」。

# 科學原理 {#science level=3}

## 從基因型到小貓

```mermaid
flowchart LR
  M[母親 D/d] --> MG[卵：D 或 d]
  F[父親 D/d] --> FG[精子：D 或 d]
  MG --> K[小貓：D/D、D/d 或 d/d]
  FG --> K
```

形成精子與卵的過程叫**減數分裂**（Meiosis）。成對的等位基因在此分開，每個配子只帶一份。

## 用方格算機率

把母親與父親的配子排成表格，就是 **Punnett 方格**。以毛色稀釋基因為例，父母都是 D/d：

| | D | d |
| --- | --- | --- |
| **D** | D/D | D/d |
| **d** | D/d | d/d |

四格機率相同，所以 d/d（灰色）的機率是 $\frac{1}{2}\times\frac{1}{2}=\frac{1}{4}$。

下方的模擬器會同時計算八個基因座，可以改變父母再觀察結果。

# 深入研究 {#research level=4}

## 獨立分配與它的限制

位在不同染色體上的基因會獨立分配，所以機率可以相乘。例如 d/d 且長毛（l/l）的機率是 $\frac14\times\frac14=\frac1{16}$。

位在**同一條**染色體上的基因可能一起傳下去，稱為**連鎖**（Linkage），此時直接相乘會有誤差。白色基因 KIT 與長毛基因 FGF5 都在 B1 染色體上，就是模擬器中的一個已知簡化。

## 研究發現

2020 年發表的長讀序列基因體組裝，讓研究者能更完整地找出結構變異，並藉此找到一個與侏儒症有關的基因。2015 年的回顧整理了七十多種已知的貓 DNA 變異，涵蓋毛色、毛長與遺傳疾病。

## 例外與未解問題

- 體型、個性等性狀由許多基因與環境共同影響，無法用一個方格預測。
- 新突變雖少見，但確實會發生。
- 有些基因型不一定每次都表現出來，稱為**不完全外顯**。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「1/4 就是四隻裡有一隻。」** 機率是對每隻小貓分別成立。四隻小貓中完全沒有 d/d 的機率是 $(3/4)^4\approx 32\%$。

## 延伸問題

- 等位基因到底是什麼？請看 [[chromosomes-genes-alleles|染色體、基因與等位基因]]。
- 為什麼有的基因會蓋過別的基因？請看 [[dominance-epistasis|顯性、隱性與上位作用]]。
- 為什麼橘貓的計算方式不同？請看 [[x-linked-inheritance|性聯遺傳]]。
