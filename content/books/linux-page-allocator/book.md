---
id: linux-page-allocator
slug: linux-page-allocator
title: "Linux：頁配置器與夥伴系統"
englishTitle: "Linux: The Page Allocator and Buddy System"
type: system-mechanism
collectionIds: [operating-system, data-structure]
categoryIds: [operating-system/linux-memory, data-structure/tree]
tags: ["Linux","夥伴系統","實體記憶體","碎片"]
difficulty: advanced
summary: "讀 v7.4 的 mm/page_alloc.c：夥伴系統如何用一次 XOR 找到可合併的鄰居，以及核心在它外面加了哪些快取與水位線。"
coreIdea: "把記憶體切成 2 的次方大小的區塊；要小的就對半切，歸還時若夥伴也空著就合併。"
cover: { motif: searching/bisect, palette: terracotta }
metadata:
  timeComplexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "n 為管理的頁數；最多合併或切割 MAX_PAGE_ORDER 次，在核心中是常數 10"
  constraints: ["大小只能是 2 的次方個頁","只處理以頁為單位的實體連續記憶體"]
  applications: ["分頁錯誤需要的新頁","slab 配置器的來源","大頁與裝置緩衝區"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: memory-allocation, note: "內部與外部碎片的概念" }
  - { type: prerequisite, targetId: linux-kernel, note: "核心的整體位置" }
  - { type: used-by, targetId: linux-slab, note: "向它要整頁再切成小物件" }
  - { type: used-by, targetId: linux-page-fault, note: "需要新頁時呼叫" }
  - { type: related, targetId: linux-page-reclaim, note: "低於水位線時開始回收" }
  - { type: related, targetId: linked-list, note: "每一階的空閒區塊串成雙向串列" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "A Fast Storage Allocator", authors: "Kenneth C. Knowlton", year: 1965, source: "Communications of the ACM 8(10), 623–624", url: "https://doi.org/10.1145/365628.365655", verified: true }
  - { title: "Physical Memory", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/mm/physical_memory.html", verified: true }
visualization: { pluginId: buddy-allocator, chapterId: how-it-works }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

核心把實體記憶體分成 4 KiB 的頁。誰需要記憶體，最終都向**頁配置器**要：一次要 $2^k$ 個連續的頁，$k$ 稱為**階**（order），從 0 到 10，也就是 4 KiB 到 4 MiB。

核心演算法是 Knowlton 在 1965 年提出的**夥伴系統**。

## 簡單範例

一共 8 頁，要 1 頁：

| 步驟 | 空閒區塊 |
| --- | --- |
| 開始 | 一塊 8 頁 |
| 對半切 | 4 頁、4 頁 |
| 再切 | 2 頁、2 頁、4 頁 |
| 再切 | **1 頁（給出）**、1 頁、2 頁、4 頁 |

歸還這 1 頁時，隔壁的 1 頁也空著，合併成 2；隔壁的 2 頁也空著，合併成 4；最後回到一塊 8 頁。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像一條只能對折的紙帶。需要短的，就對折剪開，另一半留著。剪開的兩段互為**夥伴**：只有它們能黏回原來那一段。

左右相鄰卻不是由同一段剪開的兩張，不可以黏在一起。這個限制看似浪費，卻讓「我的夥伴是誰」可以立刻算出來。

## 一次 XOR 找到夥伴

```c
/* mm/page_alloc.h:182 · Linux v7.4 · GPL-2.0 */
__find_buddy_pfn(unsigned long page_pfn, unsigned int order)
{
	return page_pfn ^ (1 << order);
}
```

大小為 $2^k$ 的區塊，起點一定是 $2^k$ 的倍數，兩個夥伴只差第 $k$ 個位元。翻轉這個位元就得到對方：

| 起點 | 階 | 夥伴 |
| :-: | :-: | :-: |
| 4 | 0 | 5 |
| 4 | 1 | 6 |
| 4 | 2 | 0 |

# 運作原理 {#how-it-works level=3}

## 配置：找夠大的，再對半切

[`__rmqueue_smallest`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L1903) 從需要的階開始往上找，拿到第一個有空位的區塊：

```c
/* mm/page_alloc.c:1903 · Linux v7.4 · GPL-2.0 */
	for (current_order = order; current_order < NR_PAGE_ORDERS; ++current_order) {
		area = &(zone->free_area[current_order]);
		page = get_page_from_free_area(area, migratetype);
		if (!page)
			continue;

		page_del_and_expand(zone, page, order, current_order,
				    migratetype);
```

若拿到的比需要的大，[`expand`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L1716) 反覆對半切，把**後半**放回較低階的清單，前半繼續切。

## 釋放：一路往上合併

[`__free_one_page`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L935) 重複以下步驟，直到最高階或夥伴不空閒：

1. 算出夥伴的位置。
2. 夥伴必須在空閒清單中，而且**階數相同**，見 [`page_is_buddy`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.h#L143)。
3. 把夥伴從清單取下，合併後的起點是 `buddy_pfn & pfn`，階數加一。

第 2 點的階數檢查很重要：夥伴的起點雖然空閒，但它可能已經被切小，後半仍在使用中。

下方的互動示範可以自行安排配置與釋放的順序。

# 深入分析 {#deep-dive level=4}

## 夥伴系統外面還有一層快取

每次都鎖住整個區域太慢。小於等於 3 階（以及透明大頁的大小）的請求，先由**每顆處理器自己的清單**供應，見 [`rmqueue_pcplist`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L3382)。清單空了才一次向夥伴系統批次補貨。

## 三條水位線

每個區域有 `min`、`low`、`high` 三條線：

| 空閒量 | 行為 |
| --- | --- |
| 高於 low | 直接配置 |
| 低於 low | 喚醒 `kswapd` 在背景回收，直到回到 high |
| 低於 min | 配置者自己動手回收（直接回收），程式會感到停頓 |

快速路徑是 [`get_page_from_freelist`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L3811)；失敗後進入 [`__alloc_pages_slowpath`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L4793)，依序嘗試喚醒 `kswapd`、壓縮、直接回收，最後才是 OOM。

## 依可移動性分組

有些頁可以搬走（使用者資料），有些不行（核心結構）。若混在一起，少數搬不走的頁會把大片記憶體切碎。因此每一階的清單再依**遷移類型**分開。某一類用完時，依照固定順序向別類借：

```c
/* mm/page_alloc.c:1935 · Linux v7.4 · GPL-2.0 */
static int fallbacks[MIGRATE_PCPTYPES][MIGRATE_PCPTYPES - 1] = {
	[MIGRATE_UNMOVABLE]   = { MIGRATE_RECLAIMABLE, MIGRATE_MOVABLE   },
	[MIGRATE_MOVABLE]     = { MIGRATE_RECLAIMABLE, MIGRATE_UNMOVABLE },
	[MIGRATE_RECLAIMABLE] = { MIGRATE_UNMOVABLE,   MIGRATE_MOVABLE   },
};
```

## 為什麼高階配置常失敗？

即使空閒總量很多，仍可能沒有連續的 1024 頁。**記憶體壓縮**會把可移動的頁集中到一端來製造連續空間，但成本高。因此核心把 3 階以上視為「昂貴」，不會無止境地重試；大型緩衝區應該使用只需要虛擬連續的 `vmalloc`。

## 複雜度

配置與釋放最多走過 11 階，與頁數成對數關係；在固定最高階的核心裡就是常數。空間方面，每頁都有一個 `struct page`，階數與類型就記在裡面，不需要另外的樹。

# 程式實作 {#implementation level=5}

## 程式

`free[k]` 是第 $k$ 階空閒區塊的起點集合：

```python
class Buddy:
    def __init__(self, max_order):
        self.free = [set() for _ in range(max_order + 1)]
        self.free[max_order].add(0)

    def alloc(self, order):
        for high in range(order, len(self.free)):
            if self.free[high]:
                pfn = min(self.free[high])
                self.free[high].remove(pfn)
                while high > order:                  # 對半切，後半放回
                    high -= 1
                    self.free[high].add(pfn + (1 << high))
                return pfn
        return None

    def release(self, pfn, order):
        while order < len(self.free) - 1:
            buddy = pfn ^ (1 << order)
            if buddy not in self.free[order]:        # 同一階才算空閒
                break
            self.free[order].remove(buddy)
            pfn &= buddy                             # 合併後的起點
            order += 1
        self.free[order].add(pfn)

    def state(self):
        return [sorted(s) for s in self.free]
```

```javascript
class Buddy {
  constructor(maxOrder) {
    this.free = Array.from({ length: maxOrder + 1 }, () => new Set())
    this.free[maxOrder].add(0)
  }

  alloc(order) {
    for (let high = order; high < this.free.length; high++) {
      if (!this.free[high].size) continue
      const pfn = Math.min(...this.free[high])
      this.free[high].delete(pfn)
      while (high > order) {                         // 對半切，後半放回
        high--
        this.free[high].add(pfn + (1 << high))
      }
      return pfn
    }
    return null
  }

  release(pfn, order) {
    while (order < this.free.length - 1) {
      const buddy = pfn ^ (1 << order)
      if (!this.free[order].has(buddy)) break        // 同一階才算空閒
      this.free[order].delete(buddy)
      pfn &= buddy                                   // 合併後的起點
      order++
    }
    this.free[order].add(pfn)
  }

  state() {
    return this.free.map((s) => [...s].sort((a, b) => a - b))
  }
}
```

核心不用集合，而是用 `struct page` 內的標記判斷夥伴是否空閒，再以雙向串列在 $O(1)$ 時間內取下。

## 常見錯誤

1. **只檢查夥伴的起點是否空閒，不檢查階數。** 會把仍在使用的頁合併進去。
2. **釋放時給錯階數。** 配置 4 頁卻只釋放 1 頁，其餘 3 頁就遺失了。
3. **在不能睡覺的地方使用 `GFP_KERNEL`。** 它可能觸發直接回收而等待；中斷中應使用 `GFP_ATOMIC`，並處理失敗。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/buddyinfo`：每個區域每一階各有幾個空閒區塊。右邊的數字都是 0，代表已經碎片化。
- `/proc/pagetypeinfo`：再依遷移類型細分。
- `/proc/zoneinfo`：三條水位線與每顆處理器的清單。

## 接下來可以讀什麼？

- 一頁對小物件太大了怎麼辦：[[linux-slab|slab 配置器]]。
- 低於水位線之後：[[linux-page-reclaim|記憶體回收]]。
