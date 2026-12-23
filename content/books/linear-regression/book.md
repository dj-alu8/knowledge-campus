---
id: linear-regression
slug: linear-regression
title: "線性迴歸"
englishTitle: "Linear Regression"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning]
tags: ["最小平方法","監督式學習","迴歸"]
difficulty: beginner
summary: "最簡單的預測模型：用幾個係數描述輸入與輸出的關係。它有公式解，也容易解釋，是認識機器學習的起點。"
coreIdea: "找一條直線，讓它與所有資料點的垂直距離平方和最小。"
cover: { motif: math/growth, palette: moss }
metadata:
  timeComplexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }
  spaceComplexity: "O(1)"
  complexityAssumptions: "單一特徵、使用公式解"
  input: "成對的數值資料"
  output: "斜率與截距"
  constraints: ["只能描述直線關係","少數離群值就能大幅拉動結果","相關不代表因果"]
  designParadigm: ["最佳化","監督式學習"]
  applications: ["房價與銷售預估","實驗數據分析","其他模型的比較基準"]
  implementations: [python, javascript]
relationships:
  - { type: used-by, targetId: gradient-descent, note: "特徵很多時改用逐步逼近" }
  - { type: related, targetId: logistic-regression, note: "把輸出改成機率，用於分類" }
  - { type: related, targetId: overfitting, note: "特徵太多時需要正則化" }
references:
  - { title: "Gauss and the Invention of Least Squares", authors: "Stephen M. Stigler", year: 1981, source: "The Annals of Statistics 9(3), 465–474", url: "https://doi.org/10.1214/aos/1176345451", verified: true }
  - { title: "The Elements of Statistical Learning, 2nd edition", authors: "Trevor Hastie, Robert Tibshirani, Jerome Friedman", year: 2009, source: "Springer", url: "https://hastie.su.domains/ElemStatLearn/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

給你一批資料：讀書時數與考試分數。畫成散布圖後，點大致排成斜斜的一帶。線性迴歸就是找出**最貼近這些點的直線**：

$$
\hat{y} = w x + b
$$

$w$ 是斜率，代表 $x$ 每增加 1，預測值變化多少；$b$ 是截距。

## 什麼叫「最貼近」？

每個點與直線的垂直差距稱為**殘差**。把殘差平方後加總，取最小的那條線，這就是**最小平方法**。

## 簡單範例

資料 (1, 2)、(2, 3)、(3, 5)、(4, 6)，得到 $\hat{y} = 1.4x + 0.5$。預測 $x = 5$ 時為 7.5。

| $x$ | $y$ | 預測 | 殘差 |
| :-: | :-: | :-: | :-: |
| 1 | 2 | 1.9 | 0.1 |
| 2 | 3 | 3.3 | −0.3 |
| 3 | 5 | 4.7 | 0.3 |
| 4 | 6 | 6.1 | −0.1 |

殘差平方和是 0.20。任何其他直線都會更大。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像每個資料點都用一條橡皮筋垂直綁在一根硬棒上。橡皮筋拉得越長，拉力越大。放手後棒子會停在整體最省力的位置，那就是迴歸線。

因為彈性位能與長度的**平方**成正比，這個比喻恰好就是最小平方法。

## 為什麼要平方？

- 直接相加：正負會抵銷，差很多的線也可能得到 0。
- 取絕對值：可行，也比較不受離群值影響，但沒有簡單的公式解。
- 平方：正負都算，而且平滑、有唯一的公式解。代價是差距大的點影響特別大，差 10 的點，影響力是差 1 的 100 倍。

# 運作原理 {#how-it-works level=3}

## 公式解

令 $\bar{x}$、$\bar{y}$ 為平均值：

$$
w = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2},
\qquad
b = \bar{y} - w \bar{x}
$$

第二式代表直線必定通過平均點 $(\bar{x}, \bar{y})$。

## 逐步計算

$\bar{x} = 2.5$、$\bar{y} = 4$：

| $x - \bar{x}$ | $y - \bar{y}$ | 乘積 | $(x - \bar{x})^2$ |
| :-: | :-: | :-: | :-: |
| −1.5 | −2 | 3 | 2.25 |
| −0.5 | −1 | 0.5 | 0.25 |
| 0.5 | 1 | 0.5 | 0.25 |
| 1.5 | 2 | 3 | 2.25 |
| | 合計 | **7** | **5** |

