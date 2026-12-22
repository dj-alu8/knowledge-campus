---
id: kmp
slug: kmp
title: KMP 字串比對
englishTitle: Knuth–Morris–Pratt Algorithm
type: algorithm
collectionIds: [algorithm]
categoryIds: [algorithm/string-matching]
tags: [字串, 字串比對, 前綴函數, 線性時間]
difficulty: advanced
summary: 在文字中尋找模式時，比對失敗後不倒退重來，而是利用模式自身的重複結構，直接跳到下一個可能的位置。
coreIdea: 已經比對成功的部分是已知的，所以失敗後該移到哪裡，可以事先算好。
cover: { motif: string/match, palette: dusk }
metadata:
  timeComplexity: { best: O(m), average: O(n + m), worst: O(n + m) }
  spaceComplexity: O(m)
  complexityAssumptions: n 為文字長度，m 為模式長度，字元比較為 O(1)。最佳情況是只找第一個出現位置，且就在文字開頭；找出全部位置時恆為 O(n + m)。
  input: 文字 T 與模式 P
  output: P 在 T 中所有出現的起始位置
  constraints: [比較單位必須一致，例如位元組或字元]
  designParadigm: [預處理, 有限自動機]
  implementations: [cpp, python, javascript]
  applications: [串流中的模式搜尋, 字串週期分析, 生物序列比對]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: 理解攤銷分析 }
  - { type: related, targetId: linear-search, note: 樸素比對就是在每個位置嘗試一次 }
  - { type: alternative, label: Rabin–Karp, note: 以滾動雜湊比較，容易擴充到多個模式 }
  - { type: alternative, label: Boyer–Moore, note: 由右往左比較，實務上常能跳過大段文字 }
  - { type: improvement, label: Aho–Corasick, note: 把同樣的想法推廣到多個模式 }
references:
  - { title: Fast Pattern Matching in Strings, authors: 'Donald E. Knuth, James H. Morris Jr., Vaughan R. Pratt', year: 1977, source: 'SIAM Journal on Computing 6(2), 323–350', url: 'https://doi.org/10.1137/0206024', verified: true }
visualization: { pluginId: kmp, chapterId: how-it-works }
status: published
createdAt: 2026-12-20
updatedAt: 2026-12-20
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

KMP 在長度 $n$ 的文字中，尋找長度 $m$ 的模式。比對失敗時，文字的讀取位置**永遠不後退**，只調整模式對齊的位置。

## 為什麼需要它？

樸素做法在失敗後從下一個位置重新開始，可能反覆比較同樣的字元，最壞需要 $O(nm)$。KMP 保證 $O(n + m)$。

## 解決什麼問題？

找出模式在文字中所有出現的位置，包含互相重疊的。

## 簡單範例

在 `ababac` 中找 `abac`：

```diagram-array
*a* *b* *a* b a c | 前 3 個字元 aba 相符，第 4 個字元 b ≠ c
~a~ ~b~ *a* b a c | aba 的開頭 a 與結尾 a 相同，直接把模式對齊到這個 a
~a~ ~b~ +a+ +b+ +a+ +c+ | 繼續往後比對，在索引 2 找到
```

## 複雜度摘要

時間 $O(n + m)$；額外空間 $O(m)$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你在聽一段旋律，等待某個樂句出現。聽到一半發現不對，並不需要倒帶，因為剛剛聽到的音符你還記得。你只要判斷：剛才的結尾，是不是剛好也是樂句的開頭？

## 直觀解法與它的問題

對文字的每個位置，逐字比較模式：

```text
T = aaaaaaaab
P = aaab
```

每個位置都要比到最後一個字元才失敗，然後只往右移一格，重新比較相同的 `a`。

## 一步步想到它

1. 在模式第 $j$ 個位置失敗時，我們已經知道文字中剛讀過的 $j$ 個字元就是 $P[0..j-1]$。
2. 把模式往右移，想讓部分比對仍然成立，就需要：$P[0..j-1]$ 的某個**結尾**等於 $P$ 的**開頭**。
3. 這件事只和模式有關，與文字無關，可以事先算好。
4. 為了不漏掉任何答案，要選最長的那一個，也就是移動最少。

## 核心設計思想

> 失敗不是從零開始，失敗時仍然知道很多事。

## 圖像化：前綴函數

$\pi[i]$ 是 $P[0..i]$ 中，**不等於整段**的最長「相同前綴與後綴」長度：

| i | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| P[i] | a | b | a | b | a | c | a |
| π[i] | 0 | 0 | 1 | 2 | 3 | 0 | 1 |

