---
id: dilution-gene
slug: dilution-gene
title: 毛色稀釋基因
englishTitle: The Dilution Gene
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
tags:
  - MLPH
  - 稀釋
  - 藍貓
  - 奶油色
difficulty: beginner
summary: 灰貓與奶油貓的色素沒有比較少，而是結成團塊，分布不均，讓顏色看起來變淡。
coreIdea: d/d 改變的是色素的運送與排列，不是色素的種類。
cover:
  motif: cat/grey
  palette: sky
metadata:
  gene: MLPH（melanophilin）
  locus: Dilute（D）
  chromosome: C1
  alleles:
    - D：色素正常分布
    - d：缺少一個鹼基，色素結團
  inheritancePattern: 體染色體隱性
  genotype:
    - D/D
    - D/d
    - d/d
  phenotype:
    - 正常濃度
    - 正常濃度，帶有 d
    - 稀釋色
  dominance: D 對 d 為完全顯性
  relatedGenes:
    - TYRP1
    - ARHGAP36
  exceptions:
    - 顯性白會遮住稀釋色
relationships:
  - type: prerequisite
    targetId: cat-genetics-basics
    note: 最標準的隱性遺傳例子
  - type: related
    targetId: black-chocolate-cinnamon
    note: 三種深色各有對應的稀釋色
  - type: related
    targetId: orange-coat-genetics
    note: 橘色稀釋後是奶油色
  - type: variant
    targetId: calico-tortoiseshell
    note: 稀釋三花是灰、奶油與白
  - { type: related, targetId: bayes-theorem, note: 從小貓的顏色推算黑貓帶有灰色基因的機率 }
references:
  - title: A homozygous single-base deletion in MLPH causes the dilute coat color phenotype in the domestic cat
    authors: Ishida, David, Eizirik, Schäffer et al.
    year: 2006
    source: Genomics
    url: https://doi.org/10.1016/j.ygeno.2006.06.006
    verified: true
  - title: "Chocolate coated cats: TYRP1 mutations for brown color in domestic cats"
    authors: Lyons, Foe, Rah, Grahn
    year: 2005
    source: Mammalian Genome
    url: https://doi.org/10.1007/s00335-004-2455-4
    verified: true
evidence:
  - level: established
    claim: 灰貓的毛色來自 MLPH 基因少了一個鹼基，需要兩份才會表現。
  - level: established
    claim: 同一個稀釋基因能把黑色變灰色，也能把橘色變奶油色。
  - level: myth
    claim: 灰貓都是俄羅斯藍貓。
    note: 灰色只代表貓有兩份稀釋等位基因；許多品種與混種貓都可能是灰色。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o a/a D/d
    father: o/Y a/a D/d
    locus: D
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

灰貓是「稀釋的黑貓」，奶油貓是「稀釋的橘貓」。

## 最值得記住的重點

稀釋是隱性的，要**兩份 d** 才看得到。兩隻黑貓可以生出灰貓，兩隻灰貓則不會生出正常濃度的黑貓。

# 生活中的觀察 {#everyday level=2}

## 顏色對照

| 原本 | 稀釋後 |
| --- | --- |
| 黑 | 灰（貓界稱為藍 Blue） |
| 巧克力 | 淡紫 Lilac |
| 肉桂 | 淺黃褐 Fawn |
| 橘 | 奶油 Cream |
| 三花 | 灰、奶油加白 |

```cat-figure
black | 黑
grey | 灰（藍）
orange | 橘
cream | 奶油
chocolate | 巧克力
lilac | 淡紫
calico | 三花
dilute-calico | 稀釋三花
```

## 用水彩來想

把同樣多的墨點均勻塗滿紙面，看起來很黑。把墨點聚成幾大團，中間留白，遠看就是灰色。

# 科學原理 {#science level=3}

## 色素的快遞系統

色素細胞把黑素體送到突起末端，再交給生長中的毛。MLPH 製造的 melanophilin 是一個**連接器**：一端連著黑素體，另一端連著沿細胞骨架前進的馬達蛋白。

```mermaid
flowchart LR
  A[黑素體] --> B{melanophilin 正常？}
  B -- 是 --> C[運到突起末端，均勻進入毛髮]
  B -- 否 --> D[堆在細胞中央，成團進入毛髮]
  C --> E[深色]
  D --> F[看起來較淡]
```

光線照到結團的色素，會有更多從空隙中反射，所以我們看到灰色。

## 算一次

D/d 配 D/d：深色 $\frac34$，稀釋 $\frac14$。深色的小貓中，有 $\frac23$ 帶著一份 d，從外觀看不出來。

# 深入研究 {#research level=4}

## 研究發現

Ishida 等人在 2006 年利用家系把稀釋基因定位在 C1 染色體，並找到 MLPH 的單一鹼基缺失。缺失讓後面的讀碼移位，蛋白質無法正常完成。他們檢查的稀釋貓都帶有兩份，表現完全外顯。

小鼠、狗與人也有影響同一運送系統的變異。不同物種的改變能得到相似外觀，是研究基因功能的重要線索。

## 例外與未解問題

- 同樣是 d/d，灰色仍有深有淺，表示還有其他修飾基因。
- 灰色貓若帶有 A，是「藍虎斑」，不是素色。
- 灰貓是否在皮膚或健康上有差別，本書沒有找到足以引用的證據，標為待確認。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「灰貓都是名貴品種。」** d 在一般貓群中也很常見。

**「小貓會越長越灰。」** 稀釋是天生的。幼貓的毛色確實會隨換毛改變，但 D/– 不會變成 d/d。

## 延伸問題

- 灰三花怎麼來？請看 [[calico-tortoiseshell|三花與玳瑁形成原理]]。
- 多個基因一起怎麼算？請看 [[coat-gene-interactions|毛色基因之間的交互作用]]。
