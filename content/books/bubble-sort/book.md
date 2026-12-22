---
id: bubble-sort
slug: bubble-sort
title: 氣泡排序
englishTitle: Bubble Sort
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/sorting]
tags: [排序, 穩定排序, 原地排序, 教學]
difficulty: beginner
summary: 反覆比較相鄰的兩個元素，順序錯了就交換。每一輪都會把剩餘元素中最大的推到最後。
coreIdea: 如果每一對相鄰元素都是正確順序，整個陣列就已經排好。
cover: { motif: sorting/bubble, palette: sky }
metadata:
  timeComplexity: { best: O(n), average: O(n²), worst: O(n²) }
  spaceComplexity: O(1)
  complexityAssumptions: 最佳情況需要「整輪沒有交換就提早結束」的最佳化，且輸入已排序。平均情況假設輸入為隨機排列。
  input: 可比較的元素陣列 A
  output: 由小到大排列的 A（原地修改）
  constraints: [只需要比較與交換相鄰元素]
  designParadigm: [交換排序]
  implementations: [cpp, python, javascript]
  applications: [教學, 檢查資料是否已排序]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 理解巢狀迴圈的成本 }
  - { type: alternative, targetId: insertion-sort, note: 同樣簡單且穩定，實務上通常較快 }
  - { type: alternative, targetId: selection-sort, note: 交換次數少得多，但不穩定 }
  - { type: related, label: 逆序對 Inversion, note: 交換次數恰好等於逆序對數量 }
references:
  - { title: 'The Art of Computer Programming, Volume 3: Sorting and Searching, 2nd edition (§5.2.2 Sorting by Exchanging)', authors: Donald E. Knuth, year: 1998, source: Addison-Wesley, url: 'https://www-cs-faculty.stanford.edu/~knuth/taocp.html', verified: true }
