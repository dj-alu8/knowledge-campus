---
id: linux-cfs
slug: linux-cfs
title: "Linux：CFS 完全公平排程器"
englishTitle: "Linux: The Completely Fair Scheduler (CFS)"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-core]
tags: ["Linux","CFS","公平排程","vruntime","紅黑樹"]
difficulty: advanced
summary: "CFS 是 Linux 2.6.23 到 6.5 的預設排程器。讀 v6.5 的 kernel/sched/fair.c，看它如何分配時間、如何照顧剛睡醒的工作，以及為什麼被 EEVDF 取代。"
coreIdea: "替每個工作記一本依權重換算的時間帳，永遠讓用得最少的人先執行。"
cover: { motif: sorting/heap, palette: sky }
metadata:
  constraints: ["原始碼以 v6.5 為準，6.6 起挑選規則已改為 EEVDF","只談單一處理器，不含負載平衡與群組排程"]
  applications: ["理解 6.5 以前的核心","讀懂教材與舊文件中的排程參數","對照 EEVDF 改變了什麼"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: cpu-scheduling, note: "輪轉與回應時間的概念" }
  - { type: improvement, targetId: linux-scheduler, note: "6.6 起以 EEVDF 取代挑選規則" }
  - { type: related, targetId: binary-search-tree, note: "工作依 vruntime 排在紅黑樹中" }
  - { type: related, targetId: linux-process, note: "被排程的對象 task_struct" }
  - { type: related, targetId: linux-cgroups, note: "以群組為單位分配時間" }
