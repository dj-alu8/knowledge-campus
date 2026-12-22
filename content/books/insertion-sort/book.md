---
id: insertion-sort
slug: insertion-sort
title: 插入排序
englishTitle: Insertion Sort
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/sorting]
tags: [排序, 穩定排序, 原地排序, 線上演算法]
difficulty: beginner
summary: 像整理手上的撲克牌一樣，每次拿一個新元素，插入前面已排好的部分。資料很少或幾乎排好時非常快。
coreIdea: 前面已經有序，新元素只要往左移到第一個不大於它的元素後面。
cover: { motif: sorting/insertion, palette: mustard }
metadata:
  timeComplexity: { best: O(n), average: O(n²), worst: O(n²) }
  spaceComplexity: O(1)
  complexityAssumptions: 時間更精確地說是 O(n + d)，d 為逆序對數量。平均情況假設輸入為隨機排列。
  input: 可比較的元素陣列 A
  output: 由小到大排列的 A（原地修改）
  constraints: [元素之間必須有一致的順序關係]
  designParadigm: [增量法]
  implementations: [cpp, python, javascript]
  applications: [很小的陣列, 幾乎已排序的資料, 混合排序法的小區間]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 分辨最佳與最壞情況 }
  - { type: alternative, targetId: selection-sort, note: 搬移次數較少，但無法利用既有順序 }
  - { type: alternative, targetId: bubble-sort, note: 同為穩定的平方級排序 }
  - { type: used-by, targetId: quick-sort, note: 常用來處理很短的子區間 }
  - { type: variant, label: 希爾排序 Shell Sort, note: 先以較大間距插入，再縮小間距 }
