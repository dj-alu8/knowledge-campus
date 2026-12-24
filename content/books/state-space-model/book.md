---
id: state-space-model
slug: state-space-model
title: "狀態空間模型與 Mamba"
englishTitle: "State Space Models and Mamba"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/language-models]
tags: ["SSM","Mamba","S4","線性時間","選擇性"]
difficulty: expert
summary: "狀態空間模型的運算量只隨長度線性成長。說明連續系統如何變成逐步更新、為什麼能平行訓練，以及 Mamba 加入的選擇性。"
coreIdea: "用固定大小的狀態一路讀過去，並讓每個輸入自己決定要寫入多少、忘掉多少。"
cover: { motif: math/growth, palette: night }
metadata:
  constraints: ["狀態大小固定，無法逐字保留所有前文","需要精確回頭查找時不如注意力","生態與工具不如 Transformer 成熟"]
  applications: ["很長的序列","語音與基因序列","與注意力混合的語言模型"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: recurrent-neural-network, note: "同樣以固定大小的狀態逐步更新" }
  - { type: alternative, targetId: transformer, note: "以注意力直接連接任兩個位置" }
  - { type: related, targetId: convolutional-neural-network, note: "訓練時可以寫成一個很長的卷積" }
references:
  - { title: "Efficiently Modeling Long Sequences with Structured State Spaces", authors: "Albert Gu, Karan Goel, Christopher Ré", year: 2021, source: "arXiv:2111.00396", url: "https://arxiv.org/abs/2111.00396", verified: true }
  - { title: "Mamba: Linear-Time Sequence Modeling with Selective State Spaces", authors: "Albert Gu, Tri Dao", year: 2023, source: "arXiv:2312.00752", url: "https://arxiv.org/abs/2312.00752", verified: true }
  - { title: "Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality", authors: "Tri Dao, Albert Gu", year: 2024, source: "arXiv:2405.21060", url: "https://arxiv.org/abs/2405.21060", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

[[transformer|Transformer]] 的注意力要兩兩比較，長度加倍，運算量變 4 倍。**狀態空間模型**（SSM）改成一路讀過去，只維持一個固定大小的**狀態**，長度加倍，運算量也只加倍。

**Mamba**（2023）是其中的代表，它讓模型能依內容選擇要記住什麼。

## 簡單範例

每一步狀態減半，再加上輸入的一半。輸入 1, 0, 0：

| 步 | 輸入 | 狀態 |
| :-: | :-: | :-: |
| 1 | 1 | 0.5 |
| 2 | 0 | 0.25 |
| 3 | 0 | 0.125 |

這和[[recurrent-neural-network|循環神經網路]]很像，差別在於更新是**線性**的，中間沒有 tanh。這讓訓練可以平行。

# 建立直覺 {#intuition level=2}

## 一個會漏水的水桶

水桶底部有個小洞，水會慢慢流掉。每次倒水進去，水位就上升。看水位就能大略知道最近倒了多少，越久以前的影響越小。

放很多個漏得快慢不同的水桶，就能同時記住近期細節與長期趨勢。

## Mamba 加上了開關

若水桶對每個字一視同仁，「嗯」「那個」這些贅詞也會把重點沖淡。Mamba 讓每個輸入控制**經過的時間 $\Delta$**：

| $\Delta$ | 意思 |
| --- | --- |
| 接近 0 | 時間幾乎沒動：不漏水也不進水，**略過**這個輸入 |
| 很大 | 舊的水幾乎漏光：**重設**，只留下新的輸入 |

# 運作原理 {#how-it-works level=3}

## 從連續到逐步

系統以微分方程描述：

$$
h'(t) = A\,h(t) + B\,x(t), \qquad y(t) = C\,h(t)
$$

假設輸入在每段 $\Delta$ 內固定不變，就能精確換算成逐步的更新：

$$
h_t = \bar{A}\,h_{t-1} + \bar{B}\,x_t, \qquad \bar{A} = e^{\Delta A}, \quad \bar{B} = A^{-1}(\bar{A} - I)B
$$

$A$ 是負的，所以 $\bar{A}$ 介於 0 與 1，正是水桶的漏水率。

## 逐步範例

$A = -1$、$B = C = 1$、$\Delta = \ln 2 \approx 0.693$：

- $\bar{A} = e^{-0.693} = 0.5$
- $\bar{B} = (0.5 - 1) / (-1) = 0.5$

就是第一章的例子。

## 選擇性

Mamba 讓 $\Delta$、$B$ 與 $C$ 都由目前的輸入計算。若第一個輸入是重要的 5，$\Delta$ 很大；後兩個是雜訊 9，$\Delta = 0$，狀態就會停在 5, 5, 5。

# 深入分析 {#deep-dive level=4}

## 為什麼能平行訓練？

係數固定時，把遞迴展開：

$$
y_t = \sum_{k=0}^{t} C \bar{A}^{k} \bar{B}\, x_{t-k}
$$

這就是一個與序列等長的卷積，可以用快速傅立葉轉換計算，S4 便是如此。

Mamba 的係數隨輸入改變，不能再寫成固定的卷積。但線性的更新仍可用**平行掃描**完成：兩步合併後，仍是同樣形式的一步。

$$
\bar{A}_2(\bar{A}_1 h + b_1) + b_2 = (\bar{A}_2\bar{A}_1)\,h + (\bar{A}_2 b_1 + b_2)
$$

合併滿足結合律，所以能像淘汰賽一樣分組進行。一般 RNN 中間有 tanh，就沒有這個性質。

## 三種方法比較

| | 訓練 | 長度 $n$ 的運算 | 產生時的記憶體 | 精確回查 |
| --- | :-: | :-: | :-: | :-: |
| RNN | 依序 | $O(n)$ | 固定 | 弱 |
| Transformer | 平行 | $O(n^2)$ | 隨長度增加 | 強 |
| Mamba | 平行 | $O(n)$ | 固定 | 較弱 |

## 其實沒有那麼不同

Mamba-2 的論文指出，某些形式的 SSM 與線性注意力在數學上等價，並據此設計出更快的版本。實務上也有模型交替使用兩種層，各取所長。

# 程式實作 {#implementation level=5}

## 逐步、卷積與合併

狀態只有一個數字。`scan` 逐步執行，每一步可以有自己的 $\Delta$；`convolve` 是係數固定時的等價寫法；`merge` 是平行掃描用的合併：

```python
import math

def discretize(a, b, delta):
    keep = math.exp(delta * a)                            # 留下多少
    return keep, (keep - 1) / a * b                       # 寫入多少

def scan(inputs, deltas, a=-1.0, b=1.0, c=1.0):
    h, out = 0.0, []
    for x, delta in zip(inputs, deltas):
        keep, write = discretize(a, b, delta)
        h = keep * h + write * x
        out.append(c * h)
    return out

def convolve(inputs, delta, a=-1.0, b=1.0, c=1.0):
    keep, write = discretize(a, b, delta)
    kernel = [c * keep ** k * write for k in range(len(inputs))]
    return [sum(kernel[k] * inputs[t - k] for k in range(t + 1)) for t in range(len(inputs))]

def merge(first, second):
    """把 h → a·h + b 的兩步合成一步"""
    return second[0] * first[0], second[0] * first[1] + second[1]
```

```javascript
function discretize(a, b, delta) {
  const keep = Math.exp(delta * a)                        // 留下多少
  return [keep, (keep - 1) / a * b]                       // 寫入多少
}

function scan(inputs, deltas, a = -1, b = 1, c = 1) {
  let h = 0
  return inputs.map((x, t) => {
    const [keep, write] = discretize(a, b, deltas[t])
    h = keep * h + write * x
    return c * h
  })
}

function convolve(inputs, delta, a = -1, b = 1, c = 1) {
  const [keep, write] = discretize(a, b, delta)
  const kernel = inputs.map((_, k) => c * keep ** k * write)
  return inputs.map((_, t) => kernel.slice(0, t + 1).reduce((sum, w, k) => sum + w * inputs[t - k], 0))
}

// 把 h → a·h + b 的兩步合成一步
function merge(first, second) {
  return [second[0] * first[0], second[0] * first[1] + second[1]]
}
```

## 常見錯誤

1. **$A$ 為正數。** 狀態會隨時間爆炸。
2. **以為線性表示能力不足。** 層與層之間仍有非線性函數。
3. **用卷積形式計算 Mamba。** 只有係數固定時才成立。

# 延伸學習 {#beyond level=6}

## 由來

狀態空間的描述方式來自控制理論。2021 年的 S4 讓它能有效處理很長的序列；2023 年的 Mamba 加入選擇性，論文中 30 億參數的語言模型表現可與兩倍大的 Transformer 相當；2024 年的 Mamba-2 說明了它與注意力的關係。

這類模型仍在快速發展，能否在最大規模取代 Transformer，目前沒有定論。

## 接下來可以讀什麼？

- [[recurrent-neural-network|循環神經網路與 LSTM]]：閘門與這裡的選擇性很相似。
- [[transformer|Transformer 與注意力機制]]。