$w = 7 / 5 = 1.4$，$b = 4 - 1.4 \times 2.5 = 0.5$。

## 多個特徵

房價可能同時取決於坪數、屋齡與樓層，寫成矩陣形式 $\hat{y} = X w$，最佳解滿足**正規方程式** $X^\top X w = X^\top y$。

# 深入分析 {#deep-dive level=4}

## 公式怎麼來的？

要最小化 $L(w, b) = \sum (y_i - w x_i - b)^2$。它是開口向上的二次函數，最低點就在兩個偏導數都為 0 的地方：

$$
\frac{\partial L}{\partial b} = -2 \sum (y_i - w x_i - b) = 0
\;\Rightarrow\; b = \bar{y} - w \bar{x}
$$

$$
\frac{\partial L}{\partial w} = -2 \sum x_i (y_i - w x_i - b) = 0
$$

把 $b$ 代入第二式整理，就得到上面的 $w$。只要 $x$ 不是全部相同，解就唯一。

## 配得有多好？

**決定係數** $R^2$ 比較「用直線預測」與「一律猜平均值」：

$$
R^2 = 1 - \frac{\sum (y_i - \hat{y}_i)^2}{\sum (y_i - \bar{y})^2}
$$

範例中 $R^2 = 1 - 0.2 / 10 = 0.98$，代表直線消除了 98% 的變異。

$R^2$ 高不代表模型正確：資料可能明明是曲線，也可能只是剛好一起變化。一定要畫圖看看殘差有沒有規律。

## 平方誤差的統計意義

若假設誤差是獨立、同樣分散的常態分布，最小化平方和就等於**最大化觀察到這批資料的機率**。這也說明了它何時不合適：誤差有極端值、或分散程度隨 $x$ 改變時。

# 程式實作 {#implementation level=5}

## 公式解的實作

```python
def fit_line(xs, ys):
    """回傳 (斜率, 截距)"""
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx == 0:
        raise ValueError('x 全部相同，無法決定斜率')
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    return w, my - w * mx

def r_squared(xs, ys, w, b):
    my = sum(ys) / len(ys)
    residual = sum((y - (w * x + b)) ** 2 for x, y in zip(xs, ys))
    total = sum((y - my) ** 2 for y in ys)
    return 1 - residual / total
```

```javascript
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length

// 回傳 [斜率, 截距]
function fitLine(xs, ys) {
  const mx = mean(xs)
  const my = mean(ys)
  let sxy = 0
  let sxx = 0
  xs.forEach((x, i) => {
    sxy += (x - mx) * (ys[i] - my)
    sxx += (x - mx) ** 2
  })
  if (sxx === 0) throw new RangeError('x 全部相同，無法決定斜率')
  const w = sxy / sxx
  return [w, my - w * mx]
}

function rSquared(xs, ys, w, b) {
  const my = mean(ys)
  let residual = 0
  let total = 0
  xs.forEach((x, i) => {
    residual += (ys[i] - (w * x + b)) ** 2
    total += (ys[i] - my) ** 2
  })
  return 1 - residual / total
}
```

## 常見錯誤

1. **外插太遠。** 用 20 到 30 歲的身高資料預測 80 歲，沒有任何依據。
2. **沒有檢查 $x$ 全部相同的情形。** 分母會是 0。
3. **把高度相關的特徵一起放入。** 例如同時放公尺與公分，係數會不穩定甚至無法求解。
4. **用同一批資料訓練與評分。** 請保留測試資料，見[[overfitting|過度擬合]]。

# 延伸學習 {#beyond level=6}

## 由來

勒讓德在 1805 年首先發表最小平方法；高斯在 1809 年發表時聲稱自己早已使用多年，引發了優先權之爭。Stigler 在 1981 年的論文重新檢視了相關證據。

## 延伸

| 方法 | 改變了什麼 |
| --- | --- |
| 多項式迴歸 | 加入 $x^2$、$x^3$ 當作新特徵，仍以同樣方法求解 |
| 嶺迴歸 | 懲罰過大的係數，讓結果更穩定 |
| Lasso | 讓部分係數變成 0，等於挑選特徵 |
| [[logistic-regression|邏輯迴歸]] | 預測機率而非數值 |

## 接下來可以讀什麼？

特徵很多或資料太大時，直接解方程式太慢，改用[[gradient-descent|梯度下降]]逐步逼近。
