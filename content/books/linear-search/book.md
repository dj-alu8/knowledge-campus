---
id: linear-search
slug: linear-search
title: 線性搜尋
englishTitle: Linear Search
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/searching]
tags: [搜尋, 未排序, 基礎]
difficulty: beginner
summary: 從第一個元素開始逐一檢查，直到找到目標或看完全部。它不需要任何前提，永遠可以使用。
coreIdea: 沒有任何關於順序的資訊時，想確定目標不存在，就必須看過每一個元素。
cover: { motif: searching/linear, palette: cream }
metadata:
  timeComplexity: { best: O(1), average: O(n), worst: O(n) }
  spaceComplexity: O(1)
  complexityAssumptions: 單次比較為 O(1)；平均情況假設目標存在，且出現在各位置的機率相同。
  input: 任意順序的序列 A 與目標值 target
  output: 第一個符合的索引；不存在時回傳 -1
  constraints: [不需要排序, 不需要隨機存取]
  designParadigm: [窮舉法]
  implementations: [cpp, python, javascript]
  applications: [小型清單, 串流資料, 自訂條件搜尋]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 理解 O(n) 的意義 }
  - { type: alternative, targetId: binary-search, note: 資料已排序時快得多 }
  - { type: related, label: 雜湊表 Hash Table, note: 以額外空間換取平均 O(1) 的查詢 }
  - { type: related, label: 快取區域性 Cache Locality, note: 解釋為什麼循序掃描小資料很快 }
references:
  - { title: 'The Art of Computer Programming, Volume 3: Sorting and Searching, 2nd edition (§6.1 Sequential Searching)', authors: Donald E. Knuth, year: 1998, source: Addison-Wesley, url: 'https://www-cs-faculty.stanford.edu/~knuth/taocp.html', verified: true }
