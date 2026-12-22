---
id: kadane
slug: kadane
title: Kadane 最大子陣列
englishTitle: Kadane's Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/dynamic-programming]
tags: [動態規劃, 子陣列, 線性時間, 串流]
difficulty: intermediate
summary: 在一串有正有負的數字中，找出總和最大的連續區段。只需掃描一次，記住兩個數字。
coreIdea: 如果前面累積的總和是負的，帶著它只會拖累後面，不如從目前的位置重新開始。
cover: { motif: dp/subarray, palette: terracotta }
metadata:
  timeComplexity: { best: O(n), average: O(n), worst: O(n) }
  spaceComplexity: O(1)
  complexityAssumptions: 單次加法與比較為 O(1)。
  input: 至少一個元素的數值陣列 A
  output: 非空連續子陣列的最大總和
  constraints: [子陣列必須連續, 本書定義子陣列不可為空]
  designParadigm: [動態規劃]
  implementations: [cpp, python, javascript]
  applications: [股價最大漲幅, 訊號區段偵測, 影像中最亮的矩形]
relationships:
  - { type: prerequisite, targetId: fibonacci-dp, note: 先認識狀態、轉移與滾動變數 }
  - { type: prerequisite, targetId: big-o-notation, note: 比較三種解法的成長速度 }
  - { type: related, label: 前綴和 Prefix Sum, note: 最大子陣列等於最大的前綴和差 }
references:
  - { title: 'Programming pearls: algorithm design techniques', authors: Jon Bentley, year: 1984, source: 'Communications of the ACM 27(9), 865–873', url: 'https://doi.org/10.1145/358234.381162', verified: true }
