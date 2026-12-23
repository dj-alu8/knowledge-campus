---
id: gradient-descent
slug: gradient-descent
title: "梯度下降"
englishTitle: "Gradient Descent"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning, artificial-intelligence/deep-learning]
tags: ["最佳化","學習率","隨機梯度下降","Adam"]
difficulty: beginner
summary: "訓練幾乎所有神經網路的方法：計算誤差對每個參數的斜率，然後往反方向調整一點點。"
coreIdea: "不知道最低點在哪裡，就每次朝最陡的下坡走一小步。"
cover: { motif: math/growth, palette: terracotta }
metadata:
  constraints: ["函數不是凸的時候，可能停在不是最好的地方","學習率需要調整"]
  applications: ["訓練神經網路","大規模線性與邏輯迴歸","一般的連續最佳化問題"]
  implementations: [python, javascript]
relationships:
  - { type: related, targetId: linear-regression, note: "可以用公式直接求解，適合拿來對照" }
  - { type: used-by, targetId: backpropagation, note: "負責算出神經網路的梯度" }
  - { type: used-by, targetId: logistic-regression, note: "沒有公式解，需要逐步逼近" }
  - { type: related, targetId: overfitting, note: "訓練太久也可能過度擬合" }
references:
  - { title: "A Stochastic Approximation Method", authors: "Herbert Robbins, Sutton Monro", year: 1951, source: "The Annals of Mathematical Statistics 22(3), 400–407", url: "https://doi.org/10.1214/aoms/1177729586", verified: true }
  - { title: "Adam: A Method for Stochastic Optimization", authors: "Diederik P. Kingma, Jimmy Ba", year: 2014, source: "arXiv:1412.6980", url: "https://arxiv.org/abs/1412.6980", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

很多問題可以寫成「找一組參數，讓某個函數最小」。**梯度**告訴我們：在目前的位置，往哪個方向上升最快。往**反方向**走一小步，函數值就會下降。重複很多次，就會接近低點。

$$
\theta \leftarrow \theta - \eta \, \nabla L(\theta)
$$

$\eta$ 是**學習率**，決定每一步走多大。

## 簡單範例

最小化 $f(x) = (x - 3)^2$，斜率是 $2(x - 3)$。從 $x = 0$ 開始，$\eta = 0.1$：

| 步數 | $x$ | 斜率 | 下一個 $x$ |
| :-: | :-: | :-: | :-: |
| 0 | 0 | −6 | 0.6 |
| 1 | 0.6 | −4.8 | 1.08 |
| 2 | 1.08 | −3.84 | 1.464 |

越接近 3，斜率越小，步伐也自動縮小。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你在濃霧的山上想下到谷底，只看得見腳邊。方法是：用腳感覺哪個方向最陡，往下踏一步，再感覺一次。

- 步伐太小：天黑了還在半山腰。
- 步伐太大：一腳跨過谷底，落在對面更高的地方，越走越遠。
- 走進小窪地：四周都是上坡，你以為到了，其實旁邊還有更深的山谷。

## 為什麼不直接算出答案？

[[linear-regression|線性迴歸]]有公式，但大多數模型沒有。神經網路可能有上億個參數，函數形狀也很複雜，能做的只有「從現在的位置往下走」。

# 運作原理 {#how-it-works level=3}

## 完整步驟

1. 選一個起點，通常是隨機的小數值。
2. 計算目前的誤差對每個參數的斜率。
3. 每個參數減去「學習率 × 自己的斜率」，**同時**更新。
4. 重複，直到誤差不再明顯下降。

## 每一步要看多少資料？

| 版本 | 每步使用 | 特色 |
| --- | --- | --- |
| 批次 | 全部資料 | 方向準確，但每步很貴 |
| 隨機（SGD） | 1 筆 | 很快，路徑搖晃 |
| 小批次 | 例如 32 或 256 筆 | 兩者折衷，也適合 GPU，最常用 |

看過一小批資料得到的梯度，平均而言等於真正的梯度，只是帶有雜訊。與其花很久算一次準確的方向，不如快速走很多步大致正確的路。

## 學習率的影響

同樣是 $f(x) = (x - 3)^2$，每一步都讓距離乘上 $1 - 2\eta$：

| $\eta$ | 每步的倍數 | 結果 |
| :-: | :-: | --- |
| 0.1 | 0.8 | 穩定接近 |
| 0.5 | 0 | 一步到位 |
| 0.9 | −0.8 | 左右擺盪，仍會接近 |
| 1.0 | −1 | 在 0 與 6 之間永遠來回 |
| 1.1 | −1.2 | 越來越遠 |

# 深入分析 {#deep-dive level=4}

## 為什麼反方向一定會下降？

在小範圍內，函數近似於平面：

$$
L(\theta + \delta) \approx L(\theta) + \nabla L(\theta) \cdot \delta
$$

長度固定時，內積在 $\delta$ 與梯度**方向相反**時最小。取 $\delta = -\eta \nabla L$，得到

$$
L(\theta - \eta \nabla L) \approx L(\theta) - \eta \, \lVert \nabla L \rVert^2
$$

只要梯度不為 0、$\eta$ 夠小，就一定下降。步伐太大時，這個近似不再成立，所以可能反而上升。

## 會不會卡住？

- 函數是**凸**的（只有一個碗底）：配合適當的學習率，會到達全域最小值。線性與邏輯迴歸屬於這種。
- 神經網路不是凸的：可能停在局部最低點、鞍點或平坦區。實務上常能找到夠好的解，但沒有一般性的保證。

## 狹長的山谷

若某個方向很陡、另一個很平，梯度會主要指向兩側，路徑在山壁之間來回彈跳。改善方法有：

- **特徵縮放**：讓各個輸入的範圍相近，山谷變得比較圓。
- **動量**：累積過去的方向，左右的擺盪互相抵銷，前進的方向持續加速。
- **Adam**：依每個參數過去梯度的大小，各自調整步伐。

## 隨機版本何時收斂？

Robbins 與 Monro 在 1951 年證明，對一類隨機逼近問題，步伐滿足 $\sum \eta_t = \infty$ 且 $\sum \eta_t^2 < \infty$ 就能收斂，例如 $\eta_t = 1/t$。直覺是：步伐的總和要大到能走到任何地方，又要縮小得夠快來平息雜訊。

# 程式實作 {#implementation level=5}

## 一般版本與配直線

```python
def descend(gradient, start, rate, steps):
    """gradient 接受參數清單並回傳同樣長度的斜率"""
    theta = list(start)
    for _ in range(steps):
        slopes = gradient(theta)      # 先全部算好
        theta = [t - rate * s for t, s in zip(theta, slopes)]
    return theta

def fit_line(xs, ys, rate=0.05, steps=2000):
    n = len(xs)
    def gradient(theta):
        w, b = theta
        errors = [w * x + b - y for x, y in zip(xs, ys)]
        return [2 / n * sum(e * x for e, x in zip(errors, xs)), 2 / n * sum(errors)]
    return descend(gradient, [0, 0], rate, steps)
```

```javascript
// gradient 接受參數陣列並回傳同樣長度的斜率
function descend(gradient, start, rate, steps) {
  let theta = [...start]
  for (let i = 0; i < steps; i++) {
    const slopes = gradient(theta)    // 先全部算好
    theta = theta.map((t, k) => t - rate * slopes[k])
  }
  return theta
}

function fitLine(xs, ys, rate = 0.05, steps = 2000) {
  const n = xs.length
  return descend(([w, b]) => {
    let dw = 0
    let db = 0
    xs.forEach((x, i) => {
      const error = w * x + b - ys[i]
      dw += 2 / n * error * x
      db += 2 / n * error
    })
    return [dw, db]
  }, [0, 0], rate, steps)
}
```

`fit_line` 以同樣的資料得到與公式相同的結果（斜率 1.4、截距 0.5）。

## 常見錯誤

1. **方向寫反。** 用加的會讓誤差越來越大。
2. **逐一更新參數。** 先改了 $w$ 再用新的 $w$ 算 $b$ 的梯度，就不是梯度下降了。先全部算好再更新。
3. **特徵沒有縮放。** 坪數與收入差上萬倍時，幾乎無法選出合適的學習率。
4. **誤差變成 `NaN`。** 通常代表學習率太大。

推導出來的梯度可以用數值檢查：$\frac{L(\theta + \epsilon) - L(\theta - \epsilon)}{2 \epsilon}$ 應該幾乎相同。

# 延伸學習 {#beyond level=6}

## 比較

| 方法 | 優點 | 缺點 |
| --- | --- | --- |
| 公式解 | 精確，不需調整 | 只有少數模型有，特徵多時很慢 |
| 梯度下降 | 適用範圍廣 | 要選學習率，步數多 |
| 牛頓法 | 步數很少 | 需要二階導數，參數多時太貴 |
| Adam | 通常不太需要調整 | 有時最後的測試表現不如仔細調整的 SGD |

## 接下來可以讀什麼？

- [[backpropagation|反向傳播]]：如何有效算出上億個參數的梯度。
- [[logistic-regression|邏輯迴歸]]：沒有公式解的簡單模型。
- [[overfitting|過度擬合]]：訓練誤差很低，不代表模型好。
