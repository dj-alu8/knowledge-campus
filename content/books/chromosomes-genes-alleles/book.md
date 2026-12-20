---
id: chromosomes-genes-alleles
slug: chromosomes-genes-alleles
title: 染色體、基因與等位基因
englishTitle: Chromosomes, Genes and Alleles
type: scientific-concept
collectionIds:
  - cat
categoryIds:
  - cat/genetics
tags:
  - 染色體
  - 基因
  - 等位基因
  - 基因座
difficulty: beginner
summary: 染色體是長長的 DNA，基因是其中有功能的一段，等位基因則是同一段的不同版本。貓有 19 對染色體。
coreIdea: 把染色體想成書架，基因是固定位置上的一本書，等位基因是那本書的不同版本。
cover:
  motif: bio/chromosomes
  palette: sky
metadata:
  definition: 基因座是基因在染色體上的固定位置；等位基因是同一基因座上的不同 DNA 版本。
  keyTerms:
    - 染色體 Chromosome
    - 基因 Gene
    - 基因座 Locus
    - 等位基因 Allele
    - 同型合子 Homozygous：兩份相同
    - 異型合子 Heterozygous：兩份不同
  examples:
    - MLPH 基因的 D 與 d
    - TYRP1 基因有 B、b、bˡ 三種
relationships:
  - type: prerequisite
    targetId: cat-genetics-basics
    note: 先知道基因型與表現型的差別
  - type: related
    targetId: x-linked-inheritance
    note: 性染色體上的基因有不同的傳遞規則
  - type: related
    label: 集合 Sets
    note: 一個基因座的等位基因是一個集合，每隻貓從中取兩個（可重複）
references:
  - title: A new domestic cat genome assembly based on long sequence reads empowers feline genomic medicine and identifies a novel gene for dwarfism
    authors: Buckley, Davis, Brashear, Farias et al.
    year: 2020
    source: PLOS Genetics
    url: https://doi.org/10.1371/journal.pgen.1008926
    verified: true
  - title: Felis catus genome assembly F.catus_Fca126_mat1.0
    authors: Ensembl
    source: Ensembl genome browser
    url: https://www.ensembl.org/Felis_catus/Info/Annotation
    verified: true
  - title: "Chocolate coated cats: TYRP1 mutations for brown color in domestic cats"
    authors: Lyons, Foe, Rah, Grahn
    year: 2005
    source: Mammalian Genome
    url: https://doi.org/10.1007/s00335-004-2455-4
    verified: true
  - title: A deletion at the X-linked ARHGAP36 gene locus is associated with the orange coloration of tortoiseshell and calico cats
    authors: Toh, Au Yeung, Unoki, Matsumoto et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.03.075
    verified: true
evidence:
  - level: established
    claim: 家貓有 19 對染色體：18 對體染色體，加上一對性染色體。
  - level: established
    claim: 一個基因在整個貓群中可以有三種以上的等位基因，但一隻普通的貓在每個體染色體基因座上最多只有兩種。
  - level: myth
    claim: 有「橘色基因」的貓才有那個基因，其他貓沒有。
    note: 所有貓都有 ARHGAP36 這個基因，橘貓帶的是缺了一小段 DNA 的版本。
lastReviewed: 2026-12-20
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

**染色體**是長長的 DNA，**基因**是上面有功能的一段，**等位基因**是這一段的不同版本。

## 最值得記住的重點

每隻貓都有「毛色稀釋基因」。差別在於牠拿到的是 D 版本還是 d 版本。

# 生活中的觀察 {#everyday level=2}

## 用書架來想

| 圖書館 | 貓的細胞 |
| --- | --- |
| 19 組成對的書架 | 19 對染色體 |
| 書架上的固定位置 | 基因座 Locus |
| 那個位置上的書 | 基因 Gene |
| 同一本書的不同版本 | 等位基因 Allele |

每組書架有兩份，一份來自母親，一份來自父親。兩份可能是同一版，也可能不同版。

## 為什麼會這樣

DNA 複製時偶爾會出錯，留下不同的版本。大部分改變沒有影響，少數會改變蛋白質的結構或數量，於是我們看到不同的毛色。

# 科學原理 {#science level=3}

## 從 DNA 到毛色

```mermaid
flowchart LR
  A[DNA 序列] --> B[RNA]
  B --> C[蛋白質]
  C --> D[色素細胞的工作方式]
  D --> E[看得見的毛色]
```

等位基因的差別可以很小。造成毛色稀釋的 d，只是 MLPH 基因少了**一個**鹼基；也可以很大，橘色的 O 少了約五千個鹼基。

## 貓的染色體編號

貓的體染色體以字母加數字命名，從 A1 到 F2，再加上 X 與 Y：

| 群組 | 染色體 | 本館會提到的基因 |
| --- | --- | --- |
| A | A1、A2、A3 | LVRN（A1）、ASIP（A3） |
| B | B1–B4 | KIT、FGF5、DKK4（B1） |
| C | C1、C2 | MLPH（C1） |
| D | D1–D4 | TYR（D1）、TYRP1（D4） |
| E、F | E1–E3、F1、F2 | MC1R（E2） |
| 性染色體 | X、Y | ARHGAP36（X） |

## 同型與異型

- **同型合子**：兩份相同，例如 d/d。
- **異型合子**：兩份不同，例如 D/d。
- 公貓只有一條 X，X 上的基因只有一份，稱為**半合子**（Hemizygous），寫成 O/Y。

# 深入研究 {#research level=4}

## 一個基因、三種以上的版本

TYRP1 有三種常見等位基因：B（黑）、b（巧克力）、bˡ（肉桂）。一隻貓只能拿兩份，所以有六種組合。$n$ 種等位基因的組合數是

$$\frac{n(n+1)}{2}$$

$n=3$ 時得到 6。

## 不同突變、相同結果

長毛至少由 FGF5 的四種不同突變造成。它們在 DNA 上不一樣，卻都讓基因失去功能，所以常合寫成一個 l。「等位基因的名稱」與「實際的 DNA 變異」不一定一對一。

## 例外與未解問題

- 少數公貓有 XXY，共 39 條染色體，請看 [[male-calico|為什麼公三花非常少見]]。
- 基因座的字母（如 O、D、B）是早期由外觀命名的，分子基因則是後來才找到。橘色基因到 2025 年才確認是 ARHGAP36。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「只有橘貓才有橘色基因。」** 每隻貓都有 ARHGAP36，只是版本不同。日常說的「帶有橘色基因」，其實是「帶有 O 等位基因」。

## 延伸問題

- 兩種版本同時存在時，聽誰的？請看 [[dominance-epistasis|顯性、隱性與上位作用]]。
- 為什麼性染色體要另外計算？請看 [[x-linked-inheritance|性聯遺傳]]。
