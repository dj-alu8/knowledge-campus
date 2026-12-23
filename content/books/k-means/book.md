---
id: k-means
slug: k-means
title: "K-means 分群"
englishTitle: "K-means Clustering"
type: algorithm
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning]
tags: ["分群","非監督式學習","質心"]
difficulty: beginner
summary: "沒有標籤也能把資料分成 k 群。每一輪誤差都不會增加，所以一定會停，但不保證停在最好的結果。"
coreIdea: "反覆做兩件事：每個點歸給最近的中心，再把中心移到自己那群的正中央。"
cover: { motif: graph/network, palette: mustard }
metadata:
  timeComplexity: { best: "O(nkd)", average: "O(nkdt)", worst: "O(nkdt)" }
  spaceComplexity: "O(nd + kd)"
  complexityAssumptions: "n 個點、d 維、k 群、t 輪；最好情況為一輪就穩定"
  input: "資料點與群數 k"
  output: "每個點所屬的群與 k 個中心"
  constraints: ["必須先決定 k","結果取決於起始中心","不擅長大小懸殊或形狀不規則的群"]
  designParadigm: ["迭代改善","非監督式學習"]
  applications: ["顧客分群","圖片減色","向量量化","大量資料的初步探索"]
  implementations: [cpp, python, javascript]
relationships:
  - { type: related, targetId: k-nearest-neighbors, note: "名字相似，但那是有標籤的分類" }
  - { type: related, targetId: gradient-descent, note: "同樣逐步改善，也可能停在局部最佳" }
