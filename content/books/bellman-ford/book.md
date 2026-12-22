---
id: bellman-ford
slug: bellman-ford
title: Bellman-Ford 最短路徑
englishTitle: Bellman-Ford Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/shortest-path]
tags: [圖論, 最短路徑, 負權邊, 負環, 鬆弛]
difficulty: intermediate
summary: 反覆檢查所有邊，看能不能讓距離更短。比 Dijkstra 慢，但能處理負權重，也能發現負環。
coreIdea: 沒有負環時，最短路徑最多有 V − 1 條邊，所以把所有邊鬆弛 V − 1 輪就足夠。
cover: { motif: shortest-path/relax, palette: rose }
metadata:
  timeComplexity: { best: O(V + E), average: O(VE), worst: O(VE) }
  spaceComplexity: O(V)
  complexityAssumptions: 使用邊列表。最佳情況需要「整輪沒有更新就提早結束」。平均欄為一般使用的上界。空間不含圖本身。
  input: 有向圖的邊列表（權重可為負）與起點 s
  output: 起點到每個節點的最短距離，或回報存在可到達的負環
  constraints: [存在可到達的負環時，最短距離沒有定義]
  designParadigm: [動態規劃]
  implementations: [cpp, python, javascript]
  applications: [含負成本的網路, 差分約束系統, 距離向量路由, 偵測套利循環]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 比較 O(VE) 與 O((V + E) log V) }
  - { type: alternative, targetId: dijkstra, note: 權重非負時快得多 }
  - { type: related, targetId: floyd-warshall, note: 求所有節點對的距離，也能處理負權邊 }
  - { type: related, targetId: fibonacci-dp, note: 同樣是由較小的子問題逐步累積 }
  - { type: application, label: 網路路由 Network Routing, note: 距離向量協定是它的分散式版本 }
references:
  - { title: On a routing problem, authors: Richard Bellman, year: 1958, source: 'Quarterly of Applied Mathematics 16(1), 87–90', url: 'https://doi.org/10.1090/qam/102435', verified: true }
  - { title: Network Flow Theory, authors: L. R. Ford Jr., year: 1956, source: 'RAND Corporation, Paper P-923', url: 'https://www.rand.org/pubs/papers/P923.html', verified: true }
