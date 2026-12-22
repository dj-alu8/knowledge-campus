---
id: floyd-warshall
slug: floyd-warshall
title: Floyd-Warshall 全點對最短路徑
englishTitle: Floyd-Warshall Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/shortest-path, algorithm/dynamic-programming]
tags: [圖論, 最短路徑, 動態規劃, 矩陣]
difficulty: intermediate
summary: 逐一開放每個節點作為中繼站，檢查是否讓任兩點更近。三層迴圈就能得到所有節點對的最短距離。
coreIdea: 最短路徑要不經過節點 k，要不不經過。兩種情況都能由先前算好的答案得到。
cover: { motif: shortest-path/matrix, palette: mustard }
metadata:
  timeComplexity: { best: O(V³), average: O(V³), worst: O(V³) }
  spaceComplexity: O(V²)
  complexityAssumptions: 使用 V × V 的距離矩陣；執行步數與邊數及資料內容無關。
  input: 以相鄰矩陣表示的有向圖，權重可為負
  output: 任兩點之間的最短距離矩陣
  constraints: [有負環時，受影響的節點對沒有最短距離]
  designParadigm: [動態規劃]
  implementations: [cpp, python, javascript]
  applications: [小型稠密圖, 遞移閉包, 網路直徑與中心點]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 理解三層迴圈的成本 }
  - { type: related, targetId: fibonacci-dp, note: 先熟悉動態規劃的狀態與轉移 }
  - { type: alternative, targetId: dijkstra, note: 稀疏且權重非負時，對每個起點執行一次較快 }
  - { type: alternative, targetId: bellman-ford, note: 只需要單一起點時較省 }
  - { type: application, label: 遞移閉包 Transitive Closure, note: 把加法與取最小值換成 AND 與 OR }
references:
  - { title: 'Algorithm 97: Shortest path', authors: Robert W. Floyd, year: 1962, source: 'Communications of the ACM 5(6), 345', url: 'https://doi.org/10.1145/367766.368168', verified: true }
  - { title: A Theorem on Boolean Matrices, authors: Stephen Warshall, year: 1962, source: 'Journal of the ACM 9(1), 11–12', url: 'https://doi.org/10.1145/321105.321107', verified: true }
