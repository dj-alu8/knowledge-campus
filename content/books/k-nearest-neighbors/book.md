---
id: k-nearest-neighbors
slug: k-nearest-neighbors
title: "k 近鄰"
englishTitle: "k-Nearest Neighbours"
type: algorithm
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning]
tags: ["分類","距離","維度詛咒"]
difficulty: beginner
summary: "沒有訓練過程，直接保存所有資料，預測時找最近的 k 筆投票。簡單而有效，但預測慢，而且怕維度太高。"
coreIdea: "想知道一個新東西是什麼，就看看離它最近的幾個鄰居是什麼。"
cover: { motif: concept, palette: sky }
metadata:
  timeComplexity: { best: "O(nd)", average: "O(nd)", worst: "O(nd)" }
  spaceComplexity: "O(nd)"
  complexityAssumptions: "逐一計算距離，n 筆資料、d 個特徵，k 視為常數"
  input: "有標籤的資料點、新的點與 k"
  output: "預測的類別"
  constraints: ["每次預測都要比對全部資料","特徵必須縮放","維度很高時距離失去意義"]
  designParadigm: ["以實例為基礎的學習","監督式學習"]
  applications: ["推薦相似商品","以圖找圖","補上缺漏值","簡單的分類基準"]
  implementations: [cpp, python, javascript]
relationships:
  - { type: related, targetId: k-means, note: "名字相似，但那是沒有標籤的分群" }
  - { type: related, targetId: overfitting, note: "k 太小會過度擬合" }
  - { type: related, targetId: binary-heap, note: "找最小的 k 個不必完整排序" }