visualization: { pluginId: kadane, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Kadane 演算法找出陣列中**總和最大的連續區段**。它由左到右掃描一次，每一步只決定：把目前的數字接在前一段後面，還是從這裡重新開始？

## 為什麼需要它？

檢查所有區段至少需要 $O(n^2)$。這個方法只要 $O(n)$ 時間與兩個變數，甚至能處理無法全部存下的串流。

## 解決什麼問題？

最大子陣列問題。例如：根據每天的盈虧，找出總盈餘最高的連續期間。

## 簡單範例

```diagram-array
-2 1 -3 *4* *-1* *2* *1* -5 4 | 最大總和為 4 − 1 + 2 + 1 = 6
```

## 複雜度摘要

時間恆為 $O(n)$；空間 $O(1)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你沿途撿錢，也可能掉錢。走到某處時，如果口袋的總額是負的（欠債），最好的做法是忘掉之前的一切，從這裡重新計算。如果還有剩，就帶著繼續走。

## 直觀解法與它的問題

列舉每個起點與終點，共有 $n(n+1)/2$ 個區段。即使一邊延伸一邊累加，也需要 $O(n^2)$。許多區段共用相同的結尾，卻被分開計算。

## 一步步想到它

1. 把所有區段依照**結尾**分組。最大值一定出現在某一組。
2. 以位置 $i$ 結尾的最佳區段是什麼？它一定包含 $A[i]$。
3. 在 $A[i]$ 之前，要不什麼都沒有，要不接著一個以 $i-1$ 結尾的區段。若要接，當然接總和最大的那一個。
4. 所以只需要知道前一個位置的答案。

## 核心設計思想

> 問「整體最大」很難，改問「以這裡結尾的最大」就很簡單。

## 圖像化：接續或重新開始

| A[i] | 前一段的最佳 | 接續 | 重新開始 | 選擇 |
| :-: | :-: | :-: | :-: | --- |
| 4 | −2 | 2 | 4 | 重新開始 |
| −1 | 4 | 3 | −1 | 接續 |

# 運作原理 {#how-it-works level=3}

## 演算法步驟

1. 令 `current = best = A[0]`。
2. 對每個後續元素 $x$，令 `current = max(x, current + x)`。
3. 令 `best = max(best, current)`。
4. 回傳 `best`。

## 逐步範例

$A = [-2, 1, -3, 4, -1, 2, 1, -5, 4]$：

| x | current + x | current | 決策 | best |
| :-: | :-: | :-: | --- | :-: |
| −2 | – | −2 | 初始化 | −2 |
| 1 | −1 | 1 | 重新開始 | 1 |
| −3 | −2 | −2 | 接續 | 1 |
| 4 | 2 | 4 | 重新開始 | 4 |
| −1 | 3 | 3 | 接續 | 4 |
| 2 | 5 | 5 | 接續 | 5 |
| 1 | 6 | 6 | 接續 | **6** |
| −5 | 1 | 1 | 接續 | 6 |
| 4 | 5 | 5 | 接續 | 6 |

注意 −1 沒有讓區段中斷，因為累積的 3 仍然是正的。

## 虛擬碼

```text
KADANE(A)
  current ← A[0];  best ← A[0]
  for i ← 1 to length(A) − 1
      current ← max(A[i], current + A[i])
      best ← max(best, current)
  return best
```

# 深入分析 {#deep-dive level=4}

## 狀態與轉移

令 $f(i)$ 為以 $i$ 結尾的非空子陣列最大總和：

$$
f(0) = A[0], \qquad f(i) = A[i] + \max(0,\; f(i-1)), \qquad \text{答案} = \max_i f(i)
$$

## 正確性證明

以 $i$ 結尾的子陣列，要不是 $[A[i]]$ 本身，要不是「以 $i-1$ 結尾的某個非空子陣列」加上 $A[i]$。後者的總和為 $s + A[i]$，在 $s$ 最大時最大，也就是 $s = f(i-1)$。取兩者較大值即為 $f(i)$。每個非空子陣列都有唯一的結尾，所以對所有 $i$ 取最大值就是答案。∎

## 從前綴和來看

令 $S_k = A[0] + \dots + A[k-1]$，則 $A[l..r]$ 的總和為 $S_{r+1} - S_l$。固定 $r$，只要減去最小的 $S_l$（$l \le r$）。掃描時維護前綴和的最小值，會得到相同的答案。這也說明它與「在最低點買進、之後賣出」是同一個問題。

## 複雜度推導

每個元素執行一次加法與兩次比較，$\Theta(n)$。任何正確的演算法都必須讀取每個元素，所以無法更快。$f(i)$ 只依賴 $f(i-1)$，用一個變數即可，空間 $O(1)$。

## Edge Cases

- **全部是負數**：答案是最大的那個負數。若把初始值設為 0，會錯誤地回傳 0。
- **允許空區段**：若題目允許，答案改為 $\max(0, best)$。
- **空陣列**：本書的定義下沒有答案，應視為錯誤輸入。
- **多個相同的最大值**：使用嚴格的大於時，會保留最早結束的一段。

## 優點與缺點

**優點**：極短、線性、可處理串流。

**缺點**：只能處理連續區段與加法，長度限制等變化需要其他方法。

# 程式實作 {#implementation level=5}

## 同時回傳區段位置

```cpp
#include <stdexcept>
#include <vector>

struct Segment { long long sum; int start, end; };   // 區間 [start, end]

Segment maxSubarray(const std::vector<int>& a) {
    if (a.empty()) throw std::invalid_argument("陣列不可為空");
    long long current = a[0];
    int start = 0;
    Segment best{current, 0, 0};
    for (int i = 1; i < static_cast<int>(a.size()); ++i) {
        if (current < 0) {              // 前面是負擔，重新開始
            current = a[i];
            start = i;
        } else {
            current += a[i];
        }
        if (current > best.sum) best = {current, start, i};
    }
    return best;
}
```

```python
def max_subarray(a):
    """回傳 (最大總和, 起點, 終點)，終點包含在區段內。"""
    if not a:
        raise ValueError("陣列不可為空")
    current, start = a[0], 0
    best = (a[0], 0, 0)
    for i in range(1, len(a)):
        if current < 0:                 # 前面是負擔，重新開始
            current, start = a[i], i
        else:
            current += a[i]
        if current > best[0]:
            best = (current, start, i)
    return best
```

```javascript
// 回傳 { sum, start, end }，end 包含在區段內
function maxSubarray(a) {
  if (!a.length) throw new RangeError('陣列不可為空')
  let current = a[0]
  let start = 0
  let best = { sum: current, start: 0, end: 0 }
  for (let i = 1; i < a.length; i++) {
    if (current < 0) {                  // 前面是負擔，重新開始
      current = a[i]
      start = i
    } else {
      current += a[i]
    }
    if (current > best.sum) best = { sum: current, start, end: i }
  }
  return best
}
```

## 輸入與輸出

| 輸入 | 總和 | 區段 |
| --- | :-: | --- |
| `[-2, 1, -3, 4, -1, 2, 1, -5, 4]` | 6 | 索引 3 到 6 |
| `[-3, -1, -2]` | −1 | 索引 1 到 1 |
| `[5]` | 5 | 索引 0 到 0 |

## 常見錯誤

1. **把 `best` 初始化為 0。** 全為負數時會答錯。
2. **只在元素為負時重新開始。** 判斷依據是**累積總和**是否為負，不是目前的元素。
3. **更新順序錯誤。** 必須先更新 `current`，再比較 `best`。
4. **與最大「子序列」混淆。** 子序列不必連續，只要加總所有正數即可。

# 延伸學習 {#beyond level=6}

## 實務應用

- **單次買賣的最大獲利**：對每日價差執行本演算法。
- **二維最大子矩形**：固定上下邊界，把各行加總後執行，$R \times C$ 矩陣需要 $O(R^2 C)$。
- 基因序列中高分區段的偵測。

## 何時適合使用

求連續區段的最大（或最小）總和，尤其是資料只能掃描一次時。

## 何時不適合使用

- 區段長度有上下限：使用前綴和搭配單調佇列。
- 需要反覆查詢不同範圍：使用線段樹。

## 相似解法比較

| 解法 | 時間 | 空間 |
| --- | --- | --- |
| 列舉並重新加總 | $O(n^3)$ | $O(1)$ |
| 列舉並累加 | $O(n^2)$ | $O(1)$ |
| 分治 | $O(n \log n)$ | $O(\log n)$ |
| Kadane | $O(n)$ | $O(1)$ |

## 變體與改良

- **環狀陣列**：答案為一般最大值，或「總和 − 最小子陣列」中較大者；全為負數時須另外處理。
- **最大乘積子陣列**：負數相乘會翻轉，需同時記錄最大與最小值。

## 接下來可以讀什麼？

[[fibonacci-dp|費波那契動態規劃]]用更簡單的例子說明同樣的「只保留需要的狀態」技巧。
