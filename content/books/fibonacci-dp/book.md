---
id: fibonacci-dp
slug: fibonacci-dp
title: 費波那契與動態規劃
englishTitle: Fibonacci with Dynamic Programming
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/dynamic-programming]
tags: [動態規劃, 記憶化, 重複子問題, 遞迴]
difficulty: beginner
summary: 用最簡單的例子認識動態規劃。把算過的答案存起來，就能讓指數時間的遞迴變成線性時間。
coreIdea: 同樣的子問題只算一次，之後直接查答案。
cover: { motif: dp/fibonacci, palette: cream }
metadata:
  timeComplexity: { best: O(n), average: O(n), worst: O(n) }
  spaceComplexity: O(1)
  complexityAssumptions: 以加法次數計算，假設單次加法為 O(1)；n 很大時整數位數會成長，實際成本更高。空間為只保留兩個變數的版本，表格版本為 O(n)。
  input: 非負整數 n
  output: 第 n 個費波那契數 F(n)，其中 F(0) = 0、F(1) = 1
  constraints: [固定寬度整數會溢位]
  designParadigm: [動態規劃]
  implementations: [cpp, python, javascript]
  applications: [動態規劃入門, 爬樓梯等計數問題, 線性遞迴關係]
relationships:
  - { type: prerequisite, targetId: recursion, note: 從遞迴關係式出發 }
  - { type: prerequisite, targetId: big-o-notation, note: 比較指數與線性成長 }
  - { type: used-by, targetId: kadane, note: 同樣只保留前一個狀態 }
  - { type: related, targetId: floyd-warshall, note: 更進一步的動態規劃例子 }
  - { type: improvement, label: 矩陣快速冪 Matrix Exponentiation, note: 以 O(log n) 次乘法求第 n 項 }
