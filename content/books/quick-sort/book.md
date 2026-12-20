---
id: quick-sort
slug: quick-sort
title: 快速排序
englishTitle: Quick Sort
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/sorting, algorithm/divide-and-conquer, algorithm/two-pointers]
tags: [排序, 分治, 原地排序, 隨機化]
difficulty: intermediate
summary: 選一個基準值，把較小的放左邊、較大的放右邊，再對兩側重複同樣的事。平均很快，而且幾乎不需要額外空間。
coreIdea: 只要把一個元素放到它最終的位置，左右兩側就變成兩個互不相干的小問題。
cover: { motif: sorting/quick, palette: terracotta }
metadata:
  timeComplexity: { best: O(n log n), average: O(n log n), worst: O(n²) }
  spaceComplexity: O(log n)
  complexityAssumptions: 平均情況假設元素相異且 pivot 均勻隨機（或輸入為隨機排列）。空間為平均呼叫堆疊深度；直接遞迴的最壞情況為 O(n)，先遞迴較短的一側可保證 O(log n)。
  input: 可以互相比較的元素陣列 A
  output: 由小到大排列的 A（原地修改）
  constraints: [元素之間必須有一致的順序關係, 不保證相等元素的原始順序]
  designParadigm: [分治法, 隨機化]
  implementations: [cpp, python, javascript]
  applications: [記憶體內的通用排序, Introsort 的主要階段, Quickselect 找第 k 小]
relationships:
  - { type: prerequisite, targetId: recursion, note: 左右兩側以同樣方法遞迴處理 }
  - { type: prerequisite, targetId: big-o-notation, note: 理解平均與最壞情況的差異 }
  - { type: alternative, targetId: merge-sort, note: 最壞 O(n log n) 且穩定，但需要額外空間 }
  - { type: alternative, targetId: heap-sort, note: 最壞 O(n log n) 且只需 O(1) 額外空間 }
  - { type: related, targetId: insertion-sort, note: 常用來處理很短的子區間 }
  - { type: variant, label: 快速選擇 Quickselect, note: 只遞迴一側，平均 O(n) 找出第 k 小 }
  - { type: improvement, label: 內省排序 Introsort, note: 遞迴太深時改用堆積排序 }
