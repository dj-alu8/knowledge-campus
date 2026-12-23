---
id: bfs
slug: bfs
title: 廣度優先搜尋
englishTitle: Breadth-First Search
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/graph-theory]
tags: [圖論, 走訪, 佇列, 無權重最短路徑]
difficulty: beginner
summary: 從起點開始一層一層往外走訪。每個節點第一次被看到時，走過的邊數就是最少的。
coreIdea: 用先進先出的佇列，保證距離較近的節點一定先被處理。
cover: { motif: graph/bfs, palette: sky }
metadata:
  timeComplexity: { best: O(V), average: O(V + E), worst: O(V + E) }
  spaceComplexity: O(V)
  complexityAssumptions: 使用相鄰串列，從單一起點走訪可到達的部分。最佳情況是起點沒有鄰居，只剩初始化成本。空間不含圖本身。
  input: 圖 G = (V, E) 與起點 s
  output: 起點到每個可到達節點的最少邊數
  constraints: [最短路徑性質只適用於所有邊成本相同的圖]
  designParadigm: [圖走訪]
  implementations: [cpp, python, javascript]
  applications: [迷宮最短路徑, 社交網路的距離, 網頁爬蟲, 狀態空間搜尋]
relationships:
  - { type: prerequisite, targetId: queue, note: 先進先出的順序是正確性的關鍵 }
  - { type: prerequisite, targetId: graph, note: 以節點與邊描述連接關係 }
  - { type: alternative, targetId: dfs, note: 一路走到底再回頭，適合探索結構 }
  - { type: used-by, targetId: dijkstra, note: 把同樣的擴張概念推廣到非負權重 }
references:
  - { title: 'Introduction to Algorithms, 3rd edition (§22.2 Breadth-first search)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: bfs, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

廣度優先搜尋（BFS）從起點出發，先走訪所有距離 1 的節點，再走訪距離 2 的，依此類推。

## 為什麼需要它？

在每一步成本相同的情況下，它第一次抵達某個節點時，走的就是**步數最少**的路。

## 解決什麼問題？

走訪所有可到達的節點，並求出無權重圖的最短路徑。

## 簡單範例

```mermaid
flowchart LR
  A --- B
  A --- C
  B --- D
  C --- D
  D --- E
```

從 A 出發：第 0 層 A，第 1 層 B、C，第 2 層 D，第 3 層 E。

## 複雜度摘要

時間 $O(V + E)$；額外空間 $O(V)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

把石頭丟進池塘，水波一圈一圈往外擴散。離中心 1 公尺的地方，一定比 2 公尺的地方先被碰到。

## 直觀解法與它的問題

可以列出所有從起點到終點的路徑，取最短的一條。但路徑數可能呈指數成長，而且有環時甚至無窮多。

## 一步步想到它

1. 距離 1 的節點很容易知道：起點的鄰居。
2. 距離 2 的節點，是距離 1 節點的鄰居中**還沒看過**的那些。
3. 因此只要依發現的順序處理節點，就會自然由近到遠。
4. 「先發現、先處理」正是佇列。

## 核心設計思想

> 讓處理順序與距離順序一致，第一次看到就是最短。

## 圖像化：佇列中的兩層

| 時刻 | 佇列 | 距離 |
| --- | --- | --- |
| 開始 | A | 0 |
| 處理 A 後 | B C | 1 1 |
| 處理 B 後 | C D | 1 2 |
| 處理 C 後 | D | 2 |

任何時候，佇列中的距離都由小到大，而且最多只差 1。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 令 $dist[s] = 0$，把 $s$ 放入佇列。
2. 取出佇列最前面的節點 $u$。
3. 對每個尚未發現的鄰居 $v$，令 $dist[v] = dist[u] + 1$，**立即標記**並放入佇列。
4. 重複到佇列為空。

## 逐步範例

| 取出 | 檢查鄰居 | 決策 | 佇列 |
| :-: | --- | --- | --- |
| A | B, C | 都是新的，距離 1 | B C |
| B | A, D | A 已發現；D 距離 2 | C D |
| C | A, D | 都已發現，跳過 | D |
| D | B, C, E | E 距離 3 | E |
| E | D | 已發現 | 空 |

## 虛擬碼

```text
BFS(G, s)
  for each v in V
      dist[v] ← ∞
  dist[s] ← 0
  Q ← {s}
  while Q is not empty
      u ← DEQUEUE(Q)
      for each neighbor v of u
          if dist[v] = ∞
              dist[v] ← dist[u] + 1
              ENQUEUE(Q, v)
  return dist
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

令 $\delta(v)$ 為從 $s$ 到 $v$ 的最少邊數。

**引理**：佇列中的距離依序不遞減，且最大與最小最多相差 1。一開始只有 $s$，成立。取出距離 $d$ 的節點時，只會在尾端加入距離 $d+1$ 的節點，因此性質保持。

**定理**：BFS 結束時，$dist[v] = \delta(v)$。對 $\delta$ 用歸納法。$\delta = 0$ 時只有 $s$。假設所有 $\delta = k$ 的節點都正確。設 $\delta(v) = k+1$，則它在某條最短路徑上的前一個節點 $u$ 滿足 $\delta(u) = k$，且 $dist[u] = k$。處理 $u$ 時，$v$ 要不是還沒被發現而得到 $k+1$，就是已被更早處理的節點發現，距離不超過 $k+1$。$dist[v]$ 又是實際路徑的長度，不會小於 $\delta(v)$，所以恰為 $k+1$。

## 時間複雜度推導

每個節點最多入列一次、出列一次，共 $O(V)$。每個節點出列時檢查其相鄰串列一次，所有相鄰串列的總長在有向圖為 $E$，無向圖為 $2E$。合計 $O(V + E)$。若用相鄰矩陣，每個節點需檢查 $V$ 格，變成 $O(V^2)$。

## 空間複雜度

距離表與佇列各為 $O(V)$。星狀圖的所有葉節點會同時在佇列中，所以這個上界會發生。

## 成立條件與 Edge Cases

- 邊有不同權重時，最少邊數不等於最低成本。
- 不連通的圖只會走訪起點所在的部分；要走訪全部，需對每個未發現的節點重新啟動。
- 自環與平行邊會因為「已發現」而被忽略。

## 優點與缺點

**優點**：無權重最短路徑、簡單、一定能找到最近的解。

**缺點**：分支很多時，佇列可能占用大量記憶體。

# 程式實作 {#implementation level=5}

## 計算距離

```cpp
#include <queue>
#include <vector>

// 回傳到每個節點的最少邊數；到不了為 -1
std::vector<int> bfs(const std::vector<std::vector<int>>& graph, int source) {
    std::vector<int> dist(graph.size(), -1);
    std::queue<int> q;
    dist[source] = 0;
    q.push(source);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : graph[u]) {
            if (dist[v] != -1) continue;   // 已發現
            dist[v] = dist[u] + 1;         // 入列時就標記
            q.push(v);
        }
    }
    return dist;
}
```

```python
from collections import deque


