---
id: binary-search-tree
slug: binary-search-tree
title: "二元搜尋樹"
englishTitle: "Binary Search Tree"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/tree]
tags: ["樹","中序走訪","有序資料"]
difficulty: intermediate
summary: "把二分搜尋的想法做成可以隨時增刪的結構。樹夠平衡時，每次操作只需要走過樹高。"
coreIdea: "每個節點都把世界分成兩半：左邊全部較小，右邊全部較大。"
cover: { motif: searching/bisect, palette: sage }
metadata:
  timeComplexity: { best: "O(1)", average: "O(log n)", worst: "O(n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "指搜尋；平均值假設鍵以隨機順序插入。依序插入時樹會退化成一條鏈，最壞為 O(n)。"
  constraints: ["沒有自動平衡，效能取決於插入順序","鍵必須能比較大小"]
  applications: ["有序集合與對應表","範圍查詢","平衡樹的基礎"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: binary-search, note: "同樣利用「一次比較排除一半」" }
  - { type: prerequisite, targetId: recursion, note: "樹的定義與操作都是遞迴的" }
  - { type: improvement, targetId: avl-tree, note: "以旋轉保證樹高為 O(log n)" }
  - { type: alternative, targetId: hash-table, note: "不需要順序時，平均 O(1) 更快" }
references:
  - { title: "Some Combinatorial Properties of Certain Trees With Applications to Searching and Sorting", authors: "Thomas N. Hibbard", year: 1962, source: "Journal of the ACM 9(1), 13–28", url: "https://doi.org/10.1145/321105.321108", verified: true }
visualization: { pluginId: binary-search-tree, chapterId: how-it-works }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

二元搜尋樹的每個節點最多有兩個子節點，並遵守一條規則：

> 左子樹的所有鍵都**小於**節點，右子樹的所有鍵都**大於**節點。

```mermaid
flowchart TD
  A((8)) --> B((3))
  A --> C((10))
  B --> D((1))
  B --> E((6))
  C --> F((9))
  C --> G((14))
```

## 簡單範例

找 `6`：與 8 比較，較小往左；與 3 比較，較大往右；到達 6，只比較了 3 次。

## 為什麼需要它？

[[binary-search|二分搜尋]]很快，但資料必須是已排序的陣列，插入一筆要搬移 $O(n)$ 個元素。搜尋樹把「順序」存在節點之間的關係裡，插入時只需掛上一個新節點。

## 複雜度摘要

| 操作 | 平衡時 | 最壞 |
| --- | --- | --- |
| 搜尋、插入、刪除 | $O(\log n)$ | $O(n)$ |
| 依序列出全部 | $O(n)$ | $O(n)$ |

# 建立直覺 {#intuition level=2}

## 生活化比喻

問路時，每個路口的人都告訴你「你要找的號碼比這裡小，往左；比這裡大，往右」。你不需要整張地圖，只要在每個路口做一次判斷。

## 從二分搜尋想到樹

1. 二分搜尋每次都看中間。把「第一次看的」「第二次可能看的」畫成層級，就是一棵樹。
2. 既然搜尋路線是一棵樹，何不直接把資料存成這棵樹？
3. 這樣就不必靠「連續的陣列」來找中間，新增資料也只是在路線盡頭多接一個節點。

## 代價

陣列的中間永遠在中間，但樹的形狀由插入順序決定。依 1、2、3、4、5 插入，每個節點都只有右子節點，整棵樹變成一條[[linked-list|鏈結串列]]。

# 運作原理 {#how-it-works level=3}

## 搜尋與插入

從根開始，與目前節點比較：相等就找到，較小往左，較大往右。走到空位置代表不存在；插入時就把新節點掛在這個空位置。

## 刪除的三種情況

1. **沒有子節點**：直接移除。
2. **只有一個子節點**：讓子節點接上來。
3. **有兩個子節點**：找出右子樹中最小的節點（稱為**後繼**），把它的鍵搬過來，再刪除那個後繼。

第三種情況選後繼，是因為它是「剛好比目前大一點」的鍵：放上來之後，左邊仍全部較小，右邊仍全部較大。後繼一定沒有左子節點，所以刪除它屬於前兩種簡單情況。

## 中序走訪

先走左子樹，再看自己，最後走右子樹，就會由小到大列出全部的鍵。

下方的互動示範可以改變插入順序，觀察樹的高度。

# 深入分析 {#deep-dive level=4}

## 搜尋為什麼正確？

**不變量**：若目標存在，它一定在目前節點的子樹裡。

- 一開始目前節點是根，成立。
- 若目標小於目前節點，依規則右子樹全部更大，不可能有目標，所以往左走後仍成立；另一側對稱。
- 走到空節點時，子樹裡沒有任何鍵，因此目標不存在。

## 高度決定一切

每種操作都沿著一條由根往下的路徑，時間是 $O(h)$，$h$ 為高度。

- 高度 $h$（以層數計）的樹最多有 $2^h - 1$ 個節點，所以 $h \ge \log_2(n + 1)$。
- 最壞情況每層只有一個節點，$h = n$。
- 若 $n$ 個鍵以隨機順序插入，期望高度是 $O(\log n)$。

實務資料常常已接近排序，所以不能指望「隨機」。[[avl-tree|平衡樹]]就是為了保證高度。

## 檢查一棵樹是否合法

只比較父子不夠。例如根是 8、左子是 3、而 3 的右子是 10：每對父子都對，但 10 出現在 8 的左邊。正確做法是往下傳遞允許的上下界，或檢查中序走訪是否遞增。

# 程式實作 {#implementation level=5}

## 插入、刪除與走訪

```python
class Node:
    def __init__(self, key):
        self.key, self.left, self.right = key, None, None

def insert(node, key):
    """回傳插入後的子樹根"""
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    return node                      # 重複的鍵直接忽略

def contains(node, key):
    while node and node.key != key:
        node = node.left if key < node.key else node.right
    return node is not None

def delete(node, key):
    if node is None:
        return None
    if key < node.key:
        node.left = delete(node.left, key)
    elif key > node.key:
        node.right = delete(node.right, key)
    elif node.left is None:
        return node.right
    elif node.right is None:
        return node.left
    else:
        succ = node.right            # 右子樹中最小的節點
        while succ.left:
            succ = succ.left
        node.key = succ.key
        node.right = delete(node.right, succ.key)
    return node

def in_order(node):
    return in_order(node.left) + [node.key] + in_order(node.right) if node else []
```

```javascript
// 回傳插入後的子樹根
function insert(node, key) {
  if (!node) return { key, left: null, right: null }
  if (key < node.key) node.left = insert(node.left, key)
  else if (key > node.key) node.right = insert(node.right, key)
  return node                        // 重複的鍵直接忽略
}

function contains(node, key) {
  while (node && node.key !== key) node = key < node.key ? node.left : node.right
  return Boolean(node)
}

function remove(node, key) {
  if (!node) return null
  if (key < node.key) node.left = remove(node.left, key)
  else if (key > node.key) node.right = remove(node.right, key)
  else if (!node.left) return node.right
  else if (!node.right) return node.left
  else {
    let succ = node.right            // 右子樹中最小的節點
    while (succ.left) succ = succ.left
    node.key = succ.key
    node.right = remove(node.right, succ.key)
  }
  return node
}

function inOrder(node) {
  return node ? [...inOrder(node.left), node.key, ...inOrder(node.right)] : []
}
```

## 常見錯誤

1. **刪除後忘了把新的子樹接回父節點。** 讓函式回傳「更新後的子樹根」可以避免。
2. **對重複的鍵沒有一致的規則。** 這裡選擇忽略。
3. **假設樹一定平衡。** 資料可能依序到達時，請改用平衡樹。

# 延伸學習 {#beyond level=6}

## 實務應用

標準函式庫很少直接使用未平衡的版本，但有序集合的概念都建立在它上面：C++ 的 `std::map`、Java 的 `TreeMap` 通常以紅黑樹實作。

## 它能做、雜湊表做不到的事

- 由小到大走訪。
- 找出範圍 $[a, b]$ 內的所有鍵。
- 找最接近某個值的鍵、最小與最大值。

## 家族

| 結構 | 多了什麼 |
| --- | --- |
| [[avl-tree|AVL 樹]] | 左右高度差不超過 1 |
| 紅黑樹 | 較寬鬆的平衡，更新時調整較少 |
| [[b-tree|B 樹]] | 每個節點放很多鍵，適合磁碟 |