visualization: { pluginId: bellman-ford, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Bellman-Ford 計算單一起點到所有節點的最短距離。它不挑選節點，而是一輪又一輪檢查**每一條邊**，看經過它是否更短。

## 為什麼需要它？

[[dijkstra|Dijkstra]] 假設權重不是負數。當邊代表「收益」或「能量回收」時，成本可能是負的，就需要這個方法。

## 解決什麼問題？

在允許負權重的有向圖上求最短路徑，並判斷是否存在能無限降低成本的**負環**。

## 簡單範例

```mermaid
flowchart LR
  S -->|4| A
  S -->|5| B
  B -->|"−3"| A
  A -->|2| T
```

直達 A 是 4，但 S → B → A 只要 $5 - 3 = 2$。因此到 T 的最短距離是 $2 + 2 = 4$。

## 複雜度摘要

最壞 $O(VE)$；可提早結束時最佳為 $O(V + E)$；空間 $O(V)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

每個人只知道自己到目的地的估計時間，並定期告訴鄰居。聽到更快的走法，就更新自己的估計。經過足夠多次交流，所有人的估計都會是正確的。

## 直觀解法與它的問題

Dijkstra 取出節點後就認定它的距離不會再變。有負權邊時，晚一點出現的負邊可能推翻先前的決定。

## 一步步想到它

1. 不要急著確定任何節點，所有距離都先當作暫定的。
2. 要更新多少次才夠？考慮一條最短路徑上的邊 $e_1, e_2, \dots, e_k$。
3. 只要這些邊**依序**被鬆弛，終點的距離就正確。
4. 每輪都檢查所有邊，第 $i$ 輪一定包含 $e_i$。所以 $k$ 輪就足夠。
5. 沒有負環時，最短路徑不必重複節點，最多 $V-1$ 條邊。

## 核心設計思想

> 不知道正確的處理順序，就用重複來涵蓋所有可能的順序。

## 圖像化：正確性逐輪向外擴散

| 完成輪數 | 保證正確的節點 |
| :-: | --- |
| 0 | 起點 |
| 1 | 最短路徑只需 1 條邊的節點 |
| 2 | 最短路徑最多 2 條邊的節點 |
| $V-1$ | 所有可到達的節點 |

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 令 $dist[s] = 0$，其他為 $\infty$。
2. 重複 $V - 1$ 輪：對每條邊 $(u, v, w)$，若 $dist[u] + w < dist[v]$，更新 $dist[v]$。
3. 若某一輪沒有任何更新，可以提早結束。
4. 再檢查所有邊一次。若還能更新，代表存在可到達的負環。

## 逐步範例

刻意使用較差的順序：A→T(2)、B→A(−3)、S→A(4)、S→B(5)。

| 輪 | S | A | B | T | 發生什麼 |
| :-: | :-: | :-: | :-: | :-: | --- |
| 0 | 0 | ∞ | ∞ | ∞ | 初始化 |
| 1 | 0 | 4 | 5 | ∞ | 處理前兩條邊時起點還是 ∞，只有後兩條有效 |
| 2 | 0 | 2 | 5 | 6 | 先用 A = 4 得到 T = 6，再由 B 更新 A = 2 |
| 3 | 0 | 2 | 5 | 4 | A 的新值傳到 T |

共 4 個節點，$V - 1 = 3$ 輪，剛好用完。若邊的順序較好，同一輪內就能傳遞好幾步。

## 虛擬碼

```text
BELLMAN-FORD(V, E, s)
  for each v in V
      dist[v] ← ∞
  dist[s] ← 0
  for i ← 1 to |V| − 1
      changed ← false
      for each edge (u, v, w) in E
          if dist[u] ≠ ∞ and dist[u] + w < dist[v]
              dist[v] ← dist[u] + w
              changed ← true
      if not changed
          return dist
  for each edge (u, v, w) in E
      if dist[u] ≠ ∞ and dist[u] + w < dist[v]
          report "negative cycle"
  return dist
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**不變量**：完成 $i$ 輪後，對每個節點 $v$，$dist[v]$ 不大於「從 $s$ 到 $v$、最多使用 $i$ 條邊的最短路徑長度」，而且 $dist[v]$ 若為有限值，必是某條實際走法的長度。

- $i = 0$：只有 $s$ 可以用 0 條邊抵達，成立。
- 假設 $i-1$ 成立。考慮最多 $i$ 條邊的最短路徑，最後一條邊是 $(u, v)$。前段最多 $i-1$ 條邊，所以第 $i$ 輪處理 $(u,v)$ 時，$dist[u]$ 已不大於前段長度，鬆弛後 $dist[v]$ 也不大於整條路徑的長度。

沒有可到達的負環時，任何走法移除環都不會變長，所以存在最多 $V-1$ 條邊的最短路徑。取 $i = V-1$ 即得證。

## 負環偵測的證明

若存在可到達的負環 $v_0, v_1, \dots, v_k = v_0$，卻沒有任何邊能再鬆弛，則對每條邊都有 $dist[v_{i}] \le dist[v_{i-1}] + w_i$。沿著環相加，兩邊的 $dist$ 總和相同，得到

$$
0 \le \sum_{i=1}^{k} w_i
$$

與負環矛盾。所以只要有可到達的負環，額外一輪必定還能更新。

## 複雜度推導

最多 $V$ 輪，每輪 $E$ 條邊，加上初始化 $O(V)$，所以是 $O(VE)$。稠密圖中 $E \approx V^2$，會達到 $O(V^3)$。

## 成立條件與 Edge Cases

- 只能偵測**從起點可到達**的負環。
- 無向圖的負權邊可以來回走，本身就是負環，因此不適用。
- 負環存在時，到不了負環的節點仍有正確的距離。

## 優點與缺點

**優點**：支援負權邊、可偵測負環、只需要邊列表、容易分散執行。

**缺點**：比 Dijkstra 慢得多。

# 程式實作 {#implementation level=5}

## 含提早結束與負環偵測

```cpp
#include <limits>
#include <optional>
#include <vector>

struct Edge { int from, to; long long weight; };
const long long INF = std::numeric_limits<long long>::max();

// 存在可到達的負環時回傳 std::nullopt（需要 C++17）
std::optional<std::vector<long long>>
bellmanFord(int n, const std::vector<Edge>& edges, int source) {
    std::vector<long long> dist(n, INF);
    dist[source] = 0;
    for (int round = 0; round < n; ++round) {
        bool changed = false;
        for (const Edge& e : edges) {
            if (dist[e.from] == INF) continue;        // 避免 INF 加法溢位
            if (dist[e.from] + e.weight < dist[e.to]) {
                dist[e.to] = dist[e.from] + e.weight;
                changed = true;
            }
        }
        if (!changed) return dist;                    // 已經穩定
    }
    return std::nullopt;                              // 第 n 輪仍在更新
}
```

```python
def bellman_ford(n, edges, source):
    """節點為 0..n-1，edges 為 (u, v, w)。有可到達的負環時拋出 ValueError。"""
    dist = [float("inf")] * n
    dist[source] = 0
    for _ in range(n):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:                   # 已經穩定
            return dist
    raise ValueError("存在可到達的負環")      # 第 n 輪仍在更新
```

```javascript
// 節點為 0..n-1，edges 為 [u, v, w]。有可到達的負環時回傳 null
function bellmanFord(n, edges, source) {
  const dist = Array(n).fill(Infinity)
  dist[source] = 0
  for (let round = 0; round < n; round++) {
    let changed = false
    for (const [u, v, w] of edges) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w
        changed = true
      }
    }
    if (!changed) return dist             // 已經穩定
  }
  return null                             // 第 n 輪仍在更新
}
```

這裡把「額外檢查」合併為第 $n$ 輪：若第 $n$ 輪仍有更新，就有負環。

## 輸入與輸出

```python
S, A, B, T = range(4)
edges = [(S, A, 4), (S, B, 5), (B, A, -3), (A, T, 2)]
print(bellman_ford(4, edges, S))   # [0, 2, 5, 4]
```

## 常見錯誤

1. **對無限大做加法。** 在固定寬度整數中會溢位成很小的數。
2. **省略最後一次檢查。** 會把負環造成的錯誤數值當成答案。
3. **以為會偵測所有負環。** 起點到不了的負環不會被發現。
4. **把無向負權邊拆成兩條有向邊。** 這會直接產生負環。

# 延伸學習 {#beyond level=6}

## 實務應用

- **距離向量路由**：RIP 這類協定讓路由器只與鄰居交換距離，概念相同。
- **差分約束**：$x_v - x_u \le w$ 可以轉成邊 $(u, v, w)$，有負環代表無解。
- **匯率套利**：以 $-\log(\text{匯率})$ 為權重，負環代表乘積大於 1 的兌換循環。

## 何時適合使用

存在負權邊、需要判斷負環，或節點只能取得局部資訊。

## 何時不適合使用

所有權重非負時，使用 [[dijkstra|Dijkstra]]。

## 相似演算法比較

| | Dijkstra | Bellman-Ford |
| --- | --- | --- |
| 策略 | 貪婪，一次確定一個節點 | 反覆鬆弛所有邊 |
| 負權邊 | 不可以 | 可以 |
| 偵測負環 | 不可以 | 可以 |
| 時間 | $O((V+E)\log V)$ | $O(VE)$ |

## 變體與改良

- **SPFA**：只檢查剛更新過的節點的出邊。實際上常較快，最壞仍是 $O(VE)$。
- **DAG 最短路徑**：依拓撲順序鬆弛，一輪就足夠，$O(V + E)$。
- **Johnson 演算法**：用它調整權重後，再執行多次 Dijkstra。

## 接下來可以讀什麼？

[[floyd-warshall|Floyd-Warshall]] 用另一種動態規劃，一次解出所有節點對的距離。