visualization: { pluginId: linear-search, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

線性搜尋從頭到尾逐一比較每個元素，找到就停止。

## 為什麼需要它？

許多資料沒有排序，也只會查一次。為了查一次而先排序，反而更慢。線性搜尋不要求任何準備。

## 解決什麼問題？

在**任意順序**的資料中，找出第一個等於目標或符合條件的元素。

## 簡單範例

在 `[7, 3, 9, 4]` 中找 `9`：

```diagram-array
*7* 3 9 4 | 7 ≠ 9
~7~ *3* 9 4 | 3 ≠ 9
~7~ ~3~ +9+ 4 | 找到，索引為 2
```

## 複雜度摘要

最佳 $O(1)$，平均與最壞 $O(n)$；額外空間 $O(1)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

鑰匙不知道放在哪個口袋，你會一個一個摸。沒有任何線索告訴你它更可能在哪裡，所以也沒有更聰明的順序。

## 直觀解法與它的限制

線性搜尋本身就是最直觀的解法。值得思考的是它的限制：每次比較只排除**一個**位置，因為沒有順序可利用，知道 $A[0] \ne t$ 對其他位置毫無幫助。

## 一步步想到它

1. 目標可能在任何位置，所以每個位置都必須是候選。
2. 若跳過某個位置就回答「不存在」，答案可能是錯的。
3. 因此只能全部看過，唯一能做的最佳化是**找到就停**。

## 核心設計思想

> 用最少的假設，換取最大的適用範圍。

## 圖像化：每次只少一個

| 已檢查 | 剩餘候選（$n = 8$） | 若使用二分搜尋 |
| :-: | :-: | :-: |
| 0 | 8 | 8 |
| 1 | 7 | 最多 4 |
| 2 | 6 | 最多 2 |
| 3 | 5 | 最多 1 |

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 從索引 0 開始。
2. 若目前元素等於目標，回傳索引。
3. 否則移到下一個。
4. 看完仍未找到，回傳 −1。

## 逐步範例

在 `[4, 8, 8, 1]` 中找 `8`：

| i | A[i] | 判斷 | 決策 |
| :-: | :-: | --- | --- |
| 0 | 4 | 不相等 | 繼續，位置 0 已排除 |
| 1 | 8 | 相等 | 立即回傳 1，不再檢查後面的 8 |

若找 `5`，四個元素都會被檢查，最後回傳 −1。

## 虛擬碼

```text
LINEAR-SEARCH(A, t)
  for i ← 0 to length(A) − 1
      if A[i] = t
          return i
  return −1
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**迴圈不變量**：檢查索引 $i$ 之前，$A[0..i-1]$ 都不等於 $t$。

- **初始**：$i = 0$，前面沒有元素，成立。
- **維持**：若 $A[i] \ne t$ 才會繼續，因此 $A[0..i]$ 都不等於 $t$。
- **終止**：提早回傳時，$i$ 是**第一個**符合的位置；看完全部時，整個陣列都不含 $t$。

## 時間複雜度推導

- **最佳**：目標在第一個位置，比較 1 次。
- **最壞**：目標在最後或不存在，比較 $n$ 次。
- **平均**：目標存在且各位置機率相同時，

$$
E = \sum_{i=1}^{n} i \cdot \frac{1}{n} = \frac{n+1}{2} = \Theta(n)
$$

## 為什麼不可能更快？

對未排序的資料，任何正確的演算法在最壞情況都必須看過所有元素。若有一個位置沒有看，就可以把目標放在那裡，讓演算法答錯。所以下界是 $\Omega(n)$，線性搜尋已達到最佳。

## Edge Cases

- 空序列：直接回傳 −1。
- 重複元素：回傳第一個。
- 浮點數 `NaN`：它不等於自己，用 `==` 永遠找不到。

## 優點與缺點

**優點**：無前提、可用於鏈結串列與串流、循序存取對快取友善、可搭配任何條件。

**缺點**：資料大且查詢頻繁時太慢。

# 程式實作 {#implementation level=5}

## 基本版本

```cpp
#include <cstddef>
#include <vector>

// 回傳第一個符合的索引；不存在時回傳 -1
int linearSearch(const std::vector<int>& a, int target) {
    for (std::size_t i = 0; i < a.size(); ++i)
        if (a[i] == target) return static_cast<int>(i);   // 找到就停
    return -1;
}
```

```python
def linear_search(a, target):
    """回傳第一個符合的索引；不存在時回傳 -1。"""
    for i, value in enumerate(a):
        if value == target:
            return i                  # 找到就停
    return -1
```

```javascript
// 回傳第一個符合的索引；不存在時回傳 -1
function linearSearch(a, target) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) return i     // 找到就停
  }
  return -1
}
```

實務上可直接使用標準函式庫：C++ 的 `std::find`、Python 的 `list.index`（找不到會拋出例外）、JavaScript 的 `indexOf`。

## 輸入與輸出

| 呼叫 | 結果 |
| --- | --- |
| `linearSearch([7, 3, 9, 4], 9)` | `2` |
| `linearSearch([4, 8, 8, 1], 8)` | `1` |
| `linearSearch([], 1)` | `-1` |

## 常見錯誤

1. **在迴圈內就回傳「不存在」。** 第一個不符合不代表全部不符合，必須等迴圈結束。
2. **在迴圈中反覆呼叫線性搜尋。** 對 $m$ 個目標各查一次是 $O(nm)$，可先建立雜湊集合。
3. **把回傳值直接當布林值。** 索引 `0` 在 Python 與 JavaScript 中是假值，`-1` 反而是真值。

# 延伸學習 {#beyond level=6}

## 實務應用

設定清單、選單項目、未建立索引的日誌、只能從頭讀取的串流，以及資料庫的全表掃描。

## 何時適合使用

- 資料很少，或只查一次。
- 資料未排序，而且條件無法用鍵值表示。

## 何時不適合使用

- 資料已排序：使用[[binary-search|二分搜尋]]。
- 大量重複查詢：先排序，或建立雜湊表。

## 相似演算法比較

| 方法 | 準備成本 | 單次查詢 | 適合 |
| --- | --- | --- | --- |
| 線性搜尋 | 無 | $O(n)$ | 少量查詢 |
| 二分搜尋 | 排序 $O(n \log n)$ | $O(\log n)$ | 靜態、多次查詢 |
| 雜湊表 | 建表平均 $O(n)$ | 平均 $O(1)$ | 只需相等比對 |

## 變體與改良

- **哨兵法**：在尾端放入目標值，省去每次的邊界檢查。複雜度不變，只減少常數。
- **自我調整清單**：找到後把元素往前移，適合少數項目經常被查詢的情況。

## 接下來可以讀什麼？

讀 [[binary-search|二分搜尋]]，觀察「已排序」這一項資訊能帶來多大的差異。
