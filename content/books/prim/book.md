---
id: prim
slug: prim
title: Prim 最小生成樹
englishTitle: Prim's Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/minimum-spanning-tree, algorithm/greedy]
tags: [圖論, 最小生成樹, 貪婪, 優先佇列]
difficulty: intermediate
summary: 從任一節點開始，每次把離目前這棵樹最近的節點接進來，直到全部相連。
coreIdea: 樹與外界之間最便宜的那條邊，一定可以安全地選取。
cover: { motif: mst/grow, palette: sage }
metadata:
  timeComplexity: { best: O((V + E) log V), average: O((V + E) log V), worst: O((V + E) log V) }
  spaceComplexity: O(V + E)
  complexityAssumptions: 使用相鄰串列與二元堆積的 lazy 版本，此為上界；以陣列掃描的版本為 O(V²)。
  input: 連通的無向加權圖
  output: 最小生成樹的邊與總權重
  constraints: [圖必須是無向圖, 圖必須連通才能得到生成樹, 權重可以為負]
  designParadigm: [貪婪法]
  implementations: [cpp, python, javascript]
  applications: [網路佈線, 稠密圖的最小連接, 迷宮生成]
relationships:
  - { type: prerequisite, label: 優先佇列 Priority Queue, note: 快速取出最便宜的候選邊 }
  - { type: prerequisite, label: 圖 Graph, note: 以節點與邊描述連接關係 }
  - { type: alternative, targetId: kruskal, note: 先排序所有邊，再逐步合併群組 }
  - { type: related, targetId: dijkstra, note: 程式結構幾乎相同，但比較的鍵值不同 }
references:
  - { title: Shortest Connection Networks And Some Generalizations, authors: R. C. Prim, year: 1957, source: 'Bell System Technical Journal 36(6), 1389–1401', url: 'https://doi.org/10.1002/j.1538-7305.1957.tb01515.x', verified: true }
  - { title: O jistém problému minimálním, authors: Vojtěch Jarník, year: 1930, source: 'Práce moravské přírodovědecké společnosti 6(4), 57–63', url: 'https://dml.cz/handle/10338.dmlcz/500726', verified: true }
