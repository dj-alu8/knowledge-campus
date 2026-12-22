---
id: heap-sort
slug: heap-sort
title: 堆積排序
englishTitle: Heap Sort
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/sorting]
tags: [排序, 堆積, 原地排序, 優先佇列]
difficulty: intermediate
summary: 先把陣列整理成最大堆積，再反覆把最大值換到尾端。同時做到最壞 O(n log n) 與常數額外空間。
coreIdea: 用堆積記住先前的比較結果，讓「找出下一個最大值」從 O(n) 降到 O(log n)。
cover: { motif: sorting/heap, palette: night }
metadata:
  timeComplexity: { best: O(n log n), average: O(n log n), worst: O(n log n) }
  spaceComplexity: O(1)
  complexityAssumptions: 假設元素相異，且向下調整以迴圈實作。若所有元素都相等，不需要下沉，時間為 O(n)。
  input: 可比較的元素陣列 A
  output: 由小到大排列的 A（原地修改）
  constraints: [需要 O(1) 隨機存取, 不保證相等元素的原始順序]
  designParadigm: [選擇排序, 資料結構輔助]
  implementations: [cpp, python, javascript]
  applications: [需要最壞時間保證的系統, Introsort 的後備排序, 找出前 k 大]
relationships:
  - { type: prerequisite, label: 二元堆積 Binary Heap, note: 以陣列儲存的完全二元樹 }
  - { type: prerequisite, targetId: big-o-notation, note: 理解建堆與取出的成本 }
  - { type: derived-from, targetId: selection-sort, note: 同樣每次選出極值，但用堆積加速 }
  - { type: alternative, targetId: quick-sort, note: 平均通常較快，但最壞為 O(n²) }
  - { type: alternative, targetId: merge-sort, note: 穩定，但需要 O(n) 額外空間 }
  - { type: related, label: 優先佇列 Priority Queue, note: 堆積最常見的用途 }
