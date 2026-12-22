---
id: selection-sort
slug: selection-sort
title: 選擇排序
englishTitle: Selection Sort
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/sorting]
tags: [排序, 原地排序, 最少交換]
difficulty: beginner
summary: 每一輪從還沒排好的部分挑出最小值，放到前面。比較次數固定，但最多只需要 n − 1 次交換。
coreIdea: 最小的應該排第一，剩下之中最小的應該排第二，依此類推。
cover: { motif: sorting/selection, palette: sage }
metadata:
  timeComplexity: { best: O(n²), average: O(n²), worst: O(n²) }
  spaceComplexity: O(1)
  complexityAssumptions: 比較次數與輸入順序無關，恆為 n(n−1)/2。
  input: 可比較的元素陣列 A
  output: 由小到大排列的 A（原地修改）
  constraints: [元素之間必須有一致的順序關係]
  designParadigm: [選擇排序, 貪婪法]
  implementations: [cpp, python, javascript]
  applications: [寫入成本很高的儲存媒介, 只需要前 k 小的元素, 教學]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 計算巢狀迴圈的比較次數 }
  - { type: improvement, targetId: heap-sort, note: 用堆積加速「找極值」，降為 O(n log n) }
  - { type: alternative, targetId: insertion-sort, note: 對接近排序的資料快得多 }
  - { type: alternative, targetId: bubble-sort, note: 穩定，但交換次數較多 }
references:
  - { title: 'The Art of Computer Programming, Volume 3: Sorting and Searching, 2nd edition (§5.2.3 Sorting by Selection)', authors: Donald E. Knuth, year: 1998, source: Addison-Wesley, url: 'https://www-cs-faculty.stanford.edu/~knuth/taocp.html', verified: true }
