---
id: calico-tortoiseshell
slug: calico-tortoiseshell
title: 三花與玳瑁形成原理
englishTitle: How Calico and Tortoiseshell Coats Form
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - 三花貓
  - 玳瑁貓
  - 白斑
  - X 染色體失活
difficulty: intermediate
summary: 玳瑁需要一份 O 和一份 o，再由 X 染色體失活分成橘色與黑色。三花就是玳瑁加上白斑。
coreIdea: 三花 = 橘色基因的兩種版本 + X 染色體失活 + 白斑基因。
cover:
  motif: cat/calico
  palette: cream
metadata:
  gene: ARHGAP36、KIT
  locus: Orange（O）與 White（W）
  chromosome: X 與 B1
  alleles:
    - O 與 o
    - Wˢ 與 w
  inheritancePattern: X 染色體性聯，加上體染色體的白斑
  genotype:
    - O/o w/w
    - O/o Wˢ/w
    - O/o Wˢ/Wˢ
  phenotype:
    - 玳瑁
    - 三花
    - 三花，白色通常較多
  relatedGenes:
    - ARHGAP36
    - KIT
    - ASIP
    - MLPH
  exceptions:
    - 公貓需要額外的 X 或其他罕見情況
relationships:
  - type: prerequisite
    targetId: x-inactivation
    note: 色塊來自隨機失活
  - type: prerequisite
    targetId: orange-coat-genetics
    note: 兩種顏色來自 O 與 o
  - type: related
    targetId: white-and-spotting
    note: 白斑把玳瑁變成三花
  - type: variant
    targetId: dilution-gene
    note: 加上 d/d 會變成灰色與奶油色的稀釋三花
  - type: related
    targetId: male-calico
    note: 公三花為什麼罕見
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
  - title: Endogenous retrovirus insertion in the KIT oncogene determines white and white spotting in domestic cats
    authors: David, Menotti-Raymond, Wallace, Roelke et al.
    year: 2014
    source: "G3: Genes, Genomes, Genetics"
    url: https://doi.org/10.1534/g3.114.013425
    verified: true
  - title: Gene action in the X-chromosome of the mouse (Mus musculus L.)
    authors: Mary F. Lyon
    year: 1961
    source: Nature
    url: https://doi.org/10.1038/190372a0
    verified: true
evidence:
  - level: established
    claim: 三花貓就是帶有白斑的玳瑁貓。
  - level: established
    claim: 三花的圖案由發育過程的隨機事件決定，每一隻都獨一無二。
  - level: supported
    claim: 白斑愈多，橘色與黑色的色塊往往愈大、愈分明。
    note: 與色素細胞數量少、各自擴張的解釋相符，但實際分布變化很大。
  - level: myth
    claim: 三花是一個品種。
    note: 三花是一種毛色，許多品種與混種貓都可能出現。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o a/a ws/w
    father: o/Y a/a ws/w
    locus: O
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

母貓同時帶有 O 與 o 時，身上會有橘色和黑色兩種區塊，這是**玳瑁**。再加上白斑，就是**三花**。

## 最值得記住的重點

橘黑的分布是隨機的，所以沒有兩隻花色完全相同的三花貓。

# 生活中的觀察 {#everyday level=2}

## 三種貓放在一起看

| 外觀 | 橘色基因 | 白斑 |
| --- | --- | --- |
| 玳瑁 Tortoiseshell | O/o | 沒有，或只有一點 |
| 三花 Calico | O/o | 有 |
| 稀釋三花 Dilute calico | O/o，加上 d/d | 有，顏色是灰與奶油 |

```cat-figure
tortoiseshell | 玳瑁
calico | 三花
dilute-calico | 稀釋三花
```

橘色區塊常看得到條紋，黑色區塊則可能是素色。這是因為 agouti 基因管不到橘色毛。

## 為什麼玳瑁細碎、三花大塊

白斑少的玳瑁，兩種顏色往往交錯細密；白斑多的三花，色塊常大而分明。下一節會說明可能的原因。

# 科學原理 {#science level=3}

## 三個條件

```mermaid
flowchart TD
  A[O/o：兩條 X 帶不同版本] --> B[X 染色體隨機失活]
  B --> C[橘色細胞群]
  B --> D[黑色細胞群]
  C --> E[玳瑁]
  D --> E
  E -->|加上白斑基因 Wˢ| F[三花]
```

## 色素細胞的旅程

色素細胞的前身從胚胎背側的神經脊出發，邊移動邊分裂，最後抵達毛囊。

- **沒有白斑時**：細胞多，兩種細胞大量混合，顏色交錯。
- **有白斑時**：成功抵達的細胞較少，每一個能擴張出較大的區域，到不了的地方就是白色。

## 計算機率

玳瑁母親 O/o 配黑色父親 o/Y，雙方都是 Wˢ/w。女兒是三花的機率為

$$P(O/o)\times P(\text{至少一份 }W^s)=\frac12\times\frac34=\frac38$$

可以在模擬器中確認。

# 深入研究 {#research level=4}

## 研究發現

Toh 等人在 2025 年比較三花貓身上不同顏色的皮膚，發現橘色區域的 ARHGAP36 活性較高，黑色素相關基因則較低。這支持「同一隻貓、兩種細胞」的解釋。

白斑由 KIT 基因中插入的一段內源性反轉錄病毒序列造成，與 O 在不同染色體上，各自遺傳。

## 例外與未解問題

- 色塊大小與白斑的關係是普遍趨勢，不是每隻貓都成立。
- 單憑外觀無法判斷白斑是一份或兩份。
- 白斑太多時，橘色或黑色可能只剩一小塊，甚至完全看不見，於是 O/o 的貓看起來像單色加白。
- 有些玳瑁貓的某種顏色只占極少面積，容易被誤認為黑貓或橘貓。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「三花是品種。」** 它是毛色組合。

**「三花貓脾氣特別大。」** 這屬於印象。毛色與個性的關係尚無確立的機制證據。

## 延伸問題

- 公三花怎麼可能存在？請看 [[male-calico|為什麼公三花非常少見]]。
- 白色區塊的由來？請看 [[white-and-spotting|顯性白與白斑基因]]。
