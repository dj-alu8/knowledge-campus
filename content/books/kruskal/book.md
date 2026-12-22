---
id: kruskal
slug: kruskal
title: Kruskal 最小生成樹
englishTitle: Kruskal's Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/minimum-spanning-tree, algorithm/greedy]
tags: [圖論, 最小生成樹, 貪婪, 並查集]
difficulty: intermediate
summary: 把所有邊由便宜到昂貴排好，依序選取，只要不形成環就留下。最後得到連接所有節點的最低總成本。
coreIdea: 連接兩個不同群組的最便宜邊，一定可以放進某棵最小生成樹。
cover: { motif: mst/forest, palette: moss }
metadata:
  timeComplexity: { best: O(E log E), average: O(E log E), worst: O(E log E) }
  spaceComplexity: O(V + E)
  complexityAssumptions: 以比較排序處理邊，並使用含路徑壓縮與依大小合併的並查集。E log E 與 E log V 在簡單圖中同階。
  input: 無向加權圖的節點數與邊列表
  output: 最小生成樹的邊與總權重；不連通時為最小生成森林
  constraints: [圖必須是無向圖, 權重可以為負]
  designParadigm: [貪婪法]
  implementations: [cpp, python, javascript]
  applications: [網路與管線鋪設, 單一連結分群, 近似演算法]
relationships:
  - { type: prerequisite, label: 並查集 Disjoint Set Union, note: 快速判斷兩個節點是否已經相連 }
  - { type: prerequisite, label: 圖 Graph, note: 以節點與邊描述連接關係 }
  - { type: alternative, targetId: prim, note: 從一個節點逐步擴張，適合稠密圖 }
  - { type: related, targetId: merge-sort, note: 主要成本來自對邊排序 }
  - { type: related, label: 貪婪演算法 Greedy, note: 以交換論證證明局部選擇正確 }
references:
  - { title: On the shortest spanning subtree of a graph and the traveling salesman problem, authors: Joseph B. Kruskal, year: 1956, source: 'Proceedings of the American Mathematical Society 7(1), 48–50', url: 'https://doi.org/10.1090/S0002-9939-1956-0078686-7', verified: true }