visualization: { pluginId: floyd-warshall, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Floyd-Warshall 求出圖中**任意兩點**之間的最短距離。它依序嘗試讓每個節點當中繼站，看看能不能縮短距離。

## 為什麼需要它？

想建立一張「任兩城市之間的最短距離表」時，它只需要三層迴圈與一個矩陣，而且支援負權邊。

## 解決什麼問題？

全點對最短路徑（All-Pairs Shortest Paths）。

## 簡單範例

```mermaid
flowchart LR
  A -->|3| B
  B -->|2| C
  A -->|8| C
  C -->|1| A
```

開放 B 當中繼站後，A → C 從 8 降為 $3 + 2 = 5$。

## 複雜度摘要

時間 $O(V^3)$，與邊數無關；空間 $O(V^2)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

航空公司逐一開放轉機城市。一開始只有直飛；開放東京轉機後，重新檢查每一對城市是否因此更便宜；再開放新加坡，依此類推。所有城市都開放後，價目表就是最佳的。

## 直觀解法與它的問題

對每個起點執行一次 [[bellman-ford|Bellman-Ford]]，稠密圖需要 $O(V^4)$。許多中間結果其實可以在不同起點之間共用。

## 一步步想到它

1. 直接問「$i$ 到 $j$ 最短多遠」太困難，加上一個限制讓問題變小：**只允許經過編號前 $k$ 個節點**。
2. $k = 0$ 時不能有中繼站，答案就是直達的邊。
3. 多開放一個節點 $k$，最短路徑只有兩種可能：
   - 不經過 $k$：答案和之前一樣。
   - 經過 $k$：拆成 $i \to k$ 與 $k \to j$，兩段都只使用先前開放的節點。
4. 取兩者較小的。全部開放後，就沒有限制了。

## 核心設計思想

> 不是逐步增加路徑的邊數，而是逐步增加**允許使用的中繼站**。

## 圖像化：一次轉移

```mermaid
flowchart LR
  i -->|"dist[i][j]"| j
  i -->|"dist[i][k]"| k
  k -->|"dist[k][j]"| j
```

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 建立矩陣：$dist[i][i] = 0$，有邊則為權重，否則為 $\infty$。
2. 對每個中繼站 $k$，檢查所有 $(i, j)$：

$$
dist[i][j] \leftarrow \min(dist[i][j],\; dist[i][k] + dist[k][j])
$$

3. 結束後若有 $dist[i][i] < 0$，代表存在負環。

## 逐步範例

| 開放的中繼站 | 更新 | 原因 |
| --- | --- | --- |
| A | C → B：∞ → 4 | C → A → B = 1 + 3 |
| B | A → C：8 → 5 | A → B → C = 3 + 2 |
| C | B → A：∞ → 3 | B → C → A = 2 + 1 |

最終矩陣：

| 從＼到 | A | B | C |
| :-: | :-: | :-: | :-: |
| **A** | 0 | 3 | 5 |
| **B** | 3 | 0 | 2 |
| **C** | 1 | 4 | 0 |

## 虛擬碼

```text
FLOYD-WARSHALL(dist)
  n ← number of rows in dist
  for k ← 0 to n − 1          ▷ 中繼站必須在最外層
      for i ← 0 to n − 1
          for j ← 0 to n − 1
              if dist[i][k] + dist[k][j] < dist[i][j]
                  dist[i][j] ← dist[i][k] + dist[k][j]
  return dist
```

# 深入分析 {#deep-dive level=4}

## 狀態與轉移

令 $D_k[i][j]$ 為從 $i$ 到 $j$、中繼站只能取自前 $k$ 個節點的最短距離。若沒有負環，

$$
D_k[i][j] = \min\left(D_{k-1}[i][j],\; D_{k-1}[i][k] + D_{k-1}[k][j]\right)
$$

## 正確性證明

對 $k$ 用歸納法。$D_0$ 是沒有中繼站的距離，正確。假設 $D_{k-1}$ 正確。沒有負環時，存在不重複節點的最短路徑，節點 $k$ 至多出現一次：沒出現時就是 $D_{k-1}[i][j]$；出現一次時，前後兩段的中繼站都來自前 $k-1$ 個節點，而且各自必須是最短的。因此遞迴式涵蓋所有情況。

## 為什麼可以只用一個矩陣？

第 $k$ 輪會讀取第 $k$ 列與第 $k$ 行。它們在這一輪會改變嗎？

$$
D_k[i][k] = \min(D_{k-1}[i][k],\; D_{k-1}[i][k] + D_{k-1}[k][k])
$$

沒有負環時 $D_{k-1}[k][k] = 0$，所以值不變。同理第 $k$ 列也不變。原地更新是安全的，空間從 $O(V^3)$ 降到 $O(V^2)$。

## 為什麼 k 必須在最外層？

更新 $(i, j)$ 時，$dist[i][k]$ 與 $dist[k][j]$ 必須已考慮所有前面的中繼站。若把 $i$、$j$ 放在外層，每一對只會被處理一次，使用的可能是尚未完成的結果。

## 複雜度推導

三層迴圈各 $V$ 次，共 $V^3$ 次常數操作，時間 $\Theta(V^3)$。

## Edge Cases

- 不連通的節點對維持 $\infty$。
- 平行邊要在初始化時取最小值。
- 有負環時，受其影響的數值沒有意義，而且絕對值可能快速增大而溢位。

## 優點與缺點

**優點**：程式極短、支援負權邊、記憶體存取規律。

**缺點**：$V$ 達到數千時就很慢；稀疏圖無法得到好處。

# 程式實作 {#implementation level=5}

## 基本版本

```cpp
#include <limits>
#include <vector>

const long long INF = std::numeric_limits<long long>::max() / 4;  // 相加仍不溢位

void floydWarshall(std::vector<std::vector<long long>>& dist) {
    const std::size_t n = dist.size();
    for (std::size_t k = 0; k < n; ++k)              // 中繼站在最外層
        for (std::size_t i = 0; i < n; ++i) {
            if (dist[i][k] >= INF) continue;         // 到不了中繼站
            for (std::size_t j = 0; j < n; ++j)
                if (dist[k][j] < INF && dist[i][k] + dist[k][j] < dist[i][j])
                    dist[i][j] = dist[i][k] + dist[k][j];
        }
}
```

```python
INF = float("inf")


def floyd_warshall(weights):
    """weights[i][j] 為邊權重，沒有邊則為 INF，對角線為 0。"""
    n = len(weights)
    dist = [row[:] for row in weights]          # 不修改輸入
    for k in range(n):                          # 中繼站在最外層
        for i in range(n):
            for j in range(n):
                if dist[i][k] + dist[k][j] < dist[i][j]:
                    dist[i][j] = dist[i][k] + dist[k][j]
    return dist
```

```javascript
// weights[i][j] 為邊權重，沒有邊則為 Infinity，對角線為 0
function floydWarshall(weights) {
  const n = weights.length
  const dist = weights.map((row) => [...row])   // 不修改輸入
  for (let k = 0; k < n; k++) {                 // 中繼站在最外層
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const through = dist[i][k] + dist[k][j]
        if (through < dist[i][j]) dist[i][j] = through
      }
    }
  }
  return dist
}
```

## 輸入與輸出

```python
weights = [[0, 3, 8],
           [INF, 0, 2],
           [1, INF, 0]]
print(floyd_warshall(weights))   # [[0, 3, 5], [3, 0, 2], [1, 4, 0]]
```

## 常見錯誤

1. **把 $k$ 放在內層。** 這是最常見的錯誤，小測試可能剛好通過。
2. **對角線忘記設為 0。**
3. **無限大取得太大。** 兩個最大整數相加會溢位。
4. **不檢查負環。** 結束後應確認對角線沒有負值。

# 延伸學習 {#beyond level=6}

## 實務應用

小型路網的距離表、網路的直徑與中心點、判斷任兩點是否可到達，以及遊戲中預先計算區域間的距離。

## 何時適合使用

需要所有節點對的答案，且節點數大約在數百以內；圖很稠密，或有負權邊。

## 何時不適合使用

- 只需要一個起點。
- 圖很大或很稀疏：對每個節點執行 [[dijkstra|Dijkstra]]，或使用 Johnson 演算法。

## 相似演算法比較

| 方法 | 全點對時間 | 負權邊 |
| --- | --- | :-: |
| Floyd-Warshall | $O(V^3)$ | 可以 |
| $V$ 次 Dijkstra | $O(V(V+E)\log V)$ | 不可以 |
| $V$ 次 Bellman-Ford | $O(V^2E)$ | 可以 |
| Johnson | $O(V(V+E)\log V)$ 加上一次 $O(VE)$ | 可以 |

## 變體與改良

- **還原路徑**：另存 `next[i][j]`，更新距離時設為 `next[i][k]`。
- **遞移閉包**：改用布林值，並以位元運算加速。
- **瓶頸路徑**：把加法換成取最大值，求路上最大邊最小的路徑。

## 接下來可以讀什麼？

若對「狀態」與「轉移」還不熟，先讀 [[fibonacci-dp|費波那契動態規劃]]。
