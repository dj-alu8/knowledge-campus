---
id: cpu-cache
slug: cpu-cache
title: 為什麼陣列常常贏過鏈結串列？
englishTitle: "CPU Caches and the Memory Hierarchy"
type: concept
collectionIds: [computer-architecture]
categoryIds: [computer-architecture/memory-hierarchy]
tags: [快取, 記憶體階層, 區域性, 效能]
difficulty: intermediate
summary: CPU 快取與記憶體階層。同樣是 O(n)，走訪陣列可能比走訪鏈結串列快上百倍，差別在資料離處理器多遠。這本書說明快取怎麼運作、怎麼估算代價，以及怎麼寫出對快取友善的程式。
coreIdea: 處理器很快，記憶體很遠；讓接下來要用的資料已經在手邊，往往比少做幾次運算更重要。
cover: { motif: gears, palette: dusk }
metadata:
  applications: [陣列與矩陣運算, 資料庫與搜尋樹的節點設計, 遊戲與模擬, 作業系統的分頁快取]
  constraints: [實際大小與延遲因處理器而異, 書中的模擬只有一層快取、不含預取]
  implementations: [cpp, python, javascript]
relationships:
  - { type: related, targetId: dynamic-array, note: 資料連續存放，一次搬進一整條 }
  - { type: related, targetId: linked-list, note: 節點分散各處，每一步都可能要等記憶體 }
  - { type: related, targetId: b-tree, note: 把一個節點做得和一次搬運一樣大 }
  - { type: related, targetId: virtual-memory, note: TLB 是位址轉換專用的快取 }
  - { type: related, targetId: linux-page-cache, note: 同一個想法用在記憶體與磁碟之間 }
  - { type: related, targetId: page-replacement, note: 滿了之後該淘汰誰，是同一個問題 }
  - { type: related, targetId: big-o-notation, note: Big-O 忽略的常數，常常就藏在這裡 }
references:
  - { title: 'Hitting the memory wall: implications of the obvious', authors: 'Wm. A. Wulf, Sally A. McKee', year: 1995, source: 'ACM SIGARCH Computer Architecture News 23(1), 20–24', url: 'https://doi.org/10.1145/216585.216588', verified: true }
  - { title: Slave Memories and Dynamic Storage Allocation, authors: M. V. Wilkes, year: 1965, source: 'IEEE Transactions on Electronic Computers EC-14(2), 270–271', url: 'https://doi.org/10.1109/PGEC.1965.264263', verified: true }
  - { title: Evaluating associativity in CPU caches, authors: 'M. D. Hill, A. J. Smith', year: 1989, source: 'IEEE Transactions on Computers 38(12), 1612–1630', url: 'https://doi.org/10.1109/12.40842', verified: true }
  - { title: The cache performance and optimizations of blocked algorithms, authors: 'Monica D. Lam, Edward E. Rothberg, Michael E. Wolf', year: 1991, source: 'ASPLOS IV, 63–74', url: 'https://doi.org/10.1145/106972.106981', verified: true }
  - { title: Cache-oblivious algorithms, authors: 'M. Frigo, C. E. Leiserson, H. Prokop, S. Ramachandran', year: 1999, source: '40th Annual Symposium on Foundations of Computer Science, 285–297', url: 'https://doi.org/10.1109/SFFCS.1999.814600', verified: true }
  - { title: What Every Programmer Should Know About Memory, authors: Ulrich Drepper, year: 2007, url: 'https://akkadia.org/drepper/cpumemory.pdf', verified: true }
status: published
createdAt: 2026-12-28
updatedAt: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

處理器算一次加法不到一奈秒，到主記憶體拿一筆資料卻可能要等上百奈秒。**快取**是夾在中間、又小又快的記憶體，存放最近用過的資料。

## 為什麼需要它？

把四百萬個整數加總，兩種資料結構都是 $O(n)$。在一台桌上型電腦上實測，平均每個元素花費：