references:
  - { title: "Linux kernel source tree, v6.5", authors: "Linus Torvalds and the Linux kernel contributors", year: 2023, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v6.5", verified: true }
  - { title: "CFS Scheduler", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/scheduler/sched-design-CFS.html", verified: true }
  - { title: "Scheduler Nice Design", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/scheduler/sched-nice-design.html", verified: true }
  - { title: "[patch] Modular Scheduler Core and Completely Fair Scheduler [CFS]", authors: "Ingo Molnar", year: 2007, source: "LWN.net", url: "https://lwn.net/Articles/230501/", verified: true }
  - { title: "An EEVDF CPU scheduler for Linux", authors: "Jonathan Corbet", year: 2023, source: "LWN.net", url: "https://lwn.net/Articles/925371/", verified: true }
visualization: { pluginId: cfs, chapterId: how-it-works }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**CFS**（Completely Fair Scheduler）由 Ingo Molnar 在 2007 年提出，自 2.6.23 起成為 Linux 的預設排程器，直到 6.6 版改用 [[linux-scheduler|EEVDF]]。

它的規則只有一句話：**選用掉時間最少的工作。**

「用掉的時間」稱為 **vruntime**，會依權重換算。工作依它排在一棵紅黑樹中，最左邊的就是下一個。

> 這本書的原始碼取自 **v6.5**，是最後一個使用 CFS 規則的版本。其他 Linux 書籍以 v7.4 為準。

## 簡單範例

三個權重相同的工作都想一直執行，每格是一次時鐘中斷：

| 時間 | 0–2 | 3–5 | 6–8 | 9–11 |
| --- | :-: | :-: | :-: | :-: |
| 執行 | A | B | C | A |

每個人輪流得到三分之一。

# 建立直覺 {#intuition level=2}

## 理想中的處理器

假設有一顆能同時執行所有工作的處理器：兩個工作時，各以一半的速度前進。這樣任何時刻都完全公平。

真正的處理器一次只能執行一個，所以總有人超前、有人落後。CFS 做的事，就是不斷讓最落後的人追上。

## 權重：帳記得快或慢

nice 值高的工作並不是被排在後面，而是**帳記得比較快**：

| 工作 | 權重 | 執行 1 毫秒，vruntime 增加 |
| --- | :-: | :-: |
| nice 0 | 1024 | 1 毫秒 |
| nice 5 | 335 | 約 3.06 毫秒 |
| nice −5 | 3121 | 約 0.33 毫秒 |

它的 vruntime 很快就超過別人，於是比較少輪到。

## 沒有固定的時間片

傳統的輪轉給每人固定長度。CFS 反過來：先定一段**週期**，希望每個人在週期內都輪到一次，再依權重切分。工作越多，每人分到的越短。

# 運作原理 {#how-it-works level=3}

## 記帳

```c
/* kernel/sched/fair.c:897 · Linux v6.5 · GPL-2.0 */
	curr->vruntime += calc_delta_fair(delta_exec, curr);
	update_min_vruntime(cfs_rq);
```

$\Delta v = \Delta t \times \dfrac{1024}{w}$。同時更新的 `min_vruntime` 是整個佇列的進度，只會前進不會後退。

## 週期與理想時間

```c
/* kernel/sched/fair.c:725 · Linux v6.5 · GPL-2.0 */
	if (unlikely(nr_running > sched_nr_latency))
		return nr_running * sysctl_sched_min_granularity;
	else
		return sysctl_sched_latency;
```

預設週期為 6 毫秒，每人最少 0.75 毫秒；超過 8 個工作時，週期會跟著拉長。兩個數值還會依處理器數量放大，8 顆以上是 4 倍，也就是 24 與 3 毫秒。

[`sched_slice`](https://elixir.bootlin.com/linux/v6.5/source/kernel/sched/fair.c#L741) 再依權重切分：

$$
\text{ideal}_i = \max\left(\text{period} \times \frac{w_i}{\sum_j w_j},\; 0.75\,\text{ms}\right)
$$

## 每次時鐘中斷：該換人了嗎？

```c
/* kernel/sched/fair.c:4993 · Linux v6.5 · GPL-2.0 */
	ideal_runtime = min_t(u64, sched_slice(cfs_rq, curr), sysctl_sched_latency);

	delta_exec = curr->sum_exec_runtime - curr->prev_sum_exec_runtime;
	if (delta_exec > ideal_runtime) {
		resched_curr(rq_of(cfs_rq));
```

後面還有第二個條件：若目前工作的 vruntime 比最左邊的多出超過一個理想時間，也要換人。

## 換人：拿最左邊的

```c
/* kernel/sched/fair.c:5084 · Linux v6.5 · GPL-2.0 */
	if (!left || (curr && entity_before(curr, left)))
		left = curr;

	se = left; /* ideally we run the leftmost entity */
```

核心另外記住最左邊的節點，所以查看是 $O(1)$；把工作放回樹中是 $O(\log n)$。

下方的互動示範用同一組工作，先後執行 CFS 與 EEVDF。

# 深入分析 {#deep-dive level=4}

## 剛睡醒的工作放在哪裡？

一個睡了一小時的工作，vruntime 遠遠落後。若照單全收，它會獨占處理器很久。[`place_entity`](https://elixir.bootlin.com/linux/v6.5/source/kernel/sched/fair.c#L4732) 因此把它拉到佇列進度附近，只留一點優惠：

```c
/* kernel/sched/fair.c:4732 · Linux v6.5 · GPL-2.0 */
		if (sched_feat(GENTLE_FAIR_SLEEPERS))
			thresh >>= 1;

		vruntime -= thresh;
/* … */
		se->vruntime = max_vruntime(se->vruntime, vruntime);
```

優惠是半個週期：

$$
v = \max\left(v_{\text{old}},\; v_{\min} - \tfrac{1}{2}\,\text{latency}\right)
$$

取最大值是為了避免靠小睡得利：原本就超前的工作，睡一下並不會變少。

## 喚醒搶占

醒來的工作不一定能立刻執行。[`wakeup_preempt_entity`](https://elixir.bootlin.com/linux/v6.5/source/kernel/sched/fair.c#L7885) 比較雙方的差距：

```c
/* kernel/sched/fair.c:7885 · Linux v6.5 · GPL-2.0 */
	s64 gran, vdiff = curr->vruntime - se->vruntime;

	if (vdiff <= 0)
		return -1;

	gran = wakeup_gran(se);
	if (vdiff > gran)
		return 1;
```

差距超過 1 毫秒（同樣會依權重與處理器數量調整）才打斷，以免切換過於頻繁。等待鍵盤或網路的程式通常落後夠多，所以反應很快。

## 為什麼被取代？

以上規則能保證公平，卻沒有地方表達「**我要的時間不多，但要快點輪到**」。想要低延遲，只能提高權重，而那也會拿走更多時間。

睡醒優惠與喚醒搶占正是為了彌補這一點的經驗規則，效果隨工作型態而變。

| | CFS（v6.5） | EEVDF（v7.4） |
| --- | --- | --- |
| 樹的順序 | vruntime | 虛擬期限 |
| 選誰 | vruntime 最小 | 合格者中期限最早 |
| 每次執行多久 | 週期依權重切分 | 工作自己的時間片 |
| 要求快點輪到 | 無法直接表達 | 要求較短的時間片 |
| 睡醒之後 | 給半個週期的優惠 | 保留睡前的落後量 |

相同的部分也很多：vruntime、權重表、紅黑樹與 `cfs_rq` 都沿用至今。

# 程式實作 {#implementation level=5}

## 模擬 CFS

一格代表一次時鐘中斷，週期以格為單位。`cfs` 回傳每一格執行的工作編號；`place` 與 `preempts` 是睡醒時的兩條規則，單位是毫秒：

```python
NICE_0 = 1024

def cfs(weights, ticks, period=8):
    ran = [0] * len(weights)
    v = lambda i: ran[i] * NICE_0 / weights[i]              # vruntime
    tree = list(range(len(weights)))                        # 依 v 排序
    out = []
    while len(out) < ticks:
        now = tree.pop(0)                                   # 最左邊
        ideal = max(1, period * weights[now] / sum(weights))
        used = 0
        while len(out) < ticks:
            ran[now] += 1
            used += 1
            out.append(now)
            if used >= ideal or (tree and v(now) - v(tree[0]) > ideal):
                break
        tree.append(now)
        tree.sort(key=v)                                    # 相同時先放入的在前
    return out

def place(old, min_vruntime, latency=6):                    # 睡醒
    return max(old, min_vruntime - latency / 2)

def preempts(current, woken, weight=NICE_0, granularity=1):
    return current - woken > granularity * NICE_0 / weight
```

```javascript
const NICE_0 = 1024

function cfs(weights, ticks, period = 8) {
  const ran = weights.map(() => 0)
  const v = (i) => ran[i] * NICE_0 / weights[i]             // vruntime
  const total = weights.reduce((a, b) => a + b, 0)
  const tree = weights.map((_, i) => i)                     // 依 v 排序
  const out = []
  while (out.length < ticks) {
    const now = tree.shift()                                // 最左邊
    const ideal = Math.max(1, period * weights[now] / total)
    for (let used = 1; out.length < ticks; used++) {
      ran[now]++
      out.push(now)
      if (used >= ideal || (tree.length && v(now) - v(tree[0]) > ideal)) break
    }
    tree.push(now)
    tree.sort((a, b) => v(a) - v(b))                        // 相同時先放入的在前
  }
  return out
}

function place(old, minVruntime, latency = 6) {             // 睡醒
  return Math.max(old, minVruntime - latency / 2)
}

function preempts(current, woken, weight = NICE_0, granularity = 1) {
  return current - woken > granularity * NICE_0 / weight
}
```

這裡省略了群組排程、夥伴提示（`next`、`last`、`skip`）與處理器數量的放大。核心用紅黑樹取代這裡的逐一比較。

## 常見錯誤

1. **以為 CFS 有固定的時間片。** 長度隨工作數量與權重改變。
2. **以為 vruntime 是實際時間。** 只有 nice 0 時兩者才相同。
3. **在 6.6 以後的核心尋找 `sched_latency` 或 `wakeup_granularity`。** 這些參數已經隨 CFS 規則移除。
4. **看到 `cfs_rq` 就以為仍在使用 CFS。** v7.4 保留了名稱，挑選規則已經不同。

# 延伸學習 {#beyond level=6}

## 我的核心用的是哪一個？

執行 `uname -r` 查看版本：6.5 以前是 CFS，6.6 以後是 EEVDF。發行版可能自行移植修改，仍以它的說明為準。

## 接下來可以讀什麼？

- 取代它的規則：[[linux-scheduler|EEVDF 排程器]]。
- 更基本的排程方法：[[cpu-scheduling|CPU 排程]]。
- 讓一整組工作共用一份時間：[[linux-cgroups|cgroup]]。
