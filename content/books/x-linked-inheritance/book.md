---
id: x-linked-inheritance
slug: x-linked-inheritance
title: X 染色體與性聯遺傳
englishTitle: The X Chromosome and X-Linked Inheritance
type: scientific-concept
collectionIds:
  - cat
categoryIds:
  - cat/genetics
tags:
  - X 染色體
  - 性聯遺傳
  - 橘貓
  - 性別
difficulty: beginner
summary: 母貓有兩條 X，公貓只有一條。X 上的基因因此有特別的傳遞方式：兒子的 X 一定來自母親。
coreIdea: 父親把 X 給女兒、把 Y 給兒子，所以兒子的橘色只看母親。
cover:
  motif: bio/sex-linked
  palette: rose
metadata:
  definition: 基因位於性染色體上時，其遺傳方式與後代性別有關，稱為性聯遺傳。
  keyTerms:
    - 性染色體 Sex chromosome
    - 半合子 Hemizygous
    - 條件機率 Conditional probability
  examples:
    - 橘色基因 ARHGAP36 位於 X 染色體
relationships:
  - type: prerequisite
    targetId: chromosomes-genes-alleles
    note: 性染色體是染色體的一種
  - type: application
    targetId: orange-coat-genetics
    note: 橘色是貓最容易觀察的性聯性狀
  - type: related
    label: 條件機率 Conditional Probability
    note: 先知道性別，再計算後代機率
references:
  - title: A deletion at the X-linked ARHGAP36 gene locus is associated with the orange coloration of tortoiseshell and calico cats
    authors: Toh, Au Yeung, Unoki, Matsumoto et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.03.075
    verified: true
  - title: Molecular and genetic characterization of sex-linked orange coat color in the domestic cat
    authors: Kaelin, McGowan, Trotman, Koroma et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.04.055
    verified: true
  - title: Felis catus genome assembly F.catus_Fca126_mat1.0
    authors: Ensembl
    source: Ensembl genome browser
    url: https://www.ensembl.org/Felis_catus/Info/Annotation
    verified: true
evidence:
  - level: established
    claim: 公貓的 X 染色體一定來自母親，所以公橘貓的橘色來自媽媽。
  - level: established
    claim: 全身橘色的母貓需要兩份 O，父母雙方都必須給她一份。
  - level: myth
    claim: 橘貓都是公的。
    note: 母貓也可以是橘貓，只是需要兩份 O，機率較低，所以橘貓中公貓較多。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o
    father: o/Y
    locus: O
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

母貓是 XX，公貓是 XY。父親給女兒 X，給兒子 Y。

## 最值得記住的重點

想知道兒子會不會是橘貓，**只看母親**。父親的毛色與兒子的橘色無關。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 橘貓裡公貓比較多。
- 三花貓幾乎都是母貓。
- 黑貓爸爸、三花媽媽，生出橘色的兒子。

```cat-figure
black | 黑貓爸爸
calico | 三花媽媽
orange | 橘色兒子
```

## 為什麼會這樣

公貓只有一條 X，一份 O 就讓牠變成橘貓。母貓有兩條 X，要兩份都是 O 才會全身橘色。只拿到一份時，身上會同時有橘色與黑色，也就是玳瑁。

# 科學原理 {#science level=3}

## 父母給了什麼

```mermaid
flowchart TD
  M[母親 XX] -- X --> D[女兒 XX]
  M -- X --> S[兒子 XY]
  F[父親 XY] -- X --> D
  F -- Y --> S
```

以玳瑁母親 O/o 與黑色父親 o/Y 為例：

| | o（父親的 X） | Y |
| --- | --- | --- |
| **O** | O/o 玳瑁女兒 | O/Y 橘色兒子 |
| **o** | o/o 黑色女兒 | o/Y 黑色兒子 |

女兒有一半是玳瑁，兒子有一半是橘色，但不會有全橘的女兒。

## 先說性別，再說機率

「後代是橘貓的機率」在這裡是 1/4，「**兒子**是橘貓的機率」則是 1/2。性聯遺傳一定要講清楚是哪一種，模擬器把女兒與兒子分開顯示就是這個原因。

# 深入研究 {#research level=4}

## 為什麼橘貓中公貓較多

假設族群中 O 的比例是 $q$，而且隨機交配：

- 公貓是橘貓的機率是 $q$。
- 母貓全橘的機率是 $q^2$。
- 母貓是玳瑁的機率是 $2q(1-q)$。

若 $q=0.2$，公貓有 20% 是橘色，母貓只有 4%。這是示範計算，不是實際調查值；各地區的 $q$ 不同。

## X 上的基因不等於性別特徵

X 染色體上有許多與性別無關的基因，毛色只是其中之一。公貓只有一份，因此有缺陷的隱性變異沒有備份可用，人類的紅綠色盲也是同樣道理。

## 例外與未解問題

- XXY 的公貓有兩條 X，可以是玳瑁或三花。
- 母貓雖有兩條 X，每個細胞大多只使用其中一條，請看 [[x-inactivation|X 染色體失活]]。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「橘貓都是公的。」** 全橘的母貓需要兩份 O，比較少，但完全正常。

**「爸爸是橘貓，兒子就會是橘貓。」** 兒子從爸爸拿到的是 Y。

## 延伸問題

- O 到底改變了什麼？請看 [[orange-coat-genetics|橘色毛色的遺傳機制]]。
- 公三花怎麼來的？請看 [[male-calico|為什麼公三花非常少見]]。
