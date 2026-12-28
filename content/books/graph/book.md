---
id: graph
slug: graph
title: "圖與它的表示法"
englishTitle: "Graphs and How to Store Them"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/graph]
tags: ["節點與邊","相鄰串列","相鄰矩陣"]
difficulty: beginner
summary: "以節點表示事物、以邊表示關係。相鄰串列省空間，相鄰矩陣查得快，選哪一種取決於圖有多密。"
coreIdea: "只關心「誰和誰有關係」，其他細節都可以先拿掉。"
cover: { motif: graph/network, palette: sky }
metadata:
  spaceComplexity: "O(V + E)"
  complexityAssumptions: "指相鄰串列；相鄰矩陣需要 O(V²)。V 為節點數，E 為邊數。"
  constraints: ["相鄰串列查詢某條邊是否存在需要掃描鄰居","相鄰矩陣在稀疏圖上浪費空間"]
  applications: ["道路與航線","社群網路","網頁連結","工作的先後相依"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: dynamic-array, note: "相鄰串列就是「陣列的陣列」" }
  - { type: used-by, targetId: bfs, note: "由近到遠走訪圖" }
  - { type: used-by, targetId: dfs, note: "沿一條路走到底再回頭" }
  - { type: used-by, targetId: dijkstra, note: "在加權圖上找最短路徑" }
  - { type: related, targetId: union-find, note: "只在乎是否連通時更輕巧" }
  - { type: used-by, targetId: driving-side, note: 國家是點，邊界是邊 }
  - { type: related, targetId: epidemic-sir, note: 疫情沿著接觸網路擴散 }