references:
  - { title: 'Algorithm 232: Heapsort', authors: J. W. J. Williams, year: 1964, source: 'Communications of the ACM 7(6), 347–348', url: 'https://doi.org/10.1145/512274.3734138', verified: true }
  - { title: 'Introduction to Algorithms, 3rd edition (Chapter 6: Heapsort)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: heap-sort, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

堆積排序把陣列看成一棵完全二元樹，整理成**最大堆積**：每個父節點都不小於子節點。最大值因此永遠在最前面。把它換到尾端，修復堆積，再重複。

## 為什麼需要它？

[[merge-sort|合併排序]]有最壞時間保證，但需要 $O(n)$ 額外空間；[[quick-sort|快速排序]]省空間，但最壞是 $O(n^2)$。堆積排序兩者兼得。

## 解決什麼問題？

在記憶體有限、又不能接受偶爾特別慢的環境中排序。

## 簡單範例

```diagram-array
*9* 5 8 1 3 | 已是最大堆積，9 是最大值
3 5 8 1 +9+ | 9 與尾端的 3 交換，9 就定位
*8* 5 3 1 +9+ | 修復堆積，8 浮到頂端
1 5 3 +8+ +9+ | 再次交換，8 就定位
```

## 複雜度摘要

相異元素的最佳、平均、最壞皆為 $O(n \log n)$；空間 $O(1)$；不穩定。

# 建立直覺 {#intuition level=2}

## 生活化比喻

淘汰賽選出冠軍之後，想知道誰是第二名，不需要重辦整場比賽。只有輸給冠軍的人才可能是第二名。先前的比賽結果仍然有用。

## 直觀解法與它的問題

[[selection-sort|選擇排序]]每輪都重新掃描所有剩餘元素。上一輪已經比較過「A 大於 B」，這一輪又要再比一次。

## 一步步想到它

1. 需要一種結構，能保存部分比較結果，並快速取得最大值。
2. 完全排序的陣列保存了太多資訊，維護它太貴。
3. 堆積只保證「父節點不小於子節點」，剛好足以知道最大值，又容易修復。
4. 移除最大值後，破壞只發生在一條由根到葉的路徑上，長度是 $\log n$。

## 核心設計思想

> 選對資料結構，舊的演算法就會變成新的演算法。

## 圖像化：陣列就是樹

```mermaid
flowchart TD
  A["[0] 9"] --> B["[1] 5"]
  A --> C["[2] 8"]
  B --> D["[3] 1"]
  B --> E["[4] 3"]
```

索引 $i$ 的左右子節點是 $2i+1$ 與 $2i+2$，父節點是 $\lfloor (i-1)/2 \rfloor$。不需要任何指標。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. **建堆**：從最後一個有子節點的位置 $\lfloor n/2 \rfloor - 1$ 往前，逐一向下調整。
2. **取出**：把堆頂與堆積最後一個元素交換，堆積大小減 1。
3. **修復**：對新的堆頂向下調整。重複到只剩一個元素。

**向下調整（sift down）**：與較大的子節點比較，若較小就交換，並繼續往下，直到不小於兩個子節點。

## 逐步範例：建堆

`[3, 5, 8, 1, 9]`，最後一個有子節點的位置是 1：

| 位置 | 值 | 子節點 | 決策 | 陣列 |
| :-: | :-: | :-: | --- | --- |
| 1 | 5 | 1, 9 | 9 較大且大於 5，交換 | 3 9 8 1 5 |
| 0 | 3 | 9, 8 | 與 9 交換 | 9 3 8 1 5 |
| 1 | 3 | 1, 5 | 繼續往下，與 5 交換 | 9 5 8 1 3 |

結果 `[9, 5, 8, 1, 3]` 就是前面範例的起點。

## 虛擬碼

```text
HEAPSORT(A)
  n ← length(A)
  for i ← ⌊n / 2⌋ − 1 down to 0
      SIFT-DOWN(A, i, n)
  for end ← n − 1 down to 1
      swap A[0], A[end]
      SIFT-DOWN(A, 0, end)

SIFT-DOWN(A, i, size)
  while 2i + 1 < size
      child ← 2i + 1
      if child + 1 < size and A[child + 1] > A[child]
          child ← child + 1
      if A[i] ≥ A[child]
          return
      swap A[i], A[child]
      i ← child
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**建堆的不變量**：處理位置 $i$ 之前，所有索引大於 $i$ 的節點都是合法堆積的根。因此向下調整時，兩棵子樹已是堆積，調整後 $i$ 也成為堆積的根。結束時索引 0 是整棵樹的根。

**排序的不變量**：每輪開始時，$A[0..end]$ 是最大堆積，而 $A[end+1..n-1]$ 已排序，且其中每個元素都不小於堆積內的元素。交換後，堆積的最大值放到 $A[end]$，不變量延伸一格。

## 建堆為什麼是 O(n)？

直覺上是 $n$ 次向下調整，每次 $O(\log n)$，但大部分節點都在底部，只能下沉很短的距離。高度為 $h$ 的節點最多有 $\lceil n/2^{h+1} \rceil$ 個，所以總成本為

$$
\sum_{h=0}^{\lfloor \log_2 n \rfloor} \left\lceil \frac{n}{2^{h+1}} \right\rceil O(h) = O\left(n \sum_{h=0}^{\infty} \frac{h}{2^h}\right) = O(2n) = O(n)
$$

## 總時間

建堆 $O(n)$，加上 $n-1$ 次取出，每次 $O(\log n)$，合計 $O(n \log n)$。

## 空間複雜度

所有操作都在原陣列中進行，以迴圈實作向下調整時只需 $O(1)$。

## 為什麼不穩定？

元素會在陣列中長距離交換。例如 `[2a, 2b]` 已是合法堆積，取出時 `2a` 被換到尾端，得到 `[2b, 2a]`。

## Edge Cases

空陣列與單一元素時，兩個迴圈都不執行。只有一個子節點時，必須先檢查右子節點是否存在。

## 優點與缺點

**優點**：最壞時間有保證、原地、無遞迴。

**缺點**：父子節點在陣列中相距很遠，快取命中率較差；實務上通常比調校良好的快速排序慢；不穩定。

# 程式實作 {#implementation level=5}

## 原地版本

```cpp
#include <utility>
#include <vector>

void siftDown(std::vector<int>& a, int i, int size) {
    while (2 * i + 1 < size) {
        int child = 2 * i + 1;
        if (child + 1 < size && a[child + 1] > a[child]) ++child;  // 較大的子節點
        if (a[i] >= a[child]) return;
        std::swap(a[i], a[child]);
        i = child;
    }
}

void heapSort(std::vector<int>& a) {
    int n = static_cast<int>(a.size());
    for (int i = n / 2 - 1; i >= 0; --i) siftDown(a, i, n);        // 建堆
    for (int end = n - 1; end > 0; --end) {
        std::swap(a[0], a[end]);                                   // 最大值放到尾端
        siftDown(a, 0, end);                                       // 堆積縮小一格
    }
}
```

```python
def heap_sort(a):
    def sift_down(i, size):
        while (child := 2 * i + 1) < size:
            if child + 1 < size and a[child + 1] > a[child]:
                child += 1                       # 較大的子節點
            if a[i] >= a[child]:
                return
            a[i], a[child] = a[child], a[i]
            i = child

    n = len(a)
    for i in range(n // 2 - 1, -1, -1):          # 建堆
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]              # 最大值放到尾端
        sift_down(0, end)                        # 堆積縮小一格
    return a
```

```javascript
function heapSort(a) {
  const swap = (x, y) => { [a[x], a[y]] = [a[y], a[x]] }

  function siftDown(i, size) {
    while (2 * i + 1 < size) {
      let child = 2 * i + 1
      if (child + 1 < size && a[child + 1] > a[child]) child++   // 較大的子節點
      if (a[i] >= a[child]) return
      swap(i, child)
      i = child
    }
  }

  const n = a.length
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n)  // 建堆
  for (let end = n - 1; end > 0; end--) {
    swap(0, end)                                                 // 最大值放到尾端
    siftDown(0, end)                                             // 堆積縮小一格
  }
  return a
}
```

## 輸入與輸出

| 輸入 | 輸出 |
| --- | --- |
| `[3, 5, 8, 1, 9]` | `[1, 3, 5, 8, 9]` |
| `[2, 2]` | `[2, 2]` |
| `[]` | `[]` |

## 常見錯誤

1. **由前往後建堆。** 向下調整要求子樹已是堆積，所以必須由後往前。
2. **修復時仍使用完整長度。** 已就定位的最大值會被拉回堆積。
3. **只和左子節點比較。** 必須與**較大的**子節點交換。
4. **由小到大排序卻使用最小堆積。** 原地版本需要最大堆積。

# 延伸學習 {#beyond level=6}

## 實務應用

- **Introsort** 的後備：快速排序遞迴過深時切換到堆積排序。
- **前 k 大**：維持大小為 $k$ 的**最小**堆積，時間 $O(n \log k)$，適合串流。
- **優先佇列**：[[dijkstra|Dijkstra]] 與 [[prim|Prim]] 都依賴堆積。

## 何時適合使用

記憶體有限，又必須保證最壞時間。

## 何時不適合使用

需要穩定性，或單純追求平均速度時。

## 相似演算法比較

| 演算法 | 找極值的方法 | 時間 | 空間 |
| --- | --- | --- | --- |
| 選擇排序 | 每次重新掃描 | $O(n^2)$ | $O(1)$ |
| 堆積排序 | 堆積 | $O(n \log n)$ | $O(1)$ |

## 變體與改良

- **自底向上堆積排序**：先沿較大的子節點走到底，再往回找位置，減少比較次數。
- **d 元堆積**：每個節點有 $d$ 個子節點，樹較矮，但每層比較較多。

## 接下來可以讀什麼？

回頭比較 [[selection-sort|選擇排序]]，再讀 [[dijkstra|Dijkstra]]，看看堆積在圖演算法中的用途。
