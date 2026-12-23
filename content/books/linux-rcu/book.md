---
id: linux-rcu
slug: linux-rcu
title: "Linux：RCU（讀取、複製、更新）"
englishTitle: "Linux: RCU (Read-Copy-Update)"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-concurrency]
tags: ["Linux","RCU","寬限期","無鎖讀取"]
difficulty: advanced
summary: "讀 v7.4 的 kernel/rcu，看讀取端為什麼幾乎免費，核心又如何以一棵樹確認每顆處理器都經過了靜止狀態。"
coreIdea: "讀者不上鎖；寫者先換上新版本，再等所有可能看到舊版本的讀者離開，才回收舊的。"
cover: { motif: graph/dfs, palette: plum }
metadata:
  constraints: ["讀者可能看到稍舊的資料","寫者之間仍需要鎖","寬限期通常以毫秒計，更新並不快"]
  applications: ["路徑名稱查找","路由表","模組與追蹤點的處理函式清單"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: synchronization, note: "為什麼共用資料需要保護" }
  - { type: prerequisite, targetId: linux-locking, note: "讀寫鎖的成本從何而來" }
  - { type: used-by, targetId: linux-vfs, note: "路徑查找先以 RCU 進行" }
  - { type: used-by, targetId: linux-page-fault, note: "VMA 以 RCU 查找" }
  - { type: related, targetId: linux-interrupts, note: "延後的回呼在軟中斷或核心執行緒中執行" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "RCU Usage In the Linux Kernel", authors: "Paul E. McKenney, Joel Fernandes, Silas Boyd-Wickizer, Jonathan Walpole", year: 2020, source: "ACM SIGOPS Operating Systems Review, 47–63", url: "https://doi.org/10.1145/3421473.3421481", verified: true }
  - { title: "What is RCU? — “Read, Copy, Update”", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/RCU/whatisRCU.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

很多核心資料是**讀取頻繁、很少修改**，例如路由表與掛載表。如果每次讀取都要上鎖，光是更新鎖的狀態就會讓快取線在處理器間搬來搬去。

RCU 讓讀者完全不寫入共用資料。代價由寫者承擔：

1. **複製**一份並修改。
2. 用一次指標指派**發布**新版本。
3. **等待寬限期**：所有在發布前就開始讀的讀者都離開。
4. **回收**舊版本。

## 簡單範例

| 時間 | 讀者甲 | 讀者乙 | 寫者 |
| :-: | --- | --- | --- |
| 1 | 開始，看到舊版 | | |
| 2 | 仍在讀舊版 | | 發布新版，開始等待 |
| 3 | 離開 | 開始，看到新版 | 等到甲離開 |
| 4 | | 仍在讀新版 | 回收舊版，**不必等乙** |

# 建立直覺 {#intuition level=2}

## 生活化比喻

圖書館要更換一本公告冊。館員把新冊放上架，之後進來的人都拿新的；已經在看舊冊的人可以看完。館員不去問每個人「你看完了嗎」，只等**當時在館內的每個人都至少走出門一次**，就能確定舊冊沒有人在看，可以銷毀。

「走出門一次」就是**靜止狀態**：處理器切換了工作、進入閒置或回到使用者空間。因為規定讀者在閱讀期間不能離開（不能睡覺），走出去過就代表讀完了。

## 讀者有多便宜？

在不可搶占的核心上，[`rcu_read_lock`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/rcupdate.h#L844) 最後只做一件事：

```c
/* include/linux/rcupdate.h:110 · Linux v7.4 · GPL-2.0 */
static inline void __rcu_read_lock(void)
{
	preempt_disable();
}
```

如果核心本來就不支援搶占，連這一行都不會產生任何指令。

# 運作原理 {#how-it-works level=3}

## 發布與讀取

寫者用 [`rcu_assign_pointer`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/rcupdate.h#L567)，它包含 `smp_store_release`：保證新資料的內容先寫好，指標才被看見。讀者用 `rcu_dereference` 取得指標，確保之後讀到的是完整內容。

## 用樹收集報告

若有上千顆處理器，都去改同一個計數器會非常慢。核心把它們放進一棵樹 [`rcu_node`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.h#L41)，每個節點用一個位元遮罩 `qsmask` 記錄「還有誰沒回報」：

```mermaid
flowchart TD
  R["根節點<br/>qsmask = 10"] --> A["葉節點<br/>qsmask = 00"]
  R --> B["葉節點<br/>qsmask = 01"]
  A --> C0["CPU 0 ✓"]
  A --> C1["CPU 1 ✓"]
  B --> C2["CPU 2 …"]
  B --> C3["CPU 3 ✓"]
```

處理器經過靜止狀態後，清掉自己在葉節點的位元。[`rcu_report_qs_rnp`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L2372) 只有在節點**全部清空**時才往上一層走：

```c
/* kernel/rcu/tree.c:2372 · Linux v7.4 · GPL-2.0 */
		WRITE_ONCE(rnp->qsmask, rnp->qsmask & ~mask);
/* … */
		if (rnp->qsmask != 0 || rcu_preempt_blocked_readers_cgp(rnp)) {
/* … */
			raw_spin_unlock_irqrestore_rcu_node(rnp, flags);
			return;
		}
		rnp->completedqs = rnp->gp_seq;
		mask = rnp->grpmask;
		if (rnp->parent == NULL) {
```

所以大多數回報只碰到葉節點的鎖，最後一個才會走到根，宣布寬限期結束。

## 推動寬限期

核心執行緒 [`rcu_gp_kthread`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L2304) 反覆執行三個階段：設定所有遮罩、等待並催促還沒回報的處理器、清理並喚醒等待者。

# 深入分析 {#deep-dive level=4}

## 可以被搶占的讀者

若核心允許讀者在讀取途中被搶占，「切換過工作」就不再代表讀完了。此時 [`__rcu_read_lock`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree_plugin.h#L410) 改為遞增工作自己的巢狀計數；若讀者在途中被換下，就掛到葉節點的 `blkd_tasks` 清單。`rcu_report_qs_rnp` 中的 `rcu_preempt_blocked_readers_cgp` 會確認這份清單，仍有舊讀者時就不往上回報。

## 兩種等待方式

| 函式 | 行為 |
| --- | --- |
| [`synchronize_rcu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L3494) | 睡到寬限期結束，不能在中斷中使用 |
| [`call_rcu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L3393) | 立刻返回，寬限期後再執行指定的函式 |

`call_rcu` 適合只需要釋放記憶體的情況。更簡單的 `kfree_rcu` 直接在寬限期後釋放物件。

## 為什麼正確？

設舊版本在時間 $t$ 被取代。之後開始的讀者只會讀到新指標；在 $t$ 之前開始的讀者，其所在的處理器在讀完之前不會進入靜止狀態。所以當每顆處理器在 $t$ 之後都經過一次靜止狀態，就沒有任何讀者還持有舊指標。

寬限期**可能比實際需要的久**，但絕不會太短。RCU 用延遲換取讀取端的零成本。

## 讀太久的後果

若某顆處理器長時間不進入靜止狀態，寬限期就不能結束，待釋放的記憶體不斷累積。核心在預設 21 秒後會印出 `rcu: INFO: … detected stall` 之類的警告，並附上卡住的堆疊。

# 程式實作 {#implementation level=5}

## 模擬樹狀回報

`fanout` 是每個節點的子節點數。`report` 回傳這次往上走了幾層；寬限期完成時 `done` 為真：

```python
class GracePeriod:
    def __init__(self, cpus, fanout):
        self.fanout, self.levels = fanout, []
        n = cpus
        while True:                              # 由葉到根，每個節點記著尚未回報的子節點
            nodes = -(-n // fanout)
            self.levels.append([set(range(i * fanout, min(n, (i + 1) * fanout))) for i in range(nodes)])
            if nodes == 1:
                break
            n = nodes
        self.done = False

    def report(self, child):
        """清掉自己的位元；整個節點都清空才往上"""
        for depth, level in enumerate(self.levels, 1):
            node = child // self.fanout
            level[node].discard(child)
            if level[node]:
                return depth
            child = node
        self.done = True
        return depth

def climb(cpus, fanout, order):
    gp = GracePeriod(cpus, fanout)
    return [[gp.report(c) for c in order], gp.done]
```

```javascript
class GracePeriod {
  constructor(cpus, fanout) {
    this.fanout = fanout; this.levels = []; this.done = false
    let n = cpus
    for (;;) {                                   // 由葉到根，每個節點記著尚未回報的子節點
      const level = Array.from({ length: Math.ceil(n / fanout) }, () => new Set())
      for (let i = 0; i < n; i++) level[Math.floor(i / fanout)].add(i)
      this.levels.push(level)
      if (level.length === 1) break
      n = level.length
    }
  }

  // 清掉自己的位元；整個節點都清空才往上
  report(child) {
    let depth = 0
    for (const level of this.levels) {
      depth++
      const node = Math.floor(child / this.fanout)
      level[node].delete(child)
      if (level[node].size) return depth
      child = node
    }
    this.done = true
    return depth
  }
}

function climb(cpus, fanout, order) {
  const gp = new GracePeriod(cpus, fanout)
  return [order.map((c) => gp.report(c)), gp.done]
}
```

八顆處理器、每節點兩個子節點時，八次回報共碰到 8 + 4 + 2 + 1 = 15 個節點，而不是每次都從葉走到根。

## 常見錯誤

1. **在讀取區段中睡覺。** 一般 RCU 不允許；需要睡覺時使用 SRCU。
2. **離開讀取區段後繼續使用指標。** 若要留著用，必須先增加參考計數。
3. **以為 RCU 可以取代寫者之間的鎖。** 兩個寫者同時複製再發布，其中一次修改會遺失。

# 延伸學習 {#beyond level=6}

## RCU 的家族

| 種類 | 差別 |
| --- | --- |
| SRCU | 讀者可以睡覺，每個使用者有自己的範圍 |
| Tasks RCU | 等到每個工作都自願讓出過處理器，用於移除被追蹤程式碼的跳板 |
| 加速寬限期 | 用處理器間中斷催促，較快但打擾較大 |

## 在哪裡會遇到？

- [[linux-vfs|路徑查找]]先以 RCU 走完整條路徑，失敗才上鎖重走。
- [[linux-page-fault|分頁錯誤]]以 RCU 找到對應的 VMA。
- [[linux-ftrace|追蹤點]]更換處理函式清單時，以 RCU 保護正在執行的舊清單。
