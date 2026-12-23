---
id: neural-network
slug: neural-network
title: "神經網路"
englishTitle: "Neural Networks"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/deep-learning]
tags: ["感知器","激活函數","ReLU","前向傳播"]
difficulty: beginner
summary: "從一個神經元開始，看它為什麼解不出 XOR，以及為什麼加上一層與非線性函數就可以。"
coreIdea: "很多個簡單的加權總和，中間夾著一個轉折，疊起來就能描述複雜的關係。"
cover: { motif: graph/network, palette: plum }
metadata:
  constraints: ["需要較多資料與運算","難以解釋為什麼得到某個答案","對沒見過的情形可能充滿自信地出錯"]
  applications: ["影像與語音辨識","語言模型","推薦系統","科學模擬的近似"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: logistic-regression, note: "一個神經元就相當於一個邏輯迴歸" }
  - { type: used-by, targetId: backpropagation, note: "計算每個權重該如何調整" }
  - { type: used-by, targetId: convolutional-neural-network, note: "針對圖片設計的結構" }
  - { type: used-by, targetId: transformer, note: "針對序列設計的結構" }
  - { type: related, targetId: overfitting, note: "參數很多，需要驗證與正則化" }
references:
  - { title: "The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain", authors: "F. Rosenblatt", year: 1958, source: "Psychological Review 65(6), 386–408", url: "https://doi.org/10.1037/h0042519", verified: true }
  - { title: "Approximation by Superpositions of a Sigmoidal Function", authors: "G. Cybenko", year: 1989, source: "Mathematics of Control, Signals, and Systems 2(4), 303–314", url: "https://doi.org/10.1007/BF02551274", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

一個**神經元**做兩件事：

1. 把輸入各自乘上權重再加總：$z = w_1 x_1 + w_2 x_2 + b$。
2. 通過一個**激活函數**：$a = \phi(z)$。

把許多神經元排成一層，再把一層的輸出接到下一層的輸入，就是神經網路：

```mermaid
flowchart LR
  x1(("x1")) --> h1(("h1"))
  x1 --> h2(("h2"))
  x2(("x2")) --> h1
  x2 --> h2
  h1 --> y(("y"))
  h2 --> y
```

**學習**就是調整所有的 $w$ 與 $b$，讓輸出接近正確答案。

## 常見的激活函數

| 名稱 | 公式 | 常用在 |
| --- | --- | --- |
| ReLU | $\max(0, z)$ | 中間層 |
| sigmoid | $1 / (1 + e^{-z})$ | 輸出一個機率 |
| softmax | 轉成總和為 1 | 輸出多個類別的機率 |

名稱雖然來自生物，但它是數學模型，不是大腦的模擬。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像一個評審團。第一層的評審各自只看一件小事：「有沒有尖耳朵？」「有沒有鬍鬚？」。第二層的評審不看原始圖片，只聽第一層的意見，判斷「像不像貓臉」。最後一位綜合所有意見，做出結論。

沒有人事先規定誰負責看什麼。訓練過程中，每位評審會自己找到對結論有幫助的觀察角度。實際學到的特徵也未必像這樣容易命名。

## 為什麼需要激活函數？

如果只有加權總和，兩層疊起來是

$$
W_2 (W_1 x) = (W_2 W_1) x
$$

仍然只是一次加權總和，疊一百層也等於一層。激活函數在中間加入**轉折**，多層才有意義。

# 運作原理 {#how-it-works level=3}

## 一個神經元做不到 XOR

XOR 的規則是「兩個輸入不同時輸出 1」。把四種情形畫在平面上：

| $x_1$ | $x_2$ | XOR |
| :-: | :-: | :-: |
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

一個神經元只能畫一條直線，而沒有任何直線能把 (0,1)、(1,0) 與 (0,0)、(1,1) 分開。

## 加一層就可以

兩個 ReLU 神經元加上一個輸出：

$$
h_1 = \max(0,\, x_1 + x_2), \quad
h_2 = \max(0,\, x_1 + x_2 - 1), \quad
y = h_1 - 2 h_2
$$

| 輸入 | $h_1$ | $h_2$ | $y$ |
| :-: | :-: | :-: | :-: |
| 0, 0 | 0 | 0 | 0 |
| 0, 1 | 1 | 0 | 1 |
| 1, 0 | 1 | 0 | 1 |
| 1, 1 | 2 | 1 | 0 |

中間層把資料重新排列，讓最後一層只需要畫一條直線。這就是深度學習的核心想法：**逐層把資料轉換成更容易判斷的樣子**。

## 參數有多少？

辨識 28×28 手寫數字，中間層 128 個神經元、輸出 10 類：

- 第一層：$784 \times 128 + 128 = 100{,}480$
- 第二層：$128 \times 10 + 10 = 1{,}290$
- 合計 **101,770**

# 深入分析 {#deep-dive level=4}

## 為什麼一條直線分不開 XOR？

假設存在 $w_1, w_2, b$，使 $w_1 x_1 + w_2 x_2 + b > 0$ 恰好對應輸出 1：

$$
b \le 0, \quad w_1 + b > 0, \quad w_2 + b > 0, \quad w_1 + w_2 + b \le 0
$$

中間兩式相加得 $w_1 + w_2 + 2b > 0$，即 $w_1 + w_2 + b > -b \ge 0$，與最後一式矛盾。

## 能表達多複雜的函數？

Cybenko 在 1989 年證明：只要一個中間層、足夠多的 sigmoid 神經元，就能在有限範圍內以任意精度逼近任何連續函數。這稱為**萬能逼近定理**。

它只保證「存在這樣的權重」，沒有說需要多少神經元，也沒有說訓練一定找得到，更不保證能泛化。

## 為什麼要很多層？

有些函數用較深的網路只需要少量神經元，用淺的網路則要多得驚人。深度也讓後面的層重複使用前面學到的特徵。

## 深度帶來的困難

- **梯度消失**：sigmoid 的斜率最多 0.25，連乘很多層後幾乎變成 0，前面的層學不動。ReLU 在正的一側斜率是 1，減輕了這個問題。
- **初始值**：全部設為 0 時，同一層的神經元永遠一模一樣，必須以隨機的小數值開始。

# 程式實作 {#implementation level=5}

## 前向傳播

每一層以「權重矩陣、偏差」表示。最後一層不加激活函數：

```python
def relu(z):
    return max(0, z)

def forward(layers, x):
    """layers 為 [(權重矩陣, 偏差), …]"""
    for i, (weights, bias) in enumerate(layers):
        z = [sum(w * v for w, v in zip(row, x)) + b for row, b in zip(weights, bias)]
        x = z if i == len(layers) - 1 else [relu(v) for v in z]
    return x

XOR = [([[1, 1], [1, 1]], [0, -1]),    # h1, h2
       ([[1, -2]], [0])]               # y

def perceptron(data, rounds=100):
    """學會時回傳 (w1, w2, b)，否則回傳 None"""
    w1 = w2 = b = 0
    for _ in range(rounds):
        mistakes = 0
        for (x1, x2), target in data:
            error = target - (1 if w1 * x1 + w2 * x2 + b > 0 else 0)
            if error:
                mistakes += 1
                w1, w2, b = w1 + error * x1, w2 + error * x2, b + error
        if mistakes == 0:
            return w1, w2, b
    return None

def parameter_count(sizes):
    return sum(a * b + b for a, b in zip(sizes, sizes[1:]))
```

```javascript
const relu = (z) => Math.max(0, z)

// layers 為 [[權重矩陣, 偏差], …]
function forward(layers, x) {
  layers.forEach(([weights, bias], i) => {
    const z = weights.map((row, r) => row.reduce((sum, w, c) => sum + w * x[c], bias[r]))
    x = i === layers.length - 1 ? z : z.map(relu)
  })
  return x
}

const XOR = [
  [[[1, 1], [1, 1]], [0, -1]],         // h1, h2
  [[[1, -2]], [0]],                    // y
]

// 學會時回傳 [w1, w2, b]，否則回傳 null
function perceptron(data, rounds = 100) {
  let [w1, w2, b] = [0, 0, 0]
  for (let r = 0; r < rounds; r++) {
    let mistakes = 0
    for (const [[x1, x2], target] of data) {
      const error = target - (w1 * x1 + w2 * x2 + b > 0 ? 1 : 0)
      if (!error) continue
      mistakes++
      w1 += error * x1
      w2 += error * x2
      b += error
    }
    if (mistakes === 0) return [w1, w2, b]
  }
  return null
}

const parameterCount = (sizes) => sizes.slice(1).reduce((sum, b, i) => sum + sizes[i] * b + b, 0)
```

`perceptron` 是 1958 年感知器的學習規則：錯了就往正確的方向調整。資料能用直線分開時（例如 AND）它一定會學會；XOR 則永遠學不會。

## 常見錯誤

1. **忘記激活函數。** 再多層也等於一層。
2. **輸入沒有縮放。** 數值太大會讓訓練不穩定。
3. **在輸出層誤用 ReLU。** 就無法輸出負值。
4. **全部權重從 0 開始。**

# 延伸學習 {#beyond level=6}

## 常見的結構

| 結構 | 適合 | 關鍵想法 |
| --- | --- | --- |
| 全連接 | 表格資料、最後的判斷 | 每個輸入都連到每個神經元 |
| [[convolutional-neural-network|卷積]] | 圖片 | 同一組小濾鏡掃過整張圖 |
| 循環 | 序列 | 保留前面的狀態 |
| [[transformer|Transformer]] | 文字與許多其他資料 | 每個位置都能直接參考其他位置 |

## 不一定需要它

資料只有幾百筆，或是一般的表格資料時，[[decision-tree|隨機森林]]或[[logistic-regression|邏輯迴歸]]往往更快、更容易解釋，結果也不差。

## 接下來可以讀什麼？

[[backpropagation|反向傳播]]：這些權重到底是怎麼學出來的。
