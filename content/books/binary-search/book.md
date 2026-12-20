---
id: binary-search
slug: binary-search
title: 二分搜尋
englishTitle: Binary Search
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/searching, algorithm/divide-and-conquer]
tags: [搜尋, 已排序, 對數時間, 迴圈不變量]
difficulty: beginner
summary: 在已排序的資料中，每次檢查中間的元素，並丟掉不可能的那一半。一百萬筆資料最多只需要檢查 20 次。
coreIdea: 利用「已排序」這項資訊，讓每一次比較都能排除一半的可能。
cover: { motif: searching/bisect, palette: moss }
metadata:
  timeComplexity: { best: O(1), average: O(log n), worst: O(log n) }
  spaceComplexity: O(1)
  complexityAssumptions: 資料可以在 O(1) 時間隨機存取，且單次比較為 O(1)；空間為迭代版本，遞迴版本需要 O(log n) 的呼叫堆疊。
  input: 由小到大排序的陣列 A 與目標值 target
  output: target 的索引；不存在時回傳 -1
  constraints: [資料必須已依比較鍵排序, 需要 O(1) 隨機存取]
  designParadigm: [減治法]
  implementations: [cpp, python, javascript]
  applications: [資料庫索引節點內的查找, 版本二分除錯, 對答案二分, 標準函式庫的 lower_bound]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 理解 O(log n) 代表什麼 }
  - { type: alternative, targetId: linear-search, note: 資料未排序或很小時更合適 }
  - { type: related, label: 對數 Logarithm, note: 反覆減半的次數就是以 2 為底的對數 }
  - { type: related, label: 二元搜尋樹 Binary Search Tree, note: 把減半的想法變成可以動態增刪的結構 }
  - { type: application, label: 對答案二分 Binary Search on Answer, note: 在具單調性的答案空間上搜尋 }
