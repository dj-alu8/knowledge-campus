---
id: dijkstra
slug: dijkstra
title: Dijkstra 最短路徑
englishTitle: Dijkstra's Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/shortest-path, algorithm/graph-theory, algorithm/greedy]
tags: [圖論, 最短路徑, 貪婪, 優先佇列, 鬆弛]
difficulty: intermediate
summary: 從起點開始，每次確定目前距離最短的節點，再用它更新鄰居，直到知道所有節點的最短距離。
coreIdea: 當所有邊的權重都不是負數時，目前距離最小的未確定節點，不可能再被別的路徑縮短。
cover: { motif: shortest-path/dijkstra, palette: dusk }
metadata:
  timeComplexity: { best: O(V), average: O((V + E) log V), worst: O((V + E) log V) }
  spaceComplexity: O(V + E)
  complexityAssumptions: 使用相鄰串列、二元堆積與 lazy deletion，且為簡單圖。最佳情況是起點沒有出邊，只剩初始化陣列的成本；平均欄為一般使用的上界。空間包含圖本身。
  input: 權重非負的圖 G = (V, E) 與起點 s
  output: 起點到每個節點的最短距離，以及用來還原路徑的前一個節點
  constraints: [所有邊的權重必須大於或等於 0, 可用於有向圖與無向圖]
  designParadigm: [貪婪法]
  implementations: [cpp, python, javascript]
  applications: [道路導航, 網路路由, 遊戲尋路, 排程與狀態空間搜尋]
relationships:
  - { type: prerequisite, targetId: graph, note: 以節點與邊描述連接關係 }
  - { type: prerequisite, targetId: binary-heap, note: 快速取出距離最小的節點 }
  - { type: prerequisite, targetId: bfs, note: 無權重圖的最短路徑是理解本演算法的起點 }
  - { type: related, label: 貪婪演算法 Greedy, note: 每一步都確定目前最好的選擇 }
  - { type: related, targetId: a-star-search, note: 加入對終點距離的估計，引導搜尋方向 }
  - { type: related, targetId: prim, note: 程式結構幾乎相同，但比較的是邊權重而非累積距離 }
  - { type: alternative, targetId: bellman-ford, note: 可以處理負權邊，並偵測負環 }
  - { type: alternative, targetId: floyd-warshall, note: 一次求出所有節點對的最短距離 }
  - { type: application, label: 網路路由 Network Routing, note: 連結狀態路由協定用它計算路由表 }
  - { type: related, targetId: great-circle, note: 用大圓距離當作航線圖的邊長 }
references:
  - { title: A note on two problems in connexion with graphs, authors: E. W. Dijkstra, year: 1959, source: 'Numerische Mathematik 1, 269–271', url: 'https://doi.org/10.1007/BF01386390', verified: true }
  - { title: Fibonacci heaps and their uses in improved network optimization algorithms, authors: 'Michael L. Fredman, Robert E. Tarjan', year: 1987, source: 'Journal of the ACM 34(3), 596–615', url: 'https://doi.org/10.1145/28869.28874', verified: true }
  - { title: A Formal Basis for the Heuristic Determination of Minimum Cost Paths, authors: 'Peter E. Hart, Nils J. Nilsson, Bertram Raphael', year: 1968, source: 'IEEE Transactions on Systems Science and Cybernetics 4(2), 100–107', url: 'https://doi.org/10.1109/TSSC.1968.300136', verified: true }