references:
  - { title: 'Introduction to Algorithms, 3rd edition (§2.1 Insertion sort)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: insertion-sort, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

插入排序由左到右處理元素。處理每個元素時，前面的部分已經排好，只要把它插入正確位置。

## 為什麼需要它？

雖然最壞是 $O(n^2)$，但它的額外開銷極小，並且資料愈接近排好就愈快。許多標準函式庫的排序在處理小區間時都會改用它。

## 解決什麼問題？

以少量的程式與常數空間，排序短的或幾乎有序的資料。

## 簡單範例

```diagram-array
+5+ *2* 4 1 | 取出 2，插到 5 前面
+2+ +5+ *4* 1 | 取出 4，插到 2 與 5 之間
+2+ +4+ +5+ *1* | 取出 1，插到最前面
+1+ +2+ +4+ +5+ | 完成
```

## 複雜度摘要

最佳 $O(n)$，平均與最壞 $O(n^2)$；空間 $O(1)$；穩定。

# 建立直覺 {#intuition level=2}

## 生活化比喻

打撲克牌時，手上的牌已經排好。新抽一張，你從右邊往左看，遇到比它大的就往右挪，直到找到它的位置插進去。

## 直觀解法與它的問題

若每來一個新元素就把全部重新排序，會浪費「前面已經排好」的事實。插入排序把這個事實保留下來。

## 一步步想到它

1. 一個元素本身就是排好的。
2. 已有一段排好的資料，再加一個元素，只需找到插入點。
3. 插入點左邊都不大於它，右邊都大於它。因為前面有序，由右往左看到第一個不大於它的元素就能停。
4. 重複直到沒有新元素。

## 核心設計思想

> 維持一個已完成的部分，每次把它擴大一格。

## 圖像化：搬移而不是交換

插入 4 到 `[2, 5, 8]`：

```diagram-array
2 5 8 *4* | 先把 4 存到 key
2 5 *8* ~8~ | 8 > 4，8 右移
2 *5* ~5~ 8 | 5 > 4，5 右移
2 +4+ 5 8 | 2 ≤ 4，把 key 放進空位
```

灰色格子是等待被覆蓋的空位。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 從 $i = 1$ 開始，$key = A[i]$。
2. 令 $j = i - 1$。當 $j \ge 0$ 且 $A[j] > key$ 時，把 $A[j]$ 右移一格，$j$ 減 1。
3. 把 $key$ 放到 $A[j+1]$。
4. $i$ 加 1，重複到結尾。

## 逐步範例

排序 `[5, 2, 4, 1]`：

| i | key | 右移的元素 | 停止原因 | 結果 |
| :-: | :-: | --- | --- | --- |
| 1 | 2 | 5 | 到達開頭 | **2 5** 4 1 |
| 2 | 4 | 5 | 2 ≤ 4 | **2 4 5** 1 |
| 3 | 1 | 5, 4, 2 | 到達開頭 | **1 2 4 5** |

## 虛擬碼

```text
INSERTION-SORT(A)
  for i ← 1 to length(A) − 1
      key ← A[i]
      j ← i − 1
      while j ≥ 0 and A[j] > key
          A[j + 1] ← A[j]
          j ← j − 1
      A[j + 1] ← key
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**迴圈不變量**：每次外層迴圈開始時，$A[0..i-1]$ 包含原本前 $i$ 個元素，而且已排序。

- **初始**：$i = 1$，只有一個元素。
- **維持**：內層迴圈把大於 $key$ 的元素依原順序右移。停止時，左側元素都不大於 $key$，右側都大於 $key$，放入後 $A[0..i]$ 已排序。
- **終止**：$i = n$，整個陣列已排序。

## 時間複雜度推導

令 $d$ 為逆序對數量。內層每搬移一次，恰好消除一個逆序對，所以總搬移次數就是 $d$，總時間為

$$
T(n) = \Theta(n + d)
$$

- **最佳**：已排序，$d = 0$，$\Theta(n)$。
- **最壞**：完全反序，$d = n(n-1)/2$，$\Theta(n^2)$。
- **平均**：隨機排列的期望 $d = n(n-1)/4$，$\Theta(n^2)$。

這也精確說明了「幾乎排好」的意思：如果每個元素距離正確位置最多 $k$ 格，則時間為 $O(nk)$。

## 二分插入有幫助嗎？

用[[binary-search|二分搜尋]]找插入點，可以把比較次數降到 $O(n \log n)$，但搬移仍是 $O(n^2)$。只有比較特別昂貴時才划算。

## Edge Cases

空陣列與單一元素不進入迴圈。使用嚴格的 `>`，相等元素不會越過彼此，所以是**穩定**的。

## 優點與缺點

**優點**：穩定、原地、自適應、可以邊接收資料邊排序。

**缺點**：反序或大型隨機資料很慢。

# 程式實作 {#implementation level=5}

## 基本版本

```cpp
#include <cstddef>
#include <vector>

void insertionSort(std::vector<int>& a) {
    for (std::size_t i = 1; i < a.size(); ++i) {
        int key = a[i];
        std::size_t j = i;
        while (j > 0 && a[j - 1] > key) {   // 用 > 保持穩定
            a[j] = a[j - 1];                // 右移，空出位置
            --j;
        }
        a[j] = key;
    }
}
```

```python
def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:        # 用 > 保持穩定
            a[j + 1] = a[j]                 # 右移，空出位置
            j -= 1
        a[j + 1] = key
    return a
```

```javascript
function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const key = a[i]
    let j = i - 1
    while (j >= 0 && a[j] > key) {          // 用 > 保持穩定
      a[j + 1] = a[j]                       // 右移，空出位置
      j--
    }
    a[j + 1] = key
  }
  return a
}
```

## 輸入與輸出

| 輸入 | 輸出 | 搬移次數 |
| --- | --- | :-: |
| `[5, 2, 4, 1]` | `[1, 2, 4, 5]` | 5 |
| `[1, 2, 3, 4]` | `[1, 2, 3, 4]` | 0 |

## 常見錯誤

1. **沒有先保存 `key`。** 右移時會覆蓋它。
2. **條件順序寫反。** 先讀 `a[j]` 再檢查 `j >= 0`，會越界。
3. **放回位置差一格。** 迴圈停在 `j`，空位是 `j + 1`。

# 延伸學習 {#beyond level=6}

## 實務應用

- 混合排序：[[quick-sort|快速排序]]或[[merge-sort|合併排序]]的子區間很短時切換成插入排序。
- Timsort 以插入排序建立較短的有序區段，再將它們合併。
- 持續接收、每次只多一筆的排行榜。

## 何時適合使用

資料只有數十筆、幾乎已排序，或需要簡短而穩定的實作。

## 何時不適合使用

大量的隨機或反序資料。

## 相似演算法比較

| 演算法 | 思考方向 | 幾乎排序時 | 穩定 |
| --- | --- | --- | :-: |
| 插入排序 | 這個元素該去哪裡？ | 接近 $O(n)$ | 是 |
| 選擇排序 | 這個位置該放誰？ | 仍是 $O(n^2)$ | 否 |
| 氣泡排序 | 相鄰兩個順序對嗎？ | 視小元素的位置而定 | 是 |

## 變體與改良

希爾排序先排序相隔較遠的元素，讓小元素能快速往前移動，最後再做一次一般的插入排序。它的複雜度取決於所選的間距序列。

## 接下來可以讀什麼？

[[merge-sort|合併排序]]把「已排序的部分」從一個元素擴大成一半的資料。