visualization: { pluginId: prim, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Prim 演算法讓一棵樹從單一節點慢慢長大。每一步都選擇連接「樹內」與「樹外」的最便宜邊，把新節點接進來。

## 為什麼需要它？

它和 [[kruskal|Kruskal]] 一樣求最小生成樹，但不需要事先排序所有邊。圖很稠密時，用陣列實作只要 $O(V^2)$。

## 解決什麼問題？

以最低總權重連接所有節點。

## 簡單範例

```mermaid
flowchart LR
  A ---|1| B
  B ---|2| C
  A ---|3| C
  C ---|4| D
  B ---|5| D
```

從 A 開始：接上 B(1)，再接上 C(2)，最後接上 D(4)。總權重 7。

## 複雜度摘要

二元堆積版本 $O((V+E) \log V)$；陣列版本 $O(V^2)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

城市的自來水管網從水廠開始擴張。每次都把目前最容易接上的社區接進來。新社區接上後，又成為下一次擴張的起點。

## 直觀解法與它的問題

每一步都掃描所有邊，找出最便宜的外連邊，需要 $O(VE)$。大部分的邊在上一步已經看過，沒有必要重新檢查。

## 一步步想到它

1. 隨便選一個節點，它一定在最終的樹中。
2. 樹遲早要連到外面，那就選最便宜的外連邊。
3. 接上新節點後，只有**新節點的邊**是新的候選。
4. 把候選邊放進優先佇列，每次取最小的即可。

## 核心設計思想

> 維持一棵永遠連通的樹，每次以最低成本跨出一步。

## 圖像化：樹與邊界

| 樹內 | 候選邊（由小到大） | 選取 |
| --- | --- | --- |
| A | A–B(1)、A–C(3) | A–B |
| A B | B–C(2)、A–C(3)、B–D(5) | B–C |
| A B C | A–C(3)✗、C–D(4)、B–D(5) | C–D |

A–C 的兩端都已在樹內，取出時直接丟棄。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 把 $(0, s)$ 放入優先佇列。
2. 取出權重最小的候選 $(w, u)$。若 $u$ 已在樹內，跳過。
3. 把 $u$ 加入樹，累加 $w$。
4. 把 $u$ 連到樹外節點的邊放入佇列。
5. 重複到所有節點都在樹內。

## 逐步範例

| 取出 | 決策 | 加入佇列 | 累計 |
| :-: | --- | --- | :-: |
| (0, A) | 加入 A | (1, B) (3, C) | 0 |
| (1, B) | 加入 B | (2, C) (5, D) | 1 |
| (2, C) | 加入 C | (4, D) | 3 |
| (3, C) | C 已在樹內，跳過 | – | 3 |
| (4, D) | 加入 D，完成 | – | 7 |

## 虛擬碼

```text
PRIM(G, s)
  inTree ← ∅;  total ← 0
  PQ ← {(0, s)}
  while PQ is not empty and |inTree| < |V|
      (w, u) ← EXTRACT-MIN(PQ)
      if u in inTree
          continue
      add u to inTree
      total ← total + w
      for each edge (u, v, weight)
          if v not in inTree
              INSERT(PQ, (weight, v))
  return total
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**切割性質**：把節點分成兩群，若已選的邊都不跨越這個切割，則跨越切割的最小權重邊可以與已選的邊一起放進某棵最小生成樹。證明見 [[kruskal|Kruskal]]。

**不變量**：已選的邊包含於某棵最小生成樹。

每一步取「樹內」與「樹外」為切割。已選的邊全在樹內，不跨越切割。優先佇列包含所有跨越切割的邊（以及一些已失效的邊），取出的有效最小者就是跨越切割的最小邊。依切割性質，不變量維持。加入 $V-1$ 條邊後，得到的就是最小生成樹。

## 與 Dijkstra 的差別

兩者都從一個節點擴張，也都用優先佇列，只有鍵值不同：

| | 放入佇列的鍵值 | 意義 |
| --- | --- | --- |
| Prim | $w(u, v)$ | 離**整棵樹**多近 |
| Dijkstra | $dist[u] + w(u, v)$ | 離**起點**多近 |

因此 Prim 可以處理負權重：它只比較單條邊的大小，不累加。

## 複雜度推導

每條無向邊最多放入佇列兩次，每次操作 $O(\log E) = O(\log V)$，所以是 $O(E \log V)$；加上節點初始化，寫作 $O((V + E)\log V)$。

陣列版本為每個樹外節點記錄最便宜的外連邊。每步用 $O(V)$ 找最小值，再用 $O(V)$ 更新，總共 $O(V^2)$。稠密圖中 $E \approx V^2$，這比堆積版本的 $O(V^2 \log V)$ 好。

## 成立條件與 Edge Cases

- 不連通時只會得到起點所在部分的樹。
- 自環會因為節點已在樹內而忽略；平行邊自動取較小者。
- 起點不影響總權重。

## 優點與缺點

**優點**：過程中始終連通、稠密圖表現好、邊可以即時產生。

**缺點**：需要相鄰結構；平行化較困難。

# 程式實作 {#implementation level=5}

## 優先佇列版本

```cpp
#include <functional>
#include <queue>
#include <utility>
#include <vector>

// graph[u] 為 {v, weight}。回傳總權重；圖不連通時回傳 false
std::pair<bool, long long>
prim(const std::vector<std::vector<std::pair<int, long long>>>& graph) {
    if (graph.empty()) return {true, 0};
    using Item = std::pair<long long, int>;             // (權重, 節點)
    std::priority_queue<Item, std::vector<Item>, std::greater<Item>> pq;
    std::vector<bool> inTree(graph.size(), false);
    std::size_t count = 0;
    long long total = 0;
    pq.push({0, 0});
    while (!pq.empty() && count < graph.size()) {
        Item top = pq.top();
        pq.pop();
        int u = top.second;
        if (inTree[u]) continue;                        // 已在樹內
        inTree[u] = true;
        total += top.first;
        ++count;
        for (const auto& edge : graph[u])
            if (!inTree[edge.first]) pq.push({edge.second, edge.first});
    }
    return {count == graph.size(), total};
}
```

```python
import heapq


def prim(graph, start):
    """graph[u] 為 (v, weight) 的列表。回傳 (選取的邊, 總權重)。"""
    in_tree, tree, total = set(), [], 0
    pq = [(0, start, None)]                  # (權重, 節點, 從哪裡接上)
    while pq and len(in_tree) < len(graph):
        w, u, parent = heapq.heappop(pq)
        if u in in_tree:                     # 已在樹內
            continue
        in_tree.add(u)
        total += w
        if parent is not None:
            tree.append((parent, u, w))
        for v, weight in graph[u]:
            if v not in in_tree:
                heapq.heappush(pq, (weight, v, u))
    if len(in_tree) < len(graph):
        raise ValueError("圖不連通")
    return tree, total
```

```javascript
// 陣列版本，O(V²)，適合稠密圖。weights[i][j] 沒有邊時為 Infinity
function prim(weights) {
  const n = weights.length
  const best = Array(n).fill(Infinity)      // 接到目前這棵樹的最低成本
  const parent = Array(n).fill(-1)
  const inTree = Array(n).fill(false)
  const tree = []
  let total = 0
  if (n) best[0] = 0
  for (let step = 0; step < n; step++) {
    let u = -1
    for (let v = 0; v < n; v++) {
      if (!inTree[v] && (u === -1 || best[v] < best[u])) u = v
    }
    if (best[u] === Infinity) throw new Error('圖不連通')
    inTree[u] = true
    total += best[u]
    if (parent[u] !== -1) tree.push([parent[u], u, best[u]])
    for (let v = 0; v < n; v++) {
      if (!inTree[v] && weights[u][v] < best[v]) {   // 比較單條邊，不累加
        best[v] = weights[u][v]
        parent[v] = u
      }
    }
  }
  return { tree, total }
}
```

## 輸入與輸出

```python
graph = {
    "A": [("B", 1), ("C", 3)],
    "B": [("A", 1), ("C", 2), ("D", 5)],
    "C": [("A", 3), ("B", 2), ("D", 4)],
    "D": [("C", 4), ("B", 5)],
}
print(prim(graph, "A"))   # ([('A', 'B', 1), ('B', 'C', 2), ('C', 'D', 4)], 7)
```

## 常見錯誤

1. **把累積距離放進佇列。** 那會變成 Dijkstra，得到最短路徑樹。
2. **放入佇列時就標記為樹內。** 必須在**取出**時才標記。
3. **忘記無向圖的兩個方向都要加入相鄰串列。**
4. **不檢查連通性。**

# 延伸學習 {#beyond level=6}

## 實務應用

網路與電路佈線、以隨機權重生成迷宮、影像分割，以及平面上點集合的最小連接（所有點對都有邊，屬於稠密圖）。

## 何時適合使用

圖很稠密、邊能即時計算，或需要從指定節點開始擴張。

## 何時不適合使用

只有邊列表且圖很稀疏時，[[kruskal|Kruskal]] 更直接。

## 相似演算法比較

| 演算法 | 選擇依據 | 產生的結果 |
| --- | --- | --- |
| Prim | 離樹最近的節點 | 最小生成樹 |
| Kruskal | 全域最便宜且不成環的邊 | 最小生成樹 |
| Dijkstra | 離起點最近的節點 | 最短路徑樹 |

## 變體與改良

- **費波那契堆積**：理論上 $O(E + V \log V)$。
- **eager 版本**：以可更新鍵值的堆積，讓佇列中每個節點最多出現一次。

## 接下來可以讀什麼？

把本書與 [[dijkstra|Dijkstra]] 的程式並排閱讀，找出唯一關鍵的那一行差異。