例如 $P[0..4] = $ `ababa`，開頭的 `aba` 與結尾的 `aba` 相同，所以 $\pi[4] = 3$。

# 運作原理 {#how-it-works level=3}

## 演算法步驟

**第一階段：計算 $\pi$。** 讓模式與自己比對。

**第二階段：搜尋。** 以 $j$ 表示目前已符合的長度，依序讀取文字的每個字元 $c$：

1. 當 $j > 0$ 且 $P[j] \ne c$，令 $j = \pi[j-1]$，重試。
2. 若 $P[j] = c$，$j$ 加 1。
3. 若 $j = m$，回報找到，並令 $j = \pi[m-1]$ 以繼續尋找重疊的結果。

## 逐步範例

$P = $ `abac`，$\pi = [0, 0, 1, 0]$；$T = $ `ababac`：

| i | T[i] | 比對前 j | 過程 | 比對後 j |
| :-: | :-: | :-: | --- | :-: |
| 0 | a | 0 | 符合 | 1 |
| 1 | b | 1 | 符合 | 2 |
| 2 | a | 2 | 符合 | 3 |
| 3 | b | 3 | P[3] = c 不符，j = π[2] = 1；P[1] = b 符合 | 2 |
| 4 | a | 2 | 符合 | 3 |
| 5 | c | 3 | 符合，j = 4 = m，起點為 5 − 4 + 1 = 2 | π[3] = 0 |

每個文字字元只讀取一次。

## 虛擬碼

```text
PREFIX-FUNCTION(P)
  π[0] ← 0;  j ← 0
  for i ← 1 to m − 1
      while j > 0 and P[j] ≠ P[i]
          j ← π[j − 1]
      if P[j] = P[i]
          j ← j + 1
      π[i] ← j
  return π

KMP(T, P)
  π ← PREFIX-FUNCTION(P);  j ← 0
  for i ← 0 to n − 1
      while j > 0 and P[j] ≠ T[i]
          j ← π[j − 1]
      if P[j] = T[i]
          j ← j + 1
      if j = m
          report i − m + 1
          j ← π[j − 1]
```

# 深入分析 {#deep-dive level=4}

## 正確性證明

**不變量**：處理完 $T[i]$ 後（回報之前），$j$ 是最大的長度，使得 $P[0..j-1]$ 等於 $T[0..i]$ 的後綴。

處理 $T[i]$ 前，令長度為 $j$。新的最長長度若為 $k + 1$，則 $P[0..k-1]$ 必須是 $T[0..i-1]$ 的後綴，且 $P[k] = T[i]$。所有滿足前者的 $k$，恰好是 $j, \pi[j-1], \pi[\pi[j-1]-1], \dots, 0$，也就是 $P[0..j-1]$ 的各個「相同前後綴」長度，由大到小排列。演算法依序嘗試，第一個符合 $P[k] = T[i]$ 的就是最大的。所以不會漏掉任何答案。

$j = m$ 時整個模式符合，之後改為 $\pi[m-1]$，保留次長的可能，因此重疊的出現也會找到。

## 時間複雜度：攤銷分析

內層 `while` 看起來可能執行很多次，但觀察 $j$：

- 每個文字字元最多讓 $j$ 增加 1，總共最多增加 $n$。
- 每次執行 `while` 都讓 $j$ 至少減少 1。
- $j$ 不會小於 0，所以總減少次數不超過總增加次數，最多 $n$ 次。

因此搜尋為 $O(n)$。同理，計算 $\pi$ 為 $O(m)$。

## 空間複雜度

只儲存 $\pi$，$O(m)$。文字可以逐字串流讀取，不需要保留。

## Edge Cases

- 空模式：慣例不一，實作前應先定義。本書的程式回傳空結果。
- 模式比文字長：自然沒有結果。
- 模式為 `aaa`、文字為 `aaaa`：會找到位置 0 與 1。

## 優點與缺點

**優點**：最壞時間為線性、文字不回退、適合串流。

**缺點**：一般文字中失敗通常很早發生，常數與分支使它未必比標準函式庫快。

# 程式實作 {#implementation level=5}

## 完整實作