visualization: { pluginId: bubble-sort, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

氣泡排序由左到右比較每一對相鄰元素，左邊較大就交換。走完一輪，最大的元素會像氣泡一樣「浮」到最右邊。重複到沒有東西需要交換為止。

## 為什麼需要它？

它是理解排序、交換與迴圈不變量的好教材。實務上幾乎總有更好的選擇。

## 解決什麼問題？

只靠「比較相鄰兩個、必要時交換」這一個動作，把陣列由小到大排好。

## 簡單範例

`[5, 1, 4, 2]` 的第一輪：

```diagram-array
*5* *1* 4 2 | 5 > 1，交換
1 *5* *4* 2 | 5 > 4，交換
1 4 *5* *2* | 5 > 2，交換
1 4 2 +5+ | 5 已經就定位
```

## 複雜度摘要

平均與最壞 $O(n^2)$；加上提早結束後，已排序時為 $O(n)$。空間 $O(1)$，穩定。

# 建立直覺 {#intuition level=2}

## 生活化比喻

一排人要按身高站好，但規定每個人只能和旁邊的人比較與交換位置。從隊伍頭走到尾，遇到左高右矮就請他們互換。最高的人會一路被換到隊伍尾端。

## 直觀解法與它的問題

若想直接把每個人放到正確位置，就必須先知道他是第幾高，這需要看過所有人。氣泡排序不需要全域資訊，只做**局部**修正。代價是元素每次只移動一格。

## 一步步想到它

1. 怎樣算排好了？對所有 $i$，都有 $A[i] \le A[i+1]$。
2. 若某一對違反，就交換它。每次交換都讓逆序對剛好減少一個。
3. 由左到右掃一輪時，目前看過的最大值會一直被帶著走，因此一定抵達尾端。
4. 下一輪就不必再看尾端。

## 核心設計思想

> 局部修正累積起來，就會達成全域的順序。

## 圖像化：已排序的區域由右邊長出來

```diagram-array
5 1 4 2 | 開始
1 4 2 +5+ | 第 1 輪後
1 2 +4+ +5+ | 第 2 輪後
+1+ +2+ +4+ +5+ | 第 3 輪沒有交換，結束
```

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 令 `end = n − 1`，代表尚未排序區的最後位置。
2. 由左到右比較 $A[j]$ 與 $A[j+1]$（$0 \le j < end$），若 $A[j] > A[j+1]$ 就交換。
3. 若整輪都沒有交換，結束。
4. 令 `end` 減 1，重複。

## 逐步範例

`[5, 1, 4, 2]` 的完整過程：

| 輪 | 比較 | 決策 | 陣列 |
| :-: | :-: | --- | --- |
| 1 | 5, 1 | 交換 | 1 5 4 2 |
| 1 | 5, 4 | 交換 | 1 4 5 2 |
| 1 | 5, 2 | 交換 | 1 4 2 **5** |
| 2 | 1, 4 | 不動 | 1 4 2 **5** |
| 2 | 4, 2 | 交換 | 1 2 **4 5** |
| 3 | 1, 2 | 不動 | **1 2 4 5** |

## 虛擬碼

```text
BUBBLE-SORT(A)
  for end ← length(A) − 1 down to 1
      swapped ← false
      for j ← 0 to end − 1
          if A[j] > A[j + 1]
              swap A[j], A[j + 1]
              swapped ← true
      if not swapped
          return
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**內層不變量**：檢查完索引 $j$ 後，$A[j+1]$ 是 $A[0..j+1]$ 的最大值。因此一輪結束時，$A[end]$ 是 $A[0..end]$ 的最大值。

**外層不變量**：每輪開始前，$A[end+1..n-1]$ 是全陣列最大的那幾個元素，而且已排序。

每輪把剩餘的最大值放到 `end`，外層不變量維持。結束時只剩一個元素，它必定是最小值。若提早結束，代表所有 $A[j] \le A[j+1]$，也已排序。

## 時間複雜度推導

最壞情況的比較次數：

$$
\sum_{end=1}^{n-1} end = \frac{n(n-1)}{2} = \Theta(n^2)
$$

**交換次數 = 逆序對數量。** 相鄰交換一次，恰好消除一個逆序對。隨機排列中，任兩個相異元素有一半機率是逆序，期望交換次數為

$$
\frac{1}{2} \cdot \frac{n(n-1)}{2} = \frac{n(n-1)}{4}
$$

這也說明任何只交換**相鄰**元素的排序法，平均都無法低於 $\Theta(n^2)$。

**最佳**：已排序時，第一輪比較 $n-1$ 次且沒有交換，$O(n)$。

## 烏龜與兔子

大元素在左邊時，一輪就能走到尾端（兔子）；小元素在右邊時，每輪只能往左一格（烏龜）。例如 `[2, 3, 4, 5, 1]` 幾乎排好了，仍需完整的 4 輪，因為 1 每輪只前進一格。

## 成立條件與 Edge Cases

空陣列與單一元素不會進入迴圈。使用嚴格的 `>` 時，相等元素不會交換，所以是**穩定**排序。

## 優點與缺點

**優點**：容易理解、穩定、原地、能偵測已排序。

**缺點**：交換次數多；即使與其他 $O(n^2)$ 排序相比，通常也較慢。

# 程式實作 {#implementation level=5}

## 含提早結束

```cpp
#include <utility>
#include <vector>

void bubbleSort(std::vector<int>& a) {
    for (int end = static_cast<int>(a.size()) - 1; end > 0; --end) {
        bool swapped = false;
        for (int j = 0; j < end; ++j) {
            if (a[j] > a[j + 1]) {         // 用 > 而不是 >=，保持穩定
                std::swap(a[j], a[j + 1]);
                swapped = true;
            }
        }
        if (!swapped) return;              // 整輪沒有交換：已排序
    }
}
```

```python
def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for j in range(end):
            if a[j] > a[j + 1]:            # 用 > 而不是 >=，保持穩定
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:                    # 整輪沒有交換：已排序
            break
    return a
```

```javascript
function bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false
    for (let j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {               // 用 > 而不是 >=，保持穩定
        [a[j], a[j + 1]] = [a[j + 1], a[j]]
        swapped = true
      }
    }
    if (!swapped) break                    // 整輪沒有交換：已排序
  }
  return a
}
```

## 輸入與輸出

| 輸入 | 輸出 |
| --- | --- |
| `[5, 1, 4, 2]` | `[1, 2, 4, 5]` |
| `[1, 2, 3]` | `[1, 2, 3]`（只走一輪） |

## 常見錯誤

1. **內層走到 `j <= end`。** `a[j + 1]` 會越界。
2. **使用 `>=` 比較。** 相等元素也會交換，失去穩定性，而且有重複值時永遠無法提早結束。
3. **忘記在每輪開始時重設 `swapped`。** 提早結束就不會生效。

# 延伸學習 {#beyond level=6}

## 實務應用

主要用於教學。當只需要確認資料是否已排序時，它的第一輪就是檢查程序。

## 何時適合使用

學習交換、不變量與複雜度分析，或資料極少且程式簡短最重要時。

## 何時不適合使用

任何在意效能的情況。小資料用[[insertion-sort|插入排序]]，大資料用語言內建的排序。

## 相似演算法比較

| 演算法 | 最佳 | 平均 | 交換次數 | 穩定 |
| --- | --- | --- | --- | :-: |
| 氣泡排序 | $O(n)$ | $O(n^2)$ | $O(n^2)$ | 是 |
| 選擇排序 | $O(n^2)$ | $O(n^2)$ | $O(n)$ | 否 |
| 插入排序 | $O(n)$ | $O(n^2)$ | $O(n^2)$ 次搬移 | 是 |

## 變體與改良

- **雞尾酒排序**：左右來回掃描，改善烏龜問題，最壞仍是 $O(n^2)$。
- **梳排序**：先比較距離較遠的元素，再逐步縮小間距。
- **記錄最後交換位置**：下一輪只需走到該處。

## 接下來可以讀什麼？

比較 [[selection-sort|選擇排序]]與 [[insertion-sort|插入排序]]，再讀 [[quick-sort|快速排序]]，看看遠距離交換如何突破 $O(n^2)$。
