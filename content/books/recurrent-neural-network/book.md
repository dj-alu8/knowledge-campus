---
id: recurrent-neural-network
slug: recurrent-neural-network
title: "循環神經網路與 LSTM"
englishTitle: "Recurrent Neural Networks and LSTM"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/language-models, artificial-intelligence/deep-learning]
tags: ["RNN","LSTM","GRU","梯度消失","序列"]
difficulty: advanced
summary: "循環神經網路以同一組權重處理任意長度的序列；LSTM 用閘門控制要記住、忘記與輸出什麼，解決一般 RNN 記不久的問題。"
coreIdea: "一次讀一個輸入，把目前為止的重點濃縮在一個狀態裡，帶到下一步。"
cover: { motif: recursion, palette: terracotta }
metadata:
  constraints: ["必須依序計算，難以平行","很長的序列仍會遺忘","所有資訊都要擠進固定大小的狀態"]
  applications: ["語音辨識","時間序列預測","早期的機器翻譯","資源有限的裝置"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "每一步都是一個小型神經網路" }
  - { type: prerequisite, targetId: backpropagation, note: "沿時間展開後反向傳播" }
  - { type: related, targetId: word-embedding, note: "輸入通常是詞向量" }
  - { type: improvement, targetId: transformer, note: "以注意力取代逐步處理" }
  - { type: related, targetId: state-space-model, note: "同樣以固定大小的狀態讀序列" }