references:
  - { title: "Nearest Neighbor Pattern Classification", authors: "T. Cover, P. Hart", year: 1967, source: "IEEE Transactions on Information Theory 13(1), 21–27", url: "https://doi.org/10.1109/TIT.1967.1053964", verified: true }
  - { title: "The Elements of Statistical Learning, 2nd edition", authors: "Trevor Hastie, Robert Tibshirani, Jerome Friedman", year: 2009, source: "Springer", url: "https://hastie.su.domains/ElemStatLearn/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

要判斷一個新的點屬於哪一類：

1. 計算它與每筆已知資料的**距離**。
2. 取最近的 $k$ 筆。
3. 讓它們投票，票多的就是答案。

如果要預測的是數值，就把投票改成取平均。

## 簡單範例

依重量（公斤）與體長（公分）判斷動物，$k = 3$，新的動物是 (5, 45)：

| 動物 | 重量 | 體長 | 距離 |
| --- | :-: | :-: | :-: |
| 貓 | 4 | 46 | **1.41** |
| 貓 | 5 | 48 | **3.00** |
| 狗 | 8 | 50 | **5.83** |
| 貓 | 3 | 38 | 7.28 |
| 狗 | 20 | 70 | 29.15 |

最近三個是貓、貓、狗，所以判斷為貓。

## 特別之處

它沒有「訓練」這一步，只是把資料存起來，等到要預測才開始計算，因此稱為**惰性學習**。

# 建立直覺 {#intuition level=2}

## 生活化比喻

剛搬到新社區，想知道哪家餐廳好吃，你會問附近的鄰居，而不是研究整個城市的統計。問一個人可能剛好口味特殊；問五個人較可靠；問全市的人，得到的只是全市的平均，和你家附近沒有關係。

$k$ 就是要問幾個人。

## k 的影響

| $k$ | 結果 |
| --- | --- |
| 1 | 每筆資料都有自己的領地，連標錯的資料也照單全收，分界破碎 |
| 適中 | 平滑，能忽略個別錯誤 |
| 等於全部 | 永遠回答最多的那一類 |

兩類問題常選奇數，避免平手。

# 運作原理 {#how-it-works level=3}

## 距離怎麼算？

最常用的是歐幾里得距離：

$$
d(a, b) = \sqrt{\sum_j (a_j - b_j)^2}
$$

比較大小時可以省略開根號，順序不變。文字或向量常改用餘弦相似度，只看方向、不看長度。

## 逐步範例

新的點 (5, 45)：

| 資料 | 計算 | 距離 |
| --- | --- | :-: |
| 貓 (4, 46) | $\sqrt{1 + 1}$ | 1.41 |
| 貓 (5, 48) | $\sqrt{0 + 9}$ | 3.00 |
| 狗 (8, 50) | $\sqrt{9 + 25}$ | 5.83 |
| 貓 (3, 38) | $\sqrt{4 + 49}$ | 7.28 |
| 狗 (20, 70) | $\sqrt{225 + 625}$ | 29.15 |

## 一定要縮放特徵

若體長改用公釐，數字變成 450、460……，體長的差距會完全蓋過重量，重量等於不存在。常見做法是讓每個特徵減去平均、再除以標準差。

# 深入分析 {#deep-dive level=4}

## 它有多好？

Cover 與 Hart 在 1967 年證明：資料量趨近無限時，最近鄰（$k = 1$）的錯誤率不會超過理論最佳（貝氏錯誤率 $R^*$）的兩倍。兩類問題的上界是

$$
R \le 2 R^* (1 - R^*)
$$

對這麼簡單的方法而言，這是很強的保證。不過它是**極限**性質，有限的資料不一定達到。

## 維度詛咒

假設資料均勻分布在 $d$ 維的單位立方體，想用一個小立方體圈住 10% 的資料，邊長要多少？答案是 $0.1^{1/d}$：

| 維度 | 邊長 |
| :-: | :-: |
| 1 | 0.10 |
| 2 | 0.32 |
| 10 | 0.79 |
| 100 | 0.98 |

在 10 維中，為了找到「附近」的 10%，得跨過每個方向將近八成的範圍，根本算不上附近。不過真實資料通常不是均勻散布，常集中在較低維的結構上，所以情況未必這麼糟。

## 如何加速？

- **k-d 樹**：以分割空間排除不可能的區域，低維度時很有效，維度高時退化成全部比對。
- **近似最近鄰**：允許偶爾錯過最近的一個，換取大幅加速，是大型向量搜尋的主流做法。

# 程式實作 {#implementation level=5}

## 實作

```cpp
#include <algorithm>
#include <map>
#include <string>
#include <vector>

struct Point { std::vector<double> at; std::string label; };

// 比較大小不需要開根號
double squared(const std::vector<double>& a, const std::vector<double>& b) {
    double sum = 0;
    for (size_t i = 0; i < a.size(); ++i) sum += (a[i] - b[i]) * (a[i] - b[i]);
    return sum;
}

std::string classify(std::vector<Point> points, const std::vector<double>& query, size_t k) {
    k = std::min(k, points.size());
    // 只排出最近的 k 個
    std::partial_sort(points.begin(), points.begin() + k, points.end(),
        [&](const Point& a, const Point& b) { return squared(a.at, query) < squared(b.at, query); });
    std::map<std::string, int> votes;
    for (size_t i = 0; i < k; ++i) ++votes[points[i].label];
    std::string best;
    for (size_t i = 0; i < k; ++i)    // 平手時取較近的一類
        if (best.empty() || votes[points[i].label] > votes[best]) best = points[i].label;
    return best;
}
```

```python
import math
from collections import Counter

def nearest(points, query, k):
    """points 為 (座標, 標籤) 的清單"""
    return sorted(points, key=lambda p: math.dist(p[0], query))[:k]

def classify(points, query, k):
    votes = Counter(label for _, label in nearest(points, query, k))
    return votes.most_common(1)[0][0]       # 平手時取較近的一類
```

```javascript
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))

// points 為 [座標, 標籤] 的陣列
function nearest(points, query, k) {
  return points
    .map(([at, label]) => ({ label, d: distance(at, query) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k)
}

function classify(points, query, k) {
  const votes = new Map()
  for (const { label } of nearest(points, query, k)) votes.set(label, (votes.get(label) ?? 0) + 1)
  return [...votes].reduce((a, b) => (b[1] > a[1] ? b : a))[0]   // 平手時取較近的一類
}
```

Python 與 JavaScript 版完整排序，寫法最短；C++ 版只排出最近的 $k$ 個。資料很多時，可用大小為 $k$ 的[[binary-heap|堆積]]把 $O(n \log n)$ 降為 $O(n \log k)$。

## 常見錯誤

1. **忘記縮放。**
2. **先用全部資料計算平均與標準差，再切出測試資料。** 測試資料的資訊就洩漏了。應該只用訓練資料計算。
3. **以測試資料挑選 $k$。** 要用驗證資料或交叉驗證，見[[overfitting|過度擬合]]。
4. **類別數量懸殊。** 多的那類天生容易得票，可依距離加權。

# 延伸學習 {#beyond level=6}

## 比較

| | k 近鄰 | [[logistic-regression|邏輯迴歸]] | [[k-means|K-means]] |
| --- | --- | --- | --- |
| 需要標籤 | 是 | 是 | 否 |
| 訓練 | 幾乎沒有 | 需要 | 需要 |
| 預測 | 慢 | 很快 | 快 |
| 分界 | 任意形狀 | 直線 | 直線組成的區塊 |

## 什麼時候適合？

- 資料不多、維度不高，想快速得到一個基準。
- 想說明理由時，可以直接拿出那幾個相似的例子。
- 把文字或圖片先轉成向量後，找相似內容的搜尋系統，本質上就是最近鄰。