visualization: { pluginId: dijkstra, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Dijkstra 演算法計算從一個起點到圖中**所有**節點的最短距離。它由近到遠逐一確定節點：每次挑出目前距離最小的未確定節點，然後看看經過它能不能讓鄰居變得更近。

## 為什麼需要它？

邊數最少的路，不一定總成本最低。直達的山路可能要 60 分鐘，繞兩段高速公路卻只要 35 分鐘。[[bfs|廣度優先搜尋]]只會數經過幾條邊，我們需要能處理不同權重的方法。

## 解決什麼問題？

給定邊權重皆為**非負數**的圖與起點 $s$，求 $s$ 到每個節點的最小總權重，並能還原路徑。

## 簡單範例

```mermaid
flowchart LR
  A ---|4| B
  A ---|1| C
  C ---|2| B
  B ---|5| D
```

從 A 到 B，直達需要 4，但 A → C → B 只要 $1 + 2 = 3$。從 A 到 D 的最短路徑是 A → C → B → D，總和為 8。

## 複雜度摘要

- 時間：使用二元堆積為 $O((V + E) \log V)$
- 空間：$O(V + E)$，包含儲存圖本身
- 前提：沒有負權重的邊

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像在起點倒水，水沿著每條管線以相同速度流動，管線長度就是權重。水**第一次**抵達某個節點的時間，就是起點到它的最短距離。Dijkstra 就是在模擬：「下一個會被水碰到的節點是哪一個？」

## 問題背景

Dijkstra 在 1959 年發表的論文只有三頁，討論兩個圖論問題，其中之一就是兩點之間的最短路徑。

## 直觀解法與它的問題

**列出所有路徑再取最小值。** 路徑數量可能隨節點數呈指數成長，很快就無法計算。

**反覆更新每一條邊，直到沒有變化。** 這是可行的，也就是 [[bellman-ford|Bellman-Ford]]。但它會反覆檢查同一條邊，需要 $O(VE)$。

如果能找到一個**好的處理順序**，也許每個節點只需處理一次。

## 一步步想到 Dijkstra

1. **什麼時候可以確定一個節點的距離？** 起點是 0，它當然確定了。
2. **起點的鄰居呢？** 假設鄰居 C 的暫定距離 1 是所有暫定距離中最小的。要繞路抵達 C，一定要先經過另一個暫定距離至少為 1 的節點。
3. **繞路能更短嗎？** 邊的權重不是負數，繞路之後只會一樣或更長。所以 C 確定了。
4. **確定之後有什麼用？** 經過 C 可能讓它的鄰居更近，更新它們的暫定距離。
5. **重複。** 每次都從未確定節點中找最小值，正好是優先佇列擅長的工作。

## 核心設計思想

> 非負權重保證「愈走愈遠」，所以最近的未確定節點已經沒有機會變得更近。

負權重會破壞這個保證，這就是 Dijkstra 不能處理負權邊的原因。

## 圖像化：向外擴張的邊界

```mermaid
flowchart LR
  subgraph 已確定
    S((A: 0))
    C((C: 1))
  end
  subgraph 邊界
    B((B: 3))
  end
  subgraph 尚未到達
    D((D: ∞))
  end
  S --> C --> B -.-> D
```

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 令 $dist[s] = 0$，其他節點為 $\infty$，把 $(0, s)$ 放入優先佇列。
2. 取出距離最小的項目 $(d, u)$。
3. 若 $d > dist[u]$，這是過期的項目，跳過。
4. 對 $u$ 的每條出邊 $(u, v, w)$，若 $dist[u] + w < dist[v]$，就更新 $dist[v]$、記錄 $prev[v] = u$，並放入新項目。這個動作稱為**鬆弛（relaxation）**。
5. 佇列為空時結束。

## 逐步範例

沿用前面的圖，從 A 出發：

| 步驟 | 取出 | 更新 | A | B | C | D | 優先佇列 |
| :-: | :-: | --- | :-: | :-: | :-: | :-: | --- |
| 0 | – | 初始化 | 0 | ∞ | ∞ | ∞ | (0, A) |
| 1 | (0, A) | B = 4、C = 1 | **0** | 4 | 1 | ∞ | (1, C) (4, B) |
| 2 | (1, C) | B = 1 + 2 = 3 | **0** | 3 | **1** | ∞ | (3, B) (4, B) |
| 3 | (3, B) | D = 3 + 5 = 8 | **0** | **3** | **1** | 8 | (4, B) (8, D) |
| 4 | (4, B) | 4 > 3，過期，跳過 | **0** | **3** | **1** | 8 | (8, D) |
| 5 | (8, D) | 沒有更短的路 | **0** | **3** | **1** | **8** | 空 |

第 4 步是容易忽略的細節：佇列裡仍留著 B 的舊距離。我們不去修改堆積內部，而是在取出時檢查，這叫 **lazy deletion**。

## 還原路徑

從終點沿著 `prev` 往回走：D ← B ← C ← A，反轉後得到 A → C → B → D。

## 虛擬碼

```text
DIJKSTRA(G, s)
  for each v in V
      dist[v] ← ∞;  prev[v] ← NIL
  dist[s] ← 0
  PQ ← {(0, s)}
  while PQ is not empty
      (d, u) ← EXTRACT-MIN(PQ)
      if d > dist[u]
          continue
      for each edge (u, v, w)
          if dist[u] + w < dist[v]
              dist[v] ← dist[u] + w
              prev[v] ← u
              INSERT(PQ, (dist[v], v))
  return dist, prev
```

## 動手操作

你可以在下方修改圖、起點與權重。試著輸入一條負權重的邊，看看為什麼它會被拒絕。

# 深入分析 {#deep-dive level=4}

## 正確性證明

令 $\delta(v)$ 為起點 $s$ 到 $v$ 的真正最短距離。演算法中 $dist[v]$ 永遠是某條實際路徑的長度或 $\infty$，所以 $dist[v] \ge \delta(v)$。

**不變量**：節點 $u$ 第一次以有效項目被取出時，$dist[u] = \delta(u)$。

**反證**：假設 $u$ 是第一個違反的節點，也就是 $dist[u] > \delta(u)$。顯然 $u \ne s$。取一條從 $s$ 到 $u$ 的真正最短路徑，令 $y$ 為路徑上第一個尚未取出的節點，$x$ 為它的前一個節點。

- $x$ 比 $u$ 早取出，所以 $dist[x] = \delta(x)$，而且邊 $(x, y)$ 已被鬆弛，因此 $dist[y] = \delta(y)$。
- 邊權重非負，且 $y$ 在前往 $u$ 的最短路徑上，所以 $\delta(y) \le \delta(u)$。
- 合起來：$dist[y] = \delta(y) \le \delta(u) < dist[u]$。

但優先佇列選了 $u$ 而不是 $y$，表示 $dist[u] \le dist[y]$，矛盾。∎

證明的第二點用到了非負權重。拿掉這個條件，推論就不成立。

## 負權邊的反例

```mermaid
flowchart LR
  S -->|2| A
  S -->|5| B
  B -->|"−4"| A
  A -->|1| T
```

A 會先以距離 2 取出，接著 T 以距離 3 取出。但真正的最短路徑是 S → B → A，距離為 1，因此到 T 應為 2。

不允許重新處理節點的版本會得到錯誤答案。本書的 lazy 版本會把更短的項目再放入佇列，在沒有負環時最後可能得到正確結果，但上面的正確性證明與時間保證都不再成立，最壞情況可能變成指數時間；若有可到達的負環則不會停止。

## 時間複雜度推導

- 每條有向邊最多成功鬆弛一次（因為每個節點只有一次有效取出），所以佇列最多放入 $E + 1$ 個項目。
- 每次放入與取出花費 $O(\log E)$。
- 簡單圖中 $E \le V^2$，所以 $\log E \le 2 \log V = O(\log V)$。

加上初始化 $O(V)$：

$$
O(V + E \log V) \subseteq O((V + E) \log V)
$$

| 優先佇列 | 時間 | 適合 |
| --- | --- | --- |
| 無（每次掃描陣列） | $O(V^2 + E)$ | 稠密圖 |
| 二元堆積 | $O((V + E) \log V)$ | 稀疏圖，最常用 |
| 費波那契堆積 | $O(E + V \log V)$ | 理論上較佳，常數較大 |

稠密圖中 $E \approx V^2$，二元堆積需要 $O(V^2 \log V)$，反而不如直接掃描陣列的 $O(V^2)$。

## 空間複雜度

`dist` 與 `prev` 占 $O(V)$；lazy 版本的佇列最多 $O(E)$；圖的相鄰串列占 $O(V + E)$。

## Edge Cases

- **到不了的節點**：距離維持 $\infty$，還原路徑前要先檢查。
- **零權重邊**：可以正確處理，包含零權重的環。
- **平行邊**：自動採用較短的一條。
- **多條最短路徑**：`prev` 只記錄其中一條。

## 優點與缺點

**優點**：一次取得所有節點的答案；只求單一終點時，終點取出後即可提早結束。

**缺點**：不能處理負權重；會往所有方向擴張，對單一終點的查詢可能做了多餘的工作。

# 程式實作 {#implementation level=5}

## 使用二元堆積

```cpp
#include <functional>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

struct Edge { int to; long long weight; };
const long long INF = std::numeric_limits<long long>::max();

// graph[u] 是從 u 出發的所有邊。回傳 {距離, 前一個節點}
std::pair<std::vector<long long>, std::vector<int>>
dijkstra(const std::vector<std::vector<Edge>>& graph, int source) {
    std::vector<long long> dist(graph.size(), INF);
    std::vector<int> prev(graph.size(), -1);
    using Item = std::pair<long long, int>;                    // (距離, 節點)
    std::priority_queue<Item, std::vector<Item>, std::greater<Item>> pq;

    dist[source] = 0;
    pq.push({0, source});
    while (!pq.empty()) {
        Item top = pq.top();
        pq.pop();
        long long d = top.first;
        int u = top.second;
        if (d > dist[u]) continue;                             // 過期的項目
        for (const Edge& e : graph[u]) {
            long long candidate = d + e.weight;
            if (candidate < dist[e.to]) {                      // 鬆弛
                dist[e.to] = candidate;
                prev[e.to] = u;
                pq.push({candidate, e.to});
            }
        }
    }
    return {dist, prev};
}
```

```python
import heapq


def dijkstra(graph, source):
    """graph[u] 是 (v, weight) 的列表。回傳 (距離, 前一個節點)。"""
    dist = {u: float("inf") for u in graph}
    prev = {}
    dist[source] = 0
    pq = [(0, source)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:                   # 過期的項目
            continue
        for v, w in graph[u]:
            candidate = d + w
            if candidate < dist[v]:       # 鬆弛
                dist[v] = candidate
                prev[v] = u
                heapq.heappush(pq, (candidate, v))
    return dist, prev


def path_to(dist, prev, target):
    """還原路徑；到不了時回傳空列表。"""
    if dist[target] == float("inf"):
        return []
    path = [target]
    while path[-1] in prev:
        path.append(prev[path[-1]])
    return path[::-1]
```

```javascript
// JavaScript 沒有內建優先佇列，這裡附上一個最小的二元堆積
class MinHeap {
  items = []
  get size() { return this.items.length }
  push(item) {
    const h = this.items
    let i = h.push(item) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (h[parent][0] <= h[i][0]) break
      ;[h[parent], h[i]] = [h[i], h[parent]]
      i = parent
    }
  }
  pop() {
    const h = this.items
    const top = h[0]
    const last = h.pop()
    if (h.length) {
      h[0] = last
      for (let i = 0; ;) {
        let best = i
        for (const child of [2 * i + 1, 2 * i + 2]) {
          if (child < h.length && h[child][0] < h[best][0]) best = child
        }
        if (best === i) break
        ;[h[best], h[i]] = [h[i], h[best]]
        i = best
      }
    }
    return top
  }
}

// graph[u] 是 [v, weight] 的陣列。回傳距離與前一個節點
function dijkstra(graph, source) {
  const dist = Object.fromEntries(Object.keys(graph).map((u) => [u, Infinity]))
  const prev = {}
  const pq = new MinHeap()
  dist[source] = 0
  pq.push([0, source])
  while (pq.size) {
    const [d, u] = pq.pop()
    if (d > dist[u]) continue             // 過期的項目
    for (const [v, w] of graph[u]) {
      const candidate = d + w
      if (candidate < dist[v]) {          // 鬆弛
        dist[v] = candidate
        prev[v] = u
        pq.push([candidate, v])
      }
    }
  }
  return { dist, prev }
}
```

## 輸入與輸出

```python
graph = {
    "A": [("B", 4), ("C", 1)],
    "B": [("A", 4), ("C", 2), ("D", 5)],
    "C": [("A", 1), ("B", 2)],
    "D": [("B", 5)],
}
dist, prev = dijkstra(graph, "A")
print(dist)                       # {'A': 0, 'B': 3, 'C': 1, 'D': 8}
print(path_to(dist, prev, "D"))   # ['A', 'C', 'B', 'D']
```

## 常見錯誤

1. **忘記檢查過期項目。** 結果仍可能正確，但會重複掃描鄰居，失去時間保證。
2. **放入佇列時就標記為已確定。** 必須等到**取出**時才能確定，否則會錯過更短的路。
3. **用在有負權邊的圖。** 請改用 Bellman-Ford。幫所有邊加上同一個常數也不行，因為邊數較多的路徑會被多加幾次。
4. **C++ 的 `priority_queue` 預設是最大堆積。** 需要 `std::greater`。
5. **整數溢位。** 距離總和可能超過 32 位元整數；也不要對「無限大」再做加法。

# 延伸學習 {#beyond level=6}

## 實務應用

- **網路路由**：OSPF 這類連結狀態協定，讓每台路由器掌握網路拓撲，再以 Dijkstra 計算到各處的最短路徑。
- **地圖導航**：大型道路網路會加上預先計算或啟發式資訊，避免擴張整張地圖。
- **遊戲尋路**：不同地形有不同的移動成本。

## 何時適合使用

- 邊權重不同，而且全部非負。
- 需要一個起點到許多節點的距離。

## 何時不適合使用

- 所有邊權重相同：[[bfs|BFS]] 只要 $O(V + E)$。
- 有負權邊：使用 [[bellman-ford|Bellman-Ford]]。
- 需要所有節點對的距離，且圖小而稠密：[[floyd-warshall|Floyd-Warshall]] 更簡單。
- 只求單一終點，而且能估計剩餘距離：考慮 A*。

## 相似演算法比較

| 演算法 | 範圍 | 負權邊 | 時間 |
| --- | --- | :-: | --- |
| BFS | 單一起點、無權重 | – | $O(V + E)$ |
| Dijkstra | 單一起點 | 否 | $O((V + E) \log V)$ |
| Bellman-Ford | 單一起點 | 可以 | $O(VE)$ |
| Floyd-Warshall | 所有節點對 | 可以 | $O(V^3)$ |

三個加權最短路徑演算法在有負環時都無法給出有意義的最短距離，但 Bellman-Ford 與 Floyd-Warshall 可以偵測出負環。

## 變體與改良

- **0-1 BFS**：權重只有 0 或 1 時，用雙端佇列取代堆積，時間為 $O(V + E)$。
- **雙向 Dijkstra**：從起點與終點同時搜尋，通常能縮小探索範圍。
- **A\***：以 $dist + h$ 排序。$h$ 為 0 時就是 Dijkstra。
- **Johnson 演算法**：先用 Bellman-Ford 調整權重消除負邊，再對每個節點執行 Dijkstra。

## 接下來可以讀什麼？

建議先熟悉 [[bfs|廣度優先搜尋]]，再比較結構相似的 [[prim|Prim 演算法]]。兩者的程式只差一行，解決的卻是不同的問題。
