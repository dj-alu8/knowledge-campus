---
id: x-inactivation
slug: x-inactivation
title: X 染色體失活
englishTitle: X-Inactivation
type: biological-mechanism
collectionIds:
  - cat
categoryIds:
  - cat/genetics
tags:
  - X 染色體失活
  - Xist
  - 表觀遺傳
  - 嵌合
difficulty: intermediate
summary: 雌性哺乳動物的每個細胞會隨機關閉一條 X 染色體，後代細胞沿用同樣的選擇。玳瑁貓的花紋就是看得見的證據。
coreIdea: 每個細胞抽一次籤，之後所有後代都照那支籤走。
cover:
  motif: bio/mosaic
  palette: dusk
metadata:
  definition: 雌性哺乳動物在胚胎早期，把每個細胞中的一條 X 染色體大致沉默的過程。
  components:
    - 兩條 X 染色體
    - Xist RNA：包覆並沉默所在的 X
    - 染色質修飾：維持沉默狀態
  process:
    - 計算 X 的數量
    - 隨機選擇要關閉的一條
    - Xist RNA 包覆該染色體
    - 細胞分裂時維持同樣的選擇
  outcome: 雌性成為兩種細胞的嵌合，雌雄之間 X 基因的用量也較接近。
  exceptions:
    - 部分基因會逃過失活
    - XXY 的雄性同樣會關閉一條 X
relationships:
  - type: prerequisite
    targetId: x-linked-inheritance
    note: 先理解母貓為什麼有兩條 X
  - type: application
    targetId: calico-tortoiseshell
    note: 失活讓橘色與黑色分成不同區塊
  - type: related
    label: 隨機過程 Random Process
    note: 每個細胞的選擇是隨機的，之後則固定
references:
  - title: Gene action in the X-chromosome of the mouse (Mus musculus L.)
    authors: Mary F. Lyon
    year: 1961
    source: Nature
    url: https://doi.org/10.1038/190372a0
    verified: true
  - title: X inactivation Xplained
    authors: Wutz, Gribnau
    year: 2007
    source: Current Opinion in Genetics & Development
    url: https://doi.org/10.1016/j.gde.2007.08.001
    verified: true
  - title: A deletion at the X-linked ARHGAP36 gene locus is associated with the orange coloration of tortoiseshell and calico cats
    authors: Toh, Au Yeung, Unoki, Matsumoto et al.
    year: 2025
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2025.03.075
    verified: true
evidence:
  - level: established
    claim: 玳瑁貓身上每一塊橘色與黑色，都對應到使用不同 X 染色體的細胞群。
  - level: established
    claim: X 染色體失活的假說由 Mary Lyon 在 1961 年提出，依據之一是雌性小鼠的斑駁毛色。
  - level: myth
    claim: 複製一隻三花貓，會得到花紋一模一樣的貓。
    note: 基因可以相同，但 X 染色體失活與色素細胞的分布會重新發生，花紋不會一樣。
lastReviewed: 2026-12-20
visualization:
  pluginId: cat-genetics
  chapterId: science
  input:
    mother: O/o w/w
    father: o/Y w/w
    locus: O
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

母貓有兩條 X，但每個細胞大多只用一條，另一條被關閉。

## 最值得記住的重點

要關哪一條是**隨機**的。一旦決定，這個細胞的後代都照做，所以身上會出現一塊一塊不同的區域。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

玳瑁貓的橘色與黑色混在一起，每一隻的圖案都不同，就算是同胎姊妹也不會一樣。

```cat-figure
tortoiseshell | 姊妹甲
tortoiseshell | 姊妹乙
```

## 用團隊來想

想像胚胎裡有一群工人，每人手上有兩本說明書：一本寫「做橘色」，一本寫「做黑色」。大家各自丟硬幣，留下一本、收起另一本。之後每個工人帶出的徒弟都用師傅那一本。長大後，橘色團隊與黑色團隊各自占據身體的不同地方。

# 科學原理 {#science level=3}

## 四個步驟

```mermaid
flowchart LR
  A[計算 X 數量] --> B[隨機選一條]
  B --> C[Xist RNA 包覆]
  C --> D[染色質壓緊並沉默]
  D --> E[細胞分裂後維持]
```

關鍵是 **Xist**。它是一種不製造蛋白質的 RNA，從要被關閉的那條 X 上產生，再沿著同一條染色體擴散，招來讓染色質緊縮的蛋白質。

## 為什麼需要關閉

母貓的 X 基因有兩份，公貓只有一份。關掉一條能讓兩性的用量接近，稱為**劑量補償**（Dosage compensation）。

## 與毛色的連結

O/o 的母貓，使用 O 那條 X 的色素細胞做橘色素，使用 o 的做黑色素。這不是兩種顏色混合，而是兩群細胞並排。

# 深入研究 {#research level=4}

## 研究發現

Mary Lyon 在 1961 年由小鼠的毛色推論，雌性細胞中有一條 X 失去作用。後來的分子研究找到 Xist 與相關機制，證實選擇在小鼠與人的體細胞中大致隨機。2025 年的橘色基因研究也在貓身上找到一致的證據：ARHGAP36 受到 X 染色體失活影響。

## 嵌合不等於嵌合體

| 名詞 | 意義 |
| --- | --- |
| 鑲嵌 Mosaic | 一個受精卵發育而成，細胞間有差異；所有雌性哺乳動物在 X 上都是如此 |
| 嵌合體 Chimera | 兩個以上的受精卵融合而成，非常少見 |

## 例外與未解問題

- 部分基因會**逃過失活**，兩條 X 都使用，而且物種間不同。
- 有袋類固定關閉來自父親的 X，不是隨機的。
- 貓胚胎中失活確切發生的時間，以及它與色塊大小的定量關係，本書未找到足以引用的直接研究，標為待確認。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「複製的三花貓會長得一樣。」** 基因相同，抽籤結果卻不同。

**「關閉的 X 就消失了。」** 它仍在細胞核中，縮成緻密的**巴氏小體**（Barr body）；形成卵子時會重新啟用。

## 延伸問題

- 玳瑁為什麼有的混得很細，有的分成大塊？請看 [[calico-tortoiseshell|三花與玳瑁形成原理]]。
- XXY 的公貓會怎樣？請看 [[male-calico|為什麼公三花非常少見]]。