references:
  - { title: "Algorithm 447: Efficient Algorithms for Graph Manipulation", authors: "John Hopcroft, Robert Tarjan", year: 1973, source: "Communications of the ACM 16(6), 372–378", url: "https://doi.org/10.1145/362248.362272", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

圖由**節點**（vertex）與**邊**（edge）組成。節點是事物，邊表示兩個事物之間有關係。它不是統計圖表，也不管節點畫在哪裡，只管誰連到誰。

```mermaid
flowchart LR
  A((A)) --- B((B))
  A --- C((C))
  B --- C
  B --- D((D))
```

## 常見的種類

| 種類 | 意思 | 例子 |
| --- | --- | --- |
| 無向圖 | 關係是雙向的 | 互為好友 |
| 有向圖 | 關係有方向 | 追蹤、網頁連結 |
| 加權圖 | 每條邊有數值 | 道路長度 |

## 兩種存法

| | 相鄰串列 | 相鄰矩陣 |
| --- | --- | --- |
| 空間 | $O(V + E)$ | $O(V^2)$ |
| $u$ 與 $v$ 相連嗎？ | $O(\deg u)$ | $O(1)$ |
| 列出 $u$ 的鄰居 | $O(\deg u)$ | $O(V)$ |

$\deg u$ 是 $u$ 的鄰居數量。

# 建立直覺 {#intuition level=2}

## 生活化比喻

捷運路線圖把真實的彎曲、距離與地形都拿掉，只留下車站與連線。正因為拿掉了，你才能一眼看出要在哪裡轉車。圖就是這種「只留下關係」的思考方式。

## 看出圖在哪裡

很多問題表面上沒有圖：

- **迷宮**：每一格是節點，相鄰而且可走的格子之間有邊。
- **修課順序**：課程是節點，「先修」是有方向的邊。
- **魔術方塊**：每種狀態是節點，轉一下是一條邊。

一旦認出圖，就能直接套用已知的演算法。

# 運作原理 {#how-it-works level=3}

## 相鄰串列

替每個節點存一份鄰居清單。上圖寫成：

| 節點 | 鄰居 |
| :-: | --- |
| A | B、C |
| B | A、C、D |
| C | A、B |
| D | B |

無向圖的每條邊會出現兩次，所以總長度是 $2E$。

## 相鄰矩陣

用 $V \times V$ 的表格，有邊填 1，沒有填 0：

| | A | B | C | D |
| :-: | :-: | :-: | :-: | :-: |
| **A** | 0 | 1 | 1 | 0 |
| **B** | 1 | 0 | 1 | 1 |
| **C** | 1 | 1 | 0 | 0 |
| **D** | 0 | 1 | 0 | 0 |

無向圖的矩陣左右對稱。加權圖把 1 換成權重，沒有邊填 $\infty$。

## 該選哪一種？

- 一億個使用者、每人幾百位好友：矩陣要 $10^{16}$ 格，不可能，用串列。
- 節點只有幾百個而且幾乎兩兩相連，或反覆查詢任意兩點：矩陣簡單又快，[[floyd-warshall|Floyd-Warshall]] 就直接在矩陣上計算。

# 深入分析 {#deep-dive level=4}

## 幾個基本事實

**握手定理**：無向圖所有節點的度數總和等於 $2E$，因為每條邊恰好貢獻給兩端各 1。由此可知，度數為奇數的節點一定有偶數個。

**邊數的範圍**：沒有自環與重複邊的無向圖，邊數最多 $\frac{V(V-1)}{2}$。接近上限稱為**稠密**，接近 $V$ 則是**稀疏**。現實中的大型圖幾乎都是稀疏的。

**樹**：連通而且沒有環的無向圖就是樹，正好有 $V - 1$ 條邊。少一條就斷開，多一條就形成環。

## 為什麼走訪是 O(V + E)？

使用相鄰串列時，每個節點處理一次，每個節點只看自己的鄰居。所有鄰居清單的總長是 $2E$，所以合計 $O(V + E)$。若改用矩陣，每個節點都要掃過整列，變成 $O(V^2)$，與邊有多少無關。

# 程式實作 {#implementation level=5}

## 建立圖並互相轉換

```python
def adjacency_list(nodes, edges, directed=False):
    adj = {n: [] for n in nodes}     # 孤立的節點也要有一份空清單
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)
    return adj

def to_matrix(adj):
    nodes = list(adj)
    at = {n: i for i, n in enumerate(nodes)}
    m = [[0] * len(nodes) for _ in nodes]
    for u in nodes:
        for v in adj[u]:
            m[at[u]][at[v]] = 1
    return m

def edge_count(adj):
    """無向圖的邊數：度數總和的一半"""
    return sum(len(v) for v in adj.values()) // 2
```

```javascript
function adjacencyList(nodes, edges, directed = false) {
  const adj = new Map(nodes.map((n) => [n, []]))   // 孤立的節點也要有一份空清單
  for (const [u, v] of edges) {
    adj.get(u).push(v)
    if (!directed) adj.get(v).push(u)
  }
  return adj
}

function toMatrix(adj) {
  const nodes = [...adj.keys()]
  return nodes.map((u) => nodes.map((v) => (adj.get(u).includes(v) ? 1 : 0)))
}

// 無向圖的邊數：度數總和的一半
function edgeCount(adj) {
  return [...adj.values()].reduce((sum, list) => sum + list.length, 0) / 2
}
```

## 常見錯誤

1. **無向圖只加了一個方向。** 每條邊要加兩次。
2. **忘記沒有任何邊的節點。** 它們不會出現在邊的清單裡，必須另外提供節點清單。
3. **走訪時沒有記錄已拜訪的節點。** 圖可能有環，會永遠繞下去。

# 延伸學習 {#beyond level=6}

## 接下來可以讀什麼？

| 想知道 | 讀這本 |
| --- | --- |
| 最少幾步能到？ | [[bfs|廣度優先搜尋]] |
| 有沒有環？能到哪些地方？ | [[dfs|深度優先搜尋]] |
| 加權後的最短路徑 | [[dijkstra|Dijkstra]]、[[bellman-ford|Bellman-Ford]] |
| 有目標、想少看一些節點 | [[a-star-search|A* 搜尋]] |
| 用最低成本連接全部 | [[kruskal|Kruskal]]、[[prim|Prim]] |
| 互相可以到達的群組 | [[tarjan-scc|Tarjan SCC]] |

## 其他表示法

- **邊清單**：只存一串 $(u, v, w)$，適合需要排序所有邊的 Kruskal。
- **隱式圖**：不事先存邊，需要時才算出鄰居，例如迷宮與棋局。
