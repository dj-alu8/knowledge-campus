---
id: cat-hearing
slug: cat-hearing
title: 貓咪的聽覺範圍
englishTitle: The Hearing Range of Cats
type: physiology
collectionIds:
  - cat
categoryIds:
  - cat/senses
  - cat/anatomy
tags:
  - 聽覺
  - 超音波
  - 頻率
  - 耳廓
difficulty: intermediate
summary: 貓能聽見約 48 赫茲到 85,000 赫茲的聲音，遠高於人類的上限，並能轉動耳朵尋找聲源。
coreIdea: 貓不是聽得更大聲，而是聽得到更高的聲音。
cover:
  motif: bio/waves
  palette: sky
metadata:
  system: 聽覺系統
  function: 發現、辨認並定位聲音，包括小型獵物的高頻聲
  process:
    - 耳廓收集聲音
    - 鼓膜與聽小骨傳遞振動
    - 耳蝸把不同頻率轉成神經訊號
    - 大腦比較兩耳的差異來定位
  normalRange:
    - 約 48 Hz 到 85 kHz（以 70 dB SPL 測量）
  seekVetWhen:
    - 對熟悉的聲音沒有反應
    - 甩頭、抓耳、耳垢深色或有異味
    - 頭歪向一側、走路不穩
relationships:
  - type: related
    targetId: cat-ears-pupils
    note: 耳朵方向也是狀態訊號
  - type: related
    targetId: cat-purring
    note: 比較低頻的呼嚕聲
  - type: related
    targetId: cat-hunting-instinct
    note: 高頻聽覺對尋找小型獵物有用
  - type: related
    targetId: white-and-spotting
    note: 藍眼白貓的先天耳聾
  - type: related
    label: 頻率 Frequency
    note: 每秒振動次數，決定聲音的高低
references:
  - title: Hearing range of the domestic cat
    authors: Heffner, Heffner
    year: 1985
    source: Hearing Research
    url: https://doi.org/10.1016/0378-5955(85)90100-5
    verified: true
  - title: Pinna movements of the cat during sound localization
    authors: Populin, Yin
    year: 1998
    source: Journal of Neuroscience
    url: https://doi.org/10.1523/JNEUROSCI.18-11-04233.1998
    verified: true
  - title: Feline deafness
    authors: Ryugo, Menotti-Raymond
    year: 2012
    source: "Veterinary Clinics of North America: Small Animal Practice"
    url: https://doi.org/10.1016/j.cvsm.2012.08.008
    verified: true
  - title: Unilateral and bilateral congenital sensorineural deafness in client-owned pure-breed white cats
    authors: Cvejic, Steinberg, Kent, Fischer
    year: 2009
    source: Journal of Veterinary Internal Medicine
    url: https://doi.org/10.1111/j.1939-1676.2008.0262.x
    verified: true
evidence:
  - level: established
    claim: 貓能聽到約 85,000 赫茲的聲音，人類上限大約是 20,000 赫茲。
  - level: established
    claim: 貓的耳朵能分別轉向聲音來源，聽到聲音後約 25 毫秒就開始反應。
  - level: myth
    claim: 貓不理你是因為聽力不好。
    note: 健康的貓聽力非常好；沒有反應多半是選擇，不過突然改變應檢查耳朵。
lastReviewed: 2026-12-20
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 30 秒理解 {#thirty-seconds level=1}

## 一句話核心

貓聽得到很多我們完全聽不見的高音。

## 最值得記住的重點

人類上限約 20,000 赫茲，貓約 85,000 赫茲，相差兩個八度左右。

# 生活中的觀察 {#everyday level=2}

## 你可能看過

- 貓突然盯著牆角，你卻什麼也沒聽到。
- 一隻耳朵向前，另一隻轉向門口。
- 你還沒走到門前，牠已經在等。

## 為什麼會這樣

小型囓齒動物會用高頻聲音溝通。能聽到這些聲音的掠食者，就能找到躲在草叢中的獵物。

有些電器也會發出人耳聽不見的高頻聲。貓若總是避開某台機器，可以試著改變它的位置。

# 科學原理 {#science level=3}

## 頻率是什麼

**頻率**是每秒振動的次數，單位是赫茲（Hz）。頻率加倍，音高上升一個八度。

| 聲音 | 大約頻率 |
| --- | --- |
| 貓的呼嚕 | 20–30 Hz |
| 人類聽力範圍 | 20 Hz–20 kHz |
| 貓聽力範圍（70 dB SPL） | 48 Hz–85 kHz |

用對數計算貓的聽力跨越幾個八度：

$$\log_2\frac{85000}{48}\approx 10.8$$

同樣計算，人類約為 10 個八度。

呼嚕的基本頻率低於貓在一般音量下的聽力下限。不過呼嚕還含有較高的倍頻，也能由接觸感覺到震動。

## 怎麼知道聲音從哪裡來

```mermaid
flowchart TD
  A[聲音到達兩耳] --> B[時間差]
  A --> C[音量差]
  A --> D[耳廓造成的音色變化]
  B --> E[大腦估計方向]
  C --> E
  D --> E
```

耳廓能轉動，等於可以調整方向的收音器。

# 深入研究 {#research level=4}

## 研究發現

- **範圍**：Heffner 與 Heffner（1985）以行為訓練測得貓在 70 分貝時能聽見 48 Hz 到 85 kHz。這是常用的標準數值，但只測了**兩隻貓**，個體差異未知。
- **耳朵反射**：Populin 與 Yin（1998）記錄耳廓的動作，發現約 25 毫秒的短潛時反應。
- **耳聾**：Ryugo 與 Menotti-Raymond（2012）回顧貓的遺傳性耳聾；Cvejic 等人（2009）研究白貓的藍眼與耳聾。白色與藍眼提高風險，但不是每隻都聾。

## 例外與未解問題

- 貓為什麼需要高到 85 kHz，仍有討論。高頻有助於定位，也有助於聽見獵物。
- 年齡、耳部感染與噪音都會影響聽力，上述數值只代表健康的受試貓。

# 延伸閱讀 {#further-reading level=5}

## 常見迷思

**「貓聽力好，所以放音樂很傷耳朵。」** 一般音量沒有問題，但貓可能不喜歡突然的大聲。應提供可以離開的安靜房間。

## 照護提醒

不要把棉花棒伸進耳道，也不要自行點藥。頭歪、走路不穩或耳朵疼痛，請就醫。聽不見的貓應留在室內，並用手勢與震動溝通。

## 延伸問題

- 白貓為什麼比較容易聽不見？請看 [[white-and-spotting|白貓與白斑貓的基因]]。
- 耳朵往後是什麼意思？請看 [[cat-ears-pupils|貓咪耳朵與瞳孔的變化]]。