| 資料的排列 | 每個元素 |
| --- | ---: |
| 陣列 | 約 0.2 奈秒 |
| 鏈結串列，節點剛好依序排列 | 約 1.2 奈秒 |
| 鏈結串列，節點順序打亂 | 約 86 奈秒 |

演算法一樣，資料也一樣，只因為**擺放的位置**不同，就差了約 400 倍。

## 重點摘要

- 記憶體不是一次搬一個數字，而是一次搬一整條，常見是 64 位元組。
- 剛用過的、以及它旁邊的資料，再次使用時很快。
- 照順序走訪最快，到處亂跳最慢。

# 建立直覺 {#intuition level=2}

## 書桌、書架與書庫

你在書桌前寫報告。桌上放得下幾本書，伸手就拿到；旁邊的書架要站起來；其餘的在地下書庫，來回要十分鐘。

聰明的做法有兩個：

1. 剛用過的書先留在桌上，等一下可能還要查。這是**時間區域性**。
2. 既然都去了書庫，就把同一格相鄰的幾本一起抱回來。這是**空間區域性**。

快取做的就是這兩件事，而且全部由硬體自動完成。

## 為什麼不把所有記憶體都做得一樣快？

快的記憶體比較貴、比較占面積，而且做得越大就越慢。所以電腦採用**階層**：小而快的放在前面，大而慢的放在後面。

| 層次 | 大小的量級 | 存取時間的量級 |
| --- | --- | --- |
| L1 快取 | 數十 KB | 約 1 奈秒 |
| L2 快取 | 數百 KB 到數 MB | 數奈秒 |
| L3 快取 | 數 MB 到數十 MB | 十到數十奈秒 |
| 主記憶體 | 數 GB 以上 | 約 100 奈秒 |

## 看得見的階梯

讓程式在不同大小的範圍裡隨機跳躍，量每一步要等多久：

```line-chart
x log: 資料範圍（KB） | 16 32 64 256 1024 4096 16384 65536 262144
y log: 每次存取的時間（奈秒）
隨機跳躍: 1.3 1.3 5.7 6.5 7.9 17 33 91 114
note: 在一台桌上型電腦實測；你的電腦數字會不同，但階梯的形狀相似
```

範圍一超過某一層快取的容量，時間就往上跳一階。

# 運作原理 {#how-it-works level=3}

## 快取列

快取以固定大小的**快取列**（cache line）為單位搬運，常見是 64 位元組。讀一個 4 位元組的整數時，同一列的另外 15 個整數也一起進來。

所以依序走訪整數陣列時，每 16 次存取只有第一次需要等，其餘 15 次都命中。

## 資料該放哪一格？

如果任何資料都能放在任何位置，查詢時就要比對全部，太慢。實際上採用**組相聯**：

1. 用位址算出它屬於哪一**組**。
2. 只在那一組的幾個位置（稱為**路**）中比對。
3. 組滿了，就淘汰其中一個，常見的策略接近「最久沒用的先走」。

```mermaid
flowchart TD
  A["位址"] --> B["除以 64：第幾條快取列"]
  B --> C["除以組數取餘數：第幾組"]
  C --> D{"這一組裡有嗎？"}
  D -->|"有"| E["命中：立刻取用"]
  D -->|"沒有"| F["未命中：向下一層要，並淘汰一條"]
```

## 逐步範例

32 KB、每列 64 位元組、8 路的快取，共有 $32768 / 64 / 8 = 64$ 組。

位址 100,000 屬於第 $\lfloor 100000 / 64 \rfloor = 1562$ 條，$1562 \bmod 64 = 26$，所以只可能在第 26 組。

## 逐列還是逐欄？

$256 \times 256$ 的整數矩陣以列為主存放，共 256 KB，放不進 32 KB 的快取。用本書的模擬器計算 65,536 次存取：

| 走訪順序 | 未命中 | 比例 |
| --- | ---: | ---: |
| 逐列 | 4,096 | 6.25% |
| 逐欄 | 65,536 | 100% |

逐欄走訪時，每一步都跳過 1 KB，落在另一條快取列；等回到同一列時，它早就被淘汰了。同一台電腦上，$8192 \times 8192$ 的矩陣逐欄加總比逐列慢了二十多倍。

