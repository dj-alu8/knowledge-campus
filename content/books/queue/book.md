---
id: queue
slug: queue
title: "佇列"
englishTitle: "Queue"
type: data-structure
collectionIds: [data-structure]
categoryIds: [data-structure/linear]
tags: ["先進先出","環狀緩衝區","生產者與消費者"]
difficulty: beginner
summary: "從一端加入、另一端取出的容器。它讓處理順序等於到達順序，也常當作兩個速度不同的元件之間的緩衝。"
coreIdea: "先到的先處理；用環狀的索引避免每次取出都搬動其他人。"
cover: { motif: structure, palette: sage }
metadata:
  timeComplexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "指加入與取出；以環狀緩衝區或有頭尾指標的鏈結串列實作。會自動擴充的版本，加入為均攤 O(1)。"
  constraints: ["只能取出最早加入的元素","固定容量的版本要處理已滿的情況"]
  applications: ["廣度優先搜尋","印表機與工作排程","網路封包緩衝","訊息佇列"]
  implementations: [python, javascript]
relationships:
  - { type: used-by, targetId: bfs, note: "先發現的節點先展開，才能保證最短步數" }
  - { type: alternative, targetId: stack, note: "後進先出，處理順序相反" }
  - { type: used-by, targetId: cpu-scheduling, note: "輪轉排程用佇列記錄等待的行程" }
  - { type: related, targetId: binary-heap, note: "需要依優先順序取出時使用" }
references:
  - { title: "Simple, Fast, and Practical Non-Blocking and Blocking Concurrent Queue Algorithms", authors: "Maged M. Michael, Michael L. Scott", year: 1996, source: "PODC '96, 267–275", url: "https://doi.org/10.1145/248052.248106", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

佇列有兩端：從尾端加入（enqueue），從頭端取出（dequeue），所以**先進先出**（FIFO），就像排隊。

## 簡單範例

```diagram-array
*7* 2 9 | 左邊是頭端，7 最早到
~7~ 2 9 | 取出 7
2 9 *4* | 4 從尾端加入
```

## 為什麼需要它？

當工作到達的速度不穩定，佇列可以先收下來，再依到達順序處理。它同時提供公平與緩衝。

## 複雜度摘要

加入與取出都是 $O(1)$。注意：直接用陣列刪除第一個元素是 $O(n)$，不是佇列該有的樣子。

# 建立直覺 {#intuition level=2}

## 生活化比喻

早餐店的號碼牌：先拿號的先叫號。店員不需要讓所有人往前移動一步，只要記住「現在叫到幾號」與「下一張要發幾號」。

## 從陣列想到環狀緩衝區

1. 用陣列存放，取出開頭時讓所有人往前移，太慢。
2. 改成只移動「開頭索引」，不搬資料。但前面空出來的格子再也用不到。
3. 讓索引走到底之後繞回 0，空格就能重複使用。這就是**環狀緩衝區**。

# 運作原理 {#how-it-works level=3}

## 環狀緩衝區的步驟

保存 `head`（最早元素的位置）與 `size`。容量為 $c$：

- 加入：寫到 $(head + size) \bmod c$，`size` 加 1。
- 取出：讀 `head` 的值，令 `head = (head + 1) mod c`，`size` 減 1。
- `size = 0` 是空的，`size = c` 是滿的。

## 逐步範例

容量 4，已放入 A、B、C、D 又取出兩個，再加入 E：

| 操作 | 格 0 | 格 1 | 格 2 | 格 3 | head | size |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| 放滿 | A | B | C | D | 0 | 4 |
| 取出 A、B | — | — | C | D | 2 | 2 |
| 加入 E | E | — | C | D | 2 | 3 |

E 的位置是 $(2 + 2) \bmod 4 = 0$，繞回最前面。

# 深入分析 {#deep-dive level=4}

## 為什麼要另外記 size？

如果只記 `head` 與 `tail`，兩者相等時可能是空的，也可能是滿的，無法分辨。解法有兩種：另外記錄 `size`，或永遠保留一格不用。

## 兩個堆疊做出佇列

用堆疊 `in` 收、堆疊 `out` 發。`out` 空了才把 `in` 全部倒過去，順序剛好反轉成先進先出。每個元素最多被搬一次，所以取出是均攤 $O(1)$。

## 佇列滿了怎麼辦？

| 策略 | 適合 |
| --- | --- |
| 讓加入者等待 | 資料不能遺失 |
| 丟棄新的 | 網路封包，傳送端會重送 |
| 覆蓋最舊的 | 監控資料，只在乎最近的狀況 |
| 擴充容量 | 尖峰短暫，且記憶體足夠 |

如果到達速度**長期**高於處理速度，再大的佇列都會滿。緩衝只能吸收波動，不能增加處理能力。

# 程式實作 {#implementation level=5}

## 環狀緩衝區

```python
class CircularQueue:
    def __init__(self, capacity):
        self._data = [None] * capacity
        self._head = 0
        self.size = 0

    def enqueue(self, value):
        if self.size == len(self._data):
            raise OverflowError('佇列已滿')
        self._data[(self._head + self.size) % len(self._data)] = value
        self.size += 1

    def dequeue(self):
        if self.size == 0:
            raise IndexError('佇列是空的')
        value = self._data[self._head]
        self._data[self._head] = None          # 不要留住已取出的物件
        self._head = (self._head + 1) % len(self._data)
        self.size -= 1
        return value
```

```javascript
class CircularQueue {
  constructor(capacity) {
    this.data = new Array(capacity).fill(null)
    this.head = 0
    this.size = 0
  }
  enqueue(value) {
    if (this.size === this.data.length) throw new Error('佇列已滿')
    this.data[(this.head + this.size) % this.data.length] = value
    this.size++
  }
  dequeue() {
    if (this.size === 0) throw new Error('佇列是空的')
    const value = this.data[this.head]
    this.data[this.head] = null                // 不要留住已取出的物件
    this.head = (this.head + 1) % this.data.length
    this.size--
    return value
  }
}
```

## 常見錯誤

1. **用 `list.pop(0)` 或 `shift()` 當佇列。** 前者每次搬移所有元素；資料多時請用 `collections.deque` 或環狀緩衝區。
2. **忘了取餘數。** 索引走到底就越界。
3. **只比較 head 與 tail 判斷是否為空。** 滿的時候也會相等。

# 延伸學習 {#beyond level=6}

## 實務應用

- [[bfs|廣度優先搜尋]]以佇列保證「先處理較近的」。
- 作業系統的就緒佇列、磁碟與網路的請求佇列。
- 後端系統以訊息佇列把「收下請求」與「實際處理」分開。

## 變體

| 變體 | 差別 |
| --- | --- |
| 雙端佇列 deque | 兩端都能加入與取出 |
| 優先佇列 | 取出優先順序最高的，通常用[[binary-heap|二元堆積]] |
| 阻塞佇列 | 空或滿時讓執行緒等待 |
