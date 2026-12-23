---
id: union-find
slug: union-find
title: "並查集"
englishTitle: "Union-Find"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/graph]
tags: ["連通性","路徑壓縮","分群"]
difficulty: intermediate
summary: "維護一堆不重疊的群組，支援合併兩群與查詢所屬群組，每次操作幾乎是常數時間。"
coreIdea: "每一群選一位代表；想知道兩人是不是同一群，只要比較代表。"
cover: { motif: mst/forest, palette: cream }
metadata:
  timeComplexity: { best: "O(1)", average: "O(α(n))", worst: "O(log n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "同時使用路徑壓縮與依大小合併；α 為反阿克曼函數，均攤為 O(α(n))，單次操作最壞 O(log n)。"
  constraints: ["只能合併，不能拆開","只知道是否連通，不知道路徑"]
  applications: ["最小生成樹","影像的連通區域","判斷無向圖是否有環","帳號合併"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: "理解均攤分析的意義" }
  - { type: used-by, targetId: kruskal, note: "判斷加入一條邊會不會形成環" }
  - { type: alternative, targetId: bfs, note: "圖不再變動時，走訪一次就能分群" }
references:
  - { title: "An Improved Equivalence Algorithm", authors: "Bernard A. Galler, Michael J. Fisher", year: 1964, source: "Communications of the ACM 7(5), 301–303", url: "https://doi.org/10.1145/364099.364331", verified: true }
  - { title: "Efficiency of a Good But Not Linear Set Union Algorithm", authors: "Robert Endre Tarjan", year: 1975, source: "Journal of the ACM 22(2), 215–225", url: "https://doi.org/10.1145/321879.321884", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

並查集管理許多不重疊的群組，只提供兩種操作：

- `find(x)`：回傳 $x$ 所屬群組的**代表**。
- `union(x, y)`：把兩人的群組合併成一個。

## 簡單範例

有 1 到 5 五個人，合併 (1, 2)、(3, 4)、(2, 3) 之後：

```mermaid
flowchart BT
  B((2)) --> A((1))
  C((3)) --> A
  D((4)) --> C
  E((5))
```

`find(1)` 與 `find(4)` 得到同一個代表，所以 1 與 4 相連，即使我們從沒直接合併過這兩人。

## 為什麼需要它？

每次都重新走訪整張圖來判斷「相連嗎？」，一次要 $O(V + E)$。如果邊是一條一條加進來，並查集幾乎不花時間就能回答。

## 複雜度摘要

兩種操作的均攤時間都是 $O(\alpha(n))$。$\alpha$ 成長極慢，對任何實際的 $n$ 都不超過 4，可以當成常數。

# 建立直覺 {#intuition level=2}

## 生活化比喻

學校的社團各有一位社長。想知道兩個人是不是同一個社團，不必比對整份名單，只要問「你的社長是誰？」。兩個社團合併時，只要其中一位社長認另一位為上級，底下的成員完全不用通知。

## 一步步改良

1. 每人記錄群組編號：查詢快，但合併要改寫一整群。
2. 改成每人只記一個「上級」，形成樹：合併只改一個指標，但樹可能變成長鏈，查詢變慢。
3. 合併時讓**小的接到大的**底下，樹就不會太高。
4. 查詢時順手把經過的人**直接改接到代表**，下次就更快。

# 運作原理 {#how-it-works level=3}

## 步驟

用陣列 `parent` 記錄上級，一開始每人的上級是自己。

- **find(x)**：沿 `parent` 往上走到「上級是自己」的人，就是代表。回程時把沿路的人都接到代表。
- **union(x, y)**：找出兩個代表。相同就不必做事；不同則把較小的群組接到較大的底下，並更新大小。

## 路徑壓縮

```mermaid
flowchart LR
  subgraph S1 ["壓縮前"]
    direction BT
    D((4)) --> C((3)) --> B((2)) --> A((1))
  end
  subgraph S2 ["find(4) 之後"]
    direction BT
    H((4)) --> E((1))
    G((3)) --> E
    F((2)) --> E
  end
  S1 --> S2
```

查一次 `find(4)` 之後，整條鏈就變成扁平的，下次查 4 或 3 只要一步。

## 判斷有沒有環

逐一加入無向圖的邊。若兩端**已經**同一群，加入這條邊就會形成環。[[kruskal|Kruskal 演算法]]正是用這個判斷來決定要不要選一條邊。

# 深入分析 {#deep-dive level=4}

## 依大小合併，高度不超過 log₂ n

看某個節點 $x$。它的深度只有在自己的群組被接到別人底下時才會加 1，而那時對方的群組至少一樣大，所以 $x$ 所在的群組大小至少變成兩倍。群組最多 $n$ 個人，最多加倍 $\log_2 n$ 次，因此深度不超過 $\log_2 n$。

這個論證不需要路徑壓縮。單靠依大小合併，最壞情況就已經是 $O(\log n)$。

## 加上路徑壓縮

兩種技巧一起使用時，$m$ 次操作的總時間是 $O(m\,\alpha(n))$，由 Tarjan 在 1975 年證明。$\alpha$ 是反阿克曼函數，成長比 $\log \log n$ 還慢得多。單次操作仍可能花 $O(\log n)$，「幾乎常數」說的是平均分攤的結果。

## 為什麼不能拆開？

路徑壓縮之後，「當初是哪一次合併讓它們相連」的資訊已經消失，所以無法取消。若需要復原，就不能壓縮，改為只用依大小合併並記錄每次的改動。

# 程式實作 {#implementation level=5}

## 實作

```python
class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.groups = n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:            # 路徑壓縮
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, x, y):
        """合併成功回傳 True；本來就同群回傳 False"""
        a, b = self.find(x), self.find(y)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a                       # 小的接到大的底下
        self.size[a] += self.size[b]
        self.groups -= 1
        return True
```

```javascript
class UnionFind {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i)
    this.size = new Array(n).fill(1)
    this.groups = n
  }
  find(x) {
    let root = x
    while (this.parent[root] !== root) root = this.parent[root]
    while (this.parent[x] !== root) {            // 路徑壓縮
      const next = this.parent[x]
      this.parent[x] = root
      x = next
    }
    return root
  }
  // 合併成功回傳 true；本來就同群回傳 false
  union(x, y) {
    let a = this.find(x)
    let b = this.find(y)
    if (a === b) return false
    if (this.size[a] < this.size[b]) [a, b] = [b, a]
    this.parent[b] = a                           // 小的接到大的底下
    this.size[a] += this.size[b]
    this.groups--
    return true
  }
}
```

## 常見錯誤

1. **直接連接 x 與 y，而不是它們的代表。** 會把群組的其他成員丟下。
2. **以 `parent[x] == parent[y]` 判斷同群。** 上級不一定是代表，要用 `find`。
3. **用遞迴寫 `find` 又沒有依大小合併。** 長鏈會造成堆疊溢位。

# 延伸學習 {#beyond level=6}

## 實務應用

- 最小生成樹的 [[kruskal|Kruskal 演算法]]。
- 影像處理：把相鄰的同色像素併成一個區域。
- 判斷兩台電腦是否已連在同一個網路。

## 與圖走訪比較

| 情況 | 適合 |
| --- | --- |
| 邊陸續加入，隨時要查詢 | 並查集 |
| 圖固定不變，只分群一次 | [[bfs|BFS]] 或 [[dfs|DFS]] |
| 需要知道實際路徑 | BFS 或 DFS |
| 邊會被刪除 | 需要更進階的動態連通性結構 |
