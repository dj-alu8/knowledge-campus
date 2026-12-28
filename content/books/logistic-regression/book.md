---
id: logistic-regression
slug: logistic-regression
title: "邏輯迴歸"
englishTitle: "Logistic Regression"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning]
tags: ["分類","機率","sigmoid","交叉熵"]
difficulty: beginner
summary: "名字叫迴歸，做的是分類。它輸出機率、係數容易解釋，也是神經網路中一個神經元的原型。"
coreIdea: "先算出一個分數，再把它壓進 0 到 1 之間，當作「是」的機率。"
cover: { motif: math/growth, palette: plum }
metadata:
  constraints: ["分界只能是直線或平面","資料可以完美分開時，權重會無限變大"]
  designParadigm: ["監督式學習","最大概似"]
  applications: ["垃圾郵件判斷","醫療風險評估","廣告點擊預測"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linear-regression, note: "分數就是線性組合" }
  - { type: prerequisite, targetId: gradient-descent, note: "需要逐步求解" }
  - { type: used-by, targetId: neural-network, note: "把很多個疊起來就是神經網路" }
  - { type: alternative, targetId: decision-tree, note: "以一連串的問題分類" }
  - { type: related, targetId: bayes-theorem, note: 對數勝算為什麼可以相加 }
references:
  - { title: "The Regression Analysis of Binary Sequences", authors: "D. R. Cox", year: 1958, source: "Journal of the Royal Statistical Society: Series B 20(2), 215–232", url: "https://doi.org/10.1111/j.2517-6161.1958.tb00292.x", verified: true }
  - { title: "The Elements of Statistical Learning, 2nd edition", authors: "Trevor Hastie, Robert Tibshirani, Jerome Friedman", year: 2009, source: "Springer", url: "https://hastie.su.domains/ElemStatLearn/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

想預測「會不會及格」，答案只有是或否。直接套用[[linear-regression|線性迴歸]]，可能得到 1.3 或 −0.2，無法當成機率。

邏輯迴歸先算出分數 $z = wx + b$，再用 **sigmoid** 函數壓到 0 與 1 之間：

$$
p = \sigma(z) = \frac{1}{1 + e^{-z}}
$$

| $z$ | −4 | −2 | 0 | 2 | 4 |
| --- | :-: | :-: | :-: | :-: | :-: |
| $\sigma(z)$ | 0.018 | 0.119 | 0.5 | 0.881 | 0.982 |

$p$ 就是「是」的機率。通常以 0.5 為界：$p \ge 0.5$ 判斷為是，剛好對應 $z \ge 0$。

## 簡單範例

讀書 1 到 6 小時的六個人，結果依序是：否、否、**是**、**否**、是、是。3 小時的人及格，4 小時的卻沒有，因此沒有任何界線能全部分對。邏輯迴歸不強求，而是給出平滑上升的機率，分界落在 3.5 小時。

# 建立直覺 {#intuition level=2}

## 生活化比喻

醫生看診時，心裡有一張計分表：發燒加 2 分、咳嗽加 1 分、打過疫苗減 3 分。總分越高越可能是流感，但不會說「你有 137% 的機率得病」。分數高到一定程度，只是從「很可能」變成「幾乎確定」。sigmoid 就是把總分換成這種說法。

## 係數的意思

「機率」不好直接相加，但**勝算**（是與否的比例）可以：

$$
\ln \frac{p}{1 - p} = wx + b
$$

$x$ 每增加 1，勝算就乘上 $e^w$。例如 $w = 0.7$ 時，勝算約變成 2 倍。這讓邏輯迴歸在醫學與社會科學中特別受歡迎。

# 運作原理 {#how-it-works level=3}

## 如何衡量好壞？

使用**交叉熵**，也稱對數損失。真實答案為 $y$（0 或 1）時：

$$
L = -\bigl[\, y \ln p + (1 - y) \ln (1 - p) \,\bigr]
$$

| 真實答案 | 預測 $p$ | 損失 |
| :-: | :-: | :-: |
| 是 | 0.9 | 0.105 |
| 是 | 0.5 | 0.693 |
| 是 | 0.01 | 4.605 |

有把握卻錯得離譜，會受到很重的懲罰。

## 訓練

沒有公式解，所以用[[gradient-descent|梯度下降]]。梯度非常簡潔：

$$
\frac{\partial L}{\partial w} = (p - y)\, x,
\qquad
\frac{\partial L}{\partial b} = p - y
$$

也就是「預測多了多少」乘上輸入。預測太高就往下調，太低就往上調，剛好就不動。

# 深入分析 {#deep-dive level=4}

## 梯度為什麼這麼簡潔？

sigmoid 的導數是 $\sigma'(z) = p(1 - p)$。以連鎖律計算：

$$
\frac{\partial L}{\partial z}
= \left( -\frac{y}{p} + \frac{1 - y}{1 - p} \right) p (1 - p)
= -y(1 - p) + (1 - y) p
= p - y
$$

分母恰好消掉。

## 為什麼不用平方誤差？

- 平方誤差的梯度多了一個 $p(1-p)$。當預測是 0.0001 而答案是「是」，這一項幾乎為 0，明明錯得離譜卻學不動。
- 搭配 sigmoid 時，平方誤差不是凸函數。交叉熵是凸的，沒有局部最低點的問題。

交叉熵也不是任意選的：把所有資料的機率相乘再取負對數，正好就是它。最小化交叉熵等於**最大概似估計**。

## 資料完美分開時

若有一條界線能把兩類全部分對，把 $w$ 放大一倍只會讓每個預測更有把握、損失更低，因此永遠沒有最佳解，權重會不斷增加。加上正則化就能解決。

## 只看正確率會被騙

若 1% 的人患病，一律回答「沒病」就有 99% 的正確率。應同時看：

- **精確率**：說「是」的裡面，有多少真的是。
- **召回率**：真的是的裡面，抓到了多少。

門檻也不必是 0.5。漏診代價很高時，可以降低門檻。

# 程式實作 {#implementation level=5}

## 單一特徵的實作

```python
import math

def sigmoid(z):
    if z >= 0:
        return 1 / (1 + math.exp(-z))
    return math.exp(z) / (1 + math.exp(z))       # 避免溢位

def log_loss(y, p):
    return -math.log(p) if y else -math.log(1 - p)

def train(xs, ys, rate=0.1, steps=5000):
    """回傳 (w, b)"""
    w = b = 0.0
    n = len(xs)
    for _ in range(steps):
        errors = [sigmoid(w * x + b) - y for x, y in zip(xs, ys)]   # p - y
        w, b = (w - rate * sum(e * x for e, x in zip(errors, xs)) / n,
                b - rate * sum(errors) / n)
    return w, b
```

```javascript
function sigmoid(z) {
  if (z >= 0) return 1 / (1 + Math.exp(-z))
  return Math.exp(z) / (1 + Math.exp(z))         // 避免溢位
}

const logLoss = (y, p) => (y ? -Math.log(p) : -Math.log(1 - p))

// 回傳 [w, b]
function train(xs, ys, rate = 0.1, steps = 5000) {
  let w = 0
  let b = 0
  const n = xs.length
  for (let s = 0; s < steps; s++) {
    let dw = 0
    let db = 0
    xs.forEach((x, i) => {
      const error = sigmoid(w * x + b) - ys[i]   // p - y
      dw += error * x / n
      db += error / n
    })
    w -= rate * dw
    b -= rate * db
  }
  return [w, b]
}
```

對六個人的資料，分界 $-b / w$ 正好是 3.5。

## 常見錯誤

1. **`exp` 溢位。** $z$ 是很大的負數時，$e^{-z}$ 會超出範圍。上面依正負分開計算。
2. **對 0 取對數。** 計算損失前先把 $p$ 限制在很小的範圍內，例如 $10^{-12}$ 到 $1 - 10^{-12}$。
3. **把輸出當成一定可靠的機率。** 訓練資料的比例若與實際不同，機率就需要重新校正。

# 延伸學習 {#beyond level=6}

## 比較

| 方法 | 分界 | 可解釋性 |
| --- | --- | --- |
| 邏輯迴歸 | 直線或平面 | 高，係數有明確意義 |
| [[decision-tree|決策樹]] | 與座標軸平行的階梯 | 高，可以畫成流程 |
| [[k-nearest-neighbors|k 近鄰]] | 任意形狀 | 靠舉例說明 |
| [[neural-network|神經網路]] | 任意形狀 | 低 |

## 超過兩類

把 sigmoid 換成 **softmax**，每一類各算一個分數，再轉成總和為 1 的機率。大多數分類用的神經網路，最後一層就是這個。

## 接下來可以讀什麼？

[[neural-network|神經網路]]：把很多個邏輯迴歸接在一起，就能畫出彎曲的分界。
