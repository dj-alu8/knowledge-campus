---
id: binary-heap
slug: binary-heap
title: "二元堆積與優先佇列"
englishTitle: "Binary Heap and Priority Queue"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/tree]
tags: ["優先佇列","完全二元樹","上浮與下沉"]
difficulty: intermediate
summary: "用陣列存放的完全二元樹，父節點不大於子節點。取出最小值與加入新值都只需走過樹高。"
coreIdea: "不必把全部排好，只要保證最小的永遠在最上面。"
cover: { motif: sorting/heap, palette: rose }
metadata:
  timeComplexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "指加入元素；取出最小值為 O(log n)，查看最小值為 O(1)。隨機順序下加入的平均為 O(1)，此處以保守的 O(log n) 表示。"
  constraints: ["只能快速取得最小（或最大）值","搜尋任意元素需要 O(n)"]
  applications: ["最短路徑與最小生成樹","事件模擬與計時器","找出前 k 大","工作排程"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: dynamic-array, note: "整棵樹直接存在陣列裡" }
  - { type: used-by, targetId: heap-sort, note: "建堆後反覆取出極值，就得到排序結果" }
  - { type: used-by, targetId: dijkstra, note: "每次取出距離最小的節點" }
  - { type: used-by, targetId: prim, note: "每次取出最便宜的候選邊" }
  - { type: alternative, targetId: binary-search-tree, note: "需要完整順序或搜尋任意鍵時使用" }
