---
id: cat-hunting-instinct
slug: cat-hunting-instinct
title: 貓咪的狩獵本能
englishTitle: The Hunting Instinct
type: behavior
collectionIds:
  - cat
categoryIds:
  - cat/behavior
  - cat/care
tags:
  - 狩獵
  - 遊戲
  - 野生動物
  - 食物
difficulty: intermediate
summary: 狩獵與飢餓有關，卻不完全由飢餓控制。理解狩獵順序，能設計更好的遊戲，也能減少對野生動物的影響。
coreIdea: 吃飽的貓仍可能狩獵，因為「抓」與「吃」不是同一個開關。
cover:
  motif: cat/hunt
  palette: terracotta
metadata:
  observableSigns:
    - 壓低身體、搖動後臀
    - 盯視、潛行、撲抓
    - 帶回獵物或玩具
    - 隔窗看鳥時下巴顫動發聲
  possibleCauses:
    - 肉食性動物的覓食行為
    - 移動與聲音觸發
    - 遊戲與學習
  biologicalMechanism: 狩獵由盯視、潛行、撲抓、咬擊等可分開的動作組成，飢餓會影響各段的強度。
  environmentalFactors:
    - 能否外出
    - 食物種類
    - 獵物多寡
    - 每天的遊戲時間
  commonMisconceptions:
    - 餵飽就不會狩獵
    - 戴鈴鐺就能保護鳥類
  recommendedResponse:
    - 每天互動遊戲並讓貓抓到目標
    - 室內飼養或使用圍欄
    - 不用手當玩具
  seekVetWhen:
    - 吞下線、緞帶或玩具碎片：不要拉扯，立即就醫
    - 被野生動物咬傷
    - 突然失去玩耍興趣
relationships:
  - type: related
    targetId: cat-zoomies
    note: 缺少出口時的精力釋放
  - type: related
    targetId: cat-whiskers
    note: 近距離咬擊的觸覺導引
  - type: related
    targetId: cat-night-vision
    note: 昏暗中的捕食者
  - type: related
    label: 有限狀態機 Finite State Machine
    note: 盯視、潛行、撲抓可以畫成狀態與轉移
references:
  - title: Provision of High Meat Content Food and Object Play Reduce Predation of Wild Animals by Domestic Cats Felis catus
    authors: Cecchetti, Crowley, Goodwin, McDonald
    year: 2021
    source: Current Biology
    url: https://doi.org/10.1016/j.cub.2020.12.044
    verified: true
  - title: "The interaction of hunger and preying in the domestic cat (Felis catus): an adaptive hierarchy?"
    authors: R. E. Adamec
    year: 1976
    source: Behavioral Biology
    url: https://doi.org/10.1016/S0091-6773(76)92166-0
    verified: true
  - title: The influence of hunger on object play by adult domestic cats
    authors: Hall, Bradshaw
    year: 1998
    source: Applied Animal Behaviour Science
    url: https://doi.org/10.1016/S0168-1591(97)00136-6
    verified: true
  - title: "Object play in adult domestic cats: the roles of habituation and disinhibition"
    authors: Hall, Bradshaw, Robinson
    year: 2002
    source: Applied Animal Behaviour Science
    url: https://doi.org/10.1016/S0168-1591(02)00153-3
    verified: true
  - title: The small home ranges and large local ecological impacts of pet cats
    authors: Kays, Dunn, Parsons, McDonald et al.
    year: 2020
    source: Animal Conservation
    url: https://doi.org/10.1111/acv.12563
    verified: true
  - title: Why do cats..?
    authors: International Cat Care
    year: 2024
    source: International Cat Care
    url: https://icatcare.org/articles/why-do-cats
    verified: true
evidence:
  - level: supported
    claim: 高肉量飲食與每天 5 到 10 分鐘的遊戲，能減少貓帶回家的獵物。
    note: 一項英國研究中分別減少 36% 與 25%；帶回的獵物不等於全部獵物。
  - level: established
    claim: 貓隔著窗戶對鳥發出喀喀聲的原因，目前還不清楚。
  - level: myth
    claim: 只要餵飽，貓就不會狩獵。
    note: 飢餓會影響狩獵，但吃飽的貓仍會被移動的目標觸發。
lastReviewed: 2026-12-20
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

狩獵是一連串動作，不一定要因為餓才啟動。

## 最值得記住的重點

每天陪貓玩 5–10 分鐘，讓牠**最後抓到**，對牠與野生動物都有好處。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 撲上去前，屁股左右搖晃。
- 剛吃飽，又衝去抓逗貓棒。
- 把玩具或獵物帶到你面前。
- 隔著玻璃看鳥，發出喀喀的聲音。

## 為什麼會這樣

狩獵常常失敗。若等到很餓才開始，風險太大。因此「看到小東西快速移動」本身就足以啟動前幾個步驟。

把獵物帶回家的原因還沒有定論，可能是帶到安全的核心區域，也可能與母貓教小貓有關。

# 科學原理 {#science level=3}

## 狩獵的順序

```mermaid
flowchart LR
  A[尋找] --> B[盯視]
  B --> C[潛行]
  C --> D[撲抓]
  D --> E[咬擊]
  E --> F[進食]
  D -- 失敗 --> A
```

遊戲通常走到「撲抓」。只用雷射筆時，貓永遠抓不到東西，可能累積挫折，所以結束前讓牠抓到實體玩具較好。

## 怎麼讓玩具像獵物

| 獵物的特徵 | 玩法 |
| --- | --- |
| 會躲藏 | 讓玩具半藏在毯子下 |
| 會停頓 | 移動一下，停一下 |
| 會逃離 | 遠離貓移動，不要往貓臉上丟 |
| 大小像老鼠 | 選小型、有毛或羽毛的玩具 |

# 深入研究 {#research level=4}

## 研究發現

- Adamec（1976）研究飢餓與狩獵行為在貓身上的關係，是「兩者相關但可分開」這個觀點的經典來源。
- Hall 等人研究玩具特徵與飢餓對玩耍的影響，並探討貓為何對同一玩具失去興趣。
- Cecchetti 等人（2021）以設有對照組的試驗觀察英國家庭，比較帶回的獵物數：

| 做法 | 帶回獵物的變化 |
| --- | --- |
| 高肉量、無穀物食物 | −36% |
| 每天 5–10 分鐘物件遊戲 | −25% |
| 鮮豔的 Birdsbesafe 項圈套 | 鳥類 −42% |
| 鈴鐺 | 沒有明顯效果 |
| 益智餵食器 | +33% |

益智餵食器的結果出人意料，可能與貓不熟悉或吃得較少有關。室內貓使用它仍有豐富生活的價值。

## 對生態的影響

Kays 等人估計，會捕獵的寵物貓平均每月帶回約 3.5 隻獵物，影響集中在住家附近。單隻數字不大，但貓的密度很高。完全室內飼養或使用圍欄，是最有效的保護方式。

## 未解問題

隔窗發出的喀喀聲，是興奮、挫折或模仿，目前都沒有足夠證據。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「戴鈴鐺就好。」** 上述研究沒有發現明顯效果。

**「把獵物給你是在嫌你不會抓。」** 這是有趣的擬人說法，沒有證據。

## 安全提醒

繩子、緞帶與橡皮筋玩完要收好。線狀異物卡在腸道中屬於急症，看到線頭露出也**不要拉**，請直接就醫。

## 延伸問題

- 撲到眼前後，貓怎麼知道獵物在哪裡？請看 [[cat-whiskers|貓咪鬍鬚的功能]]。