# 深入分析 {#deep-dive level=4}

## 平均存取時間

設命中時間為 $t_h$、未命中率為 $m$、未命中要多等 $t_p$：

$$
\text{平均時間} = t_h + m \cdot t_p
$$

以 $t_h = 1$、$t_p = 100$ 奈秒估算：

| 未命中率 | 平均時間 |
| ---: | ---: |
| 1% | 2 奈秒 |
| 6.25% | 7.25 奈秒 |
| 100% | 101 奈秒 |

命中率從 99% 掉到 98%，看似只差 1%，平均時間卻從 2 變成 3 奈秒，慢了一半。所以要看的是**未命中率**。

這個式子也說明了 1995 年 Wulf 與 McKee 所說的**記憶體牆**：處理器再快，只要 $t_p$ 沒有跟著變短，整體終究會被記憶體拖住。

## 三種未命中

| 種類 | 原因 | 對策 |
| --- | --- | --- |
| 強制 | 第一次使用 | 預先讀取；把資料排緊 |
| 容量 | 正在用的資料比快取大 | 切成小塊，一塊做完再做下一塊 |
| 衝突 | 太多資料擠在同一組 | 提高路數；避免以 2 的次方為間隔跳躍 |

前面的逐欄走訪就是衝突的例子：間隔剛好 1 KB，256 列只用到 64 組中的 4 組。

## 為什麼 n 次存取至少要 n/B 次搬運？

設一條快取列能裝 $B$ 個元素。每次搬運最多帶進 $B$ 個新元素，要看過 $n$ 個元素，至少要搬 $\lceil n/B \rceil$ 次。依序走訪正好達到這個下限，所以它不只是快，而是**不可能更少**。

打亂的鏈結串列最壞要搬 $n$ 次，多了 $B$ 倍。這就是兩個 $O(n)$ 之間的差距。

## 取捨

| 選擇 | 得到 | 付出 |
| --- | --- | --- |
| 較長的快取列 | 循序存取更快 | 隨機存取時搬了用不到的資料 |
| 較多路 | 衝突較少 | 比對較多，較耗電也較慢 |
| 較大的快取 | 裝得下更多資料 | 每次存取變慢 |
| 把資料排緊 | 每列裝更多有用的內容 | 程式較不直觀，修改較麻煩 |

# 程式實作 {#implementation level=5}

## 一個小型快取模擬器

給它一串位址，它會數出命中與未命中。`walk` 比較逐列與逐欄。

```cpp
#include <algorithm>
#include <cstdint>
#include <vector>

// 組相聯快取，每一組淘汰最久沒用的一條
class Cache {
    std::size_t line_, sets_, ways_;
    std::vector<std::vector<std::uint64_t>> data_;   // 每一組由新到舊
public:
    std::size_t hits = 0, misses = 0;
    Cache(std::size_t size, std::size_t line, std::size_t ways)
        : line_(line), sets_(size / line / ways), ways_(ways), data_(sets_) {}

    bool access(std::uint64_t address) {
        std::uint64_t block = address / line_;
        auto& set = data_[block % sets_];
        auto at = std::find(set.begin(), set.end(), block);
        bool hit = at != set.end();
        if (hit) set.erase(at);
        else if (set.size() == ways_) set.pop_back();
        set.insert(set.begin(), block);
        ++(hit ? hits : misses);
        return hit;
    }
};

// 走訪 n × n 的整數矩陣，回傳未命中次數
std::size_t walk(Cache cache, std::size_t n, bool byRow) {
    for (std::size_t a = 0; a < n; ++a)
        for (std::size_t b = 0; b < n; ++b)
            cache.access(4 * (byRow ? a * n + b : b * n + a));
    return cache.misses;
}
```