references:
  - { title: 'Introduction to Algorithms, 3rd edition (Chapter 15: Dynamic Programming)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: fibonacci-dp, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

費波那契數列中，每一項都是前兩項的和：0, 1, 1, 2, 3, 5, 8, 13……本書用它說明**動態規劃**：儲存子問題的答案，避免重複計算。

## 為什麼需要它？

直接照定義寫遞迴，算 $F(50)$ 需要超過 400 億次呼叫；動態規劃只要不到 50 次加法。程式只改幾行，差別卻是「等好幾分鐘」與「瞬間完成」。

## 解決什麼問題？

當一個問題能拆成較小的問題，而且這些小問題**反覆出現**時，如何不浪費計算。

## 簡單範例

```diagram-array
0 1 *1* 2 3 5 | F(2) = F(1) + F(0) = 1
0 1 1 *2* 3 5 | F(3) = F(2) + F(1) = 2
0 1 1 2 *3* 5 | F(4) = F(3) + F(2) = 3
0 1 1 2 3 *5* | F(5) = F(4) + F(3) = 5
```

## 複雜度摘要

| 做法 | 時間 | 空間 |
| --- | --- | --- |
| 單純遞迴 | $O(\varphi^n)$，$\varphi \approx 1.618$ | $O(n)$ |
| 動態規劃（表格） | $O(n)$ | $O(n)$ |
| 動態規劃（兩個變數） | $O(n)$ | $O(1)$ |

# 建立直覺 {#intuition level=2}

## 生活化比喻

同事問你「上個月的營收加這個月是多少」，你花一小時算出來。隔天另一個人問了同樣的問題，你不會重算，而是翻昨天的筆記。動態規劃就是養成**做筆記**的習慣。

## 直觀解法與它的問題

```text
FIB(n) = FIB(n − 1) + FIB(n − 2)
```

看看 `FIB(5)` 會呼叫什麼：

```mermaid
flowchart TD
  A["F(5)"] --> B["F(4)"]
  A --> C["F(3)"]
  B --> D["F(3)"]
  B --> E["F(2)"]
  C --> F["F(2)"]
  C --> G["F(1)"]
  D --> H["F(2)"]
  D --> I["F(1)"]
```

`F(3)` 出現 2 次，`F(2)` 出現 3 次。$n$ 愈大，重複愈嚴重。但**不同的**子問題其實只有 $n + 1$ 個。

## 一步步想到它

1. 只有 $n+1$ 個不同的答案，卻計算了指數次。
2. 第一次算出來時存下來，之後直接使用。這是**記憶化**（由上而下）。
3. 再觀察依賴關係：$F(i)$ 只需要更小的項。那就從小算到大，連遞迴都不需要。這是**表格法**（由下而上）。
4. 再觀察：計算 $F(i)$ 只用到前兩項，其他都可以丟掉。只留兩個變數。

## 核心設計思想

> 重複子問題 + 最佳子結構（或可組合的答案）= 可以使用動態規劃。

## 圖像化：相依關係是一條鏈

```mermaid
flowchart LR
  F0["F(0)"] --> F2["F(2)"]
  F1["F(1)"] --> F2
  F1 --> F3["F(3)"]
  F2 --> F3
  F2 --> F4["F(4)"]
  F3 --> F4
```

# 運作原理 {#how-it-works level=3}

## 設計動態規劃的步驟

1. **定義狀態**：$dp[i]$ 是第 $i$ 個費波那契數。
2. **寫出轉移**：$dp[i] = dp[i-1] + dp[i-2]$。
3. **設定基底**：$dp[0] = 0$、$dp[1] = 1$。
4. **決定順序**：由小到大，確保需要的值已經算好。
5. **壓縮空間**：只保留未來還會用到的狀態。

## 逐步範例：兩個變數

以 `a`、`b` 表示相鄰的兩項，計算 $F(6)$：

| 步驟 | a | b | 說明 |
| :-: | :-: | :-: | --- |
| 開始 | 0 | 1 | F(0)、F(1) |
| 1 | 1 | 1 | F(1)、F(2) |
| 2 | 1 | 2 | F(2)、F(3) |
| 3 | 2 | 3 | F(3)、F(4) |
| 4 | 3 | 5 | F(4)、F(5) |
| 5 | 5 | 8 | F(5)、F(6) |
| 6 | 8 | 13 | a 就是 F(6) = 8 |

## 虛擬碼

```text
FIB(n)
  a ← 0;  b ← 1
  repeat n times
      (a, b) ← (b, a + b)
  return a
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**迴圈不變量**：執行 $i$ 次後，$a = F(i)$ 且 $b = F(i+1)$。

- **初始**：$i = 0$，$a = 0 = F(0)$，$b = 1 = F(1)$。
- **維持**：新的 $a$ 是 $F(i+1)$，新的 $b$ 是 $F(i) + F(i+1) = F(i+2)$。
- **終止**：執行 $n$ 次後，$a = F(n)$。

## 單純遞迴為什麼是指數時間？

令 $C(n)$ 為呼叫次數，$C(0) = C(1) = 1$，$C(n) = C(n-1) + C(n-2) + 1$。可以用歸納法證明

$$
C(n) = 2F(n+1) - 1
$$

而 $F(n) \approx \varphi^n / \sqrt{5}$，其中 $\varphi = \frac{1 + \sqrt{5}}{2}$，所以 $C(n) = \Theta(\varphi^n)$。代入 $n = 50$：$C(50) = 2 \times 20{,}365{,}011{,}074 - 1 \approx 4.07 \times 10^{10}$。

## 動態規劃的複雜度公式

$$
\text{時間} = \text{狀態數} \times \text{每個狀態的轉移成本}
$$

這裡是 $(n+1) \times O(1) = O(n)$。這個公式適用於多數動態規劃問題。

## 關於大數

$F(n)$ 約有 $0.209n$ 位十進位數字。$n$ 很大時，一次加法本身需要 $O(n)$ 的位元操作，總位元成本為 $O(n^2)$。

## Edge Cases

- $n = 0$ 回傳 0。有些定義從 $F(1) = F(2) = 1$ 開始，使用前要確認。
- 64 位元無號整數最多容納 $F(93)$；JavaScript 的 `Number` 只能精確表示到 $F(78)$。

## 優點與缺點

**優點**：把重複計算降為一次，而且通常可以進一步壓縮空間。

**缺點**：需要找到正確的狀態定義；狀態太多時記憶體會成為瓶頸。

# 程式實作 {#implementation level=5}

## 兩個變數的版本

```cpp
#include <cstdint>

// n 最大為 93，再大會超過 64 位元無號整數
std::uint64_t fib(unsigned n) {
    std::uint64_t a = 0, b = 1;
    for (unsigned i = 0; i < n; ++i) {
        std::uint64_t next = a + b;
        a = b;
        b = next;
    }
    return a;
}
```

```python
def fib(n):
    if n < 0:
        raise ValueError("n 必須是非負整數")
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b              # 右側會先全部算好再指派
    return a
```

```javascript
// 使用 BigInt，避免 n > 78 時失去精確度
function fib(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n 必須是非負整數')
  let a = 0n
  let b = 1n
  for (let i = 0; i < n; i++) [a, b] = [b, a + b]
  return a
}
```

## 記憶化版本

保留遞迴的寫法，只多了查表與存表。

```cpp
#include <cstdint>
#include <vector>

std::uint64_t fibMemo(unsigned n, std::vector<std::uint64_t>& memo) {
    if (n < 2) return n;
    if (memo[n] != 0) return memo[n];                  // 已經算過
    return memo[n] = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
}

std::uint64_t fibMemo(unsigned n) {
    std::vector<std::uint64_t> memo(n + 1, 0);
    return fibMemo(n, memo);
}
```

```python
def fib_memo(n, memo=None):
    if memo is None:
        memo = {}
    if n < 2:
        return n
    if n not in memo:                # 沒算過才計算
        memo[n] = fib_memo(n - 1, memo) + fib_memo(n - 2, memo)
    return memo[n]
```

```javascript
function fibMemo(n, memo = new Map()) {
  if (n < 2) return BigInt(n)
  if (!memo.has(n)) memo.set(n, fibMemo(n - 1, memo) + fibMemo(n - 2, memo))
  return memo.get(n)
}
```

## 輸入與輸出

| n | 結果 |
| :-: | ---: |
| 0 | 0 |
| 1 | 1 |
| 10 | 55 |
| 50 | 12586269025 |

## 常見錯誤

1. **依序更新變數。** `a = b; b = a + b` 會使用已改變的 `a`，需要暫存值。
2. **建立了表格卻沒有查詢。** 計算前必須先檢查是否算過。
3. **Python 以可變物件作為預設參數。** `memo={}` 會在不同呼叫之間共用，應使用 `None`。
4. **差一的迴圈次數。** 用 $n = 0$ 與 $n = 1$ 檢查。

# 延伸學習 {#beyond level=6}

## 實務應用

費波那契本身很少直接使用，但相同模式到處可見：每次爬 1 或 2 階的走法數、用 $1 \times 2$ 骨牌鋪滿 $2 \times n$ 的方法數、[[kadane|最大子陣列]]、編輯距離、背包問題，以及 [[floyd-warshall|Floyd-Warshall]]。

## 何時適合使用動態規劃

子問題會重複，而且大問題的答案能由小問題的答案組成。

## 何時不適合使用

- 子問題彼此獨立：使用分治即可，例如[[merge-sort|合併排序]]。
- 狀態數量呈指數成長。
- 每一步的局部最佳已被證明正確：貪婪法更簡單。

## 相似方法比較

| | 記憶化（由上而下） | 表格（由下而上） |
| --- | --- | --- |
| 寫法 | 遞迴加快取 | 迴圈 |
| 計算範圍 | 只計算需要的狀態 | 通常計算全部 |
| 堆疊 | 可能很深 | 不使用 |
| 空間壓縮 | 困難 | 容易 |

## 變體與改良

- **矩陣快速冪**：$\begin{pmatrix}1&1\\1&0\end{pmatrix}^n$ 的元素就是費波那契數，只需 $O(\log n)$ 次矩陣乘法。
- **封閉公式**：$F(n) = (\varphi^n - \psi^n)/\sqrt{5}$，但浮點數誤差使它只適合較小的 $n$。

## 接下來可以讀什麼？

接著讀 [[kadane|Kadane 最大子陣列]]，練習自己定義狀態與轉移。
