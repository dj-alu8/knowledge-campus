---
id: bloom-filter
slug: bloom-filter
title: "布隆過濾器"
englishTitle: "Bloom Filter"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/hashing]
tags: ["機率資料結構","誤判率","位元陣列"]
difficulty: intermediate
summary: "以少量位元判斷某個元素「一定不在」或「可能在」集合中。會誤判存在，但絕不漏掉。"
coreIdea: "只記下元素留下的「腳印」，不存元素本身；沒有腳印就一定沒來過。"
cover: { motif: structure, palette: dusk }
metadata:
  timeComplexity: { best: "O(k)", average: "O(k)", worst: "O(k)" }
  spaceComplexity: "O(m)"
  complexityAssumptions: "k 為雜湊函式個數，m 為位元數；誤判率的公式假設雜湊值獨立且均勻。"
  constraints: ["可能把不存在的元素判成存在","標準版本不能刪除元素","不能列出內容"]
  applications: ["資料庫避免不必要的磁碟讀取","網路快取摘要","分散式系統交換集合摘要"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: hash-table, note: "先理解雜湊函式與碰撞" }
  - { type: related, targetId: bayes-theorem, note: 「可能存在」有多可信 }
references:
  - { title: "Space/Time Trade-offs in Hash Coding with Allowable Errors", authors: "Burton H. Bloom", year: 1970, source: "Communications of the ACM 13(7), 422–426", url: "https://doi.org/10.1145/362686.362692", verified: true }
  - { title: "Network Applications of Bloom Filters: A Survey", authors: "Andrei Broder, Michael Mitzenmacher", year: 2004, source: "Internet Mathematics 1(4), 485–509", url: "https://doi.org/10.1080/15427951.2004.10129096", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

布隆過濾器是一排位元，搭配幾個雜湊函式。加入元素時，把算出的幾個位置設為 1。查詢時檢查同樣的位置：

- 只要有一個是 0，元素**一定不在**。
- 全部是 1，元素**可能在**。

## 簡單範例

10 個位元，2 個雜湊函式：

```diagram-array
0 0 *1* 0 0 0 *1* 0 0 0 | 加入「貓」：第 2、6 格設為 1
0 0 1 0 *1* 0 *1* 0 0 0 | 加入「狗」：第 4、6 格，第 6 格本來就是 1
0 ~0~ 1 0 *1* 0 1 0 0 0 | 查「魚」：第 1 格是 0，一定不在
0 0 *1* 0 *1* 0 1 0 0 0 | 查「鳥」：第 2、4 格都是 1，誤判為可能在
```

## 為什麼需要它？

想知道「這個網址看過嗎？」，若把一億個網址都放進雜湊表，記憶體用量很大。布隆過濾器每個元素約 10 個位元，就能把誤判率壓在 1% 左右，而且與元素本身多長無關。

## 複雜度摘要

加入與查詢都是 $O(k)$，空間固定為 $m$ 個位元。

# 建立直覺 {#intuition level=2}

## 生活化比喻

雪地上，每種動物走過都會留下特定的幾個腳印。如果某種動物該有的腳印少了一個，牠一定沒來過。如果全部都有，牠可能來過，也可能是幾種別的動物剛好湊齊了這些腳印。

## 為什麼這種「不完美」仍有用？

它通常放在昂貴的動作前面當守門員。例如資料庫要讀磁碟找某筆資料，先問過濾器：

- 回答「一定沒有」：省下一次磁碟讀取。
- 回答「可能有」：照常去讀。偶爾白跑一趟，但答案仍然正確。

錯誤只會讓系統多做一點事，不會讓結果出錯。

# 運作原理 {#how-it-works level=3}

## 步驟

1. 建立 $m$ 個位元，全部為 0。
2. **加入** $x$：計算 $h_1(x), \dots, h_k(x)$，把這些位置設為 1。
3. **查詢** $x$：若這些位置全為 1 則回答「可能在」，否則「一定不在」。

## 為什麼不能刪除？

一個位元可能同時是好幾個元素的腳印。把它清成 0，會讓其他元素被誤判為「一定不在」，破壞唯一的保證。需要刪除時可以改用計數版本：每格存一個小計數器，代價是空間變成數倍。

## 只用兩個雜湊函式

實作上不必真的準備 $k$ 個函式。先算兩個雜湊值 $a$ 與 $b$，再以 $a + i \cdot b$ 產生第 $i$ 個位置，實務上效果已經足夠。

# 深入分析 {#deep-dive level=4}

## 誤判率的推導

加入一個元素的一次雜湊後，某個位元仍為 0 的機率是 $1 - \frac{1}{m}$。加入 $n$ 個元素、各 $k$ 次之後：

$$
P(\text{0}) = \left(1 - \frac{1}{m}\right)^{kn} \approx e^{-kn/m}
$$

不存在的元素被誤判，需要它的 $k$ 個位置都剛好是 1，機率約為

$$
p \approx \left(1 - e^{-kn/m}\right)^k
$$

這個式子把各位置視為獨立，是常用的近似。

## 該用幾個雜湊函式？

太少，每次檢查太寬鬆；太多，位元很快被填滿。最佳值是

$$
k = \frac{m}{n} \ln 2
$$

此時約有一半的位元是 1，誤判率約為 $0.6185^{\,m/n}$。

| 每個元素的位元數 | 最佳 $k$ | 誤判率約 |
| :-: | :-: | :-: |
| 8 | 6 | 2.2% |
| 10 | 7 | 0.8% |
| 16 | 11 | 0.05% |

## 絕不漏判的理由

加入時設為 1 的位元永遠不會變回 0，所以加入過的元素，查詢時所有位置必定都是 1。

# 程式實作 {#implementation level=5}

## 實作

依預計的元素數與目標誤判率計算 $m$ 與 $k$：

```python
import hashlib
import math

class BloomFilter:
    def __init__(self, expected, rate):
        self.m = math.ceil(-expected * math.log(rate) / math.log(2) ** 2)
        self.k = max(1, round(self.m / expected * math.log(2)))
        self._bits = bytearray((self.m + 7) // 8)

    def _positions(self, item):
        d = hashlib.sha256(item.encode()).digest()
        a, b = int.from_bytes(d[:8], 'big'), int.from_bytes(d[8:16], 'big') | 1
        return [(a + i * b) % self.m for i in range(self.k)]

    def add(self, item):
        for p in self._positions(item):
            self._bits[p // 8] |= 1 << (p % 8)

    def might_contain(self, item):
        return all(self._bits[p // 8] >> (p % 8) & 1 for p in self._positions(item))
```

```javascript
class BloomFilter {
  constructor(expected, rate) {
    this.m = Math.ceil((-expected * Math.log(rate)) / Math.log(2) ** 2)
    this.k = Math.max(1, Math.round((this.m / expected) * Math.log(2)))
    this.bits = new Uint8Array(Math.ceil(this.m / 8))
  }
  // 以不同種子算出兩個 32 位元雜湊值
  static hash(item, seed) {
    let h = seed
    for (const ch of item) {
      h = Math.imul(h ^ ch.codePointAt(0), 0x01000193)
      h ^= h >>> 15
    }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    return (h ^ (h >>> 16)) >>> 0
  }
  positions(item) {
    const a = BloomFilter.hash(item, 0x811c9dc5)
    const b = BloomFilter.hash(item, 0x9747b28c) | 1
    return Array.from({ length: this.k }, (_, i) => (a + i * (b >>> 0)) % this.m)
  }
  add(item) {
    for (const p of this.positions(item)) this.bits[p >> 3] |= 1 << (p & 7)
  }
  mightContain(item) {
    return this.positions(item).every((p) => (this.bits[p >> 3] >> (p & 7)) & 1)
  }
}
```

## 常見錯誤

1. **把「可能在」當成「在」。** 需要確定時，必須再查一次真正的資料。
2. **放入遠多於預計的元素。** 位元被填滿後，誤判率會快速趨近 100%。
3. **使用品質差的雜湊函式。** 位置聚在一起，實際誤判率會遠高於公式。

# 延伸學習 {#beyond level=6}

## 實務應用

- 儲存引擎在讀取磁碟上的資料檔之前，先確認鍵是否可能存在。
- 網路節點互相傳送快取內容的摘要，而不是完整清單。
- 爬蟲略過很可能已經抓過的網址。

## 比較

| 結構 | 誤判存在 | 可刪除 | 空間 |
| --- | :-: | :-: | --- |
| 雜湊集合 | 無 | 是 | 與元素大小有關 |
| 布隆過濾器 | 有 | 否 | 每個元素約 10 位元 |
| 計數布隆過濾器 | 有 | 是 | 約數倍 |
