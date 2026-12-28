---
id: dynamic-array
slug: dynamic-array
title: "動態陣列"
englishTitle: "Dynamic Array"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/linear]
tags: ["陣列","均攤分析","連續記憶體"]
difficulty: beginner
summary: "元素在記憶體中緊鄰排列，因此能用索引直接跳到任何位置；容量不足時換一塊更大的空間並搬過去。"
coreIdea: "空間不夠時一次加倍，讓偶爾的大搬家平均分攤到每次新增。"
cover: { motif: structure, palette: mustard }
metadata:
  spaceComplexity: "O(n)"
  complexityAssumptions: "尾端新增的 O(1) 是均攤結果，前提是容量以固定倍數成長；單次新增最壞為 O(n)。"
  constraints: ["中間插入與刪除需要搬移後方元素","需要一塊連續的記憶體"]
  applications: ["Python 的 list","C++ 的 std::vector","Java 的 ArrayList","堆疊與堆積的底層儲存"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: big-o-notation, note: "理解均攤 O(1) 與最壞 O(n) 的差別" }
  - { type: alternative, targetId: linked-list, note: "已知位置時插入不必搬移，但無法直接跳到第 i 個" }
  - { type: used-by, targetId: stack, note: "尾端當作堆疊頂端" }
  - { type: related, targetId: binary-search, note: "需要 O(1) 隨機存取，正是陣列的強項" }
  - { type: related, targetId: cpu-cache, note: 連續存放為什麼這麼快 }