references:
  - { title: "Least Squares Quantization in PCM", authors: "S. Lloyd", year: 1982, source: "IEEE Transactions on Information Theory 28(2), 129–137", url: "https://doi.org/10.1109/TIT.1982.1056489", verified: true }
  - { title: "The Elements of Statistical Learning, 2nd edition", authors: "Trevor Hastie, Robert Tibshirani, Jerome Friedman", year: 2009, source: "Springer", url: "https://hastie.su.domains/ElemStatLearn/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

給你一堆點，沒有任何標籤，請分成 $k$ 群，讓同一群的點彼此靠近。K-means 的做法是：

1. 先放 $k$ 個中心。
2. **指派**：每個點歸給最近的中心。
3. **更新**：每個中心移到自己那群的平均位置。
4. 重複 2、3，直到沒有點換群。

## 簡單範例

數線上的 1、2、3、10、11、12，$k = 2$，中心從 1 與 2 開始：

| 輪 | 中心 | 第一群 | 第二群 | 新的中心 |
| :-: | --- | --- | --- | --- |
| 1 | 1, 2 | 1 | 2, 3, 10, 11, 12 | 1, 7.6 |
| 2 | 1, 7.6 | 1, 2, 3 | 10, 11, 12 | 2, 11 |
| 3 | 2, 11 | 1, 2, 3 | 10, 11, 12 | 不再改變 |

即使起點很差，三輪之後就分得清清楚楚。

## 要最小化什麼？

每個點到自己中心的**距離平方和**，上例最後是 $1 + 0 + 1 + 1 + 0 + 1 = 4$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

城市要設三個郵局。先隨便選三個地點，請居民各自去最近的一間。接著看每間郵局的顧客住在哪裡，把郵局搬到他們的中間。搬完之後，有些人的「最近郵局」變了，就重新分配，再搬一次。幾次之後，誰都不必再動。

## 為什麼中心要用平均？

如果希望到大家的**距離平方和**最小，最好的位置剛好就是平均。若改成最小化距離本身（不平方），在一條線上的最佳位置則是中位數，那是另一種方法，稱為 k-medians。

# 運作原理 {#how-it-works level=3}

## 步驟

```text
centers ← k initial centers
repeat:
    for each point: group ← nearest center
    for each group: center ← mean of its points
until no group changes
```

## 起點很重要

四個點在長方形的角：(0, 0)、(0, 1)、(4, 0)、(4, 1)，$k = 2$：

| 起始中心 | 結果 | 距離平方和 |
| --- | --- | :-: |
| (0, 0)、(4, 0) | 左右兩群 | **1** |
| (2, 0)、(2, 1) | 上下兩群 | 16 |

第二種起點一開始就不再改變，永遠停在差 16 倍的答案。

## 比較好的起點：k-means++

1. 隨機選第一個中心。
2. 之後每次選新中心時，離現有中心越遠的點，被選中的機率越高（與距離平方成正比）。

再配合多跑幾次、取誤差最小的一次，就是常見的做法。

# 深入分析 {#deep-dive level=4}

## 為什麼一定會停？

令 $J$ 為距離平方和：

- **指派**：每個點換到更近的中心，$J$ 不會增加。
- **更新**：平均是使該群平方和最小的位置，$J$ 也不會增加。

把 $n$ 個點分成 $k$ 群的方式是有限的，而 $J$ 只減不增（平手時以固定規則處理），所以不會無限循環。

## 為什麼平均最好？

對一群點 $x_1, \dots, x_m$ 與任意位置 $c$，令平均為 $\mu$：

$$
\sum_i \lVert x_i - c \rVert^2 = \sum_i \lVert x_i - \mu \rVert^2 + m \lVert \mu - c \rVert^2
$$

右邊第二項在 $c = \mu$ 時為 0，因此平均最小。

## 找到真正最佳解很難

即使只分兩群，在一般維度下求出全域最佳也是 NP-hard。因此 K-means 是快速的近似，而不是精確解。最壞情況的輪數可能非常多，但實務上通常很快收斂。

## 怎麼選 k？

群數越多，$J$ 必然越小，$k = n$ 時為 0，所以不能只選 $J$ 最小的。

- **手肘法**：畫出 $J$ 隨 $k$ 的變化，找下降突然變慢的轉折。轉折常常不明顯。
- **輪廓係數**：比較每個點與自己群、最近的別群的距離。
- 最重要的是：分出來的群對你的問題有沒有用？

K-means 永遠會給你 $k$ 群，即使資料裡根本沒有群。

# 程式實作 {#implementation level=5}

## 實作

這裡由呼叫者提供起始中心，結果才能重現：

```cpp
#include <vector>

using Point = std::vector<double>;

double squared(const Point& a, const Point& b) {
    double sum = 0;
    for (size_t i = 0; i < a.size(); ++i) sum += (a[i] - b[i]) * (a[i] - b[i]);
    return sum;
}

struct Result { std::vector<int> groups; std::vector<Point> centers; double error; };

Result k_means(const std::vector<Point>& points, std::vector<Point> centers, int max_rounds = 100) {
    std::vector<int> groups(points.size(), -1);
    for (int round = 0; round < max_rounds; ++round) {
        bool changed = false;
        for (size_t i = 0; i < points.size(); ++i) {
            int best = 0;
            for (size_t c = 1; c < centers.size(); ++c)
                if (squared(points[i], centers[c]) < squared(points[i], centers[best])) best = int(c);
            if (groups[i] != best) { groups[i] = best; changed = true; }
        }
        if (!changed) break;                  // 沒有點換群
        for (size_t c = 0; c < centers.size(); ++c) {
            Point sum(centers[c].size(), 0);
            int members = 0;
            for (size_t i = 0; i < points.size(); ++i) {
                if (groups[i] != int(c)) continue;
                ++members;
                for (size_t d = 0; d < sum.size(); ++d) sum[d] += points[i][d];
            }
            if (members == 0) continue;       // 空的群保留原本的中心
            for (double& v : sum) v /= members;
            centers[c] = sum;
        }
    }
    double error = 0;
    for (size_t i = 0; i < points.size(); ++i) error += squared(points[i], centers[groups[i]]);
    return {groups, centers, error};
}
```

```python
import math

def k_means(points, centers, max_rounds=100):
    """回傳 (每點的群, 中心, 距離平方和)"""
    groups = None
    for _ in range(max_rounds):
        new = [min(range(len(centers)), key=lambda c: math.dist(p, centers[c])) for p in points]
        if new == groups:
            break                             # 沒有點換群
        groups = new
        for c in range(len(centers)):
            members = [p for p, g in zip(points, groups) if g == c]
            if members:                       # 空的群保留原本的中心
                centers = centers[:c] + [tuple(sum(v) / len(members) for v in zip(*members))] + centers[c + 1:]
    return groups, centers, sum(math.dist(p, centers[g]) ** 2 for p, g in zip(points, groups))
```

```javascript
const squared = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0)

// 回傳 [每點的群, 中心, 距離平方和]
function kMeans(points, centers, maxRounds = 100) {
  centers = centers.map((c) => [...c])
  let groups = []
  for (let round = 0; round < maxRounds; round++) {
    const next = points.map((p) => centers.reduce((best, c, i) => (squared(p, c) < squared(p, centers[best]) ? i : best), 0))
    if (next.every((g, i) => g === groups[i])) break   // 沒有點換群
    groups = next
    centers = centers.map((center, c) => {
      const members = points.filter((_, i) => groups[i] === c)
      if (!members.length) return center               // 空的群保留原本的中心
      return center.map((_, d) => members.reduce((sum, p) => sum + p[d], 0) / members.length)
    })
  }
  return [groups, centers, points.reduce((sum, p, i) => sum + squared(p, centers[groups[i]]), 0)]
}
```

## 常見錯誤

1. **沒有縮放特徵。** 與 [[k-nearest-neighbors|k 近鄰]]相同，數值範圍大的特徵會支配結果。
2. **某一群變成空的。** 平均會除以 0。這裡保留原本的中心，也可以改放到離中心最遠的點。
3. **只跑一次就相信結果。**
4. **把群的編號當成有意義的順序。** 編號取決於起始中心，每次可能不同。

# 延伸學習 {#beyond level=6}

## 由來

Lloyd 在 1957 年於貝爾實驗室為訊號量化寫下這個方法，直到 1982 年才正式發表，因此也稱為 Lloyd 演算法。

## 比較

| 方法 | 需要 k | 群的形狀 | 特色 |
| --- | :-: | --- | --- |
| K-means | 是 | 大小相近的球狀 | 快，適合大量資料 |
| 高斯混合模型 | 是 | 橢圓 | 給出屬於各群的機率 |
| 階層式分群 | 否 | 視定義而定 | 得到完整的樹狀關係，較慢 |
| DBSCAN | 否 | 任意 | 能標出離群點，需設定密度參數 |

## 圖片減色

把每個像素的 RGB 當成三維的點，分成 16 群，再以中心取代，圖片就只剩 16 種顏色。這正是最初「量化」的用途。
