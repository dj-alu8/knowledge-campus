---
id: linux-locking
slug: linux-locking
title: "Linux：自旋鎖與互斥鎖"
englishTitle: "Linux: Spinlocks and Mutexes"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-concurrency]
tags: ["Linux","自旋鎖","互斥鎖","MCS","qspinlock"]
difficulty: advanced
summary: "讀 v7.4 的 qspinlock 與 mutex：四個位元組如何容納鎖與排隊資訊，以及互斥鎖為什麼先自旋、再睡覺。"
coreIdea: "沒人搶時只花一次原子操作；有人搶時，讓每個等待者盯著自己的變數，而不是搶同一條快取線。"
cover: { motif: mst/forest, palette: terracotta }
metadata:
  constraints: ["自旋鎖持有期間不能睡覺","互斥鎖不能在中斷中使用","開啟 PREEMPT_RT 時兩者的實作會改變"]
  applications: ["保護執行佇列與各種清單","檔案系統與驅動程式的長臨界區","理解高核心數機器上的效能瓶頸"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: synchronization, note: "臨界區與互斥的概念" }
  - { type: prerequisite, targetId: linux-kernel, note: "原始碼的整體位置" }
  - { type: used-by, targetId: linux-scheduler, note: "執行佇列由自旋鎖保護" }
  - { type: related, targetId: linux-rcu, note: "讀多寫少時的另一種選擇" }
  - { type: related, targetId: linux-interrupts, note: "中斷會與程式搶同一把鎖" }
  - { type: related, targetId: deadlock, note: "用固定順序取得鎖來避免" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Algorithms for Scalable Synchronization on Shared-Memory Multiprocessors", authors: "John M. Mellor-Crummey, Michael L. Scott", year: 1991, source: "ACM Transactions on Computer Systems 9(1), 21–65", url: "https://doi.org/10.1145/103727.103729", verified: true }
  - { title: "Solution of a Problem in Concurrent Programming Control", authors: "Edsger W. Dijkstra", year: 1965, source: "Communications of the ACM 8(9), 569", url: "https://doi.org/10.1145/365559.365617", verified: true }
  - { title: "Lock types and their rules", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/locking/locktypes.html", verified: true }
  - { title: "Generic Mutex Subsystem", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/locking/mutex-design.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

核心有很多把鎖，但最常用的只有兩種：

| | 自旋鎖 `spinlock_t` | 互斥鎖 `struct mutex` |
| --- | --- | --- |
| 拿不到時 | 原地打轉 | 先轉一下，再去睡覺 |
| 持有時能睡嗎？ | 不能 | 能 |
| 能在中斷中用嗎？ | 能 | 不能 |
| 適合 | 很短的臨界區 | 較長、可能等待 I/O 的臨界區 |

## 沒人搶的時候

兩者都只做一次「如果是 0 就換成我」的原子操作。大多數時候鎖沒有人搶，所以這條路必須極快。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像一間只能一個人用的房間。

**最簡單的自旋鎖**：所有人擠在門口，一直轉門把。每轉一次都會打擾別人，人越多越慢，而且誰搶到全看運氣。

**排隊的自旋鎖（MCS）**：每個人拿一張椅子坐下，並記住下一位是誰。離開的人只要拍一下**下一位**的肩膀。每個人只看自己的椅子，互不打擾，順序也公平。

**互斥鎖**：先看看房裡的人是不是正忙著（他還在處理器上執行）。如果是，很快就會出來，站著等就好；如果他自己也睡著了，就登記名字去睡，輪到時有人叫醒你。

## 為什麼擠在門口會慢？

處理器以快取線為單位取得資料。寫入前必須獨占整條線，所以很多處理器同時改同一個變數時，這條線會不停地在它們之間搬移。

# 運作原理 {#how-it-works level=3}

## qspinlock：四個位元組

整把鎖只有 32 位元，卻要放得下鎖與佇列：

| 位元 | 內容 |
| --- | --- |
| 0–7 | 是否鎖住 |
| 8–15 | 是否有**一位**候補（pending） |
| 16–17 | 隊尾使用該處理器的第幾個節點 |
| 18–31 | 隊尾是哪一顆處理器（加 1） |

快速路徑只有一次比較並交換：

```c
/* include/asm-generic/qspinlock.h:108 · Linux v7.4 · GPL-2.0 */
static __always_inline void queued_spin_lock(struct qspinlock *lock)
{
	int val = 0;

	if (likely(atomic_try_cmpxchg_acquire(&lock->val, &val, _Q_LOCKED_VAL)))
		return;

	queued_spin_lock_slowpath(lock, val);
}
```

失敗後進入 [`queued_spin_lock_slowpath`](https://elixir.bootlin.com/linux/v7.4/source/kernel/locking/qspinlock.c#L152)：

1. **只有一人持有、沒人等** → 設定 pending，盯著鎖等它放開，不必排隊。
2. **已經有候補** → 使用這顆處理器專屬的節點，把自己換到隊尾，再接到前一位後面。
3. **在自己的節點上打轉**，直到前一位通知。
4. 到了隊首 → 等鎖與 pending 都清空，取得鎖，並通知下一位。

## mutex：三段式

[`mutex_lock`](https://elixir.bootlin.com/linux/v7.4/source/kernel/locking/mutex.c#L314) 的快速路徑把 `owner` 從 0 換成目前工作的指標：

```c
/* kernel/locking/mutex.c:153 · Linux v7.4 · GPL-2.0 */
	unsigned long curr = (unsigned long)current;
	unsigned long zero = 0UL;
/* … */
	if (atomic_long_try_cmpxchg_acquire(&lock->owner, &zero, curr))
		return true;
```

失敗後先走 [`mutex_optimistic_spin`](https://elixir.bootlin.com/linux/v7.4/source/kernel/locking/mutex.c#L474)：只要持有者還在某顆處理器上執行，就在原地等待；持有者若不在執行，或自己需要讓出處理器，就放棄自旋，排進等待清單睡覺。

# 深入分析 {#deep-dive level=4}

## 為什麼每顆處理器只要四個節點？

一顆處理器最多同時在四種情境中等待自旋鎖：一般工作、軟中斷、硬中斷、不可遮罩中斷。持有或等待自旋鎖時不會切換工作，所以每種情境最多一個節點。原始碼仍準備了後備方案：萬一超過四層，就退回直接在鎖上自旋。

## 把旗標藏在指標裡

`task_struct` 的位址有對齊，最低的幾個位元一定是 0，mutex 便拿來放旗標：

```c
/* kernel/locking/mutex.h:33 · Linux v7.4 · GPL-2.0 */
#define MUTEX_FLAG_WAITERS	0x01
#define MUTEX_FLAG_HANDOFF	0x02
#define MUTEX_FLAG_PICKUP	0x04
```

- `WAITERS`：有人在睡，解鎖時必須叫醒他。
- `HANDOFF`：解鎖時把鎖直接交給隊首，不讓別人插隊。
- `PICKUP`：鎖已經指定給某人，等他來領。

樂觀自旋的人會比睡覺的人更容易搶到鎖，這對吞吐量有利，但可能讓睡著的人一直輪不到。`HANDOFF` 就是用來保證他終究會拿到。

## 與中斷搶鎖

若工作握著自旋鎖時被中斷，而中斷處理函式也要同一把鎖，就會永遠等下去。因此與硬中斷共用的鎖要用 `spin_lock_irqsave`，先關閉本機中斷。

## 即時核心

開啟 `PREEMPT_RT` 後，`spinlock_t` 會改成可以睡覺、有優先權繼承的鎖；真正需要打轉的地方才使用 `raw_spinlock_t`。

# 程式實作 {#implementation level=5}

## 模擬 qspinlock 的狀態變化

以 `(隊尾, 候補, 鎖住)` 表示，依序讓處理器取得或釋放鎖，回傳每次取得鎖的處理器：

```python
class QSpinLock:
    def __init__(self):
        self.locked, self.pending, self.queue = None, None, []
        self.trace = []                      # 每一步的 (隊尾, 候補, 鎖住)

    def lock(self, cpu):
        if self.locked is None and self.pending is None and not self.queue:
            self.locked = cpu                # 快速路徑
        elif self.pending is None and not self.queue:
            self.pending = cpu               # 唯一的候補
        else:
            self.queue.append(cpu)           # 排進 MCS 佇列
        self.note()

    def unlock(self):
        if self.pending is not None:         # 候補先於佇列
            self.locked, self.pending = self.pending, None
        else:
            self.locked = self.queue.pop(0) if self.queue else None
        self.note()
        return self.locked

    def note(self):
        tail = self.queue[-1] if self.queue else None
        self.trace.append([tail, self.pending is not None, self.locked is not None])

def demo():
    q = QSpinLock()
    for cpu in "ABCD":
        q.lock(cpu)
    return [[q.unlock() for _ in range(4)], q.trace[:4]]
```

```javascript
class QSpinLock {
  locked = null; pending = null; queue = []
  trace = []                                 // 每一步的 (隊尾, 候補, 鎖住)

  lock(cpu) {
    if (this.locked === null && this.pending === null && !this.queue.length) {
      this.locked = cpu                      // 快速路徑
    } else if (this.pending === null && !this.queue.length) {
      this.pending = cpu                     // 唯一的候補
    } else {
      this.queue.push(cpu)                   // 排進 MCS 佇列
    }
    this.note()
  }

  unlock() {
    if (this.pending !== null) {             // 候補先於佇列
      this.locked = this.pending
      this.pending = null
    } else {
      this.locked = this.queue.shift() ?? null
    }
    this.note()
    return this.locked
  }

  note() {
    this.trace.push([this.queue.at(-1) ?? null, this.pending !== null, this.locked !== null])
  }
}

function demo() {
  const q = new QSpinLock()
  for (const cpu of 'ABCD') q.lock(cpu)
  return [[1, 2, 3, 4].map(() => q.unlock()), q.trace.slice(0, 4)]
}
```

第一位等待者用 pending，第二位起才排進佇列。真實的核心用原子操作完成每一步，這裡依序執行，只呈現狀態如何改變。

## 常見錯誤

1. **握著自旋鎖時呼叫可能睡覺的函式**，例如以 `GFP_KERNEL` 配置記憶體。
2. **以不同順序取得兩把鎖。** 開啟 `CONFIG_PROVE_LOCKING` 後，lockdep 可以在真正死結之前就報告。
3. **由別的工作解開 mutex。** mutex 規定誰鎖誰解，需要跨工作通知時應該用 completion。

# 延伸學習 {#beyond level=6}

## 還有哪些鎖？

| 鎖 | 特性 |
| --- | --- |
| `rw_semaphore` | 多個讀者或一個寫者，可以睡覺 |
| `seqlock` | 讀者不上鎖，若期間有人寫入就重讀 |
| `percpu_rw_semaphore` | 讀取極快，寫入極慢 |
| [[linux-rcu|RCU]] | 讀者幾乎沒有成本 |

## 觀察

`perf lock contention` 可以列出競爭最嚴重的鎖。改善的順序通常是：縮短臨界區、把一把鎖拆成多把、改成每顆處理器各自的資料，最後才考慮更複雜的鎖。