references:
  - { title: "Amortized Computational Complexity", authors: "Robert Endre Tarjan", year: 1985, source: "SIAM Journal on Algebraic and Discrete Methods 6(2), 306–318", url: "https://doi.org/10.1137/0606031", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

陣列把元素一個接一個放在連續的記憶體裡。因為每格大小相同，第 $i$ 個元素的位址可以直接算出來：起點加上 $i$ 乘以每格大小。

一般陣列的長度固定。**動態陣列**多記一個「容量」，放滿時自動換到更大的空間，用起來就像可以無限加長。

## 簡單範例

容量 4 已滿，再加入 9：

```diagram-array
3 1 4 1 | 容量 4，已滿
+3+ +1+ +4+ +1+ ~_~ ~_~ ~_~ ~_~ | 換到容量 8 的新空間，複製 4 個
3 1 4 1 *9* ~_~ ~_~ ~_~ | 寫入 9，還剩 3 格
```

## 複雜度摘要

| 操作 | 時間 |
| --- | --- |
| 讀寫第 $i$ 個 | $O(1)$ |
| 尾端新增 | 均攤 $O(1)$，單次最壞 $O(n)$ |
| 尾端刪除 | $O(1)$（不縮小容量時） |
| 中間插入、刪除 | $O(n)$ |
| 搜尋未排序的值 | $O(n)$ |

# 建立直覺 {#intuition level=2}

## 生活化比喻

你和朋友坐在電影院的同一排，位子連號，所以「第 5 個人」馬上找得到。如果又來一位朋友而這排滿了，大家只好一起搬到更長的一排。搬家很累，但如果每次都換到**兩倍長**的一排，就很久才需要搬一次。

## 為什麼不是每次多一格？

每次只多開一格，每加入一個元素都得全部重搬。加入 $n$ 個元素要搬 $0 + 1 + \dots + (n-1)$ 次，總共是 $O(n^2)$。

改成加倍後，搬移只發生在大小為 $1, 2, 4, 8, \dots$ 的時候。搬家越來越貴，但也越來越少見，兩者剛好抵銷。

# 運作原理 {#how-it-works level=3}

## 新增的步驟

1. 若 `size < capacity`，直接寫入第 `size` 格，再把 `size` 加 1。
2. 若已滿，配置容量加倍的新空間。
3. 依序複製舊元素，釋放舊空間。
4. 寫入新元素。

## 插入與刪除

在位置 $i$ 插入時，要先把 $i$ 之後的元素由後往前各移一格，空出位置。刪除則相反，後方元素往前補。因此越靠近開頭越貴。

```diagram-array
2 5 8 9 ~_~ | 要在索引 1 插入 4
2 ~_~ +5+ +8+ +9+ | 5、8、9 由後往前各移一格
2 *4* 5 8 9 | 寫入 4
```

## 逐次觀察容量

從容量 1 開始連續加入 9 個元素：

| 加入第幾個 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 複製個數 | 0 | 1 | 2 | 0 | 4 | 0 | 0 | 0 | 8 |
| 容量 | 1 | 2 | 4 | 4 | 8 | 8 | 8 | 8 | 16 |

總共複製 15 次，不到 $2 \times 9$。

# 深入分析 {#deep-dive level=4}

## 均攤 O(1) 的推導

加入 $n$ 個元素時，複製只發生在容量為 $1, 2, 4, \dots, 2^k$ 且 $2^k < n$ 的時候。總複製數為

$$
1 + 2 + 4 + \dots + 2^k = 2^{k+1} - 1 < 2n
$$

加上每個元素本身寫入一次，總成本小於 $3n$，平均每次小於 3。這稱為**均攤分析**：它不是機率上的平均，而是任何一連串操作的總和都有保證。

## 成長倍數的取捨

任何大於 1 的固定倍數都能得到均攤 $O(1)$。倍數越大，搬移越少但閒置空間越多；加倍時最多約有一半的空間閒置。

若也想縮小容量，不要在「剛好用到一半」時就減半，否則在邊界反覆新增與刪除，每次都會觸發搬移。常見做法是降到四分之一才減半。

## 為什麼循序掃描很快？

處理器讀取記憶體時會一次載入一小段相鄰資料。陣列元素緊鄰，讀第一個時後面幾個往往已經在快取中。這是它在實務上常勝過 [[linked-list|鏈結串列]]的原因，Big-O 看不出這項差異。

# 程式實作 {#implementation level=5}

## 從零實作

```python
class DynamicArray:
    def __init__(self):
        self._data = [None]          # 固定大小的底層空間
        self.size = 0
        self.copies = 0              # 累計搬移次數，方便觀察

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self._data[i]

    def append(self, value):
        if self.size == len(self._data):
            bigger = [None] * (2 * len(self._data))
            for i in range(self.size):
                bigger[i] = self._data[i]
            self.copies += self.size
            self._data = bigger
        self._data[self.size] = value
        self.size += 1

    def insert(self, i, value):
        if not 0 <= i <= self.size:
            raise IndexError(i)
        self.append(value)           # 先確保有空位
        for k in range(self.size - 1, i, -1):
            self._data[k] = self._data[k - 1]
        self._data[i] = value

    def to_list(self):
        return self._data[:self.size]
```

```javascript
class DynamicArray {
  constructor() {
    this.data = new Array(1)         // 固定大小的底層空間
    this.size = 0
    this.copies = 0                  // 累計搬移次數，方便觀察
  }
  get(i) {
    if (i < 0 || i >= this.size) throw new RangeError(String(i))
    return this.data[i]
  }
  append(value) {
    if (this.size === this.data.length) {
      const bigger = new Array(2 * this.data.length)
      for (let i = 0; i < this.size; i++) bigger[i] = this.data[i]
      this.copies += this.size
      this.data = bigger
    }
    this.data[this.size++] = value
  }
  insert(i, value) {
    if (i < 0 || i > this.size) throw new RangeError(String(i))
    this.append(value)               // 先確保有空位
    for (let k = this.size - 1; k > i; k--) this.data[k] = this.data[k - 1]
    this.data[i] = value
  }
  toArray() {
    return this.data.slice(0, this.size)
  }
}
```

## 常見錯誤

1. **擴充後仍使用舊的位址或迭代器。** 搬移後舊空間已失效，在 C++ 中這是未定義行為。
2. **一邊走訪一邊刪除。** 後面的元素往前補，會漏掉下一個。
3. **反覆從開頭刪除。** 每次都是 $O(n)$，應改用[[queue|佇列]]。

# 延伸學習 {#beyond level=6}

## 何時適合使用

- 需要以索引存取，或經常從頭到尾走訪。
- 主要在尾端增減。
- 不確定時的預設選擇：簡單、省空間、對快取友善。

## 和其他結構比較

| 結構 | 第 $i$ 個 | 開頭插入 | 尾端新增 |
| --- | --- | --- | --- |
| 動態陣列 | $O(1)$ | $O(n)$ | 均攤 $O(1)$ |
| 鏈結串列 | $O(n)$ | $O(1)$ | $O(1)$（有尾指標） |
| 環狀緩衝區 | $O(1)$ | 均攤 $O(1)$ | 均攤 $O(1)$ |
