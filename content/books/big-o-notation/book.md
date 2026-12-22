---
id: big-o-notation
slug: big-o-notation
title: Big-O 表示法
englishTitle: Big-O Notation
type: concept
collectionIds: [algorithm]
categoryIds: [algorithm/fundamentals]
tags: [複雜度, 漸近分析, 數學]
difficulty: beginner
summary: 描述「資料變多時，成本會怎麼成長」的語言。它忽略硬體與常數，讓我們能在寫程式之前比較不同的做法。
coreIdea: 不問程式跑幾秒，而是問資料變成兩倍時，工作量會變成幾倍。
cover: { motif: math/growth, palette: mustard }
metadata:
  applications: [比較演算法, 估計可處理的資料規模, 找出效能瓶頸]
  constraints: [只描述輸入夠大時的成長趨勢, 需要先說明計算的是哪種操作]
relationships:
  - { type: related, targetId: binary-search, note: O(log n) 的代表例子 }
  - { type: related, targetId: merge-sort, note: O(n log n) 的代表例子 }
  - { type: related, label: 對數 Logarithm, note: 理解反覆減半的次數 }
  - { type: application, label: 效能工程 Performance Engineering, note: 複雜度之外還要量測常數與快取影響 }
references:
  - { title: Big Omicron and big Omega and big Theta, authors: Donald E. Knuth, year: 1976, source: 'ACM SIGACT News 8(2), 18–24', url: 'https://doi.org/10.1145/1008328.1008329', verified: true }
  - { title: 'Introduction to Algorithms, 3rd edition (Chapter 3: Growth of Functions)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
visualization: { pluginId: big-o-notation, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Big-O 用來描述成本隨資料量 $n$ 成長的**上界**。$O(n)$ 表示成長速度不會超過 $n$ 的某個固定倍數，$O(n^2)$ 則是不超過 $n^2$ 的某個固定倍數。

## 為什麼需要它？

「我的程式跑 0.3 秒」取決於電腦、語言與資料。Big-O 把這些因素拿掉，只留下與方法本身有關的部分：成長的形狀。

## 解決什麼問題？

在資料還很小、甚至程式還沒寫的時候，判斷一個做法能不能撐到未來的規模。

## 簡單範例

假設每秒可執行 $10^8$ 次基本操作，以下是約略時間：

| 成長 | $n = 1{,}000$ | $n = 1{,}000{,}000$ |
| --- | --- | --- |
| $O(\log n)$ | 不到 1 微秒 | 不到 1 微秒 |
| $O(n)$ | 0.01 毫秒 | 10 毫秒 |
| $O(n \log n)$ | 0.1 毫秒 | 0.2 秒 |
| $O(n^2)$ | 10 毫秒 | 約 2.8 小時 |

## 複雜度摘要

由慢到快成長：$O(1) < O(\log n) < O(n) < O(n \log n) < O(n^2) < O(2^n) < O(n!)$

# 建立直覺 {#intuition level=2}

## 生活化比喻

從台北送 1 GB 資料到高雄，可以用網路傳，也可以騎車送一顆硬碟。資料少時網路快；資料多到一定程度，硬碟反而快，因為騎車的時間幾乎不隨資料量改變。網路是 $O(n)$，送硬碟近似 $O(1)$。常數大的做法，在資料夠多時仍可能勝出。

## 直觀做法與它的問題

直接計時很有用，但有三個限制：換一台電腦結果就不同；只能知道**測過的**資料量；而且必須先把程式寫完。

## 一步步想到 Big-O

1. 不算秒數，改為計算基本操作的次數。例如某程式需要 $3n^2 + 5n + 20$ 次。
2. 當 $n = 1000$，三項分別是 3,000,000、5,000、20。後兩項幾乎沒有影響。
3. 係數 3 會隨語言與計算方式改變，也不影響成長的**形狀**：$n$ 變兩倍，成本約變四倍。
4. 因此只留下 $n^2$。

## 核心設計思想

> 資料夠大時，成長最快的那一項會決定一切。

## 圖像化：資料加倍時，成本變幾倍？

| 複雜度 | $n \to 2n$ |
| --- | --- |
| $O(1)$ | 不變 |
| $O(\log n)$ | 多一個固定的量 |
| $O(n)$ | 2 倍 |
| $O(n \log n)$ | 比 2 倍多一點 |
| $O(n^2)$ | 4 倍 |
| $O(n^3)$ | 8 倍 |
| $O(2^n)$ | 變成原本的平方 |

# 運作原理 {#how-it-works level=3}

## 分析步驟

1. 定義 $n$ 是什麼。圖的問題常需要兩個變數 $V$ 與 $E$。
2. 選定要計算的基本操作，例如比較。
3. 寫出操作次數。連續的步驟相加，巢狀的步驟相乘。
4. 保留成長最快的項，去掉係數。
5. 說明是最佳、平均還是最壞情況。

## 逐步範例

```text
for i ← 0 to n − 1            外層 n 次
    for j ← i + 1 to n − 1    第 i 輪執行 n − 1 − i 次
        compare A[i], A[j]
```

總比較次數不是 $n \times n$，而是

$$
(n-1) + (n-2) + \dots + 1 + 0 = \frac{n(n-1)}{2} = \frac{1}{2}n^2 - \frac{1}{2}n = O(n^2)
$$

## 常見結構的複雜度

| 結構 | 複雜度 | 理由 |
| --- | --- | --- |
| 走訪一次 | $O(n)$ | 每個元素一次 |
| 每次把問題減半 | $O(\log n)$ | 只能減半約 $\log_2 n$ 次 |
| 走訪一次，每次做減半搜尋 | $O(n \log n)$ | 相乘 |
| 兩個先後執行的迴圈 | $O(n + m)$ | 相加，不是相乘 |
| 所有子集合 | $O(2^n)$ | 每個元素選或不選 |

# 深入分析 {#deep-dive level=4}

## 正式定義

$f(n) = O(g(n))$ 的意思是：存在正的常數 $c$ 與 $n_0$，使得

$$
0 \le f(n) \le c \cdot g(n) \quad \text{對所有 } n \ge n_0
$$

## 證明範例

證明 $3n^2 + 5n + 20 = O(n^2)$。當 $n \ge 1$ 時，$5n \le 5n^2$ 且 $20 \le 20n^2$，所以

$$
3n^2 + 5n + 20 \le 28n^2
$$

取 $c = 28$、$n_0 = 1$ 即符合定義。常數不必是最小的，只要存在就可以。

## Big-O、Big-Ω 與 Big-Θ

| 符號 | 意義 | 比喻 |
| --- | --- | --- |
| $O(g)$ | 成長不超過 $g$ | ≤ |
| $\Omega(g)$ | 成長至少是 $g$ | ≥ |
| $\Theta(g)$ | 上下界相同 | = |

嚴格來說，線性搜尋也「是」$O(n^2)$，因為上界可以不緊。實務上說 Big-O 時，通常是指已知最緊的上界。

## 上界不等於最壞情況

「上界」與「最壞情況」是兩件事。先選定情況，得到一個函數，才用 $O$、$\Omega$、$\Theta$ 描述它。例如[[insertion-sort|插入排序]]的最佳情況是 $\Theta(n)$，最壞情況是 $\Theta(n^2)$。

## 為什麼 log 不寫底數？

換底公式 $\log_a n = \log_b n / \log_b a$ 顯示，不同底數只差一個常數倍，所以在 Big-O 中沒有差別。但指數的底數不能省略：$3^n / 2^n = 1.5^n$ 會無限增大。

## 攤銷分析

動態陣列偶爾需要搬移全部元素，單次 `push` 最壞是 $O(n)$。但容量每次加倍時，$n$ 次 `push` 的總搬移量少於 $1 + 2 + 4 + \dots < 2n$，平均每次為 $O(1)$。這稱為**攤銷** $O(1)$，它不依賴機率假設。

## 限制

- 常數被隱藏。$100n$ 在 $n < 100$ 時比 $n^2$ 慢。
- 不描述快取、分支預測、磁碟與網路。
- 輸入很小時，趨勢不一定有參考價值。

# 程式實作 {#implementation level=5}

## 親自計算操作次數

與其相信表格，不如直接計數。以下函式回傳各種寫法的操作次數。

```cpp
#include <cstdint>

std::int64_t linearSteps(std::int64_t n) {
    std::int64_t steps = 0;
    for (std::int64_t i = 0; i < n; ++i) ++steps;
    return steps;                                  // n
}

std::int64_t pairSteps(std::int64_t n) {
    std::int64_t steps = 0;
    for (std::int64_t i = 0; i < n; ++i)
        for (std::int64_t j = i + 1; j < n; ++j) ++steps;
    return steps;                                  // n(n-1)/2
}

std::int64_t halvingSteps(std::int64_t n) {
    std::int64_t steps = 0;
    for (; n > 0; n /= 2) ++steps;
    return steps;                                  // floor(log2 n) + 1
}
```

```python
def linear_steps(n):
    steps = 0
    for _ in range(n):
        steps += 1
    return steps                      # n


def pair_steps(n):
    steps = 0
    for i in range(n):
        for _ in range(i + 1, n):
            steps += 1
    return steps                      # n(n-1)/2


def halving_steps(n):
    steps = 0
    while n > 0:
        n //= 2
        steps += 1
    return steps                      # floor(log2 n) + 1
```

```javascript
function linearSteps(n) {
  let steps = 0
  for (let i = 0; i < n; i++) steps++
  return steps                        // n
}

function pairSteps(n) {
  let steps = 0
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) steps++
  }
  return steps                        // n(n-1)/2
}

function halvingSteps(n) {
  let steps = 0
  for (; n > 0; n = Math.floor(n / 2)) steps++
  return steps                        // floor(log2 n) + 1
}
```

## 輸入與輸出

| n | 走訪 | 兩兩配對 | 反覆減半 |
| ---: | ---: | ---: | ---: |
| 8 | 8 | 28 | 4 |
| 1,000 | 1,000 | 499,500 | 10 |

## 常見錯誤

1. **忽略函式呼叫的成本。** 在迴圈中對陣列做 `includes` 或 `in`，每次都可能是 $O(n)$，整體變成 $O(n^2)$。
2. **看到兩個迴圈就說是 $O(n^2)$。** 前後執行是相加；巢狀迴圈也要看內層實際執行幾次。
3. **把不同的變數都寫成 $n$。** 兩個輸入長度不同時，應寫成 $O(n + m)$ 或 $O(nm)$。
4. **忽略字串串接。** 在迴圈中反覆建立新字串，可能累積成 $O(n^2)$ 的複製量。

# 延伸學習 {#beyond level=6}

## 實務應用

以每秒約 $10^8$ 次簡單操作粗估，一秒內大約能處理的規模：

| 複雜度 | 約略可處理的 $n$ |
| --- | ---: |
| $O(n!)$ | 11 |
| $O(2^n)$ | 26 |
| $O(n^3)$ | 450 |
| $O(n^2)$ | 10,000 |
| $O(n \log n)$ | 4,000,000 |
| $O(n)$ | 100,000,000 |

這只是量級估計，實際結果仍要量測。

## 何時適合使用

選擇演算法、預測成長、在設計階段排除不可行的方案。

## 何時不適合單獨使用

兩個做法複雜度相同，或資料量固定且很小時，請使用效能分析工具實測。

## 相似概念比較

| 方法 | 回答的問題 |
| --- | --- |
| 漸近分析 | 規模變大時怎麼成長？ |
| 基準測試 | 在這台機器、這份資料上要多久？ |
| 效能剖析 | 時間花在程式的哪個部分？ |

## 接下來可以讀什麼？

比較 [[linear-search|線性搜尋]] 的 $O(n)$ 與 [[binary-search|二分搜尋]] 的 $O(\log n)$，是建立直覺最快的方法。
