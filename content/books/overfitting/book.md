---
id: overfitting
slug: overfitting
title: "過度擬合與泛化"
englishTitle: "Overfitting and Generalization"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning]
tags: ["泛化","交叉驗證","正則化","偏差與變異"]
difficulty: beginner
summary: "模型太簡單抓不到規律，太複雜則連雜訊都學起來。用驗證資料判斷，並以正則化、更多資料或提早停止改善。"
coreIdea: "把練習題的答案背起來，不等於學會了；要用沒看過的題目才測得出來。"
cover: { motif: math/growth, palette: rose }
metadata:
  constraints: ["測試資料若反覆使用就不再客觀","未來資料的分布改變時，驗證結果也會失準"]
  applications: ["選擇模型與超參數","評估預測是否可信","決定要不要收集更多資料"]
  implementations: [python, javascript]
relationships:
  - { type: related, targetId: linear-regression, note: "多項式次數是最直觀的例子" }
  - { type: related, targetId: decision-tree, note: "以深度與剪枝控制" }
  - { type: related, targetId: k-nearest-neighbors, note: "以 k 的大小控制" }
  - { type: related, targetId: neural-network, note: "使用 dropout 與提早停止" }
references:
  - { title: "Neural Networks and the Bias/Variance Dilemma", authors: "Stuart Geman, Elie Bienenstock, René Doursat", year: 1992, source: "Neural Computation 4(1), 1–58", url: "https://doi.org/10.1162/neco.1992.4.1.1", verified: true }
  - { title: "Cross-Validatory Choice and Assessment of Statistical Predictions", authors: "M. Stone", year: 1974, source: "Journal of the Royal Statistical Society: Series B 36(2), 111–133", url: "https://doi.org/10.1111/j.2517-6161.1974.tb00994.x", verified: true }
  - { title: "Dropout: A Simple Way to Prevent Neural Networks from Overfitting", authors: "Nitish Srivastava et al.", year: 2014, source: "Journal of Machine Learning Research 15, 1929–1958", url: "https://jmlr.org/papers/v15/srivastava14a.html", verified: true }
  - { title: "The Elements of Statistical Learning, 2nd edition", authors: "Trevor Hastie, Robert Tibshirani, Jerome Friedman", year: 2009, source: "Springer", url: "https://hastie.su.domains/ElemStatLearn/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

機器學習的目標不是在**看過的**資料上表現好，而是在**沒看過的**資料上也好，後者稱為**泛化**。

- **擬合不足**：模型太簡單，連訓練資料都預測不好。
- **過度擬合**：訓練資料幾乎全對，新資料卻錯得離譜。

## 簡單範例

六個點大致落在 $y = x$ 上，帶有一點誤差：

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| $y$ | 0.2 | 0.8 | 2.3 | 2.7 | 4.2 | 4.9 |

用兩種模型預測 $x = 6$（真實規律是 6）：

| 模型 | 訓練誤差 | $x = 6$ 的預測 |
| --- | :-: | :-: |
| 直線 | 很小 | 5.93 |
| 五次多項式 | **0** | **−9.5** |

五次多項式通過每一個點，看似完美，實際上學到的是誤差。

# 建立直覺 {#intuition level=2}

## 生活化比喻

準備考試有兩種人。一種把考古題的答案全背下來，考古題滿分，換個數字就不會了。另一種理解觀念，考古題偶爾錯一題，但新題目也答得出來。

只看考古題的分數，你會選錯人。

## 三份資料，三種用途

| 資料 | 用途 | 像是 |
| --- | --- | --- |
| 訓練 | 學習參數 | 課本習題 |
| 驗證 | 選模型、調整設定 | 模擬考 |
| 測試 | 最後評估一次 | 正式考試 |

測試資料只能用一次。若你看了成績再回去調整，它就變成另一份模擬考了。

# 運作原理 {#how-it-works level=3}

## 學習曲線

隨著模型越來越複雜，或訓練時間越來越長：

| 模型複雜度 | 訓練誤差 | 驗證誤差 | 狀態 |
| --- | :-: | :-: | --- |
| 太低 | 高 | 高 | 擬合不足 |
| 適中 | 低 | **最低** | 剛好 |
| 太高 | 接近 0 | 上升 | 過度擬合 |

驗證誤差由下降轉為上升的地方，就是該停下來的位置。

## 交叉驗證

資料不多時，只切一份驗證資料，結果很看運氣。**k 折交叉驗證**讓每筆資料都輪流當一次驗證：

1. 把資料分成 $k$ 份。
2. 每次以其中一份驗證、其餘訓練，共做 $k$ 次。
3. 取平均誤差。

對前面的六個點做「留一」驗證（$k = 6$），直線的平均平方誤差約為 0.09，通過其餘五點的多項式則高達 24 左右。不需要新資料，就能看出誰在硬背。

## 如何改善過度擬合？

- **更多資料**：通常最有效。
- **較簡單的模型**：減少參數或限制深度。
- **正則化**：在誤差之外，加上對大係數的懲罰。
- **提早停止**：驗證誤差不再下降就停。
- **dropout**：訓練神經網路時隨機關閉一部分神經元，避免彼此過度依賴。
- **資料增強**：把圖片翻轉、裁切，產生合理的變化。

# 深入分析 {#deep-dive level=4}

## 偏差與變異

假設真實關係是 $y = f(x) + \varepsilon$，雜訊的變異數為 $\sigma^2$。想像用很多批不同的訓練資料各訓練一次，某一點的預期平方誤差可以拆成三項：

$$
\mathbb{E}\bigl[(y - \hat{f}(x))^2\bigr]
= \underbrace{\bigl(\mathbb{E}[\hat{f}(x)] - f(x)\bigr)^2}_{\text{bias}^2}
+ \underbrace{\mathbb{E}\bigl[(\hat{f}(x) - \mathbb{E}[\hat{f}(x)])^2\bigr]}_{\text{variance}}
+ \sigma^2
$$

- **偏差**（bias）：平均來說偏離真相多少，太簡單的模型偏差大。
- **變異**（variance）：換一批資料，預測會變動多少，太複雜的模型變異大。
- $\sigma^2$：任何模型都無法消除。

兩者常常此消彼長，目標是總和最小，而不是其中一項為 0。

## 參數多一定過度擬合嗎？

不一定。現代神經網路的參數往往多於訓練資料，卻仍能泛化。有些情況下，模型大到能完全背下資料之後，測試誤差反而再度下降，稱為**雙重下降**。原因仍是活躍的研究主題。所以判斷的依據始終是驗證資料，而不是參數數量。

## 正則化的形式

$$
\text{loss} = \text{error} + \lambda \sum_j w_j^2
$$

$\lambda$ 越大，係數被壓得越小、模型越平滑。$\lambda$ 用驗證資料挑選。

# 程式實作 {#implementation level=5}

## 比較兩種模型

`interpolate` 是通過所有點的多項式（拉格朗日插值），`line` 是[[linear-regression|最小平方直線]]：

```python
def line(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return lambda x: my + w * (x - mx)

def interpolate(xs, ys):
    """通過每一個點的多項式"""
    def predict(x):
        total = 0
        for i, xi in enumerate(xs):
            term = ys[i]
            for j, xj in enumerate(xs):
                if i != j:
                    term *= (x - xj) / (xi - xj)
            total += term
        return total
    return predict

def cross_validate(fit, xs, ys, k):
    """k 折交叉驗證的平均平方誤差"""
    total = 0
    for fold in range(k):
        train = [i for i in range(len(xs)) if i % k != fold]
        model = fit([xs[i] for i in train], [ys[i] for i in train])
        total += sum((model(xs[i]) - ys[i]) ** 2 for i in range(fold, len(xs), k))
    return total / len(xs)
```

```javascript
function line(xs, ys) {
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length
  const mx = mean(xs)
  const my = mean(ys)
  const sxy = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0)
  const sxx = xs.reduce((sum, x) => sum + (x - mx) ** 2, 0)
  return (x) => my + sxy / sxx * (x - mx)
}

// 通過每一個點的多項式
function interpolate(xs, ys) {
  return (x) => xs.reduce((total, xi, i) =>
    total + xs.reduce((term, xj, j) => (i === j ? term : term * (x - xj) / (xi - xj)), ys[i]), 0)
}

// k 折交叉驗證的平均平方誤差
function crossValidate(fit, xs, ys, k) {
  let total = 0
  for (let fold = 0; fold < k; fold++) {
    const keep = (_, i) => i % k !== fold
    const model = fit(xs.filter(keep), ys.filter(keep))
    for (let i = fold; i < xs.length; i += k) total += (model(xs[i]) - ys[i]) ** 2
  }
  return total / xs.length
}
```

## 常見錯誤

1. **資料洩漏。** 先用全部資料做縮放或挑選特徵，再切分，驗證分數會高得不真實。
2. **同一個人的資料同時出現在訓練與測試。** 例如同一位病人的多張影像，應該整組切在同一邊。
3. **時間序列隨機切分。** 等於用未來預測過去。要用較早的訓練、較晚的驗證。
4. **試了一百種設定，只回報最好的那個驗證分數。** 其中一部分只是運氣。

# 延伸學習 {#beyond level=6}

## 診斷表

| 訓練誤差 | 驗證誤差 | 可能原因 | 先試什麼 |
| :-: | :-: | --- | --- |
| 高 | 高 | 擬合不足 | 較複雜的模型、更好的特徵 |
| 低 | 高 | 過度擬合 | 更多資料、正則化 |
| 低 | 低 | 良好 | 以測試資料確認一次 |
| 高 | 低 | 不尋常 | 檢查切分方式或資料洩漏 |

## 不只發生在機器

用過去十年的股價找出「完美」的投資規則，或看了幾個成功案例就歸納出成功法則，都是過度擬合。

## 接下來可以讀什麼？

- [[decision-tree|決策樹]]：最容易觀察過度擬合的模型。
- [[neural-network|神經網路]]：參數很多，特別需要驗證。
