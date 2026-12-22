---
id: recursion
slug: recursion
title: 遞迴
englishTitle: Recursion
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/fundamentals]
tags: [遞迴, 呼叫堆疊, 數學歸納法]
difficulty: beginner
summary: 用同一個問題的較小版本來定義答案。只要說清楚何時停止，以及如何縮小問題，就能描述複雜的結構。
coreIdea: 假設較小的問題已經解決，只專心處理「這一層」該做的事。
cover: { motif: recursion, palette: plum }
metadata:
  timeComplexity: { best: O(n), average: O(n), worst: O(n) }
  spaceComplexity: O(n)
  complexityAssumptions: 此處是範例「階乘」的複雜度，以乘法次數計算，n 為輸入數值。一般遞迴的複雜度取決於每層的子問題數量、大小與額外工作。
  input: 非負整數 n
  output: n 的階乘
  constraints: [必須有基底情況, 每次遞迴都要更接近基底情況]
  designParadigm: [遞迴]
  implementations: [cpp, python, javascript]
  applications: [樹與圖的走訪, 分治演算法, 語法分析, 檔案系統走訪]
relationships:
  - { type: related, label: 呼叫堆疊 Call Stack, note: 電腦用它記住每一層做到哪裡 }
  - { type: used-by, targetId: merge-sort, note: 對左右兩半遞迴排序 }
  - { type: used-by, targetId: quick-sort, note: 對 pivot 兩側遞迴排序 }
  - { type: used-by, targetId: dfs, note: 遞迴是深度優先最自然的寫法 }
  - { type: related, targetId: fibonacci-dp, note: 示範重複子問題如何拖垮遞迴 }
