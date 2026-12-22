---
id: merge-sort
slug: merge-sort
title: 合併排序
englishTitle: Merge Sort
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/sorting, algorithm/divide-and-conquer]
tags: [排序, 分治, 穩定排序, 外部排序]
difficulty: intermediate
summary: 把資料切成兩半各自排好，再把兩個有序的部分合併。不論輸入長什麼樣子，都能保證 O(n log n)。
coreIdea: 合併兩個已排序的序列很便宜，只要不斷比較兩邊最前面的元素。
cover: { motif: sorting/merge, palette: moss }
metadata:
  timeComplexity: { best: O(n log n), average: O(n log n), worst: O(n log n) }
  spaceComplexity: O(n)
  complexityAssumptions: 陣列版本，使用一個長度為 n 的暫存陣列，且不做「已有序就略過合併」的最佳化。
  input: 可比較的元素陣列 A
  output: 由小到大排列的 A，相等元素維持原順序
  constraints: [陣列版本需要 O(n) 額外空間]
  designParadigm: [分治法]
  implementations: [cpp, python, javascript]
  applications: [穩定排序, 鏈結串列排序, 超過記憶體大小的外部排序, 計算逆序對]
relationships:
  - { type: prerequisite, targetId: recursion, note: 對左右兩半遞迴排序 }
  - { type: prerequisite, targetId: big-o-notation, note: 理解 O(n log n) 的由來 }
  - { type: alternative, targetId: quick-sort, note: 額外空間較少，但最壞為 O(n²) }
  - { type: alternative, targetId: heap-sort, note: 只需常數額外空間，但不穩定 }
  - { type: related, targetId: insertion-sort, note: 子區間很短時常改用它 }
  - { type: related, label: 快取區域性 Cache Locality, note: 合併時循序讀寫，對快取友善 }
