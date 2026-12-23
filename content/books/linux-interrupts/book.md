---
id: linux-interrupts
slug: linux-interrupts
title: "Linux：中斷、軟中斷與工作佇列"
englishTitle: "Linux: Interrupts, Softirqs and Workqueues"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-concurrency]
tags: ["Linux","中斷","softirq","workqueue","下半部"]
difficulty: intermediate
summary: "讀 v7.4 如何從一個硬體中斷走到驅動程式的處理函式，以及核心怎麼把剩下的工作延後，又不讓延後的工作霸占處理器。"
coreIdea: "中斷處理只做非做不可的事，其餘依急迫程度交給軟中斷、中斷執行緒或工作佇列。"
cover: { motif: shortest-path/relax, palette: mustard }
metadata:
  constraints: ["硬中斷與軟中斷中不能睡覺","同一種軟中斷可以在多顆處理器上同時執行"]
  applications: ["網路卡與磁碟驅動程式","計時器","觀察 /proc/interrupts 與 /proc/softirqs"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-kernel, note: "核心的整體位置" }
  - { type: prerequisite, targetId: process-and-thread, note: "情境切換的概念" }
  - { type: used-by, targetId: linux-network-receive, note: "封包接收在 NET_RX 軟中斷中進行" }
  - { type: related, targetId: linux-locking, note: "與中斷共用資料時要關閉中斷" }
  - { type: related, targetId: linux-scheduler, note: "ksoftirqd 與工作執行緒由排程器管理" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Linux generic IRQ handling", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/core-api/genericirq.html", verified: true }
  - { title: "Workqueue", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/core-api/workqueue.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

硬體有事要說時，會打斷處理器正在做的事，這就是**中斷**。中斷處理期間，同一顆處理器上的其他中斷通常被關閉，所以處理得越久，系統反應越差。

解法是把工作拆成兩半：**上半部**立刻做最少的事，**下半部**稍後再做其餘部分。

## 四種執行方式

| 方式 | 在哪裡執行 | 能睡覺嗎？ | 例子 |
| --- | --- | :-: | --- |
| 硬中斷 | 打斷目前工作 | 否 | 確認網路卡收到了 |
| 軟中斷 | 硬中斷結束時，或 `ksoftirqd` | 否 | 處理一批封包 |
| 中斷執行緒 | 專用的核心執行緒 | 是 | 透過慢速匯流排讀取感測器 |
| 工作佇列 | 共用的核心執行緒 | 是 | 寫回檔案系統的資料 |

# 建立直覺 {#intuition level=2}

## 生活化比喻

診所的電話響了（硬中斷）。護理師先接起來、記下重點就掛斷，否則其他電話打不進來。

- 記下的事若很急，掛上電話後馬上處理（軟中斷）。
- 如果一直有急事，處理了一會兒還沒完，就請專人接手（`ksoftirqd`），讓診間能繼續看診。
- 需要等待回覆的事，交給後勤人員（工作佇列）。他們等待時會有另一位補上，工作不會停下來。

## 十種軟中斷

軟中斷的種類固定，編號越小越先處理：

| 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| HI | TIMER | NET_TX | NET_RX | BLOCK | IRQ_POLL | TASKLET | SCHED | HRTIMER | RCU |

一般驅動程式不能新增種類，要用上層的機制，例如 NAPI 或工作佇列。

# 運作原理 {#how-it-works level=3}

## 從硬體到處理函式

1. 處理器依中斷向量跳到 [`common_interrupt`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/irq.c#L273)。
2. 以每顆處理器自己的 `vector_irq` 表，把向量換成 `irq_desc`。
3. 呼叫該中斷的流程處理函式，例如邊緣觸發的 [`handle_edge_irq`](https://elixir.bootlin.com/linux/v7.4/source/kernel/irq/chip.c#L827)。它負責向中斷控制器確認。
4. [`__handle_irq_event_percpu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/irq/handle.c#L185) 依序呼叫每個登記的驅動程式。共用同一條中斷線時，每個都會被問一次「是你的嗎？」

處理函式的回傳值決定下一步：

| 回傳值 | 意義 |
| --- | --- |
| `IRQ_NONE` | 不是我的 |
| `IRQ_HANDLED` | 處理完了 |
| `IRQ_WAKE_THREAD` | 請喚醒我的中斷執行緒 |

## 離開時處理軟中斷

硬中斷結束前，[`__irq_exit_rcu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/softirq.c#L767) 檢查有沒有待處理的軟中斷。[`handle_softirqs`](https://elixir.bootlin.com/linux/v7.4/source/kernel/softirq.c#L625) 的核心是這樣的迴圈：

```c
/* kernel/softirq.c:625 · Linux v7.4 · GPL-2.0 */
	while ((softirq_bit = ffs(pending))) {
/* … */
		h += softirq_bit - 1;
/* … */
		h->action();
/* … */
		h++;
		pending >>= softirq_bit;
	}
```

`h->action()` 執行期間中斷是開啟的，所以可能又產生新的軟中斷，迴圈結束後要再檢查一次。

# 深入分析 {#deep-dive level=4}

## 不讓軟中斷霸占處理器

若網路流量極大，軟中斷可能永遠處理不完。`handle_softirqs` 在三個條件同時成立時才會重來一輪：

```c
/* kernel/softirq.c:625 · Linux v7.4 · GPL-2.0 */
	local_irq_disable();

	pending = local_softirq_pending();
	if (pending) {
		if (time_before(jiffies, end) && !need_resched() &&
		    --max_restart)
			goto restart;

		wakeup_softirqd();
	}
```

時間上限是 2 毫秒，次數上限是 10。超過任何一個，或有其他工作等著執行，就喚醒 `ksoftirqd/<CPU 編號>`。它是一般優先順序的核心執行緒，由[[linux-scheduler|排程器]]公平分配時間，一般程式因此不會餓死。

## 工作佇列如何維持剛好的人數

工作函式可以睡覺。若睡覺時沒有人補上，後面的工作就會卡住；若一開始就開很多執行緒，又浪費資源。核心的判斷只有一行：

```c
/* kernel/workqueue.c:990 · Linux v7.4 · GPL-2.0 */
static bool need_more_worker(struct worker_pool *pool)
{
	return !list_empty(&pool->worklist) && !pool->nr_running;
}
```

也就是「有工作在排隊，而且沒有任何人正在執行」。工作執行緒睡覺前，排程器會呼叫 [`wq_worker_sleeping`](https://elixir.bootlin.com/linux/v7.4/source/kernel/workqueue.c#L1522)，把 `nr_running` 減一，必要時叫醒另一位。

## 名稱的變化

較新的核心把容易誤解的 `system_wq` 與 `system_unbound_wq` 換成意思明確的 `system_percpu_wq` 與 `system_dfl_wq`，舊名稱已標為棄用。需要在軟中斷情境執行的，可以用 `WQ_BH` 工作佇列，用來取代舊的 tasklet。

## 中斷執行緒

以 `request_threaded_irq` 登記時，處理函式分成兩段：第一段在硬中斷中快速確認，第二段在 `irq/<編號>-<名稱>` 執行緒中執行，見 [`irq_thread`](https://elixir.bootlin.com/linux/v7.4/source/kernel/irq/manage.c#L1251)。它使用 `SCHED_FIFO`，優先於一般程式。開啟 `PREEMPT_RT` 時，大多數中斷都會強制改成這種方式。

# 程式實作 {#implementation level=5}

## 模擬軟中斷迴圈

`raises` 說明某種軟中斷執行後又觸發哪些。回傳執行順序，以及最後是否交給 `ksoftirqd`：

```python
NAMES = "HI TIMER NET_TX NET_RX BLOCK IRQ_POLL TASKLET SCHED HRTIMER RCU".split()

def handle_softirqs(pending, raises, max_restart=10):
    ran = []
    while pending:
        batch, pending = pending, set()          # 先清空，再開中斷執行
        for name in NAMES:                       # 編號小的先
            if name in batch:
                ran.append(name)
                pending |= set(raises.get(name, []))
        max_restart -= 1
        if pending and max_restart == 0:
            return [ran, True]                   # 交給 ksoftirqd
    return [ran, False]
```

```javascript
const NAMES = 'HI TIMER NET_TX NET_RX BLOCK IRQ_POLL TASKLET SCHED HRTIMER RCU'.split(' ')

function handleSoftirqs(pending, raises, maxRestart = 10) {
  const ran = []
  pending = new Set(pending)
  while (pending.size) {
    const batch = pending
    pending = new Set()                          // 先清空，再開中斷執行
    for (const name of NAMES) {                  // 編號小的先
      if (!batch.has(name)) continue
      ran.push(name)
      for (const next of raises[name] ?? []) pending.add(next)
    }
    if (pending.size && --maxRestart === 0) return [ran, true]   // 交給 ksoftirqd
  }
  return [ran, false]
}
```

自己觸發自己的軟中斷最多執行十輪，剩下的就交出去。這裡只模擬次數上限，沒有模擬時間與重新排程。

## 常見錯誤

1. **在硬中斷中做太多事。** 其他中斷會延遲，甚至遺失。
2. **以為同一種軟中斷不會同時執行。** 它可能在每顆處理器上各有一份，共用資料仍需保護。
3. **看到 `ksoftirqd` 很忙就想關掉它。** 它忙代表軟中斷太多，應該找出來源，通常是網路流量集中在同一顆處理器。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/interrupts`：每條中斷線在每顆處理器上發生幾次。
- `/proc/softirqs`：每種軟中斷的次數。
- `/proc/irq/<編號>/smp_affinity`：這條中斷可以送到哪些處理器。

## 接下來可以讀什麼？

- 軟中斷最重要的使用者：[[linux-network-receive|封包接收]]。
- 如何量測中斷花了多久：[[linux-ftrace|ftrace 與追蹤點]]。