```cpp
#include <string>
#include <vector>

std::vector<int> prefixFunction(const std::string& p) {
    std::vector<int> pi(p.size(), 0);
    int j = 0;
    for (std::size_t i = 1; i < p.size(); ++i) {
        while (j > 0 && p[j] != p[i]) j = pi[j - 1];
        if (p[j] == p[i]) ++j;
        pi[i] = j;
    }
    return pi;
}

// 以位元組為單位比較，回傳所有起始位置
std::vector<int> kmp(const std::string& text, const std::string& p) {
    std::vector<int> found;
    if (p.empty()) return found;
    std::vector<int> pi = prefixFunction(p);
    int j = 0, m = static_cast<int>(p.size());
    for (int i = 0; i < static_cast<int>(text.size()); ++i) {
        while (j > 0 && p[j] != text[i]) j = pi[j - 1];  // 文字位置 i 不後退
        if (p[j] == text[i]) ++j;
        if (j == m) {
            found.push_back(i - m + 1);
            j = pi[j - 1];                               // 允許重疊
        }
    }
    return found;
}
```

```python
def prefix_function(p):
    pi, j = [0] * len(p), 0
    for i in range(1, len(p)):
        while j > 0 and p[j] != p[i]:
            j = pi[j - 1]
        if p[j] == p[i]:
            j += 1
        pi[i] = j
    return pi


def kmp(text, p):
    """回傳所有起始位置，包含互相重疊的。"""
    if not p:
        return []
    pi, j, found = prefix_function(p), 0, []
    for i, c in enumerate(text):             # 文字位置 i 不後退
        while j > 0 and p[j] != c:
            j = pi[j - 1]
        if p[j] == c:
            j += 1
        if j == len(p):
            found.append(i - len(p) + 1)
            j = pi[j - 1]                    # 允許重疊
    return found
```

```javascript
function prefixFunction(p) {
  const pi = Array(p.length).fill(0)
  for (let i = 1, j = 0; i < p.length; i++) {
    while (j > 0 && p[j] !== p[i]) j = pi[j - 1]
    if (p[j] === p[i]) j++
    pi[i] = j
  }
  return pi
}

// 回傳所有起始位置，包含互相重疊的
function kmp(text, p) {
  if (!p) return []
  const pi = prefixFunction(p)
  const found = []
  for (let i = 0, j = 0; i < text.length; i++) {   // 文字位置 i 不後退
    while (j > 0 && p[j] !== text[i]) j = pi[j - 1]
    if (p[j] === text[i]) j++
    if (j === p.length) {
      found.push(i - j + 1)
      j = pi[j - 1]                                // 允許重疊
    }
  }
  return found
}
```

## 輸入與輸出

| 呼叫 | 結果 |
| --- | --- |
| `prefixFunction("ababaca")` | `[0, 0, 1, 2, 3, 0, 1]` |
| `kmp("ababac", "abac")` | `[2]` |
| `kmp("aaaa", "aaa")` | `[0, 1]` |
| `kmp("abc", "d")` | `[]` |

## 常見錯誤

1. **失敗時令 `j = π[j]`。** 已符合的長度是 $j$，應查 $\pi[j-1]$。
2. **用 `if` 取代 `while`。** 退一次之後仍可能不符，必須繼續退。
3. **找到後令 `j = 0`。** 會漏掉重疊的結果。
4. **計算 $\pi$ 時從 $i = 0$ 開始。** 整段字串不能算作自己的前後綴。

# 延伸學習 {#beyond level=6}

## 實務應用

從網路串流中偵測固定標記、搜尋重複性高的序列（例如 DNA），以及計算字串的最小週期。

## 何時適合使用

需要最壞情況保證、文字只能讀一次，或模式有許多重複結構。

## 何時不適合使用

一般的文字搜尋可直接用語言內建功能；多個模式使用 Aho–Corasick；需要容錯時使用編輯距離類的方法。

## 相似演算法比較

| 演算法 | 預處理 | 搜尋最壞 | 特色 |
| --- | --- | --- | --- |
| 樸素比對 | 無 | $O(nm)$ | 最簡單 |
| KMP | $O(m)$ | $O(n)$ | 文字不回退 |
| Rabin–Karp | $O(m)$ | $O(nm)$ | 平均線性，可同時查多個模式 |
| Z 演算法 | $O(m)$ | $O(n)$ | 以前綴比對長度描述，概念相近 |

## 變體與改良

- **字串週期**：若 $m - \pi[m-1]$ 整除 $m$，它就是字串的最小重複單位長度。
- **完整自動機**：預先計算每個狀態遇到每個字元的轉移，每個字元固定一次查表，代價是空間與字元集大小成正比。

## 接下來可以讀什麼？

若對「總增加量限制總減少量」的論證感到陌生，可以回顧 [[big-o-notation|Big-O 表示法]]的攤銷分析。