references:
  - { title: 'The Art of Computer Programming, Volume 3: Sorting and Searching, 2nd edition (§5.2.4 Sorting by Merging)', authors: Donald E. Knuth, year: 1998, source: Addison-Wesley, url: 'https://www-cs-faculty.stanford.edu/~knuth/taocp.html', verified: true }
  - { title: 'Introduction to Algorithms, 3rd edition (§2.3 Designing algorithms)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: merge-sort, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

合併排序是**分治**排序法：把陣列切成兩半，分別排好，再合併成一個有序的陣列。

## 為什麼需要它？

它的表現不受輸入影響，永遠是 $O(n \log n)$，而且**穩定**：相等的元素會保持原來的先後。先依姓名、再依班級排序時，同班的人仍會依姓名排列。

## 解決什麼問題？

需要可預測的排序時間、需要穩定性，或資料大到無法一次放進記憶體。

## 簡單範例

合併兩個已排序的部分 `[2, 7]` 與 `[4, 5]`：

```diagram-array
*2* 7 *4* 5 | 比較 2 與 4，取 2
~2~ *7* *4* 5 | 比較 7 與 4，取 4
~2~ *7* ~4~ *5* | 比較 7 與 5，取 5
+2+ +4+ +5+ +7+ | 右側用完，接上剩下的 7
```

## 複雜度摘要

時間恆為 $O(n \log n)$；陣列版本空間 $O(n)$；穩定。

# 建立直覺 {#intuition level=2}

## 生活化比喻

兩位老師各自把一疊考卷按座號排好。要合成一疊，只要看兩疊最上面那張，拿走號碼較小的，重複到其中一疊拿完。過程中完全不必翻看底下的考卷。

## 直觀解法與它的問題

[[insertion-sort|插入排序]]每次只把**一個**元素併入已排序的部分，平均要搬動一半的資料，總共 $O(n^2)$。

## 一步步想到它

1. 合併兩個長度差很多的序列，沒有占到便宜。
2. 如果兩邊一樣長，掃描一次 $n$ 個元素，就合併了兩個 $n/2$ 的序列。
3. 那兩個 $n/2$ 的序列從哪裡來？用同樣的方法取得。
4. 一直切到剩一個元素，它自然是有序的。

## 核心設計思想

> 把困難的「排序」，轉換成許多次簡單的「合併」。

## 圖像化：先拆開，再合併

```mermaid
flowchart TD
  A["7 2 5 4"] --> B["7 2"]
  A --> C["5 4"]
  B --> D["7"]
  B --> E["2"]
  C --> F["5"]
  C --> G["4"]
  D --> H["2 7"]
  E --> H
  F --> I["4 5"]
  G --> I
  H --> J["2 4 5 7"]
  I --> J
```

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 若區間少於兩個元素，直接結束。
2. 從中間切開，遞迴排序左右兩半。
3. 用指標 $i$、$j$ 指向左右兩半的開頭，每次把較小者放入暫存陣列。
4. 一側用完後，把另一側剩餘的元素全部接上。
5. 將暫存結果複製回原陣列。

## 逐步範例：最後一次合併

左半 `[2, 7]`，右半 `[4, 5]`：

| 步驟 | 左側剩餘 | 右側剩餘 | 決策 | 輸出 |
| :-: | --- | --- | --- | --- |
| 1 | 2 7 | 4 5 | 2 ≤ 4，取左 | 2 |
| 2 | 7 | 4 5 | 7 > 4，取右 | 2 4 |
| 3 | 7 | 5 | 7 > 5，取右 | 2 4 5 |
| 4 | 7 | （空） | 接上左側 | 2 4 5 7 |

## 虛擬碼

```text
MERGE-SORT(A, lo, hi)              ▷ 區間 [lo, hi)
  if hi − lo < 2
      return
  mid ← ⌊(lo + hi) / 2⌋
  MERGE-SORT(A, lo, mid)
  MERGE-SORT(A, mid, hi)
  MERGE(A, lo, mid, hi)

MERGE(A, lo, mid, hi)
  i ← lo;  j ← mid
  for k ← lo to hi − 1
      if j = hi or (i < mid and A[i] ≤ A[j])
          T[k] ← A[i];  i ← i + 1
      else
          T[k] ← A[j];  j ← j + 1
  copy T[lo..hi−1] to A[lo..hi−1]
```

# 深入分析 {#deep-dive level=4}

## 合併的正確性

**迴圈不變量**：每次迴圈開始時，$T[lo..k-1]$ 依序包含兩半中最小的 $k - lo$ 個元素，且 $A[i]$、$A[j]$ 分別是兩半中尚未取出的最小元素。

兩半各自有序，所以剩餘元素的最小值必在 $A[i]$ 與 $A[j]$ 之中。取較小者放入 $T[k]$，不變量維持。迴圈結束時，$T$ 包含全部元素並已排序。

整體的正確性則由長度的數學歸納法得到：兩半都比原區間短，依假設能正確排序，再由合併得到有序結果。

## 時間複雜度推導

$$
T(n) = 2T(n/2) + cn, \qquad T(1) = c
$$

假設 $n = 2^k$，畫出遞迴樹：

| 層 | 子問題數 | 每個大小 | 該層合併成本 |
| :-: | :-: | :-: | :-: |
| 0 | 1 | $n$ | $cn$ |
| 1 | 2 | $n/2$ | $cn$ |
| 2 | 4 | $n/4$ | $cn$ |
| … | … | … | … |
| $\log_2 n$ | $n$ | 1 | $cn$ |

共有 $\log_2 n + 1$ 層，每層 $cn$，所以 $T(n) = cn(\log_2 n + 1) = \Theta(n \log n)$。切分方式與資料內容無關，所以最佳、平均、最壞都相同。

## 比較式排序的下界

$n$ 個相異元素有 $n!$ 種排列。只靠比較來排序，決策樹至少要有 $n!$ 個葉節點，高度至少 $\log_2(n!) = \Omega(n \log n)$。合併排序在比較次數的量級上已是最佳。

## 空間複雜度

暫存陣列 $O(n)$，呼叫堆疊 $O(\log n)$，合計 $O(n)$。鏈結串列可以直接改接指標，不需要暫存陣列。

## 穩定性

關鍵在於相等時**取左側**。條件必須是 $A[i] \le A[j]$；改成 $<$ 就會讓右側的相等元素先出，失去穩定性。

## Edge Cases

空陣列與單一元素直接返回；奇數長度時兩半差一個元素，不影響正確性。

## 優點與缺點

**優點**：最壞時間有保證、穩定、循序存取、容易平行化。

**缺點**：需要額外空間；資料在記憶體內時，常數通常比快速排序大。

# 程式實作 {#implementation level=5}

## 由上而下

```cpp
#include <algorithm>
#include <vector>

void mergeSort(std::vector<int>& a, std::vector<int>& tmp, int lo, int hi) {
    if (hi - lo < 2) return;                       // 區間 [lo, hi)
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, tmp, lo, mid);
    mergeSort(a, tmp, mid, hi);
    int i = lo, j = mid;
    for (int k = lo; k < hi; ++k) {
        if (j == hi || (i < mid && a[i] <= a[j]))  // 相等取左側：穩定
            tmp[k] = a[i++];
        else
            tmp[k] = a[j++];
    }
    std::copy(tmp.begin() + lo, tmp.begin() + hi, a.begin() + lo);
}

void mergeSort(std::vector<int>& a) {
    std::vector<int> tmp(a.size());                // 只配置一次
    mergeSort(a, tmp, 0, static_cast<int>(a.size()));
}
```

```python
def merge_sort(a):
    """回傳排序後的新列表，不修改輸入。"""
    if len(a) < 2:
        return a[:]
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:          # 相等取左側：穩定
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    return out + left[i:] + right[j:]    # 其中一個必為空
```

```javascript
function mergeSort(a) {
  const tmp = new Array(a.length)                  // 只配置一次
  function sort(lo, hi) {                          // 區間 [lo, hi)
    if (hi - lo < 2) return
    const mid = (lo + hi) >> 1
    sort(lo, mid)
    sort(mid, hi)
    let i = lo, j = mid
    for (let k = lo; k < hi; k++) {
      tmp[k] = j === hi || (i < mid && a[i] <= a[j]) ? a[i++] : a[j++]  // 相等取左側
    }
    for (let k = lo; k < hi; k++) a[k] = tmp[k]
  }
  sort(0, a.length)
  return a
}
```

## 輸入與輸出

| 輸入 | 輸出 |
| --- | --- |
| `[7, 2, 5, 4]` | `[2, 4, 5, 7]` |
| `[3]` | `[3]` |
| `[]` | `[]` |

## 常見錯誤

1. **忘記接上剩餘元素。** 一側用完後，另一側仍有資料。
2. **每次合併都重新配置大陣列。** 應共用同一個暫存陣列。
3. **用 `<` 比較而失去穩定性。**
4. **用 `shift()` 取出第一個元素。** 在 JavaScript 陣列上可能是 $O(n)$，會拖慢整體。

# 延伸學習 {#beyond level=6}

## 實務應用

- **外部排序**：把大檔案分段排序後寫回磁碟，再做多路合併。每次只需要在記憶體中保留各段的一小部分。
- **Timsort**：Python 的內建排序以它為基礎，利用資料中原有的有序區段。
- **計算逆序對**：合併時若取右側元素，左側所有剩餘元素都與它構成逆序對。

## 何時適合使用

需要穩定性、需要最壞情況保證、排序鏈結串列，或資料放不進記憶體。

## 何時不適合使用

記憶體非常有限，或資料很少時。

## 相似演算法比較

| 演算法 | 主要工作 | 最壞 | 額外空間 | 穩定 |
| --- | --- | --- | --- | :-: |
| 合併排序 | 合併時 | $O(n \log n)$ | $O(n)$ | 是 |
| 快速排序 | 分割時 | $O(n^2)$ | $O(\log n)$ | 否 |
| 堆積排序 | 維護堆積 | $O(n \log n)$ | $O(1)$ | 否 |

## 變體與改良

- **由下而上**：從長度 1 開始兩兩合併，不需要遞迴。
- **略過不必要的合併**：若 $A[mid-1] \le A[mid]$，兩半已經相接有序。加上這個檢查後，已排序的輸入可降到 $O(n)$（複製成本也須一併省略）。
- **自然合併排序**：從資料中既有的有序區段開始合併。

## 接下來可以讀什麼？

[[quick-sort|快速排序]]同樣使用分治，卻把工作放在切分階段。比較兩者，是理解設計取捨的好方法。
