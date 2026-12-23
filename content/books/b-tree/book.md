---
id: b-tree
slug: b-tree
title: "B 樹"
englishTitle: "B-Tree"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/tree]
tags: ["資料庫索引","磁碟","分裂","多路搜尋樹"]
difficulty: advanced
summary: "每個節點放很多鍵的平衡搜尋樹。樹因此又矮又寬，幾次磁碟讀取就能在上億筆資料中找到目標。"
coreIdea: "讀一次磁碟很貴，就讓每次讀進來的一整塊都排滿有用的鍵。"
cover: { motif: structure, palette: mustard }
metadata:
  timeComplexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "指搜尋的比較次數；磁碟讀取次數為 O(log_t n)，t 為最小分支度。"
  constraints: ["節點分裂與合併使實作複雜","節點可能只有半滿，會浪費部分空間"]
  applications: ["關聯式資料庫的索引","檔案系統的目錄與區塊對應","鍵值儲存引擎"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: binary-search-tree, note: "同樣以大小關係決定往哪裡走" }
  - { type: related, targetId: binary-search, note: "在節點內部尋找該走哪個分支" }
  - { type: used-by, targetId: file-system, note: "許多檔案系統用它的變體記錄目錄與區塊" }
references:
  - { title: "Organization and Maintenance of Large Ordered Indexes", authors: "R. Bayer, E. M. McCreight", year: 1972, source: "Acta Informatica 1(3), 173–189", url: "https://doi.org/10.1007/BF00288683", verified: true }
  - { title: "Ubiquitous B-Tree", authors: "Douglas Comer", year: 1979, source: "ACM Computing Surveys 11(2), 121–137", url: "https://doi.org/10.1145/356770.356776", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

B 樹是一種搜尋樹，但每個節點不只放一個鍵，而是放**許多個**已排序的鍵。$k$ 個鍵把範圍切成 $k + 1$ 段，每段各有一個子節點。

```mermaid
flowchart TD
  R["20 | 40"] --> A["5 | 12"]
  R --> B["25 | 33"]
  R --> C["47 | 58"]
```

找 `25`：根節點中 25 介於 20 與 40 之間，走中間的分支，就找到了。

## 為什麼需要它？

從磁碟讀一次的時間，足夠處理器做非常多次比較。磁碟又是以「區塊」為單位讀取，讀一個鍵和讀一整塊花的時間差不多。既然如此，就讓一個節點剛好裝滿一塊。

每個節點有 200 個分支時，4 層就能涵蓋 $200^4 = 16$ 億筆資料。

## 複雜度摘要

搜尋、插入、刪除都是 $O(\log n)$，磁碟讀取次數等於樹的層數。

# 建立直覺 {#intuition level=2}

## 生活化比喻

在大型倉庫找東西，每走到一個指示牌都很花時間。如果每個指示牌只寫「左或右」，要經過很多個。如果一個指示牌就列出 200 條通道的範圍，看一次就能縮小到兩百分之一。站在牌子前多讀幾行字，遠比多走一趟快。

## 從二元樹到 B 樹

1. [[avl-tree|平衡二元樹]]存一億筆約需 27 層，每層一次磁碟讀取，就是 27 次。
2. 讀取的代價在於「次數」，不在「一次讀多少」。
3. 所以把好幾層壓進同一個節點，用節點內便宜的比較，換取較少的昂貴讀取。

# 運作原理 {#how-it-works level=3}

## 規則

以最小分支度 $t$（$t \ge 2$）定義：

- 每個節點最多 $2t - 1$ 個鍵。
- 除了根，每個節點至少 $t - 1$ 個鍵。
- 所有葉節點都在同一層。

## 插入與分裂

新的鍵一律加在葉節點。若節點已滿（$2t - 1$ 個鍵），先**分裂**：

1. 中間的鍵移到父節點。
2. 左右各 $t - 1$ 個鍵成為兩個節點。

$t = 2$ 時，節點 `[10, 20, 30]` 已滿，要再加入 25：

```mermaid
flowchart LR
  F["10 | 20 | 30"] -->|分裂| R["20"]
  R --> A["10"]
  R --> B["25 | 30"]
```

根節點分裂時會長出新的根，這是 B 樹**唯一**長高的方式。樹從上面長高，所以所有葉節點永遠同深。

## 刪除

刪除後若節點的鍵太少，先向兄弟節點借一個；借不到就與兄弟合併。

# 深入分析 {#deep-dive level=4}

## 高度的上界

高度為 $h$（根在第 0 層）時，鍵數最少的情況是根只有 1 個鍵，其餘節點各 $t - 1$ 個。第 $i$ 層至少有 $2t^{i-1}$ 個節點，因此

$$
n \ge 1 + (t - 1)\sum_{i=1}^{h} 2t^{i-1} = 2t^h - 1
\quad\Rightarrow\quad
h \le \log_t \frac{n + 1}{2}
$$

$t = 100$、$n = 10^9$ 時，$h \le 4.35$，也就是最多 5 層。而且最上面一兩層通常留在記憶體裡，實際讀取更少。

## 為什麼分裂不會破壞規則？

滿節點有 $2t - 1$ 個鍵，取走中間一個後，兩邊各剩 $t - 1$ 個，正好是允許的最小值。

## B+ 樹

多數資料庫用的是變體 **B+ 樹**：

- 資料只放在葉節點，內部節點只放鍵，因此分支更多、樹更矮。
- 葉節點之間以[[linked-list|串列]]相連，範圍查詢找到起點後，就能一路往右讀。

# 程式實作 {#implementation level=5}

## 搜尋與插入

往下走的途中，遇到滿的節點就先分裂，這樣走到葉節點時一定有空位，不必再回頭：

```python
from bisect import bisect_left

class Node:
    def __init__(self, leaf=True):
        self.keys, self.children, self.leaf = [], [], leaf

class BTree:
    def __init__(self, t=2):
        self.t, self.root = t, Node()

    def has(self, key):
        node = self.root
        while True:
            i = bisect_left(node.keys, key)      # 節點內用二分搜尋
            if i < len(node.keys) and node.keys[i] == key:
                return True
            if node.leaf:
                return False
            node = node.children[i]

    def add(self, key):
        if self.has(key):
            return
        if len(self.root.keys) == 2 * self.t - 1:
            old, self.root = self.root, Node(leaf=False)
            self.root.children.append(old)       # 唯一會長高的時刻
            self._split(self.root, 0)
        node = self.root
        while not node.leaf:
            i = bisect_left(node.keys, key)
            if len(node.children[i].keys) == 2 * self.t - 1:
                self._split(node, i)
                if key > node.keys[i]:
                    i += 1
            node = node.children[i]
        node.keys.insert(bisect_left(node.keys, key), key)

    def _split(self, parent, i):
        t, full = self.t, parent.children[i]
        right = Node(full.leaf)
        parent.keys.insert(i, full.keys[t - 1])
        parent.children.insert(i + 1, right)
        full.keys, right.keys = full.keys[:t - 1], full.keys[t:]
        full.children, right.children = full.children[:t], full.children[t:]

    def items(self, node=None):
        node = node or self.root
        if node.leaf:
            return list(node.keys)
        out = self.items(node.children[0])
        for k, child in zip(node.keys, node.children[1:]):
            out += [k] + self.items(child)
        return out

    def depth(self):
        node, d = self.root, 1
        while not node.leaf:
            node, d = node.children[0], d + 1
        return d
```

```javascript
// 第一個不小於 key 的位置
function lowerBound(keys, key) {
  let lo = 0
  let hi = keys.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (keys[mid] < key) lo = mid + 1
    else hi = mid
  }
  return lo
}

class BTree {
  constructor(t = 2) {
    this.t = t
    this.root = { keys: [], children: [] }
  }
  has(key) {
    for (let node = this.root; node; ) {
      const i = lowerBound(node.keys, key)
      if (node.keys[i] === key) return true
      node = node.children[i]                    // 葉節點沒有子節點，迴圈結束
    }
    return false
  }
  add(key) {
    if (this.has(key)) return
    if (this.root.keys.length === 2 * this.t - 1) {
      this.root = { keys: [], children: [this.root] }   // 唯一會長高的時刻
      this.split(this.root, 0)
    }
    let node = this.root
    while (node.children.length) {
      let i = lowerBound(node.keys, key)
      if (node.children[i].keys.length === 2 * this.t - 1) {
        this.split(node, i)
        if (key > node.keys[i]) i++
      }
      node = node.children[i]
    }
    node.keys.splice(lowerBound(node.keys, key), 0, key)
  }
  split(parent, i) {
    const { t } = this
    const full = parent.children[i]
    const right = { keys: full.keys.slice(t), children: full.children.slice(t) }
    parent.keys.splice(i, 0, full.keys[t - 1])
    parent.children.splice(i + 1, 0, right)
    full.keys = full.keys.slice(0, t - 1)
    full.children = full.children.slice(0, t)
  }
  items(node = this.root) {
    if (!node.children.length) return [...node.keys]
    return node.children.flatMap((c, i) => [...this.items(c), ...(i < node.keys.length ? [node.keys[i]] : [])])
  }
  depth() {
    let d = 1
    for (let node = this.root; node.children.length; node = node.children[0]) d++
    return d
  }
}
```

## 常見錯誤

1. **分裂時忘了搬移子節點。** 只搬鍵會讓後半段的子樹遺失。
2. **根節點已滿時沒有特別處理。** 必須先建立新的根，再分裂舊根。
3. **以為 B 代表 Binary。** B 樹不是二元樹，原作者也沒有說明 B 的意思。

# 延伸學習 {#beyond level=6}

## 實務應用

- 資料庫的主鍵與次要索引。
- 檔案系統用它或其變體記錄目錄內容與檔案區塊，見[[file-system|檔案系統]]。

## 何時不適合

- 資料全在記憶體且以單點查詢為主：[[hash-table|雜湊表]]較快。
- 寫入量遠大於讀取：每次更新都可能改寫整個區塊，此時常改用先寫日誌、之後再合併的結構（LSM 樹）。

## 比較

| | 平衡二元樹 | B 樹 |
| --- | --- | --- |
| 每節點鍵數 | 1 | 數十到數百 |
| 十億筆的層數 | 約 30 或更多 | 約 4 到 5 |
| 適合 | 記憶體 | 磁碟、固態硬碟 |
