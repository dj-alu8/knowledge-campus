---
id: linux-slab
slug: linux-slab
title: "Linux：slab 物件配置器"
englishTitle: "Linux: The Slab Object Allocator"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-memory]
tags: ["Linux","SLUB","kmalloc","sheaf","每處理器快取"]
difficulty: advanced
summary: "讀 v7.4 的 mm/slub.c。近年它改用 sheaf 與 barn 兩層快取，與多數教科書描述的「每處理器目前 slab」已經不同。"
coreIdea: "把整頁切成同樣大小的格子；每顆處理器先從自己的一束空格取用，用完才成批補貨。"
cover: { motif: dp/matrix, palette: plum }
metadata:
  constraints: ["每種大小各有自己的快取","物件大於一定大小時直接向頁配置器要"]
  applications: ["kmalloc 與 kmem_cache","task_struct、inode、sk_buff 等常用結構","觀察核心記憶體用量"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-page-allocator, note: "整頁的來源" }
  - { type: prerequisite, targetId: memory-allocation, note: "固定大小區塊的配置" }
  - { type: used-by, targetId: linux-network-receive, note: "每個封包都要配置 sk_buff" }
  - { type: related, targetId: linux-rcu, note: "kfree_rcu 成批延後釋放" }
  - { type: related, targetId: stack, note: "每束空格後進先出" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "The Slab Allocator: An Object-Caching Kernel", authors: "Jeff Bonwick", year: 1994, source: "USENIX Summer 1994 Technical Conference", url: "https://www.usenix.org/conference/usenix-summer-1994-technical-conference/slab-allocator-object-caching-kernel", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

核心不停地配置小東西：幾十到幾百位元組的結構。[[linux-page-allocator|頁配置器]]最小給 4096 位元組，太浪費。**slab 配置器**把整頁切成同樣大小的格子，一格放一個物件。

這個想法來自 Bonwick 在 1994 年為 SunOS 設計的配置器。Linux 目前唯一的實作是 `mm/slub.c`。

## 兩種用法

| 函式 | 用途 |
| --- | --- |
| `kmem_cache_alloc(cache, …)` | 為某種結構建立專屬快取 |
| `kmalloc(size, …)` | 一般用途，從大小接近的通用快取取得 |

`kmalloc(100)` 會使用每格 128 位元組的快取，多出的 28 位元組是內部碎片。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像一家餐廳的餐盤：

- **slab** 是一整架餐盤，剛從倉庫（頁配置器）搬來。
- **sheaf**（束）是每位服務生手邊的一疊。拿放都在自己手邊，不必和別人說話。
- 每人有兩疊：正在用的 `main`，與備用的 `spare`。
- **barn**（穀倉）是同一區的中繼櫃，放著滿的與空的整疊。手邊用完時，拿一疊空的換一疊滿的，一次就好。

拿最上面那個盤子還有個好處：它剛用過，很可能還在處理器快取裡。

## 四個層次

```mermaid
flowchart LR
  A["main sheaf<br/>本處理器"] --> B["spare sheaf<br/>本處理器"] --> C["barn<br/>每個 NUMA 節點"] --> D["有空格的 slab"] --> E["頁配置器"]
```

# 運作原理 {#how-it-works level=3}

## 配置的快速路徑

```c
/* mm/slub.c:4864 · Linux v7.4 · GPL-2.0 */
	pcs = this_cpu_ptr(s->cpu_sheaves);

	if (unlikely(pcs->main->size == 0)) {
		pcs = __pcs_replace_empty_main(s, pcs, gfp, alloc_flags);
		if (unlikely(!pcs))
			return NULL;
	}

	object = pcs->main->objects[pcs->main->size - 1];
/* … */
	pcs->main->size--;

	local_unlock(&s->cpu_sheaves->lock);
```

只要取得本機的鎖、把 `size` 減一、拿走最後一個指標。這把鎖只防止同一顆處理器上的中斷打擾，不會與其他處理器競爭。

## 手邊用完時

[`__pcs_replace_empty_main`](https://elixir.bootlin.com/linux/v7.4/source/mm/slub.c#L4751) 依序嘗試：

1. `spare` 是滿的 → 兩者對調。
2. 向 barn 用空的換滿的。
3. barn 也沒有 → 解開鎖，從 slab 逐一把空格填滿一束。
4. 連有空格的 slab 都沒有 → 向頁配置器要新的 slab。

## 釋放

[`free_to_pcs`](https://elixir.bootlin.com/linux/v7.4/source/mm/slub.c#L6136) 是反過來的：放進 `main`，滿了就換 `spare`，再不行就把滿的送進 barn 換一束空的。只有 barn 也滿了，才逐一還回各自的 slab。

[`__slab_free`](https://elixir.bootlin.com/linux/v7.4/source/mm/slub.c#L5837) 把物件還給 slab。當一個 slab 的格子全部空閒，且保留的部分已足夠時，整頁還給頁配置器。

# 深入分析 {#deep-dive level=4}

## 一束有幾個？

一束太大會囤積記憶體，太小則頻繁補貨。v7.4 依物件大小決定基本值，之後再略為調高以填滿配置到的空間：

| 物件大小 | 每束基本數量 |
| --- | :-: |
| 至少一頁 | 4 |
| 至少 1024 位元組 | 12 |
| 至少 256 位元組 | 26 |
| 更小 | 60 |

## 為什麼要成批？

每次與其他處理器共用的結構打交道，都要付一次上鎖與快取線移動的成本。若一束有 60 個，成本就分攤給 60 次配置。這與攤銷分析的想法相同。

## 與舊設計的差別

過去的 SLUB 讓每顆處理器擁有一個「目前的 slab」，用帶版本編號的比較並交換取得空格。在別的處理器配置、在這裡釋放的物件，會落到較慢的路徑。sheaf 不在乎物件屬於哪個 slab，所以**跨處理器的釋放也能走快速路徑**，只有不同 NUMA 節點的物件例外。

另外 `rcu_free` 這一束專門收集 `kfree_rcu` 的物件，湊滿一束才等一次寬限期。

## 安全考量

`SLAB_FREELIST_RANDOM` 打亂空格的順序，`SLAB_FREELIST_HARDENED` 加密空格清單的指標，讓溢位攻擊較難預測下一格是誰。

# 程式實作 {#implementation level=5}

## 模擬兩層快取

容量為 `cap` 的 `main` 與 `spare`，統計每次配置由哪一層滿足：

```python
class Cache:
    def __init__(self, cap):
        self.cap, self.main, self.spare = cap, [], []
        self.next, self.trips = 0, 0             # 下一個新物件；到共用來源的次數

    def alloc(self):
        if not self.main:
            if self.spare:
                self.main, self.spare = self.spare, self.main
            else:                                # 成批補貨
                self.trips += 1
                self.main = list(range(self.next + self.cap - 1, self.next - 1, -1))
                self.next += self.cap
        return self.main.pop()

    def free(self, obj):
        if len(self.main) == self.cap:
            if self.spare:                       # 備用的也滿了，整束送走
                self.trips += 1
                self.spare = []
            self.main, self.spare = self.spare, self.main
        self.main.append(obj)
```

```javascript
class Cache {
  constructor(cap) {
    this.cap = cap; this.main = []; this.spare = []
    this.next = 0; this.trips = 0                // 下一個新物件；到共用來源的次數
  }

  alloc() {
    if (!this.main.length) {
      if (this.spare.length) {
        [this.main, this.spare] = [this.spare, this.main]
      } else {                                   // 成批補貨
        this.trips++
        for (let i = this.cap - 1; i >= 0; i--) this.main.push(this.next + i)
        this.next += this.cap
      }
    }
    return this.main.pop()
  }

  free(obj) {
    if (this.main.length === this.cap) {
      if (this.spare.length) {                   // 備用的也滿了，整束送走
        this.trips++
        this.spare = []
      }
      [this.main, this.spare] = [this.spare, this.main]
    }
    this.main.push(obj)
  }
}
```

容量為 4 時，連續配置 9 個只有 3 次碰到共用的來源。釋放後再配置，拿到的是最近釋放的那一個。

## 常見錯誤

1. **釋放後繼續使用。** 物件很快會被別人拿走，錯誤會出現在毫不相干的地方。開發時開啟 KASAN 可以抓到。
2. **以為 `kfree` 之後 `free` 的數字會立刻上升。** 物件會留在各層快取中。
3. **把 slab 的 `SReclaimable` 當成洩漏。** dentry 與 inode 快取本來就會用掉空閒記憶體，需要時可以回收。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/slabinfo` 或 `slabtop`：每個快取有幾個物件、用了多少記憶體。
- `/sys/kernel/slab/<名稱>/`：每個快取的設定與統計。

## 接下來可以讀什麼？

- 記憶體不夠時如何縮小這些快取：[[linux-page-reclaim|記憶體回收]]。
- 為什麼有些釋放要延後：[[linux-rcu|RCU]]。
