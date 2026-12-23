---
id: hash-table
slug: hash-table
title: "雜湊表"
englishTitle: "Hash Table"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/hashing]
tags: ["雜湊函式","碰撞","負載因子","字典"]
difficulty: intermediate
summary: "以雜湊函式把鍵換算成陣列索引，讓查詢、新增與刪除平均都只要常數時間。"
coreIdea: "用計算代替尋找：從鍵直接算出它應該放在哪一格。"
cover: { motif: dp/matrix, palette: plum }
metadata:
  timeComplexity: { best: "O(1)", average: "O(1)", worst: "O(n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "平均 O(1) 的前提是雜湊函式把鍵分散均勻，而且負載因子維持在常數以下；新增另需均攤計算擴充的成本。"
  constraints: ["不保留大小順序，無法做範圍查詢","鍵必須能計算雜湊值，且放入後不可改變"]
  applications: ["程式語言的字典與集合","去除重複","快取","資料庫的雜湊連接"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: dynamic-array, note: "底層就是一個陣列，擴充方式也相同" }
  - { type: related, targetId: linked-list, note: "鏈結法把碰撞的元素串在一起" }
  - { type: alternative, targetId: binary-search-tree, note: "需要排序或範圍查詢時使用" }
  - { type: alternative, targetId: linear-search, note: "只查一次的小資料，直接掃描即可" }
  - { type: variant, targetId: bloom-filter, note: "只回答「可能有或一定沒有」，但省下大量空間" }
references:
  - { title: "Hash Table Methods", authors: "W. D. Maurer, T. G. Lewis", year: 1975, source: "ACM Computing Surveys 7(1), 5–19", url: "https://doi.org/10.1145/356643.356645", verified: true }
  - { title: "Universal Classes of Hash Functions", authors: "J. Lawrence Carter, Mark N. Wegman", year: 1979, source: "Journal of Computer and System Sciences 18(2), 143–154", url: "https://doi.org/10.1016/0022-0000(79)90044-8", verified: true }
visualization: { pluginId: hash-table, chapterId: how-it-works }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

雜湊表用一個**雜湊函式**把鍵換成陣列的索引。要找 `"apple"` 時，不必和其他鍵比較，先算出它該在第幾格，直接去那一格看。

## 簡單範例

7 格的表，雜湊函式為 $h(k) = k \bmod 7$，依序放入 10、22、31：

| 鍵 | 計算 | 放在 |
| :-: | --- | :-: |
| 10 | $10 \bmod 7 = 3$ | 第 3 格 |
| 22 | $22 \bmod 7 = 1$ | 第 1 格 |
| 31 | $31 \bmod 7 = 3$ | 第 3 格，與 10 **碰撞** |

兩個鍵算出同一格稱為碰撞。處理碰撞的方法，是雜湊表設計的核心。

## 複雜度摘要

| 操作 | 平均 | 最壞 |
| --- | --- | --- |
| 查詢、新增、刪除 | $O(1)$ | $O(n)$ |

# 建立直覺 {#intuition level=2}

## 生活化比喻

圖書館若把書隨意堆放，找一本書得翻遍全館。改成依書名第一個字的筆畫分到不同書架後，看到書名就知道該去哪一架。只要每架的書都不多，找起來就很快。

## 一步步想到它

1. 陣列用整數索引就能直接存取。如果鍵本身是小整數，直接當索引即可。
2. 鍵若是字串或很大的數，就先「換算」成小整數。
3. 可能的鍵遠多於格子，所以一定會有不同的鍵算出同一格。碰撞無法避免，只能好好處理。

## 碰撞比想像中早

只有 23 個人，其中兩人同一天生日的機率就超過一半。同理，365 格的表只放 23 個鍵，就有一半以上的機率發生碰撞。所以碰撞不是例外，而是日常。

# 運作原理 {#how-it-works level=3}

## 鏈結法

每一格放一個小清單，碰撞的鍵都加進同一個清單。查詢時先算出格子，再於清單中逐一比較。

## 線性探測（開放定址法）

所有鍵都直接放在陣列裡。目標格被占用時，就往後找下一格，走到底再繞回開頭。

以 $h(k) = k \bmod 7$ 放入 10、22、31、4：

```diagram-array
~_~ +22+ ~_~ +10+ ~_~ ~_~ ~_~ | 10 放第 3 格，22 放第 1 格
~_~ 22 ~_~ 10 *31* ~_~ ~_~ | 31 也該放第 3 格，已被占用，往後到第 4 格
~_~ 22 ~_~ 10 31 *4* ~_~ | 4 該放第 4 格，已被占用，往後到第 5 格
```

查詢走同樣的路線：從 $h(k)$ 開始往後看，找到鍵就成功，遇到**空格**就確定不存在。

## 刪除的陷阱

線性探測不能直接把格子清空。若清掉 10，之後找 31 時會在第 3 格遇到空格而誤判不存在。常見做法是放一個「已刪除」記號：查詢時跳過它，新增時可以重複使用。

## 擴充

元素數除以格數稱為**負載因子** $\alpha$。超過門檻時，把格數加倍，並重新計算**每一個**鍵的位置，因為索引與格數有關。

下方的互動示範可以輸入自己的鍵，觀察探測的路線。

# 深入分析 {#deep-dive level=4}

## 平均代價從哪裡來？

假設每個鍵獨立且均勻地落在任一格。鏈結法中，一次不成功的查詢要看完該格的清單，期望長度正好是

$$
\alpha = \frac{n}{m}
$$

因此期望時間為 $O(1 + \alpha)$。只要擴充讓 $\alpha$ 保持在常數以下，就是 $O(1)$。

線性探測對負載因子敏感得多，因為連續的占用格會越聚越長。在相同的均勻假設下，不成功查詢的期望探測次數約為 $\frac{1}{2}\left(1 + \frac{1}{(1-\alpha)^2}\right)$：

| $\alpha$ | 期望探測次數 |
| :-: | :-: |
| 0.5 | 2.5 |
| 0.75 | 8.5 |
| 0.9 | 50.5 |

所以開放定址法必須在表格還有不少空格時就擴充。

## 最壞情況

所有鍵都落在同一格時，查詢退化成線性搜尋 $O(n)$。攻擊者若知道雜湊函式，可以故意製造大量碰撞。對策是**通用雜湊**：從一組函式中隨機挑一個，任兩個不同鍵的碰撞機率不超過 $1/m$，不論輸入為何。

## 好的雜湊函式

- 相同的鍵一定得到相同結果。
- 相似的鍵也要分得開。
- 計算要快。它不等於密碼學雜湊，兩者的目標不同。

# 程式實作 {#implementation level=5}

## 線性探測，含刪除與擴充

```python
EMPTY, DELETED = object(), object()

class HashTable:
    def __init__(self, capacity=8):
        self._keys = [EMPTY] * capacity
        self._values = [None] * capacity
        self.size = 0                # 實際的元素數
        self._used = 0               # 含已刪除記號，決定何時擴充

    def _find(self, key):
        """回傳 (鍵所在的格, 可以放入的格)"""
        n = len(self._keys)
        i, free = hash(key) % n, None
        while self._keys[i] is not EMPTY:
            if self._keys[i] is DELETED:
                if free is None:
                    free = i
            elif self._keys[i] == key:
                return i, i
            i = (i + 1) % n
        return None, i if free is None else free

    def set(self, key, value):
        if (self._used + 1) * 2 > len(self._keys):
            self._grow()
        at, free = self._find(key)
        if at is None:
            if self._keys[free] is EMPTY:
                self._used += 1
            self._keys[free] = key
            self.size += 1
        self._values[free] = value

    def get(self, key, default=None):
        at, _ = self._find(key)
        return default if at is None else self._values[at]

    def delete(self, key):
        at, _ = self._find(key)
        if at is None:
            return False
        self._keys[at], self._values[at] = DELETED, None
        self.size -= 1
        return True

    def _grow(self):
        old = [(k, v) for k, v in zip(self._keys, self._values) if k is not EMPTY and k is not DELETED]
        self.__init__(len(self._keys) * 2)
        for k, v in old:             # 每個鍵都要重新計算位置
            self.set(k, v)
```

```javascript
const EMPTY = Symbol('empty')
const DELETED = Symbol('deleted')

// 把字串換算成整數
function hash(key) {
  let h = 5381
  for (const ch of String(key)) h = (h * 33 + ch.codePointAt(0)) >>> 0
  return h
}

class HashTable {
  constructor(capacity = 8) {
    this.reset(capacity)
  }
  reset(capacity) {
    this.keys = new Array(capacity).fill(EMPTY)
    this.values = new Array(capacity)
    this.size = 0                    // 實際的元素數
    this.used = 0                    // 含已刪除記號，決定何時擴充
  }
  // 回傳 [鍵所在的格, 可以放入的格]，找不到時前者為 -1
  find(key) {
    const n = this.keys.length
    let free = -1
    let i = hash(key) % n
    for (; this.keys[i] !== EMPTY; i = (i + 1) % n) {
      if (this.keys[i] === DELETED) {
        if (free < 0) free = i
      } else if (this.keys[i] === key) return [i, i]
    }
    return [-1, free < 0 ? i : free]
  }
  set(key, value) {
    if ((this.used + 1) * 2 > this.keys.length) this.grow()
    const [at, free] = this.find(key)
    if (at < 0) {
      if (this.keys[free] === EMPTY) this.used++
      this.keys[free] = key
      this.size++
    }
    this.values[free] = value
  }
  get(key) {
    const [at] = this.find(key)
    return at < 0 ? undefined : this.values[at]
  }
  delete(key) {
    const [at] = this.find(key)
    if (at < 0) return false
    this.keys[at] = DELETED
    this.values[at] = undefined
    this.size--
    return true
  }
  grow() {
    const old = this.keys.map((k, i) => [k, this.values[i]]).filter(([k]) => k !== EMPTY && k !== DELETED)
    this.reset(this.keys.length * 2)
    for (const [k, v] of old) this.set(k, v)   // 每個鍵都要重新計算位置
  }
}
```

## 常見錯誤

1. **把可變的物件當鍵。** 內容改變後雜湊值也變，原本的資料就再也找不到。
2. **刪除時直接清空格子。** 會截斷後面元素的探測路線。
3. **擴充時只搬資料，沒有重新計算位置。**
4. **依賴走訪順序。** 除非語言明確保證，否則順序可能在擴充後改變。

# 延伸學習 {#beyond level=6}

## 實務應用

- Python 的 `dict`、JavaScript 的 `Map`、C++ 的 `std::unordered_map`。
- 統計次數、去除重複、記憶化。
- 快取：以鍵直接找到已算好的結果。

## 何時不適合使用

- 需要依大小走訪、找最接近的值或範圍查詢，改用[[binary-search-tree|搜尋樹]]。
- 每一次操作都必須有嚴格的時間上限，因為擴充的那一次會特別慢。

## 比較

| 結構 | 查詢 | 有序 |
| --- | --- | :-: |
| 雜湊表 | 平均 $O(1)$ | 否 |
| 平衡搜尋樹 | $O(\log n)$ | 是 |
| 已排序陣列 | $O(\log n)$ | 是，但插入 $O(n)$ |
