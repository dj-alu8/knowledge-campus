---
id: cat-righting-reflex
slug: cat-righting-reflex
title: 貓咪的翻正反射
englishTitle: The Righting Reflex
type: physiology
collectionIds:
  - cat
categoryIds:
  - cat/anatomy
  - cat/senses
  - cat/health
tags:
  - 翻正反射
  - 平衡
  - 角動量
  - 墜樓
difficulty: advanced
summary: 貓能在沒有支撐的情況下於空中翻身，靠的是前後半身分開轉動。這個反射有極限，墜樓仍會造成嚴重傷害。
coreIdea: 腳朝下著地，不等於安全著地。
cover:
  motif: cat/righting
  palette: sky
metadata:
  system: 前庭系統與運動控制
  function: 墜落時讓頭與身體恢復腳朝下的姿勢
  process:
    - 內耳偵測方向
    - 頭先轉向地面
    - 前半身與後半身依序轉動
    - 四肢伸出，背部彎曲緩衝
  normalRange:
    - 研究中的小貓約在出生後 33 天具有成熟的翻正反射
  seekVetWhen:
    - 任何高處墜落之後都應立即就醫，即使貓還能走路
    - 呼吸急促、張口呼吸、口鼻出血、不能站立
    - 頭歪、轉圈或眼球快速擺動
relationships:
  - type: related
    targetId: cat-high-places
    note: 為什麼窗戶要有防護
  - type: related
    targetId: cat-whiskers
    note: 觸覺與平衡是不同系統
  - type: related
    label: 角動量守恆 Conservation of Angular Momentum
    note: 理解空中翻身的關鍵
references:
  - title: A dynamical explanation of the falling cat phenomenon
    authors: Kane, Scher
    year: 1969
    source: International Journal of Solids and Structures
    url: https://doi.org/10.1016/0020-7683(69)90086-9
    verified: true
  - title: Development of the air righting reflex in cats visually deprived since birth
    authors: Cremieux, Veraart, Wanet
    year: 1984
    source: Experimental Brain Research
    url: https://doi.org/10.1007/BF00235481
    verified: true
  - title: High-rise syndrome in cats
    authors: Whitney, Mehlhaff
    year: 1987
    source: Journal of the American Veterinary Medical Association
    url: https://doi.org/10.2460/javma.1987.191.11.1399
    verified: true
  - title: "Feline high-rise syndrome: 119 cases (1998-2001)"
    authors: Vnuk, Pirkić, Matičić, Radišić et al.
    year: 2004
    source: Journal of Feline Medicine and Surgery
    url: https://doi.org/10.1016/j.jfms.2003.07.001
    verified: true
evidence:
  - level: established
    claim: 貓在空中翻身時不需要外力，牠分開轉動前半身與後半身。
  - level: supported
    claim: 翻正反射主要依賴內耳的前庭系統。
    note: 視覺也提供資訊，但不是唯一條件。
  - level: myth
    claim: 貓有九條命，從高樓掉下來也沒事。
    note: 墜樓的貓常有骨折與胸部創傷；即使看起來正常也要立即就醫。
lastReviewed: 2026-12-20
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

貓把身體分成前後兩段，先轉一段，再轉另一段，就能在空中翻成腳朝下。

## 最值得記住的重點

> 翻正反射不是保護罩。貓從高處墜落後，即使還會走路，也要**立即就醫**。

請不要為了測試而讓貓掉落。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 貓從沙發滑下來，落地時腳已經朝下。
- 慢動作影片中，貓的頭先轉，身體才跟上。

## 為什麼會這樣

翻身需要時間。從桌面或櫃子落下時，時間很短：

| 高度 | 落下時間（忽略空氣阻力） |
| --- | --- |
| 0.3 m | 約 0.25 秒 |
| 1 m | 約 0.45 秒 |
| 3 m | 約 0.78 秒 |

因此，低處墜落也可能來不及翻身；高處來得及翻身，撞擊卻更大。

# 科學原理 {#science level=3}

## 看似違反物理的動作

在空中沒有東西可推，**角動量守恆**。若貓一開始沒有旋轉，總角動量是零，而且一直是零。牠怎麼還能轉身？

答案是貓**不是剛體**。前半身與後半身可以朝不同方向轉。

1. 前腳收起，前半身的轉動慣量變小；後腳伸直，後半身變大。
2. 前半身快速轉一大段，後半身只反向轉一小段。
3. 交換：前腳伸出，後腳收起。
4. 後半身轉一大段跟上，前半身只反向轉一小段。

```mermaid
flowchart TB
  S[背朝下，沒有旋轉] --> A[① 前腳收、後腳伸]
  A --> B[前半身轉一大段]
  B --> C[② 交換：前腳伸、後腳收]
  C --> D[後半身轉一大段跟上]
  D --> E[腳朝下，總角動量仍是零]
```

用式子表示，每個瞬間大致滿足：

$$I_1\omega_1 + I_2\omega_2 = 0$$

$I$ 是轉動慣量，$\omega$ 是角速度。總和是零，但身體最後的方向改變了。

## 誰告訴貓哪邊是下

內耳的**前庭系統**感受重力與旋轉，觸發一連串反射。視覺也會提供資訊。尾巴可以協助，但沒有尾巴的貓也能翻正。

# 深入研究 {#research level=4}

## 研究發現

- Kane 與 Scher（1969）以兩個可彎曲連接的圓柱建立力學模型，重現貓翻身的方式。真實的貓會同時使用彎曲與扭轉。
- Cremieux 等人（1984）觀察小貓的發育，翻正反射在約 33 天時成熟，主要由前庭系統支持。

## 高樓症候群

| 研究 | 病例 | 主要結果 |
| --- | --- | --- |
| Whitney 與 Mehlhaff（1987） | 132 隻 | 約 90% 有胸部創傷；37% 需要緊急治療 |
| Vnuk 等人（2004） | 119 例 | 存活率 96.5%；46.2% 四肢骨折；7 樓以上傷勢較重 |

## 「愈高愈安全」是真的嗎

這個說法來自早期病例中，某些高樓層的受傷數沒有繼續上升。問題是**倖存者偏差**：當場死亡的貓不會被送到醫院，也就不在資料裡。Vnuk 等人的結果則是七樓以上更嚴重。因此不能下這個結論。

## 例外與未解問題

- 動物翻身的精確策略會因個體與起始姿勢而不同。
- 肥胖、年老或內耳疾病可能讓翻正變差，定量資料仍有限。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「貓總能用腳著地。」** 高度太低、突然受驚或身體不適時都可能失敗。

**「用腳著地就不會受傷。」** 撞擊仍會傳到腿、胸部與下巴。

## 該做的事

替窗戶與陽台加裝牢固的防護網。若發生墜落，減少移動，放進硬底提籃，立即前往動物醫院。本書是一般衛教，不能取代診斷。

## 延伸問題

- 貓為什麼總往高處去？請看 [[cat-high-places|貓咪為什麼喜歡高處]]。