references:
  - { title: "Algorithm 245: Treesort", authors: "Robert W. Floyd", year: 1964, source: "Communications of the ACM 7(12), 701", url: "https://doi.org/10.1145/355588.365103", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**優先佇列**是一種需求：隨時能加入元素，並取出目前最小的。**二元堆積**是最常見的做法。它是一棵由上到下、由左到右填滿的二元樹，並遵守一條規則：

> 父節點不大於子節點，所以最小值一定在最上面。

（把規則反過來，就是取最大值的最大堆積。）

```mermaid
flowchart TD
  A((2)) --> B((5))
  A --> C((3))
  B --> D((9))
  B --> E((7))
  C --> F((8))
```

## 為什麼用陣列就夠？

因為樹是依序填滿的，不需要指標。索引從 0 開始時，節點 $i$ 的子節點在 $2i + 1$ 與 $2i + 2$，父節點在 $\lfloor (i-1)/2 \rfloor$。上圖就是陣列 `[2, 5, 3, 9, 7, 8]`。

## 複雜度摘要

| 操作 | 時間 |
| --- | --- |
| 查看最小值 | $O(1)$ |
| 加入、取出最小值 | $O(\log n)$ |
| 由 $n$ 個元素一次建成 | $O(n)$ |

# 建立直覺 {#intuition level=2}

## 生活化比喻

急診室不會把所有病人依嚴重程度排成一列，只需要隨時知道「下一位最緊急的是誰」。新病人到了，只跟幾個人比較就能決定位置。

## 剛剛好的秩序

- 完全不排序：加入 $O(1)$，但找最小值要 $O(n)$。
- 完全排好：取最小值 $O(1)$，但加入要 $O(n)$。
- 堆積只維持「父不大於子」：兩種操作都是 $O(\log n)$。

我們不在乎第 2 小與第 3 小誰先誰後，堆積就把這份沒必要的工作省下來。

# 運作原理 {#how-it-works level=3}

## 加入：上浮

1. 把新元素放在陣列最後。
2. 若比父節點小，就與父節點交換。
3. 重複，直到不比父節點小或到達頂端。

## 取出最小值：下沉

1. 記下頂端的值。
2. 把最後一個元素搬到頂端。
3. 若比較小的那個子節點還大，就與**較小的子節點**交換，重複直到定位。

必須和較小的子節點交換，否則升上來的那個會比它的兄弟還大。

## 逐步範例

從 `[2, 5, 3, 9, 7, 8]` 取出最小值：

```diagram-array
*8* 5 3 9 7 | 取走 2，把最後的 8 搬到頂端
+3+ 5 *8* 9 7 | 8 大於較小的子節點 3，交換
3 5 8 9 7 | 8 沒有子節點，完成
```

## 一次建堆

不必一個一個加入。從最後一個有子節點的位置往前，逐一下沉即可。[[heap-sort|堆積排序]]的互動示範可以看到完整過程。

# 深入分析 {#deep-dive level=4}

## 正確性

加入時只有新元素與父節點之間可能違反規則。**不變量**：上浮過程中，除了目前元素與它的父節點，其他父子關係都正確。交換後父節點原本的值降下來，它不大於自己原先子樹裡的所有值，所以下方仍正確。到達頂端或不再比父節點小時，全部正確。

## 建堆為什麼是 O(n)？

直覺上 $n$ 次下沉各 $O(\log n)$，應為 $O(n \log n)$。但大部分節點都在底部，能下沉的距離很短：高度為 $h$ 的節點最多約 $n / 2^{h+1}$ 個，所以總成本是

$$
\sum_{h \ge 0} \frac{n}{2^{h+1}} \cdot h = \frac{n}{2} \sum_{h \ge 0} \frac{h}{2^h} = \frac{n}{2} \cdot 2 = n
$$

## 更改優先順序怎麼辦？

堆積不擅長找到任意元素。兩種常見做法：

- 額外記錄每個元素在陣列中的位置，更改後上浮或下沉。
- 直接放入一筆新的，取出時略過過期的舊資料。[[dijkstra|Dijkstra]] 常用這種「延遲刪除」。

# 程式實作 {#implementation level=5}

## 最小堆積

```python
class MinHeap:
    def __init__(self, items=()):
        self._a = list(items)
        for i in range(len(self._a) // 2 - 1, -1, -1):
            self._down(i)            # O(n) 建堆

    def __len__(self):
        return len(self._a)

    def push(self, value):
        a, i = self._a, len(self._a)
        a.append(value)
        while i > 0 and a[i] < a[(i - 1) // 2]:
            p = (i - 1) // 2
            a[i], a[p] = a[p], a[i]
            i = p

    def pop(self):
        a = self._a
        top, last = a[0], a.pop()
        if a:
            a[0] = last
            self._down(0)
        return top

    def _down(self, i):
        a, n = self._a, len(self._a)
        while True:
            small = i
            for c in (2 * i + 1, 2 * i + 2):
                if c < n and a[c] < a[small]:
                    small = c
            if small == i:
                return
            a[i], a[small] = a[small], a[i]
            i = small
```

```javascript
class MinHeap {
  constructor(items = []) {
    this.a = [...items]
    for (let i = (this.a.length >> 1) - 1; i >= 0; i--) this.down(i)   // O(n) 建堆
  }
  get size() {
    return this.a.length
  }
  push(value) {
    const a = this.a
    let i = a.push(value) - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p] <= a[i]) break
      ;[a[i], a[p]] = [a[p], a[i]]
      i = p
    }
  }
  pop() {
    const a = this.a
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      this.down(0)
    }
    return top
  }
  down(i) {
    const a = this.a
    for (;;) {
      let small = i
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c] < a[small]) small = c
      if (small === i) return
      ;[a[i], a[small]] = [a[small], a[i]]
      i = small
    }
  }
}
```

## 常見錯誤

1. **下沉時沒有選較小的子節點。**
2. **把陣列當成已排序。** 只有第一個元素保證是最小，其餘沒有順序。
3. **方向搞混。** Python 的 `heapq` 是最小堆積，C++ 的 `std::priority_queue` 預設取出最大值。

# 延伸學習 {#beyond level=6}

## 實務應用

- [[dijkstra|Dijkstra]]、[[prim|Prim]] 與 [[a-star-search|A*]]：反覆取出目前最好的候選。
- **找前 k 大**：維持大小為 $k$ 的最小堆積，時間 $O(n \log k)$，不必把資料全部放進記憶體。
- **合併多個已排序的檔案**：堆積裡放各檔案的下一筆。
- 計時器：取出最早到期的事件。

## 比較

| 結構 | 加入 | 取最小 | 搜尋任意鍵 |
| --- | --- | --- | --- |
| 二元堆積 | $O(\log n)$ | $O(\log n)$ | $O(n)$ |
| 平衡搜尋樹 | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ |
| 未排序陣列 | $O(1)$ | $O(n)$ | $O(n)$ |

平衡搜尋樹看似全面勝出，但堆積不需指標、資料緊鄰，建立也只要 $O(n)$，常數小得多。
