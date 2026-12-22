---
id: orange-coat-genetics
slug: orange-coat-genetics
title: 橘色毛色的遺傳機制
englishTitle: The Genetics of Orange Coats
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 橘貓
  - ARHGAP36
  - 性聯遺傳
  - 褐黑素
difficulty: intermediate
summary: 橘貓的顏色來自 X 染色體上一段約 5 千鹼基的缺失。它讓色素細胞誤開 ARHGAP36 基因，把黑色素改成橘色素。
coreIdea: 橘色不是多了一種顏料，而是色素細胞的開關被固定在「做橘色素」。
cover:
  motif: cat/orange
  palette: mustard
metadata:
  gene: ARHGAP36
  locus: Orange（O）
  chromosome: X
  alleles:
    - O：缺失約 5 kb，做橘色素
    - o：原本的版本，維持黑色系
  inheritancePattern: X 染色體性聯
  genotype:
    - O/Y
    - O/O
    - O/o
    - o/Y
    - o/o
  phenotype:
    - 橘色公貓
    - 橘色母貓
    - 玳瑁或三花母貓
    - 黑色系公貓
    - 黑色系母貓
  dominance: O/o 母貓同時表現兩種顏色，這不是共顯性，而是每個細胞只使用一條 X 的結果。
  relatedGenes:
    - ASIP
    - MC1R
    - MLPH
  exceptions:
    - 顯性白會遮住橘色
    - XXY 公貓可以是 O/o/Y
relationships:
  - type: prerequisite
    targetId: x-linked-inheritance
    note: 橘色基因在 X 染色體上
  - type: related
    targetId: x-inactivation
    note: O/o 母貓為什麼兩種顏色都有
  - type: related
    targetId: dilution-gene
    note: 橘色加上 d/d 變成奶油色
  - type: related
    targetId: tabby-patterns
    note: 橘貓總是看得到斑紋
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
evidence:
  - level: established
    claim: 橘貓的橘色來自 X 染色體上 ARHGAP36 基因內約 5 千鹼基的缺失，兩個研究團隊在 2025 年分別證實。
  - level: established
    claim: 貓的橘色機制很特別，在其他哺乳動物中沒有找到相同的變異。
  - level: hypothesis
    claim: ARHGAP36 的改變是否影響橘貓的健康或個性，目前沒有確立的證據。
  - level: myth
    claim: 橘貓天生特別親人，也特別傻。
    note: 目前沒有確立的遺傳證據顯示橘色基因決定個性；早期社會化與生活環境對個性很重要。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o a/a
    father: O/Y a/a
    locus: O
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

X 染色體上的一小段 DNA 不見了，讓色素細胞改做**橘色素**，不做黑色素。

## 最值得記住的重點

公貓只要一份 O 就是橘貓，母貓要兩份。母貓只有一份時會是玳瑁或三花。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 橘貓幾乎都有斑紋，很難找到完全素色的。
- 有些橘貓偏奶油色，那是再加上稀釋基因。
- 黑貓爸爸也能有橘色兒子，因為橘色來自媽媽。

```cat-figure
orange | 橘貓幾乎都有斑紋
cream | 加上稀釋成為奶油色
orange-white | 橘白
```

## 為什麼會這樣

貓毛只有兩種色素：**真黑素**（Eumelanin，黑褐色）與**褐黑素**（Pheomelanin，橘黃色）。每個毛囊的色素細胞會在兩者之間切換。橘貓的細胞被固定在褐黑素那一側。

# 科學原理 {#science level=3}

## 正常的切換

平常由 Mc1r 受體控制。受體活躍時，細胞內的訊號升高，蛋白激酶 A（PKA）工作，毛囊做出黑色素。

## 橘貓發生了什麼

```mermaid
flowchart TD
  A[X 染色體缺失約 5 kb] --> B[色素細胞異常開啟 ARHGAP36]
  B --> C[PKA 催化次單元減少]
  C --> D[黑色素相關基因減弱]
  D --> E[毛囊改做橘色素]
```

ARHGAP36 基因本身沒有壞。消失的是它內含子中的一段，結果讓基因在**不該開的地方**開了。這種改變稱為**異位表現**。

## 為什麼斑紋總是看得到

agouti 基因（ASIP）的開關位於 Mc1r 的上游，橘色變異作用在下游。因此 a/a 能讓黑貓變素色，卻無法讓橘貓變素色。

# 深入研究 {#research level=4}

## 研究發現

2025 年有兩篇獨立研究同時刊登：

| 團隊 | 主要證據 |
| --- | --- |
| Toh 等人 | 找出 5.1 kb 內含子缺失；橘色皮膚中多個黑色素基因減弱；提出與 X 染色體失活相符的證據 |
| Kaelin 等人 | 找出相同的約 5 kb 缺失；證明 Arhgap36 在色素細胞異位表現，使 PKA 催化次單元減少 |

兩組人用不同方法得到相同基因，是可信度很高的結果。

## 為什麼百年來都找不到

遺傳學家早在二十世紀初就從家系推論橘色在 X 染色體上。真正的基因難找，是因為它不在已知的毛色基因名單裡，而且變異不改變蛋白質序列。

## 例外與未解問題

- 為什麼少了這一段就會啟動基因，細節仍在研究。
- ARHGAP36 也在其他組織作用。橘貓的缺失是否影響色素以外的部位，目前沒有確立的結論。
- 挪威森林貓的「琥珀色」看起來偏金黃，但來自 MC1R 的另一種變異，與橘色基因無關。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「橘貓特別親人。」** 有些飼主問卷提到這種印象，但印象不等於遺傳證據。橘貓中公貓較多，也會干擾比較。本書把它列為未證實。

## 延伸問題

- 玳瑁的色塊怎麼來的？請看 [[calico-tortoiseshell|三花與玳瑁形成原理]]。
- 橘貓的條紋是誰決定的？請看 [[tabby-patterns|虎斑花紋的遺傳機制]]。