references:
  - { title: Quicksort, authors: C. A. R. Hoare, year: 1962, source: 'The Computer Journal 5(1), 10–16', url: 'https://doi.org/10.1093/comjnl/5.1.10', verified: true }
  - { title: Introspective Sorting and Selection Algorithms, authors: David R. Musser, year: 1997, source: 'Software: Practice and Experience 27(8), 983–993', url: 'https://doi.org/10.1002/(SICI)1097-024X(199708)27:8%3C983::AID-SPE117%3E3.0.CO;2-%23', verified: true }
  - { title: 'Introduction to Algorithms, 3rd edition (Chapter 7: Quicksort)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: quick-sort, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

快速排序是一種**分治**排序法。它先挑一個元素當基準（pivot），把比它小的移到左邊、其餘移到右邊。這時 pivot 已經站在最終位置，剩下的左右兩側各自重複同樣的步驟。

## 為什麼需要它？

簡單的排序法（例如[[bubble-sort|氣泡排序]]）每次只讓元素移動一小步，需要 $O(n^2)$。快速排序一次分割就能讓元素跨越很長的距離，平均只要 $O(n \log n)$，而且直接在原陣列中完成。

## 解決什麼問題？

把陣列由小到大排好，並且盡量不使用額外的記憶體。

## 簡單範例

排序 `[7, 2, 9, 4, 5]`，選最後一個元素 5 當 pivot：

```diagram-array
7 2 9 4 *5* | pivot = 5
2 4 ~9~ ~7~ *5* | 把小於 5 的 2 和 4 移到前面
2 4 +5+ 7 9 | 把 5 與 9 交換，5 就定位
+2+ +4+ +5+ +7+ +9+ | 左右兩側各自排序後完成
```

## 複雜度摘要

- 時間：平均 $O(n \log n)$，最壞 $O(n^2)$
- 空間：平均 $O(\log n)$ 的呼叫堆疊
- 不穩定：相等元素的先後順序可能改變

# 建立直覺 {#intuition level=2}

## 生活化比喻

老師要讓全班按身高排隊。他請小明站出來，說：「比小明矮的站左邊，其他人站右邊。」小明的位置就此確定，之後不必再動。接著左邊那群和右邊那群各自選一個人，重複同樣的事。兩群人完全不需要再互相比較。

## 直觀解法與它的問題

[[selection-sort|選擇排序]]每輪找出最小值，放到最前面。一輪要看過所有剩下的元素，卻只確定一個位置，而且**丟掉了其他比較結果**：下一輪又得重新比較同一批元素。

## 一步步想到快速排序

1. **能不能讓一輪比較留下更多資訊？** 不找最小值，而是拿一個元素與所有人比較，結果是兩群人：較小的和較大的。
2. **分群之後有什麼好處？** 左群的任何人都不會排在右群後面。跨群的比較全部省下來了。
3. **接下來呢？** 兩群是相同類型、但更小的問題，可以遞迴解決。
4. **需要合併嗎？** 不需要。左邊排好、右邊排好，整個陣列就排好了。[[merge-sort|合併排序]]把工作放在「合」，快速排序把工作放在「分」。

## 核心設計思想

> 把一個元素放到正確位置的同時，讓其餘元素被切成兩個獨立的子問題。

切得愈平均，遞迴就愈淺。這也是它的弱點：如果 pivot 每次都剛好是最大或最小值，就切不出兩群。

## 圖像化：好的分割與壞的分割

```mermaid
flowchart TD
  subgraph 平均切半
    A[8] --> B[4]
    A --> C[3]
    B --> D[2]
    B --> E[1]
    C --> F[1]
    C --> G[1]
  end
  subgraph 每次只少一個
    P[8] --> Q[7]
    Q --> R[6]
    R --> S[5]
    S --> T[…]
  end
```

節點中的數字是子問題大小。左邊的深度約為 $\log_2 n$，右邊的深度是 $n$。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 若區間少於兩個元素，直接結束。
2. 選擇 pivot。這裡使用容易理解的 **Lomuto 分割**：以區間最後一個元素為 pivot。
3. 用 `i` 標記「小於 pivot 區」的下一個空位，用 `j` 由左到右掃描。
4. 遇到 $A[j] < pivot$，就與 $A[i]$ 交換，並讓 $i$ 前進一格。
5. 掃描結束後，把 pivot 與 $A[i]$ 交換。pivot 就定位。
6. 對 pivot 左側與右側分別重複。

## 逐步範例：一次分割

對 `[7, 2, 9, 4, 5]` 分割，pivot = 5：

| j | A[j] | 判斷 | 動作 | 陣列 | i |
| :-: | :-: | --- | --- | --- | :-: |
| – | – | 開始 | – | 7 2 9 4 **5** | 0 |
| 0 | 7 | 7 < 5？否 | 留在原地 | 7 2 9 4 **5** | 0 |
| 1 | 2 | 2 < 5？是 | 與 A[0] 交換 | 2 7 9 4 **5** | 1 |
| 2 | 9 | 9 < 5？否 | 留在原地 | 2 7 9 4 **5** | 1 |
| 3 | 4 | 4 < 5？是 | 與 A[1] 交換 | 2 4 9 7 **5** | 2 |
| – | – | 掃描結束 | pivot 與 A[2] 交換 | 2 4 **5** 7 9 | 2 |

最後 5 在索引 2，這就是它在完整排序結果中的位置。

## 虛擬碼

```text
QUICKSORT(A, lo, hi)
  if lo ≥ hi
      return
  p ← PARTITION(A, lo, hi)
  QUICKSORT(A, lo, p − 1)
  QUICKSORT(A, p + 1, hi)

PARTITION(A, lo, hi)
  pivot ← A[hi]
  i ← lo
  for j ← lo to hi − 1
      if A[j] < pivot
          swap A[i], A[j]
          i ← i + 1
  swap A[i], A[hi]
  return i
```

## 動手操作

在下方的視覺化中輸入**已經排序好**的數列，例如 `1, 2, 3, 4, 5, 6, 7, 8`，觀察呼叫堆疊與比較次數。再與隨機數列比較，就能親眼看到最壞情況。

# 深入分析 {#deep-dive level=4}

## 分割的正確性

**迴圈不變量**：每次進入 `for` 迴圈時，

- $A[lo..i-1]$ 的元素都小於 pivot；
- $A[i..j-1]$ 的元素都大於或等於 pivot；
- $A[hi]$ 就是 pivot。

**初始**：$i = j = lo$，前兩個區段都是空的，成立。

**維持**：若 $A[j] \ge pivot$，只需把 $j$ 往前移，第二區段多一個合格元素。若 $A[j] < pivot$，交換後較小的元素進入第一區段，原本在 $A[i]$ 的元素（若不是 $A[j]$ 自己，必定大於或等於 pivot）移到第二區段尾端，兩個條件仍成立。

**終止**：$j = hi$ 時，所有元素都已分類。把 pivot 換到位置 $i$ 後，左邊都較小，右邊都大於或等於它。

## 整體正確性

對區間長度使用數學歸納法。長度 0 或 1 時顯然已排序。假設所有較短的區間都能正確排序：分割後 pivot 就定位，左右區間都比原區間短，依假設能正確排序；又因為左側 < pivot ≤ 右側，整個區間就是有序的。

## 時間複雜度推導

長度為 $n$ 的區間，分割需要 $n - 1$ 次比較。設左側有 $k$ 個元素：

$$
T(n) = T(k) + T(n - 1 - k) + \Theta(n)
$$

**最佳**：每次平均切半，$T(n) \approx 2T(n/2) + \Theta(n)$。遞迴樹有 $O(\log n)$ 層，每層合計 $\Theta(n)$，所以是 $\Theta(n \log n)$。

**最壞**：每次 $k = 0$ 或 $k = n-1$：

$$
T(n) = T(n-1) + \Theta(n) = \Theta\left(\sum_{i=1}^{n} i\right) = \Theta(n^2)
$$

用最後一個元素當 pivot 時，**已經排好序的陣列**正好觸發最壞情況。

**平均（元素相異、pivot 均勻隨機）**：令排序後的元素為 $z_1 < z_2 < \dots < z_n$。$z_i$ 與 $z_j$ 會被比較，當且僅當 $z_i, \dots, z_j$ 這 $j-i+1$ 個元素中，最先被選為 pivot 的是 $z_i$ 或 $z_j$。因此機率為 $\frac{2}{j-i+1}$，期望比較次數為

$$
E[C] = \sum_{i=1}^{n-1} \sum_{j=i+1}^{n} \frac{2}{j-i+1} < 2n \sum_{k=2}^{n} \frac{1}{k} < 2n \ln n \approx 1.39\, n \log_2 n
$$

## 空間複雜度

分割只用到常數空間，額外空間來自呼叫堆疊：平均 $O(\log n)$，最壞 $O(n)$。若每次**先遞迴較短的一側**，較長的一側改用迴圈處理，每次遞迴的區間至多剩一半，堆疊深度就保證是 $O(\log n)$。

## 大量重複元素

Lomuto 分割把等於 pivot 的元素全部放在右側。若整個陣列都是同一個值，每次分割都極度不平均，即使隨機選 pivot 也會退化成 $\Theta(n^2)$。**三路分割**把元素分成小於、等於、大於三區，等於的部分不再遞迴，可以解決這個問題。

## 優點與缺點

**優點**：平均表現佳、內層迴圈簡單、循序掃描對快取友善、不需要複製整個陣列。

**缺點**：最壞 $O(n^2)$、不穩定、表現取決於 pivot 的選擇。

# 程式實作 {#implementation level=5}

## 隨機 pivot 版本

視覺化固定使用最後一個元素，方便觀察。實際使用時，先隨機挑一個元素換到最後，就能避免已排序輸入造成的最壞情況。程式同時採用「先遞迴較短的一側」。

```cpp
#include <random>
#include <utility>
#include <vector>

int partitionRange(std::vector<int>& a, int lo, int hi) {
    static std::mt19937 rng(std::random_device{}());
    std::uniform_int_distribution<int> pick(lo, hi);
    std::swap(a[pick(rng)], a[hi]);      // 隨機 pivot 移到最後
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; ++j)
        if (a[j] < pivot) std::swap(a[i++], a[j]);
    std::swap(a[i], a[hi]);              // pivot 就定位
    return i;
}

void quickSort(std::vector<int>& a, int lo, int hi) {
    while (lo < hi) {
        int p = partitionRange(a, lo, hi);
        if (p - lo < hi - p) {           // 先遞迴較短的一側
            quickSort(a, lo, p - 1);
            lo = p + 1;                  // 較長的一側用迴圈處理
        } else {
            quickSort(a, p + 1, hi);
            hi = p - 1;
        }
    }
}

void quickSort(std::vector<int>& a) {
    quickSort(a, 0, static_cast<int>(a.size()) - 1);
}
```

```python
import random


def quick_sort(a):
    """原地由小到大排序。"""

    def partition(lo, hi):
        r = random.randint(lo, hi)        # 隨機 pivot 移到最後
        a[r], a[hi] = a[hi], a[r]
        pivot, i = a[hi], lo
        for j in range(lo, hi):
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]         # pivot 就定位
        return i

    def sort(lo, hi):
        while lo < hi:
            p = partition(lo, hi)
            if p - lo < hi - p:           # 先遞迴較短的一側
                sort(lo, p - 1)
                lo = p + 1                # 較長的一側用迴圈處理
            else:
                sort(p + 1, hi)
                hi = p - 1

    sort(0, len(a) - 1)
    return a
```

```javascript
// 原地由小到大排序
function quickSort(a) {
  const swap = (x, y) => { [a[x], a[y]] = [a[y], a[x]] }

  function partition(lo, hi) {
    swap(lo + Math.floor(Math.random() * (hi - lo + 1)), hi)  // 隨機 pivot 移到最後
    const pivot = a[hi]
    let i = lo
    for (let j = lo; j < hi; j++) {
      if (a[j] < pivot) swap(i++, j)
    }
    swap(i, hi)                       // pivot 就定位
    return i
  }

  function sort(lo, hi) {
    while (lo < hi) {
      const p = partition(lo, hi)
      if (p - lo < hi - p) {          // 先遞迴較短的一側
        sort(lo, p - 1)
        lo = p + 1                    // 較長的一側用迴圈處理
      } else {
        sort(p + 1, hi)
        hi = p - 1
      }
    }
  }

  sort(0, a.length - 1)
  return a
}
```

## 三路分割：處理大量重複

```cpp
#include <utility>
#include <vector>

// 區間為 [lo, hi]。完成後：小於 | 等於 | 大於
void quickSort3(std::vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[lo + (hi - lo) / 2];
    int lt = lo, i = lo, gt = hi;
    while (i <= gt) {
        if (a[i] < pivot) std::swap(a[lt++], a[i++]);
        else if (a[i] > pivot) std::swap(a[i], a[gt--]);  // 換來的還沒檢查，i 不動
        else ++i;
    }
    quickSort3(a, lo, lt - 1);
    quickSort3(a, gt + 1, hi);
}
```

```python
def quick_sort_3way(a, lo=0, hi=None):
    """完成分割後：小於 | 等於 | 大於"""
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return a
    pivot = a[(lo + hi) // 2]
    lt, i, gt = lo, lo, hi
    while i <= gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            a[i], a[gt] = a[gt], a[i]     # 換來的還沒檢查，i 不動
            gt -= 1
        else:
            i += 1
    quick_sort_3way(a, lo, lt - 1)
    quick_sort_3way(a, gt + 1, hi)
    return a
```

```javascript
// 完成分割後：小於 | 等於 | 大於
function quickSort3(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a
  const pivot = a[lo + Math.floor((hi - lo) / 2)]
  let lt = lo, i = lo, gt = hi
  while (i <= gt) {
    if (a[i] < pivot) { [a[lt], a[i]] = [a[i], a[lt]]; lt++; i++ }
    else if (a[i] > pivot) { [a[i], a[gt]] = [a[gt], a[i]]; gt-- }  // 換來的還沒檢查，i 不動
    else i++
  }
  quickSort3(a, lo, lt - 1)
  quickSort3(a, gt + 1, hi)
  return a
}
```

## 輸入與輸出

| 輸入 | 輸出 |
| --- | --- |
| `[7, 2, 9, 4, 5]` | `[2, 4, 5, 7, 9]` |
| `[3, 3, 3]` | `[3, 3, 3]` |
| `[]` | `[]` |

## 常見錯誤

1. **遞迴時把 pivot 也包含進去。** 呼叫 `sort(lo, p)` 可能讓區間永遠不縮小。使用 Lomuto 分割時應為 `p - 1` 與 `p + 1`。
2. **把 Hoare 分割與 Lomuto 的遞迴範圍混用。** 常見的 Hoare 版本回傳的位置不保證是 pivot 的最終位置，遞迴範圍應為 `[lo, p]` 與 `[p+1, hi]`。
3. **固定選第一個或最後一個元素。** 已排序的輸入在實務上很常見，會造成 $O(n^2)$ 與堆疊過深。
4. **以為隨機 pivot 能解決重複元素。** 大量相等元素需要三路分割，或在相等時也交換的 Hoare 分割。

# 延伸學習 {#beyond level=6}

## 實務應用

- **Introsort**：以快速排序為主，遞迴深度超過門檻時改用[[heap-sort|堆積排序]]，保證最壞 $O(n \log n)$。許多 C++ 標準函式庫的 `std::sort` 採用這個想法。
- **Quickselect**：找中位數或第 $k$ 小時，只需往包含答案的一側遞迴，平均 $O(n)$。
- **小區間切換**：子區間很短時改用[[insertion-sort|插入排序]]，減少遞迴開銷。

## 何時適合使用

- 資料在記憶體內，可以隨機存取。
- 重視平均速度，而且額外記憶體有限。
- 不需要保留相等元素的原始順序。

## 何時不適合使用

- 需要**穩定**排序：考慮合併排序。
- 必須保證最壞時間：考慮堆積排序、合併排序或 Introsort。
- 輸入可能被惡意構造，而 pivot 選法可以預測。
- 資料在磁碟或鏈結串列上：合併排序較合適。

## 相似演算法比較

| 演算法 | 平均 | 最壞 | 額外空間 | 穩定 |
| --- | --- | --- | --- | :-: |
| 快速排序 | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ | 否 |
| 合併排序 | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | 是 |
| 堆積排序 | $O(n \log n)$ | $O(n \log n)$ | $O(1)$ | 否 |
| 插入排序 | $O(n^2)$ | $O(n^2)$ | $O(1)$ | 是 |

## 變體與改良

- **三數取中**：取頭、中、尾的中位數當 pivot，降低分割不平均的機率，但無法消除最壞情況。
- **Hoare 分割**：兩個指標從兩端往中間靠近，交換次數通常少於 Lomuto。
- **雙 pivot 快速排序**：以兩個 pivot 分成三區，Java 對基本型別陣列的排序使用過這類作法。

## 接下來可以讀什麼？

先備知識是 [[recursion|遞迴]]。建議接著讀[[merge-sort|合併排序]]，比較同樣是分治法，為什麼兩者的工作分別落在「合」與「分」。
