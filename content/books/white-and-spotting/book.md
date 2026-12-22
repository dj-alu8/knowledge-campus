---
id: white-and-spotting
slug: white-and-spotting
title: 顯性白與白斑基因
englishTitle: Dominant White and White Spotting
type: genetics
collectionIds:
  - cat
categoryIds:
  - cat/genetics
  - cat/coat-colors
  - cat/health
tags:
  - KIT
  - 顯性白
  - 白斑
  - 先天性耳聾
difficulty: intermediate
summary: 白色不是一種色素，而是沒有色素細胞。KIT 基因的兩種插入分別造成全白與白斑，其中顯性白與先天性耳聾有關。
coreIdea: 白毛是色素細胞沒有到達的地方。
cover:
  motif: cat/white
  palette: sage
metadata:
  gene: KIT
  locus: White（W）
  chromosome: B1
  alleles:
    - Wᴰ：顯性白
    - Wˢ：白斑
    - w：沒有白色
  inheritancePattern: 體染色體；Wᴰ 為顯性，Wˢ 的表現程度變化很大
  genotype:
    - Wᴰ/–
    - Wˢ/Wˢ、Wˢ/w
    - w/w
  phenotype:
    - 全白，眼睛可能是藍色、其他顏色或兩眼不同
    - 帶白斑
    - 沒有白色
  dominance: Wᴰ 遮蓋所有其他毛色（上位作用）
  exceptions:
    - 白色不一定代表耳聾
    - 白化與重點色屬於 TYR 基因，機制不同
relationships:
  - type: prerequisite
    targetId: dominance-epistasis
    note: 顯性白是上位作用的典型
  - type: application
    targetId: calico-tortoiseshell
    note: 白斑加上玳瑁就是三花
  - type: related
    targetId: colorpoint-temperature
    note: 同樣看起來很淡，但機制是酵素而不是細胞
  - type: related
    targetId: cat-hearing
    note: 先天性耳聾影響的感官
references:
  - title: Endogenous retrovirus insertion in the KIT oncogene determines white and white spotting in domestic cats
    authors: David, Menotti-Raymond, Wallace, Roelke et al.
    year: 2014
    source: "G3: Genes, Genomes, Genetics"
    url: https://doi.org/10.1534/g3.114.013425
    verified: true
  - title: Unilateral and bilateral congenital sensorineural deafness in client-owned pure-breed white cats
    authors: Cvejic, Steinberg, Kent, Fischer
    year: 2009
    source: Journal of Veterinary Internal Medicine
    url: https://doi.org/10.1111/j.1939-1676.2008.0262.x
    verified: true
  - title: Does a pleiotropic gene explain deafness and blue irises in white cats?
    authors: Geigy, Heid, Steffen, Danielson et al.
    year: 2007
    source: The Veterinary Journal
    url: https://doi.org/10.1016/j.tvjl.2006.07.021
    verified: true
evidence:
  - level: established
    claim: 顯性白的貓有較高的先天性耳聾比例，藍眼的白貓更常見。
  - level: established
    claim: 顯性白與白斑都來自 KIT 基因中插入的反轉錄病毒序列。
  - level: supported
    claim: 一項 84 隻純種白貓的研究中，約 20% 有單側或雙側耳聾。
    note: 不同族群差異很大，不能直接套用到所有白貓。
  - level: myth
    claim: 白貓都是聾的。
    note: 很多白貓聽力正常；顯性白只是提高先天性耳聾的風險。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: o/o A/a WD/w
    father: O/Y a/a ws/w
    locus: W
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

白色的毛沒有色素，因為那裡**沒有色素細胞**。

## 最值得記住的重點

全白貓可能帶著任何毛色基因。牠也有較高的先天性耳聾風險，但**不是每隻白貓都聾**。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 「賓士貓」的臉、胸口與腳是白色，背部是黑色。
- 兩眼顏色不同的白貓。
- 白貓生出各種顏色的小貓。

```cat-figure
black | 沒有白斑
black-white | 少量白斑
black-white-high | 大面積白斑
white | 顯性白：全白
```

## 為什麼白色常在腳與肚子

色素細胞的前身從背部出發，往腹部、腳與臉移動。走得最遠的地方最容易到不了，所以白色多半出現在下方。

# 科學原理 {#science level=3}

## 同一個基因，兩種插入

KIT 蛋白是色素細胞前身接收「存活與移動」訊號的受體。

| 等位基因 | KIT 中的變化 | 結果 |
| --- | --- | --- |
| Wˢ | 插入一段約 7 千鹼基的完整反轉錄病毒序列 | 部分區域沒有色素細胞 |
| Wᴰ | 只留下病毒序列的一端（LTR） | 幾乎全身沒有色素細胞 |
| w | 沒有插入 | 沒有白色 |

## 為什麼與聽力有關

內耳的血管紋中也有來自相同來源的色素細胞，它們幫忙維持聽覺細胞需要的離子環境。缺少它們時，聽覺細胞會在出生後退化。

```mermaid
flowchart TD
  A[顯性白 KIT 變異] --> B[色素細胞前身不足]
  B --> C[皮膚沒有色素：白毛]
  B --> D[虹膜色素少：藍眼]
  B --> E[內耳色素細胞少：可能耳聾]
```

# 深入研究 {#research level=4}

## 研究發現

- David 等人（2014）找出兩種插入，並指出顯性白的白毛完全外顯，耳聾與虹膜顏色則**不完全外顯**。
- Cvejic 等人（2009）檢查 84 隻純種白貓：20.2% 耳聾，其中雙側 10.7%、單側 9.5%，與虹膜顏色有關。
- Geigy 等人（2007）研究一個實驗貓群，67% 耳聾、29% 部分聽力。這個族群並非隨機取樣，所以數字遠高於一般情況。

## 例外與未解問題

- 為什麼相同基因型有的聽得見，有的聽不見，仍未完全了解。
- 單側耳聾的貓行為常與一般貓無異，很容易漏掉。
- 白斑的面積不能由一份或兩份 Wˢ 精準預測。

## 照顧白貓

這是一般衛教，不取代獸醫診斷。聽力可由獸醫以**腦幹聽覺誘發反應**（BAER）檢查。耳聾的貓適合室內生活，可以用手勢、燈光或地板震動溝通。白色耳尖與鼻子缺少色素保護，若出現不癒合的結痂或潰瘍，請儘快就醫。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「藍眼白貓一定聾。」** 風險較高，但不是一定。

**「白貓就是白化症。」** 顯性白是缺少色素細胞，白化則是有細胞卻做不出色素。

## 延伸問題

- 重點色為什麼也是淺色？請看 [[colorpoint-temperature|重點色與溫度敏感性]]。
- 貓到底能聽到多高的聲音？請看 [[cat-hearing|貓咪的聽覺範圍]]。