```python
class Cache:
    """組相聯快取，每一組淘汰最久沒用的一條"""
    def __init__(self, size, line, ways):
        self.line, self.ways = line, ways
        self.sets = [[] for _ in range(size // line // ways)]   # 每一組由舊到新
        self.hits = self.misses = 0

    def access(self, address):
        block = address // self.line
        group = self.sets[block % len(self.sets)]
        hit = block in group
        if hit:
            group.remove(block)
            self.hits += 1
        else:
            if len(group) == self.ways:
                group.pop(0)
            self.misses += 1
        group.append(block)
        return hit


def walk(cache, n, by_row):
    """走訪 n × n 的整數矩陣，回傳未命中次數"""
    for a in range(n):
        for b in range(n):
            cache.access(4 * (a * n + b if by_row else b * n + a))
    return cache.misses


print(walk(Cache(32768, 64, 8), 256, True))    # 4096
print(walk(Cache(32768, 64, 8), 256, False))   # 65536
```

```javascript
// 組相聯快取，每一組淘汰最久沒用的一條
class Cache {
  constructor(size, line, ways) {
    Object.assign(this, { line, ways, hits: 0, misses: 0 })
    this.sets = Array.from({ length: size / line / ways }, () => [])   // 每一組由舊到新
  }
  access(address) {
    const block = Math.floor(address / this.line)
    const group = this.sets[block % this.sets.length]
    const at = group.indexOf(block)
    if (at >= 0) group.splice(at, 1)
    else if (group.length === this.ways) group.shift()
    group.push(block)
    if (at >= 0) this.hits++
    else this.misses++
    return at >= 0
  }
}

// 走訪 n × n 的整數矩陣，回傳未命中次數
function walk(cache, n, byRow) {
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      cache.access(4 * (byRow ? a * n + b : b * n + a))
  return cache.misses
}
```

## 輸入與輸出

| 呼叫 | 未命中 |
| --- | ---: |
| 32 KB 快取，$256 \times 256$，逐列 | 4,096 |
| 32 KB 快取，$256 \times 256$，逐欄 | 65,536 |
| 512 KB 快取，$256 \times 256$，逐欄 | 4,096 |

最後一列的快取裝得下整個矩陣，走訪順序就不再影響次數。

## 常見錯誤

1. **只看 Big-O 選資料結構。** 資料量不大時，移動幾十個連續元素，可能比追一個指標還快。
2. **二維陣列的迴圈順序寫反。** 最內層的迴圈應該走連續的那個方向。
3. **一筆資料塞滿用不到的欄位。** 每次搬運都帶著它們，等於把快取變小。
4. **兩個執行緒各自修改同一條快取列上的不同變數。** 快取列會在核心之間來回搬，稱為**偽共享**（false sharing）。
5. **沒有量測就最佳化。** 先用工具確認瓶頸真的是未命中，例如 [[linux-perf|perf]]。

# 延伸學習 {#beyond level=6}

## 真實世界怎麼利用它

- **B 樹**：把節點做得和一次搬運一樣大，一次讀取就能比較許多鍵。
- **矩陣運算**：把大矩陣切成放得進快取的小塊，稱為**分塊**（blocking）。
- **合併排序**：合併時依序讀寫，雖然比較次數不是最少，對快取卻很友善。
- **欄式資料庫**：只加總一個欄位時，不必把整筆紀錄搬進來。

## 同一個想法，不同的距離

| 快的一側 | 慢的一側 | 名稱 |
| --- | --- | --- |
| 處理器 | 主記憶體 | CPU 快取 |
| 處理器 | 頁表 | [[virtual-memory|TLB]] |
| 主記憶體 | 磁碟 | [[linux-page-cache|分頁快取]] |
| 使用者附近的伺服器 | 遠方的伺服器 | CDN |

## 鏈結串列什麼時候仍然值得？

- 已經握有節點，要在 $O(1)$ 時間內移除或搬移。
- 元素很大，走訪的代價相較之下不重要。
- 元素的位址不能改變，例如作業系統核心裡的物件。

## 接下來可以讀什麼？

- [[virtual-memory|虛擬記憶體]]：位址轉換也有自己的快取。
- [[page-replacement|頁面置換]]：滿了該淘汰誰。
- [[linked-list|鏈結串列]]與[[dynamic-array|動態陣列]]：回頭再比較一次兩者。