visualization: { pluginId: selection-sort, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

選擇排序把陣列分成「已排序」與「未排序」兩區。每輪從未排序區找出最小值，與該區的第一個元素交換。

## 為什麼需要它？

它的交換次數很少，最多 $n-1$ 次。當**寫入**比讀取昂貴得多時，這個性質有價值。

## 解決什麼問題？

用最少的交換，把陣列由小到大排好。

## 簡單範例

```diagram-array
29 10 *4* 13 | 最小值是 4，與 29 交換
+4+ *10* 29 13 | 剩餘最小值是 10，原地不動
+4+ +10+ 29 *13* | 剩餘最小值是 13，與 29 交換
+4+ +10+ +13+ +29+ | 最後一個自動就定位
```

## 複雜度摘要

任何輸入都是 $O(n^2)$ 次比較；最多 $n-1$ 次交換；空間 $O(1)$；常見的交換版本不穩定。

# 建立直覺 {#intuition level=2}

## 生活化比喻

整理書架時，你先掃過全部的書，抽出編號最小的放在最左邊；再掃過剩下的，抽出下一本。每本書只搬一次，但你的眼睛一直重複掃視。

## 直觀解法與它的問題

最簡單的做法是建立新陣列，反覆取出最小值放進去。這需要 $O(n)$ 額外空間。改為與未排序區的第一個元素交換，就能在原地完成。

## 一步步想到它

1. 排序結果的第一個位置，應該是全體的最小值。
2. 找到它並放好之後，這個位置永遠不必再改。
3. 剩下的是同樣的問題，只是少了一個元素。

## 核心設計思想

> 先決定「這個位置該放誰」，而不是「這個元素該去哪裡」。

後者正是[[insertion-sort|插入排序]]的思考方向。

## 圖像化：兩個區域的分界線

| 輪 | 已排序 | 未排序 | 選出 |
| :-: | --- | --- | :-: |
| 1 | （空） | 29 10 4 13 | 4 |
| 2 | 4 | 10 29 13 | 10 |
| 3 | 4 10 | 29 13 | 13 |
| 完成 | 4 10 13 29 | （空） | – |

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 令 $i$ 從 0 到 $n-2$。
2. 假設最小值在 $i$，往右掃描，遇到更小的就更新 `min`。
3. 把 $A[i]$ 與 $A[min]$ 交換。

## 逐步範例

對 `[29, 10, 4, 13]` 的第一輪：

| j | A[j] | 目前最小 | 決策 |
| :-: | :-: | :-: | --- |
| 1 | 10 | 29 | 10 更小，min = 1 |
| 2 | 4 | 10 | 4 更小，min = 2 |
| 3 | 13 | 4 | 不更新 |
| – | – | 4 | 交換 A[0] 與 A[2] |

## 虛擬碼

```text
SELECTION-SORT(A)
  for i ← 0 to length(A) − 2
      min ← i
      for j ← i + 1 to length(A) − 1
          if A[j] < A[min]
              min ← j
      if min ≠ i
          swap A[i], A[min]
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**外層不變量**：第 $i$ 輪開始前，$A[0..i-1]$ 已排序，而且其中每個元素都不大於 $A[i..n-1]$ 的任何元素。

- **初始**：已排序區為空，成立。
- **維持**：選出剩餘的最小值放到 $A[i]$。它不小於前面的元素，也不大於剩餘元素，因此性質延伸到 $A[0..i]$。
- **終止**：$i = n-1$ 時只剩一個元素，它不小於前面所有元素，整體已排序。

## 時間複雜度推導

$$
\sum_{i=0}^{n-2} (n-1-i) = \frac{n(n-1)}{2} = \Theta(n^2)
$$

即使輸入已排序，也不能省略任何比較，因為必須看完才能確認誰最小。所以最佳、平均、最壞都相同。

交換最多 $n-1$ 次，每輪至多一次。

## 為什麼不穩定？

`[2a, 2b, 1]` 的第一輪把 `2a` 與 `1` 交換，得到 `[1, 2b, 2a]`，兩個 2 的順序顛倒了。若改用插入並搬移其他元素，可以保持穩定，但會失去交換次數少的優點。

## Edge Cases

空陣列與單一元素不進入迴圈；元素全部相等時沒有任何交換。

## 優點與缺點

**優點**：交換最少、執行時間可預測、原地。

**缺點**：無法利用已有的順序、不穩定、比較次數固定為平方級。

# 程式實作 {#implementation level=5}

## 基本版本

```cpp
#include <cstddef>
#include <utility>
#include <vector>

void selectionSort(std::vector<int>& a) {
    for (std::size_t i = 0; i + 1 < a.size(); ++i) {   // 避免 size() - 1 下溢
        std::size_t min = i;
        for (std::size_t j = i + 1; j < a.size(); ++j)
            if (a[j] < a[min]) min = j;                // 只記位置，先不交換
        if (min != i) std::swap(a[i], a[min]);
    }
}
```

```python
def selection_sort(a):
    for i in range(len(a) - 1):
        smallest = i
        for j in range(i + 1, len(a)):
            if a[j] < a[smallest]:
                smallest = j               # 只記位置，先不交換
        if smallest != i:
            a[i], a[smallest] = a[smallest], a[i]
    return a
```

```javascript
function selectionSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let min = i
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[min]) min = j           // 只記位置，先不交換
    }
    if (min !== i) [a[i], a[min]] = [a[min], a[i]]
  }
  return a
}
```

## 輸入與輸出

| 輸入 | 輸出 | 交換次數 |
| --- | --- | :-: |
| `[29, 10, 4, 13]` | `[4, 10, 13, 29]` | 2 |
| `[1, 2, 3]` | `[1, 2, 3]` | 0 |

## 常見錯誤

1. **一發現較小的就交換。** 結果仍然正確，卻失去「交換最少」的優點。
2. **存下最小「值」而不是「位置」。** 交換時會不知道它在哪裡。
3. **C++ 中寫 `a.size() - 1`。** 空容器時無號整數會變成極大值。
4. **以為它穩定。**

# 延伸學習 {#beyond level=6}

## 實務應用

寫入次數有限或寫入昂貴的媒介，以及只需找出前 $k$ 小的情況（執行 $k$ 輪即可，$O(nk)$）。

## 何時適合使用

資料少，而且交換成本遠高於比較。

## 何時不適合使用

資料多、資料幾乎已排序，或需要穩定性時。

## 相似演算法比較

| 演算法 | 比較 | 搬移 | 利用既有順序 | 穩定 |
| --- | --- | --- | :-: | :-: |
| 選擇排序 | 固定 $n(n-1)/2$ | $O(n)$ | 否 | 否 |
| 插入排序 | $O(n)$ 到 $O(n^2)$ | $O(n)$ 到 $O(n^2)$ | 是 | 是 |
| 堆積排序 | $O(n \log n)$ | $O(n \log n)$ | 否 | 否 |

## 變體與改良

- **雙向選擇**：每輪同時找最小與最大，減少輪數，複雜度不變。
- **堆積排序**：選擇排序慢在「每次重新找極值」。用堆積保存比較結果，就能把每次尋找降到 $O(\log n)$。

## 接下來可以讀什麼？

讀 [[heap-sort|堆積排序]]，看同樣的選擇想法配上合適的資料結構之後會發生什麼。