references:
  - { title: 'Introduction to Algorithms, 3rd edition (Chapter 4: Divide-and-Conquer)', authors: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', year: 2009, source: MIT Press, url: 'https://openlibrary.org/books/OL23170657M', verified: true }
  - { title: 'Structure and Interpretation of Computer Programs, 2nd edition (§1.2 Procedures and the Processes They Generate)', authors: 'Harold Abelson, Gerald Jay Sussman, Julie Sussman', source: MIT Press, url: 'https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-11.html', verified: true }
visualization: { pluginId: recursion, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

遞迴是函式呼叫自己來解決問題。每次呼叫處理一個**更小**的版本，直到小到可以直接回答。

## 為什麼需要它？

有些東西本來就由自己的縮小版組成：資料夾裡有資料夾、留言底下有回覆、樹的每個分支也是樹。用迴圈描述這類結構很彆扭，遞迴則與資料的形狀一致。

## 解決什麼問題？

把「不知道該有幾層」的問題，變成「只需處理一層」的問題。

## 簡單範例

$n! = n \times (n-1)!$，而 $0! = 1$。所以

$$
3! = 3 \times 2! = 3 \times 2 \times 1! = 3 \times 2 \times 1 \times 0! = 6
$$

## 複雜度摘要

階乘需要 $n$ 次乘法，時間 $O(n)$；同時存在 $n+1$ 層呼叫，空間 $O(n)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你在電影院排隊，想知道自己是第幾個。你問前面的人：「你是第幾個？」他也不知道，於是問再前面的人。最前面的人回答「第 1 個」，接著答案一路加 1 傳回來。

每個人只做兩件事：**問前一個人**，然後**加 1**。沒有人需要看到整條隊伍。

## 直觀解法與它的問題

想列出資料夾內所有檔案，可以寫一層迴圈；有子資料夾就再寫一層迴圈。但你不知道有幾層，程式不可能寫到無限層。

## 一步步想到遞迴

1. 處理子資料夾的程式，與處理外層資料夾的程式**完全一樣**。
2. 既然一樣，就直接呼叫自己。
3. 沒有子資料夾時自然停止，這就是基底情況。

## 核心設計思想

> 相信較小的問題會得到正確答案，只負責把它們組合成這一層的答案。

初學者常想在腦中追蹤每一層呼叫。其實只要確認「基底正確」與「假設子問題正確，這層就正確」兩件事，這正是數學歸納法。

## 圖像化：呼叫與返回

```mermaid
sequenceDiagram
  participant A as fact(3)
  participant B as fact(2)
  participant C as fact(1)
  participant D as fact(0)
  A->>B: 需要 2!
  B->>C: 需要 1!
  C->>D: 需要 0!
  D-->>C: 1
  C-->>B: 1 × 1 = 1
  B-->>A: 2 × 1 = 2
```

# 運作原理 {#how-it-works level=3}

## 設計步驟

1. **定義函式的意義**：`fact(n)` 回傳 $n!$。先用一句話說清楚。
2. **基底情況**：哪個輸入可以直接回答？$0! = 1$。
3. **遞迴情況**：如何用較小問題的答案組成這一層的答案？
4. **確認會前進**：每次呼叫都更接近基底。

## 逐步範例：呼叫堆疊

執行 `fact(3)`：

| 時刻 | 呼叫堆疊（右邊為最上層） | 發生什麼 |
| :-: | --- | --- |
| 1 | fact(3) | 3 ≠ 0，等待 fact(2) |
| 2 | fact(3), fact(2) | 等待 fact(1) |
| 3 | fact(3), fact(2), fact(1) | 等待 fact(0) |
| 4 | fact(3), fact(2), fact(1), fact(0) | 基底情況，回傳 1 |
| 5 | fact(3), fact(2), fact(1) | 1 × 1，回傳 1 |
| 6 | fact(3), fact(2) | 2 × 1，回傳 2 |
| 7 | fact(3) | 3 × 2，回傳 6 |

每一層都有自己的 `n`，互不干擾。

## 虛擬碼

```text
FACT(n)
  if n = 0
      return 1
  return n × FACT(n − 1)
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

用數學歸納法證明 $fact(n) = n!$。

- **基底**：$fact(0) = 1 = 0!$。
- **歸納**：假設 $fact(n-1) = (n-1)!$，則 $fact(n) = n \times (n-1)! = n!$。

**會停止**：參數是非負整數，而且每次減 1，必定到達 0。

## 遞迴關係式

把執行時間寫成方程式，就能推導複雜度：

| 關係式 | 結果 | 例子 |
| --- | --- | --- |
| $T(n) = T(n-1) + O(1)$ | $O(n)$ | 階乘 |
| $T(n) = T(n-1) + O(n)$ | $O(n^2)$ | 快速排序最壞情況 |
| $T(n) = T(n/2) + O(1)$ | $O(\log n)$ | 二分搜尋 |
| $T(n) = 2T(n/2) + O(n)$ | $O(n \log n)$ | 合併排序 |
| $T(n) = 2T(n-1) + O(1)$ | $O(2^n)$ | 列舉所有子集合 |

## 空間複雜度

空間取決於**最大深度**，不是呼叫總數。列舉子集合有 $2^n$ 量級的呼叫，但同時存在的最多只有 $O(n)$ 層。

## 尾遞迴

若遞迴呼叫是函式的最後一個動作，理論上可以重複使用同一個堆疊框。但這取決於語言與編譯器：CPython 不做尾呼叫最佳化，C++ 不保證，多數 JavaScript 引擎也沒有實作。不要依賴它避免堆疊溢位。

## 優點與缺點

**優點**：與遞迴結構的資料對應、程式簡短、容易用歸納法證明。

**缺點**：有函式呼叫成本、深度受堆疊限制、若子問題重複會造成大量浪費。

# 程式實作 {#implementation level=5}

## 階乘

```cpp
#include <cstdint>

// n 最大為 20，再大會超過 64 位元整數
std::uint64_t factorial(unsigned n) {
    if (n == 0) return 1;            // 基底情況
    return n * factorial(n - 1);     // 縮小問題
}
```

```python
def factorial(n):
    if n < 0:
        raise ValueError("n 必須是非負整數")
    if n == 0:                       # 基底情況
        return 1
    return n * factorial(n - 1)      # 縮小問題
```

```javascript
// n 超過 18 時，結果會超過 Number 能精確表示的整數
function factorial(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n 必須是非負整數')
  if (n === 0) return 1              // 基底情況
  return n * factorial(n - 1)        // 縮小問題
}
```

## 更能展現價值的例子：巢狀清單總和

結構有幾層都不必事先知道。

```cpp
#include <vector>

struct Node {
    int value = 0;
    std::vector<Node> children;
};

int sumTree(const Node& node) {
    int total = node.value;
    for (const Node& child : node.children) total += sumTree(child);
    return total;                    // 沒有子節點時，迴圈不執行，就是基底情況
}
```

```python
def deep_sum(items):
    total = 0
    for x in items:
        total += deep_sum(x) if isinstance(x, list) else x
    return total                     # 沒有巢狀清單時，就不會再往下呼叫
```

```javascript
function deepSum(items) {
  let total = 0
  for (const x of items) total += Array.isArray(x) ? deepSum(x) : x
  return total                       // 沒有巢狀陣列時，就不會再往下呼叫
}
```

## 輸入與輸出

| 呼叫 | 結果 |
| --- | --- |
| `factorial(0)` | `1` |
| `factorial(5)` | `120` |
| `deep_sum([1, [2, [3, 4]], 5])` | `15` |

## 常見錯誤

1. **忘記基底情況**，或條件永遠碰不到。例如只檢查 `n == 0`，卻傳入負數。
2. **沒有縮小問題。** 呼叫 `f(n)` 時又呼叫 `f(n)`。
3. **忘記使用回傳值。** 呼叫了子問題，卻沒有 `return` 或累加。
4. **各層共用可變資料。** 回溯時若沒有復原狀態，會互相污染。
5. **深度太深。** Python 預設的遞迴深度限制約為 1000。

# 延伸學習 {#beyond level=6}

## 實務應用

走訪檔案系統與 DOM、解析 JSON 與程式語言、處理留言串、分治演算法，以及回溯搜尋。

## 何時適合使用

- 資料本身是樹狀或巢狀的。
- 問題能拆成同類型的較小問題。
- 深度可控，例如每次減半。

## 何時不適合使用

- 單純的線性重複，迴圈更簡單，也不占堆疊。
- 深度可能與大型輸入成正比：改用迴圈加上自己維護的堆疊。
- 子問題大量重複：加上記憶化，或改用[[fibonacci-dp|動態規劃]]。

## 相似概念比較

| 方法 | 特徵 |
| --- | --- |
| 迴圈 | 狀態放在變數中，不增加堆疊 |
| 遞迴 | 狀態放在各層的堆疊框中 |
| 分治 | 遞迴拆成**獨立**的子問題再合併 |
| 動態規劃 | 子問題會**重複**，所以儲存答案 |

## 接下來可以讀什麼？

[[merge-sort|合併排序]]展示遞迴如何改善效率，[[dfs|深度優先搜尋]]展示遞迴如何走訪結構，[[fibonacci-dp|費波那契動態規劃]]則展示何時該停止使用單純的遞迴。