references:
  - { title: "Long Short-Term Memory", authors: "Sepp Hochreiter, Jürgen Schmidhuber", year: 1997, source: "Neural Computation 9(8), 1735–1780", url: "https://doi.org/10.1162/neco.1997.9.8.1735", verified: true }
  - { title: "Learning to Forget: Continual Prediction with LSTM", authors: "Felix A. Gers, Jürgen Schmidhuber, Fred Cummins", year: 2000, source: "Neural Computation 12(10), 2451–2471", url: "https://doi.org/10.1162/089976600300015015", verified: true }
  - { title: "Finding Structure in Time", authors: "Jeffrey L. Elman", year: 1990, source: "Cognitive Science 14(2), 179–211", url: "https://doi.org/10.1207/s15516709cog1402_1", verified: true }
  - { title: "Learning Long-Term Dependencies with Gradient Descent Is Difficult", authors: "Y. Bengio, P. Simard, P. Frasconi", year: 1994, source: "IEEE Transactions on Neural Networks 5(2), 157–166", url: "https://doi.org/10.1109/72.279181", verified: true }
  - { title: "Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation", authors: "Kyunghyun Cho et al.", year: 2014, source: "arXiv:1406.1078", url: "https://arxiv.org/abs/1406.1078", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

讀句子時，你會記得前面說了什麼。**循環神經網路**（RNN）也是這樣：每讀一個詞，就更新一份記憶，稱為**狀態**。

```mermaid
flowchart LR
  H0["h₀"] --> A["同一個單元"]
  X1["x₁"] --> A
  A --> B["同一個單元"]
  X2["x₂"] --> B
  B --> C["同一個單元"]
  X3["x₃"] --> C
  C --> H3["h₃"]
```

每一步使用**同一組權重**，所以句子多長都可以處理。

## 簡單範例

狀態的更新規則是 $h = \tanh(0.5\,h_{\text{前}} + x)$，輸入是 1, 0, 0, 0：

| 步 | 輸入 | 狀態 |
| :-: | :-: | :-: |
| 1 | 1 | 0.762 |
| 2 | 0 | 0.363 |
| 3 | 0 | 0.180 |
| 4 | 0 | 0.090 |

第一步的訊號很快就淡掉了。**LSTM** 就是為了改善這一點。

# 建立直覺 {#intuition level=2}

## 傳話遊戲與筆記本

一般 RNN 像傳話遊戲：每經過一個人，內容就變一點，十個人之後往往面目全非。

LSTM 則讓大家傳一本**筆記本**。每個人只做三個決定：

| 閘門 | 決定 |
| --- | --- |
| 遺忘閘 | 筆記本上的內容留多少？ |
| 輸入閘 | 要寫進多少新內容？ |
| 輸出閘 | 現在要唸出多少？ |

如果大家都選擇「全部留著、不寫新的」，第一個人的筆記就能原封不動傳到最後。

# 運作原理 {#how-it-works level=3}

## 一般的 RNN

$$
h_t = \tanh(W h_{t-1} + U x_t + b)
$$

## LSTM 的一步

三個閘門都由目前輸入與上一個輸出計算，經過 $\sigma$ 後介於 0 與 1：

$$
f_t = \sigma(\cdot), \quad i_t = \sigma(\cdot), \quad o_t = \sigma(\cdot)
$$

1. 準備候選內容 $\tilde{c}_t = \tanh(\cdot)$。
2. 更新筆記本：$c_t = f_t \, c_{t-1} + i_t \, \tilde{c}_t$。
3. 輸出：$h_t = o_t \tanh(c_t)$。

## 關鍵在加法

第 2 步是**相加**，不是每次都整個重算。只要 $f_t \approx 1$ 且 $i_t \approx 0$，$c$ 就幾乎不變。

讓輸入閘只在 $x = 1$ 時打開，用同樣的 1, 0, 0, 0 測試，$c$ 四步都約為 1，輸出都約為 0.762，沒有淡掉。

## 訓練：沿時間展開

把每一步攤開，就成了一個很深、但各層共用權重的網路，再使用[[backpropagation|反向傳播]]。

# 深入分析 {#deep-dive level=4}

## 梯度為什麼會消失或爆炸？

要讓第 1 步影響第 100 步的誤差，梯度必須連乘約 100 個因子：

| 每步的因子 | 乘 100 次 |
| :-: | :-: |
| 0.9 | 約 0.000027 |
| 1.0 | 1 |
| 1.1 | 約 13,781 |

小於 1 就**消失**，模型學不到久遠的關聯；大於 1 就**爆炸**，訓練失控。Bengio 等人在 1994 年分析過這個困難。

## LSTM 如何改善

沿著筆記本往回走，每步的因子主要是 $f_t$，由模型自己決定，可以維持在 1 附近。這樣能**緩解**消失，但並沒有完全消除。爆炸則常用**梯度裁剪**處理：太長就等比例縮短。

## 固定大小的瓶頸

不論句子有 5 個詞還是 500 個詞，都要濃縮成同樣大小的狀態。早期的翻譯模型因此在長句上表現變差，這正是**注意力**被提出的原因：讓模型回頭看原文，而不只靠最後的狀態。

## 與 Transformer 比較

| | RNN／LSTM | Transformer |
| --- | --- | --- |
| 訓練時可否平行 | 必須依序 | 可以 |
| 看到很遠的內容 | 要經過每一步 | 一步 |
| 運算量隨長度 $n$ | $O(n)$ | $O(n^2)$ |
| 產生下一個詞所需記憶 | 固定 | 隨長度增加 |

# 程式實作 {#implementation level=5}

## 只有一個數字的 RNN 與 LSTM

為了看清楚規則，狀態與輸入都只有一個數字。每個閘門的參數是 `(輸入權重, 上一輸出的權重, 偏差)`：

```python
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

def rnn(inputs, w=0.5, u=1.0):
    h, out = 0.0, []
    for x in inputs:
        h = math.tanh(w * h + u * x)
        out.append(h)
    return out

def lstm(inputs, forget, enter, output, content):
    """每個參數是 (輸入權重, 上一輸出的權重, 偏差)"""
    c = h = 0.0
    out = []
    for x in inputs:
        z = lambda p: p[0] * x + p[1] * h + p[2]
        f, i, o = sigmoid(z(forget)), sigmoid(z(enter)), sigmoid(z(output))
        c = f * c + i * math.tanh(z(content))             # 留下舊的，加上新的
        h = o * math.tanh(c)
        out.append(h)
    return out
```

```javascript
const sigmoid = (z) => 1 / (1 + Math.exp(-z))

function rnn(inputs, w = 0.5, u = 1) {
  let h = 0
  return inputs.map((x) => (h = Math.tanh(w * h + u * x)))
}

// 每個參數是 [輸入權重, 上一輸出的權重, 偏差]
function lstm(inputs, forget, enter, output, content) {
  let c = 0, h = 0
  return inputs.map((x) => {
    const z = (p) => p[0] * x + p[1] * h + p[2]
    const f = sigmoid(z(forget)), i = sigmoid(z(enter)), o = sigmoid(z(output))
    c = f * c + i * Math.tanh(z(content))                 // 留下舊的，加上新的
    h = o * Math.tanh(c)
    return h
  })
}
```

## 常見錯誤

1. **換一個新序列時沒有清空狀態。** 會混入上一段的內容。
2. **混淆 $c$ 與 $h$。** $c$ 是筆記本，$h$ 才是對外的輸出。
3. **忘記裁剪梯度。** 一次爆炸就可能毀掉整個模型。
4. **遺忘閘的偏差從 0 開始。** 一開始就丟掉一半記憶；常見做法是設為正數。

# 延伸學習 {#beyond level=6}

## 由來

- 1990 年 Elman 以簡單的循環網路研究語言的結構。
- 1997 年 Hochreiter 與 Schmidhuber 提出 LSTM。最初沒有遺忘閘，由 Gers 等人在 2000 年的論文加入。
- 2014 年 Cho 等人提出較精簡的單元，後來稱為 **GRU**，把閘門減少為兩個。

## 現在的位置

大型語言模型多半改用 [[transformer|Transformer]]。但「固定大小的狀態、逐步更新」的優點沒有消失，[[state-space-model|狀態空間模型]]重新採用了這個想法，並讓訓練可以平行。

## 接下來可以讀什麼？

- [[transformer|Transformer 與注意力機制]]。
- [[residual-network|殘差網路]]：同樣以加法讓梯度通過。