def bfs(graph, source):
    """回傳 {節點: 最少邊數}，只包含可到達的節點。"""
    dist = {source: 0}
    queue = deque([source])
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if v not in dist:              # 尚未發現
                dist[v] = dist[u] + 1      # 入列時就標記
                queue.append(v)
    return dist
```

```javascript
// 回傳 Map(節點 → 最少邊數)，只包含可到達的節點
function bfs(graph, source) {
  const dist = new Map([[source, 0]])
  const queue = [source]
  for (let head = 0; head < queue.length; head++) {  // 移動索引，避免 shift() 的成本
    const u = queue[head]
    for (const v of graph[u]) {
      if (dist.has(v)) continue                      // 已發現
      dist.set(v, dist.get(u) + 1)                   // 入列時就標記
      queue.push(v)
    }
  }
  return dist
}
```

## 輸入與輸出

```python
graph = {"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "D"],
         "D": ["B", "C", "E"], "E": ["D"]}
print(bfs(graph, "A"))   # {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 3}
```

想還原路徑時，另外記錄每個節點是由誰發現的，再從終點往回走。

## 常見錯誤

1. **出列時才標記。** 同一個節點可能被重複放入佇列很多次。應在**入列時**標記。
2. **用在有權重的圖。** 請改用 [[dijkstra|Dijkstra]]。
3. **Python 使用 `list.pop(0)`。** 每次需 $O(n)$ 搬移，應使用 `deque`。
4. **忘記處理環。** 沒有標記已發現的節點，就會無窮迴圈。

# 延伸學習 {#beyond level=6}

## 實務應用

網格迷宮、社交網路中的幾度分隔、從首頁出發的爬蟲、滑塊謎題的最少步數，以及垃圾回收中的可到達性分析。

## 何時適合使用

每一步成本相同，且需要最短步數；或目標可能離起點很近。

## 何時不適合使用

邊有不同權重；圖非常寬而目標很深，記憶體不足時。

## 相似演算法比較

| 演算法 | 待處理結構 | 順序 | 最短路徑 |
| --- | --- | --- | --- |
| BFS | 佇列 | 由近到遠 | 無權重圖 |
| DFS | 堆疊 | 一路到底 | 不保證 |
| Dijkstra | 優先佇列 | 依累積成本 | 非負權重圖 |

## 變體與改良

- **多源 BFS**：一開始放入多個起點，求每個節點到最近起點的距離。
- **雙向 BFS**：從兩端同時搜尋，通常能大幅減少走訪的節點。
- **0-1 BFS**：權重為 0 或 1 時使用雙端佇列。

## 接下來可以讀什麼？

接著讀 [[dfs|深度優先搜尋]]比較兩種走訪順序，或讀 [[dijkstra|Dijkstra]] 處理有權重的圖。
