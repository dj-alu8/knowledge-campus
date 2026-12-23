---
id: avl-tree
slug: avl-tree
title: "平衡樹：AVL 樹"
englishTitle: "Balanced Trees: the AVL Tree"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/tree]
tags: ["平衡","旋轉","樹高"]
difficulty: advanced
summary: "要求每個節點左右子樹的高度差不超過 1，並以旋轉恢復平衡，因此最壞情況也是 O(log n)。"
coreIdea: "每次更新後立刻把歪掉的地方轉正，讓樹永遠不會長成一條鏈。"
cover: { motif: structure, palette: moss }
metadata:
  timeComplexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "指搜尋；插入與刪除同為 O(log n)，單次旋轉為 O(1)。"
  constraints: ["每個節點要多存高度或平衡因子","更新時需要調整，寫入較頻繁時負擔較大"]
  applications: ["有序對應表","查詢遠多於更新的索引"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: binary-search-tree, note: "AVL 樹是加上平衡條件的搜尋樹" }
  - { type: alternative, targetId: b-tree, note: "資料在磁碟上時，矮而寬的樹更合適" }
references:
  - { title: "A Generalization of AVL Trees", authors: "Caxton C. Foster", year: 1973, source: "Communications of the ACM 16(8), 513–517", url: "https://doi.org/10.1145/355609.362340", verified: true }
  - { title: "A Dichromatic Framework for Balanced Trees", authors: "Leo J. Guibas, Robert Sedgewick", year: 1978, source: "19th Annual Symposium on Foundations of Computer Science, 8–21", url: "https://doi.org/10.1109/SFCS.1978.3", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

AVL 樹是一種[[binary-search-tree|二元搜尋樹]]，多了一條規則：每個節點的左右子樹，高度最多相差 1。名稱取自兩位提出者 Adelson-Velsky 與 Landis。

## 為什麼需要它？

普通搜尋樹依序插入 1、2、3 會變成一條鏈。AVL 樹在插入 3 後發現節點 1 太偏右，立刻做一次**旋轉**：

```mermaid
flowchart LR
  subgraph S1 ["插入 3 之後"]
    direction TB
    A((1)) --> B((2)) --> C((3))
  end
  subgraph S2 ["左旋之後"]
    direction TB
    D((2)) --> E((1))
    D --> F((3))
  end
  S1 --> S2
```

順序沒有改變（仍是 1、2、3），高度卻從 3 降到 2。

## 複雜度摘要

搜尋、插入、刪除在最壞情況都是 $O(\log n)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

掛在天花板的吊飾，一邊太重就會歪。你不需要重做整個吊飾，只要把支點移到比較重的那一側，兩邊就平了。旋轉就是移動支點。

## 為什麼不要求「完全平衡」？

如果規定每一層都要填滿，插入一個元素就可能牽動整棵樹。「高度差最多 1」寬鬆得剛剛好：

- 夠嚴格，高度仍是 $O(\log n)$。
- 夠寬鬆，每次插入後最多調整一處就能恢復。

# 運作原理 {#how-it-works level=3}

## 平衡因子

平衡因子 = 左子樹高度 − 右子樹高度。合法值是 −1、0、1。插入後由下往上檢查，遇到 2 或 −2 就要調整。

## 四種情況

| 情況 | 形狀 | 做法 |
| --- | --- | --- |
| 左左 | 左子樹的左邊太高 | 右旋一次 |
| 右右 | 右子樹的右邊太高 | 左旋一次 |
| 左右 | 左子樹的右邊太高 | 先左旋左子，再右旋自己 |
| 右左 | 右子樹的左邊太高 | 先右旋右子，再左旋自己 |

## 右旋做了什麼？

設 `y` 的左子是 `x`，`x` 的右子樹是 `B`：

1. `x` 升上來成為新的根。
2. `y` 變成 `x` 的右子。
3. `B` 改掛到 `y` 的左邊。

`B` 裡的鍵原本就介於 `x` 與 `y` 之間，新的位置同樣介於兩者之間，所以搜尋樹的規則不變。

# 深入分析 {#deep-dive level=4}

## 高度上界的證明

令 $N(h)$ 為高度 $h$ 的 AVL 樹**最少**需要的節點數。要用最少節點撐出高度 $h$，一邊必須高 $h-1$，另一邊只需 $h-2$：

$$
N(h) = N(h-1) + N(h-2) + 1, \qquad N(0) = 0,\; N(1) = 1
$$

這與費波那契數列同樣的成長方式，所以 $N(h)$ 以約 $1.618^h$ 的速度增加。反過來說，$n$ 個節點的高度不超過約 $1.44 \log_2 n$。

一百萬個節點時，完全平衡需要 20 層，AVL 樹最多也只有 28 層。

## 插入只需調整一次

插入前該子樹的高度是 $h$，插入後失衡，旋轉後高度正好回到 $h$。對上層而言什麼都沒變，所以不必再往上調整。

**刪除不同**：旋轉後子樹可能比原本矮 1，失衡會繼續往上傳，最多需要 $O(\log n)$ 次旋轉。

## 與紅黑樹比較

紅黑樹的平衡條件較寬鬆，高度上界是 $2\log_2(n+1)$，查詢路徑可能稍長，但刪除時的旋轉次數是常數。查詢占多數時 AVL 樹較有利，更新頻繁時常選紅黑樹。

# 程式實作 {#implementation level=5}

## 插入與旋轉

```python
class Node:
    def __init__(self, key):
        self.key, self.left, self.right, self.height = key, None, None, 1

def height(node):
    return node.height if node else 0

def update(node):
    node.height = 1 + max(height(node.left), height(node.right))

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)                        # 先更新降下去的
    update(x)
    return x

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x
    update(x)
    update(y)
    return y

def rebalance(node):
    update(node)
    balance = height(node.left) - height(node.right)
    if balance > 1:
        if height(node.left.left) < height(node.left.right):
            node.left = rotate_left(node.left)       # 左右情況
        return rotate_right(node)
    if balance < -1:
        if height(node.right.right) < height(node.right.left):
            node.right = rotate_right(node.right)    # 右左情況
        return rotate_left(node)
    return node

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    return rebalance(node)

def in_order(node):
    return in_order(node.left) + [node.key] + in_order(node.right) if node else []
```

```javascript
const height = (node) => (node ? node.height : 0)
const update = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)) }

function rotateRight(y) {
  const x = y.left
  y.left = x.right
  x.right = y
  update(y)                          // 先更新降下去的
  update(x)
  return x
}

function rotateLeft(x) {
  const y = x.right
  x.right = y.left
  y.left = x
  update(x)
  update(y)
  return y
}

function rebalance(node) {
  update(node)
  const balance = height(node.left) - height(node.right)
  if (balance > 1) {
    if (height(node.left.left) < height(node.left.right)) node.left = rotateLeft(node.left)       // 左右情況
    return rotateRight(node)
  }
  if (balance < -1) {
    if (height(node.right.right) < height(node.right.left)) node.right = rotateRight(node.right)  // 右左情況
    return rotateLeft(node)
  }
  return node
}

function insert(node, key) {
  if (!node) return { key, left: null, right: null, height: 1 }
  if (key < node.key) node.left = insert(node.left, key)
  else if (key > node.key) node.right = insert(node.right, key)
  return rebalance(node)
}

function inOrder(node) {
  return node ? [...inOrder(node.left), node.key, ...inOrder(node.right)] : []
}
```

## 常見錯誤

1. **旋轉後忘了更新高度，或順序顛倒。** 要先更新降下去的節點，再更新升上來的。
2. **左右情況只轉一次。** 只會把太高的部分從一側搬到另一側。
3. **沒有把新的子樹根接回父節點。**

# 延伸學習 {#beyond level=6}

## 何時適合使用

- 需要有序資料，且最壞情況也必須有保證。
- 全部資料在記憶體中，而且查詢遠多於更新。

## 其他保持平衡的方法

| 方法 | 想法 |
| --- | --- |
| 紅黑樹 | 以顏色限制最長路徑不超過最短的兩倍 |
| [[b-tree|B 樹]] | 節點滿了就分裂，所有葉節點同深 |
| 樹堆 Treap | 給每個節點隨機優先度，靠機率平衡 |
| 跳躍表 | 不用樹，改用多層串列 |