visualization: { pluginId: kruskal, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Kruskal 演算法尋找**最小生成樹**：用最低的總權重把所有節點連在一起，而且沒有環。做法是從最便宜的邊開始選，遇到會形成環的就跳過。

## 為什麼需要它？

要用電纜連接許多城鎮時，不需要每兩個城鎮都直接相連，只要整體連通即可。問題是選哪些路線最便宜。

## 解決什麼問題？

在無向加權圖中，選出 $V-1$ 條邊連接所有節點，並讓總權重最小。

## 簡單範例

```mermaid
flowchart LR
  A ---|1| B
  B ---|2| C
  A ---|3| C
  C ---|4| D
  B ---|5| D
```

依序選 A–B(1)、B–C(2)；A–C(3) 會形成環，跳過；選 C–D(4)。總權重 7。

## 複雜度摘要

時間 $O(E \log E)$，主要來自排序；空間 $O(V + E)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

一群小島要造橋相連。每次都造目前最便宜的橋，但若兩座島已經能互通，就不必再造。小島群逐漸合併，最後變成一個整體。

## 直觀解法與它的問題

列舉所有生成樹再取最小值。完全圖有 $V^{V-2}$ 棵生成樹，10 個節點就有一億棵。

## 一步步想到它

1. 最後的結果一定沒有環：環上拿掉最貴的一條邊，仍然連通，而且不會更貴。
2. 所以只需要決定留下哪些邊。便宜的邊優先考慮很自然。
3. 什麼時候不該選？兩端已經連通時，加入只會形成環。
4. 需要快速回答「這兩點已經連通了嗎？」這就是並查集的工作。

## 核心設計思想

> 先排序，再逐一判斷；每個決定都不需要反悔。

## 圖像化：森林逐漸合併

| 選取的邊 | 群組 |
| --- | --- |
| 開始 | {A} {B} {C} {D} |
| A–B (1) | {A B} {C} {D} |
| B–C (2) | {A B C} {D} |
| C–D (4) | {A B C D} |

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 每個節點自成一個群組。
2. 把所有邊依權重由小到大排序。
3. 依序檢查每條邊 $(u, v)$：若在不同群組，就選它並合併群組。
4. 選到 $V-1$ 條邊時結束。

## 逐步範例

| 邊 | 權重 | 兩端的群組 | 決策 | 累計 |
| :-: | :-: | --- | --- | :-: |
| A–B | 1 | {A} 與 {B} | 選取 | 1 |
| B–C | 2 | {A B} 與 {C} | 選取 | 3 |
| A–C | 3 | 同一組 | 跳過，會形成環 | 3 |
| C–D | 4 | {A B C} 與 {D} | 選取，已有 3 條邊 | 7 |

## 並查集如何運作？

每個群組是一棵樹，樹根代表該群組。`find` 往上走到樹根；`union` 把一棵樹接到另一棵底下。沿途把節點直接指向更高的祖先（路徑壓縮），之後的查詢就很快。

## 虛擬碼

```text
KRUSKAL(V, E)
  T ← ∅
  for each v in V
      MAKE-SET(v)
  sort E by weight ascending
  for each edge (u, v, w) in E
      if FIND(u) ≠ FIND(v)
          T ← T ∪ {(u, v, w)}
          UNION(u, v)
  return T
```

# 深入分析 {#deep-dive level=4}

## 切割性質

把節點分成兩群（一個**切割**）。若已選的邊都沒有跨越這個切割，則跨越切割的最小權重邊 $e$，可以與已選的邊一起放進某棵最小生成樹。

**證明（交換論證）**：設最小生成樹 $T$ 包含已選的邊，但不包含 $e$。把 $e$ 加入 $T$ 會形成一個環，環上必有另一條跨越切割的邊 $f$。因為 $w(e) \le w(f)$，用 $e$ 取代 $f$ 得到的仍是生成樹，總權重不增加，所以它也是最小生成樹，而且包含 $e$ 與所有已選的邊（$f$ 跨越切割，所以不是已選的邊）。∎

## 正確性證明

**不變量**：已選的邊集合，永遠包含於某棵最小生成樹。

選取 $(u, v)$ 時，令切割的一側為 $u$ 所在的群組。已選的邊都在群組內部，不跨越切割。任何跨越切割的邊若更便宜，先前處理時兩端也會在不同群組，早就被選取了。因此 $(u, v)$ 是跨越切割的最小邊，依切割性質，不變量維持。

## 複雜度推導

- 排序：$O(E \log E)$。
- $2E$ 次 `find` 與最多 $V-1$ 次 `union`：$O((V + E)\,\alpha(V))$，$\alpha$ 為反阿克曼函數，實務上不超過 4。
- 排序為主要成本。簡單圖中 $E \le V^2$，所以 $\log E \le 2\log V$，也可寫成 $O(E \log V)$。

## 成立條件與 Edge Cases

- 圖不連通時，結果是最小生成**森林**，邊數少於 $V-1$。
- 權重全部相異時，最小生成樹唯一；有相同權重時可能有多棵，但總權重相同。
- 負權重可以正確處理，因為只比較大小。
- 有向圖不適用，需使用 Chu–Liu/Edmonds 演算法。

## 優點與缺點

**優點**：概念簡單、適合稀疏圖、邊已排序時幾乎是線性。

**缺點**：需要先取得所有邊並排序。

# 程式實作 {#implementation level=5}

## 搭配並查集

```cpp
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>

struct Edge { int u, v; long long weight; };

struct DisjointSet {
    std::vector<int> parent, size;
    explicit DisjointSet(int n) : parent(n), size(n, 1) {
        std::iota(parent.begin(), parent.end(), 0);
    }
    int find(int x) {
        while (parent[x] != x) x = parent[x] = parent[parent[x]];  // 路徑壓縮
        return x;
    }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;                  // 已經連通
        if (size[a] < size[b]) std::swap(a, b);
        parent[b] = a;                             // 小的接到大的底下
        size[a] += size[b];
        return true;
    }
};

// 回傳選取的邊；若數量少於 n - 1，代表圖不連通
std::vector<Edge> kruskal(int n, std::vector<Edge> edges) {
    std::sort(edges.begin(), edges.end(),
              [](const Edge& a, const Edge& b) { return a.weight < b.weight; });
    DisjointSet groups(n);
    std::vector<Edge> tree;
    for (const Edge& e : edges)
        if (groups.unite(e.u, e.v)) tree.push_back(e);
    return tree;
}
```

```python
def kruskal(n, edges):
    """節點為 0..n-1，edges 為 (u, v, w)。回傳 (選取的邊, 總權重)。"""
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]      # 路徑壓縮
            x = parent[x]
        return x

    tree, total = [], 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        a, b = find(u), find(v)
        if a == b:                             # 已經連通，會形成環
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a                          # 小的接到大的底下
        size[a] += size[b]
        tree.append((u, v, w))
        total += w
    return tree, total
```

```javascript
// 節點為 0..n-1，edges 為 [u, v, w]
function kruskal(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i)
  const size = Array(n).fill(1)
  const find = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]]   // 路徑壓縮
    return x
  }
  const tree = []
  let total = 0
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    let a = find(u), b = find(v)
    if (a === b) continue                                       // 已經連通，會形成環
    if (size[a] < size[b]) [a, b] = [b, a]
    parent[b] = a                                               // 小的接到大的底下
    size[a] += size[b]
    tree.push([u, v, w])
    total += w
  }
  return { tree, total }
}
```

## 輸入與輸出

```python
A, B, C, D = range(4)
edges = [(A, B, 1), (B, C, 2), (A, C, 3), (C, D, 4), (B, D, 5)]
print(kruskal(4, edges))   # ([(0, 1, 1), (1, 2, 2), (2, 3, 4)], 7)
```

## 常見錯誤

1. **比較節點而不是樹根。** 應比較 `find(u)` 與 `find(v)`。
2. **合併時直接改 `parent[u] = v`。** 必須連接兩個樹根，否則會拆散群組。
3. **忘記檢查連通性。** 邊數少於 $V-1$ 時不是生成樹。
4. **把最小生成樹當成最短路徑。** 樹上兩點之間的路徑不一定最短。

# 延伸學習 {#beyond level=6}

## 實務應用

電纜與水管的鋪設規劃；提早停止在 $k$ 個群組，就是**單一連結分群**；也是旅行推銷員問題在三角不等式成立時 2 倍近似解的第一步。

## 何時適合使用

圖較稀疏、邊列表現成，或邊已經排序。

## 何時不適合使用

非常稠密的圖，或邊需要即時計算時，考慮 [[prim|Prim]]。

## 相似演算法比較

| | Kruskal | Prim |
| --- | --- | --- |
| 擴張方式 | 多棵樹逐漸合併 | 一棵樹逐漸長大 |
| 核心結構 | 排序與並查集 | 優先佇列 |
| 時間 | $O(E \log E)$ | $O(E \log V)$ 或 $O(V^2)$ |
| 適合 | 稀疏圖 | 稠密圖（陣列版本） |

## 變體與改良

- **Borůvka 演算法**：每輪讓所有群組同時選最便宜的外連邊，適合平行化。
- **最大生成樹**：改為由大到小排序。
- **Filter-Kruskal**：以類似快速排序的分割，避免排序不需要的邊。

## 接下來可以讀什麼？

讀 [[prim|Prim 演算法]]，同一個切割性質會導出完全不同的程式。