references:
  - { title: 'Programming pearls: Writing correct programs', authors: Jon Bentley, year: 1983, source: 'Communications of the ACM 26(12), 1040–1045', url: 'https://doi.org/10.1145/358476.358484', verified: true }
  - { title: 'Extra, Extra - Read All About It: Nearly All Binary Searches and Mergesorts are Broken', authors: Joshua Bloch, year: 2006, source: Google Research Blog, url: 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/', verified: true }
  - { title: 'The Art of Computer Programming, Volume 3: Sorting and Searching, 2nd edition (§6.2.1 Searching an Ordered Table)', authors: Donald E. Knuth, year: 1998, source: Addison-Wesley, url: 'https://www-cs-faculty.stanford.edu/~knuth/taocp.html', verified: true }
visualization: { pluginId: binary-search, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

二分搜尋是在**已排序**資料中找東西的方法。它不從頭看起，而是直接看正中間：如果中間的值太小，答案只可能在右半邊；如果太大，答案只可能在左半邊。每看一次，就丟掉大約一半。

## 為什麼需要它？

從頭找到尾需要的步數與資料量成正比。資料變成一千倍，時間也變成一千倍。二分搜尋的步數只隨著「資料量可以對半切幾次」增加：

| 資料筆數 | 逐一檢查（最多） | 二分搜尋（最多） |
| ---: | ---: | ---: |
| 10 | 10 | 4 |
| 1,000 | 1,000 | 10 |
| 1,000,000 | 1,000,000 | 20 |
| 1,000,000,000 | 1,000,000,000 | 30 |

## 解決什麼問題？

給定由小到大排序的陣列 $A$ 與目標值 $t$，找出 $t$ 的位置，或是確定它不存在。

## 簡單範例

在 `[3, 8, 12, 17, 21, 29, 34]` 裡找 `21`：

```diagram-array
3 8 12 *17* 21 29 34 | 17 < 21，左半邊與 17 都不可能
~3~ ~8~ ~12~ ~17~ 21 *29* 34 | 29 > 21，右半邊與 29 都不可能
~3~ ~8~ ~12~ ~17~ +21+ ~29~ ~34~ | 只剩一個，正好是 21
```

7 個元素只檢查了 3 次。

## 複雜度摘要

- 時間：最佳 $O(1)$，平均與最壞 $O(\log n)$
- 空間：迭代寫法 $O(1)$
- 前提：資料已排序，而且可以直接跳到任意位置

# 建立直覺 {#intuition level=2}

## 生活化比喻

朋友心裡想了一個 1 到 100 的數字，你每猜一次，他會告訴你「太大」或「太小」。你不會從 1 開始猜，而會先猜 50。因為不管答案是太大或太小，都能一口氣刪掉一半的數字。

## 先看最直觀的解法

[[linear-search|線性搜尋]]從第一個元素開始逐一比較。它永遠正確，也不要求資料排序。問題是：當我們看到 `A[0] = 3` 不是 21 時，只排除了**一個**位置。

資料明明已經排好順序，我們卻沒有用到這項資訊。

## 一步步想到二分搜尋

1. **一次比較能告訴我們什麼？** 在已排序的陣列裡，如果 $A[i] < t$，那麼 $i$ 左邊的所有元素也都小於 $t$。一次比較可以排除一整段。
2. **那該比較哪個位置？** 檢查位置 $i$ 之後，運氣不好時會留下比較大的那一段。想讓最壞情況最好，就要讓兩段一樣大。
3. **所以選中間。** 剩下的區間又是一個已排序的陣列，同樣的做法可以重複下去。
4. **什麼時候停？** 找到了就停；區間變空，就代表每個位置都已經有根據地排除，可以確定不存在。

## 核心設計思想

> 不是「跳著找」，而是「每一步都維持一個保證」：如果目標存在，它一定還在目前的區間裡。

這個保證稱為**迴圈不變量**。演算法每一步只做兩件事：縮小區間，以及讓保證繼續成立。

## 圖像化：決策樹

7 個元素的所有搜尋路徑，可以畫成一棵高度為 3 的樹。每次比較往下走一層：

```mermaid
flowchart TD
  A["A[3]"] -->|目標較小| B["A[1]"]
  A -->|目標較大| C["A[5]"]
  B --> D["A[0]"]
  B --> E["A[2]"]
  C --> F["A[4]"]
  C --> G["A[6]"]
```

樹的高度就是最多需要的比較次數。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 設定閉區間 $[lo, hi] = [0, n-1]$，代表「目標可能在的位置」。
2. 當 $lo \le hi$（區間不是空的）時，取中間 $mid = lo + \lfloor (hi - lo)/2 \rfloor$。
3. 若 $A[mid] = t$，回傳 $mid$。
4. 若 $A[mid] < t$，令 $lo = mid + 1$。
5. 若 $A[mid] > t$，令 $hi = mid - 1$。
6. 區間變空仍未找到，回傳 $-1$。

## 逐步範例

在 `[2, 5, 8, 12, 16, 23, 38, 56, 72, 91]` 裡找 `23`：

| 步驟 | lo | hi | mid | A[mid] | 判斷 | 為什麼這樣做 |
| :-: | :-: | :-: | :-: | :-: | --- | --- |
| 1 | 0 | 9 | 4 | 16 | 16 < 23，往右 | 索引 0 到 4 的值都不超過 16 |
| 2 | 5 | 9 | 7 | 56 | 56 > 23，往左 | 索引 7 到 9 的值都不小於 56 |
| 3 | 5 | 6 | 5 | 23 | 相等 | 找到，回傳 5 |

## 找不到時會發生什麼？

在同一個陣列找 `20`，前兩步相同，接著檢查 `A[5] = 23 > 20`，於是 `hi = 4`，而 `lo = 5`。`lo > hi` 表示區間是空的，所有位置都已經被排除。

## 虛擬碼

```text
BINARY-SEARCH(A, t)
  lo ← 0
  hi ← length(A) − 1
  while lo ≤ hi
      mid ← lo + ⌊(hi − lo) / 2⌋
      if A[mid] = t
          return mid
      else if A[mid] < t
          lo ← mid + 1
      else
          hi ← mid − 1
  return −1
```

## 動手操作

下方的互動視覺化會真的執行演算法。試著搜尋一個**不存在**的數字，觀察 `lo` 與 `hi` 如何交錯；再試試第一個與最後一個元素。

# 深入分析 {#deep-dive level=4}

## 正確性證明

**迴圈不變量**：每次檢查迴圈條件時，若 $t$ 存在於 $A$，則 $t$ 的某個位置在 $[lo, hi]$ 之內。

- **初始**：$[0, n-1]$ 是整個陣列，顯然成立。
- **維持**：設 $A[mid] < t$。因為陣列由小到大排序，所有 $i \le mid$ 都滿足 $A[i] \le A[mid] < t$，因此都不是答案。把 $lo$ 設為 $mid + 1$ 只移除了不可能的位置，不變量仍成立。$A[mid] > t$ 的情況對稱。
- **終止**：若回傳 $mid$，則 $A[mid] = t$，答案正確。若因 $lo > hi$ 離開迴圈，區間是空的，由不變量可知 $t$ 不存在，回傳 $-1$ 正確。

**一定會停止嗎？** 迴圈內 $lo \le mid \le hi$，所以 `lo = mid + 1` 或 `hi = mid − 1` 都會讓區間長度 $hi - lo + 1$ 至少減少 1。長度是非負整數，不可能無限遞減。

## 時間複雜度推導

設區間長度為 $m$。比較一次之後，剩下的長度最多是 $\lfloor m/2 \rfloor$。令 $T(n)$ 為最壞情況的迴圈次數：

$$
T(n) = T\left(\left\lfloor \tfrac{n}{2} \right\rfloor\right) + 1, \qquad T(0) = 0
$$

經過 $k$ 次後，剩餘長度最多為 $\lfloor n / 2^k \rfloor$。它在 $2^k > n$ 時變成 0，因此

$$
T(n) = \lfloor \log_2 n \rfloor + 1 = O(\log n)
$$

代入 $n = 10^6$：$\lfloor 19.93 \rfloor + 1 = 20$ 次。

- **最佳** $O(1)$：第一次檢查的中間元素就是目標。
- **平均** $O(\log n)$：決策樹中大約一半的節點在最底層，所以平均深度只比最大深度少大約 1。
- **最壞** $O(\log n)$：目標在決策樹最底層，或根本不存在。

## 還能更快嗎？

如果只能透過「比較」取得資訊，答案是不能。比較式搜尋的過程是一棵二元決策樹，必須能區分 $n$ 個位置，因此至少有 $n$ 個節點，高度至少是 $\lfloor \log_2 n \rfloor + 1$。二分搜尋正好達到這個下界。

## 空間複雜度

迭代版本只使用三個整數，空間為 $O(1)$。遞迴版本每層占用一個堆疊框，最多 $O(\log n)$ 層。

## 成立條件與 Edge Cases

| 情況 | 會發生什麼 |
| --- | --- |
| 空陣列 | `hi = -1`，迴圈不執行，直接回傳 -1 |
| 只有一個元素 | `lo = hi = 0`，檢查一次 |
| 有重複元素 | 會找到其中一個，但**不保證**是第一個 |
| 資料未排序 | 不會報錯，但可能錯過存在的元素 |
| 鏈結串列 | 走到中間需要 $O(n)$，失去優勢 |

## 優點與缺點

**優點**：成長極慢、不需額外空間、適合反覆查詢。

**缺點**：必須先排序並維持順序；在一般陣列中插入元素需要 $O(n)$ 搬移；跳躍式存取對 CPU 快取不如線性掃描友善，資料量很小時未必比較快。

# 程式實作 {#implementation level=5}

## 基本版本

```cpp
#include <vector>

// 回傳 target 的索引；不存在時回傳 -1。a 必須由小到大排序。
int binarySearch(const std::vector<int>& a, int target) {
    int lo = 0;
    int hi = static_cast<int>(a.size()) - 1;   // 閉區間 [lo, hi]
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;          // 避免 lo + hi 溢位
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;     // 左半邊（含 mid）都太小
        else hi = mid - 1;                     // 右半邊（含 mid）都太大
    }
    return -1;                                 // 區間為空：不存在
}
```

```python
def binary_search(a, target):
    """回傳 target 的索引；不存在時回傳 -1。a 必須由小到大排序。"""
    lo, hi = 0, len(a) - 1            # 閉區間 [lo, hi]
    while lo <= hi:
        mid = (lo + hi) // 2          # Python 整數不會溢位
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1              # 左半邊（含 mid）都太小
        else:
            hi = mid - 1              # 右半邊（含 mid）都太大
    return -1                         # 區間為空：不存在
```

```javascript
// 回傳 target 的索引；不存在時回傳 -1。a 必須由小到大排序。
function binarySearch(a, target) {
  let lo = 0
  let hi = a.length - 1                          // 閉區間 [lo, hi]
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)   // 必須取整數
    if (a[mid] === target) return mid
    if (a[mid] < target) lo = mid + 1            // 左半邊（含 mid）都太小
    else hi = mid - 1                            // 右半邊（含 mid）都太大
  }
  return -1                                      // 區間為空：不存在
}
```

## 實用變體：第一個不小於目標的位置

實務上更常用的是 `lower_bound`。它處理重複元素，也能告訴你「應該插入在哪裡」。注意這裡改用**左閉右開**區間 $[lo, hi)$，所以條件與更新方式都跟著改變。

```cpp
#include <vector>

// 回傳第一個滿足 a[i] >= target 的索引；全部都較小時回傳 a.size()
int lowerBound(const std::vector<int>& a, int target) {
    int lo = 0, hi = static_cast<int>(a.size());
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid;                 // mid 仍可能是答案，不能丟掉
    }
    return lo;
}
```

```python
def lower_bound(a, target):
    """回傳第一個滿足 a[i] >= target 的索引；全部都較小時回傳 len(a)。"""
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid                  # mid 仍可能是答案，不能丟掉
    return lo
```

```javascript
// 回傳第一個滿足 a[i] >= target 的索引；全部都較小時回傳 a.length
function lowerBound(a, target) {
  let lo = 0
  let hi = a.length
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (a[mid] < target) lo = mid + 1
    else hi = mid                      // mid 仍可能是答案，不能丟掉
  }
  return lo
}
```

## 輸入與輸出

| 呼叫 | 結果 |
| --- | --- |
| `binarySearch([2, 5, 8, 12, 16], 12)` | `3` |
| `binarySearch([2, 5, 8, 12, 16], 7)` | `-1` |
| `binarySearch([], 1)` | `-1` |
| `lowerBound([1, 3, 3, 3, 9], 3)` | `1` |
| `lowerBound([1, 3, 3, 3, 9], 4)` | `4` |

## 常見錯誤

1. **`mid = (lo + hi) / 2` 整數溢位。** 在固定寬度整數中，`lo + hi` 可能超過上限。改用 `lo + (hi - lo) / 2`。
2. **忘記 `+1` 或 `-1`。** 閉區間寫法若用 `lo = mid`，當區間剩兩個元素時可能永遠不縮小，造成無窮迴圈。
3. **混用兩種區間慣例。** `hi = n - 1` 要搭配 `lo <= hi` 與 `hi = mid - 1`；`hi = n` 要搭配 `lo < hi` 與 `hi = mid`。
4. **用 `lo < hi` 寫閉區間版本。** 會漏掉最後剩下的那一個元素。
5. **假設會找到第一個重複元素。** 需要邊界時請使用 `lowerBound`。

# 延伸學習 {#beyond level=6}

## 實務應用

- **標準函式庫**：C++ 的 `std::lower_bound`、Python 的 `bisect`、Java 的 `Arrays.binarySearch`。
- **`git bisect`**：在一串提交中找出第一個出錯的版本。提交的「正常 → 壞掉」就是一個有序的序列。
- **資料庫索引**：B-tree 節點內的鍵已排序，可以用二分搜尋決定往哪個子節點走。
- **對答案二分**：想求「最小可行的 $x$」，而且 $x$ 可行時更大的值也都可行，就能在答案範圍上二分。

## 何時適合使用

- 資料已排序，或排序一次之後要查詢很多次。
- 可以快速存取任意位置。
- 問題具有單調性：存在一個分界點，一側全為「否」，另一側全為「是」。

## 何時不適合使用

- 資料未排序，而且只查一次。排序要 $O(n \log n)$，直接掃描只要 $O(n)$。
- 資料頻繁插入與刪除，應考慮平衡搜尋樹。
- 只需要判斷「有沒有」，不需要順序或範圍查詢，雜湊表的平均 $O(1)$ 更合適。

## 相似演算法比較

| 方法 | 時間 | 需要排序 | 適合情境 |
| --- | --- | :-: | --- |
| 線性搜尋 | $O(n)$ | 否 | 小資料、未排序、單次查詢 |
| 二分搜尋 | $O(\log n)$ | 是 | 靜態資料、多次查詢 |
| 插值搜尋 | 均勻分布時平均 $O(\log \log n)$，最壞 $O(n)$ | 是 | 數值分布均勻 |
| 指數搜尋 | $O(\log i)$，$i$ 為目標位置 | 是 | 長度未知，或目標靠近開頭 |
| 雜湊表 | 平均 $O(1)$ | 否 | 只問是否存在 |

## 變體與改良

- `lower_bound` 與 `upper_bound`：兩者相減就是某個值出現的次數。
- 在旋轉過的已排序陣列中搜尋：每次至少有一半仍是有序的，先判斷是哪一半。
- 對實數二分：固定迭代次數，或在區間小於誤差時停止。

## 接下來可以讀什麼？

先備知識是 [[big-o-notation|Big-O 表示法]]。想了解如何取得已排序的資料，可以讀 [[merge-sort|合併排序]]與 [[quick-sort|快速排序]]。
