---
id: linux-scheduler
slug: linux-scheduler
title: "Linux：EEVDF 排程器"
englishTitle: "Linux: The EEVDF Scheduler"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-core]
tags: ["Linux","EEVDF","公平排程","vruntime","sched_ext"]
difficulty: advanced
summary: "讀 v7.4 的 kernel/sched，看排程類別如何分層、EEVDF 如何以落後量與虛擬期限決定下一個工作，以及 nice 值如何變成權重。"
coreIdea: "先排除已經用超過自己份額的工作，再從剩下的裡面挑虛擬期限最早的。"
cover: { motif: gears, palette: mustard }
metadata:
  constraints: ["只決定單一處理器上的順序，跨處理器另由負載平衡處理","公平指長期比例，不保證即時期限"]
  applications: ["桌面與伺服器的預設排程","以 nice 與 cgroup 調整比例","為延遲敏感的程式設定較短的時間片"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: cpu-scheduling, note: "排程的基本方法與指標" }
  - { type: derived-from, targetId: linux-cfs, note: "沿用它的 vruntime、權重與紅黑樹" }
  - { type: prerequisite, targetId: linux-process, note: "被排程的對象 task_struct" }
  - { type: related, targetId: binary-search-tree, note: "可執行的工作放在紅黑樹中" }
  - { type: related, targetId: linux-cgroups, note: "cpu.max 限制一組工作的用量" }
  - { type: related, targetId: linux-ebpf, note: "sched_ext 讓排程器以 BPF 撰寫" }
  - { type: related, targetId: linux-locking, note: "握著鎖的工作若排不到，會拖住別人" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "EEVDF Scheduler", authors: "The Linux Kernel documentation", year: 2025, source: "kernel.org", url: "https://docs.kernel.org/scheduler/sched-eevdf.html", verified: true }
  - { title: "An EEVDF CPU scheduler for Linux", authors: "Jonathan Corbet", year: 2023, source: "LWN.net", url: "https://lwn.net/Articles/925371/", verified: true }
  - { title: "Extensible Scheduler Class", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/scheduler/sched-ext.html", verified: true }
visualization: { pluginId: eevdf, chapterId: how-it-works }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

每顆處理器都有自己的執行佇列。需要換人時，[`__schedule`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/core.c#L7253) 挑出下一個工作並切換過去。一般程式使用的規則稱為 **EEVDF**（最早合格虛擬期限優先），自 6.6 版起逐步取代 [[linux-cfs|CFS]]。

## 兩個問題

1. **誰有資格？** 用掉的時間還沒超過應得份額的工作。
2. **有資格的裡面選誰？** 虛擬期限最早的。

第一條保證公平，第二條照顧反應速度：要求的時間片越短，期限越早，就越快輪到。

## 簡單範例

A 每次要 3 單位，B 每次要 1 單位，權重相同：

| 次序 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| 執行 | B | A | B | B | B | A |

B 反應快，但並沒有因此得到比較多時間。

# 建立直覺 {#intuition level=2}

## 生活化比喻

幾個人輪流用一台影印機，每人有一本帳：

- **虛擬執行時間（vruntime）**：你用掉多少。權重越高，帳記得越慢。
- **平均進度 V**：所有人帳本的加權平均。
- **落後量（lag）**：V 減掉你的進度。正的表示大家欠你，負的表示你用超前了。

超前的人先等等。沒超前的人之中，只印一頁的先印，因為他的「印完期限」最早。

## 不同等級的隊伍

一般程式之外還有更急的工作。Linux 把它們分成**排程類別**，由高到低：

| 順序 | 類別 | 用途 |
| :-: | --- | --- |
| 1 | `stop` | 停住整顆處理器的內部工作 |
| 2 | `dl` | 有明確期限的工作（`SCHED_DEADLINE`） |
| 3 | `rt` | 固定優先順序的即時工作（`SCHED_FIFO`、`SCHED_RR`） |
| 4 | `fair` | 一般程式，使用 EEVDF |
| 5 | `ext` | 以 BPF 撰寫的排程器 |
| 6 | `idle` | 沒有事做 |

高的類別只要有工作，就不會輪到低的。

# 運作原理 {#how-it-works level=3}

## 執行中：記帳

```c
/* kernel/sched/fair.c:2174 · Linux v7.4 · GPL-2.0 */
	curr->vruntime += calc_delta_fair(delta_exec, curr);
	resched = update_deadline(cfs_rq, curr);
```

`calc_delta_fair` 把實際時間換成虛擬時間：$\Delta v = \Delta t \times \dfrac{1024}{w}$，其中 1024 是 nice 0 的權重。

## 用完時間片：訂新的期限

[`update_deadline`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L1234) 在進度追上期限時設定下一個：

$$
d_i = v_i + \frac{r_i}{w_i}
$$

$r_i$ 是要求的時間片，沒有特別指定時使用 [`sysctl_sched_base_slice`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L85)，基準值為 0.7 毫秒，實際值會隨處理器數量放大。

## 換人：在樹中尋找

合格的條件是 $v_i \le V$。[`pick_eevdf`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L1132) 要在所有合格的工作裡找期限最早的：

```c
/* kernel/sched/fair.c:1132 · Linux v7.4 · GPL-2.0 */
	while (node) {
		struct rb_node *left = node->rb_left;
/* … */
		if (left && vruntime_eligible(cfs_rq,
					__node_2_se(left)->min_vruntime)) {
			node = left;
			continue;
		}

		se = __node_2_se(node);
/* … */
		if (entity_eligible(cfs_rq, se)) {
			best = se;
			break;
		}

		node = node->rb_right;
	}
```

紅黑樹依期限排序，每個節點另外記錄**子樹中最小的 vruntime**。只要左子樹的最小值合格，左邊一定有更早的合格者，所以每一步都能排除一半，時間是 $O(\log n)$。

下方的互動示範可以改變權重與時間片。

# 深入分析 {#deep-dive level=4}

## 不用除法就能判斷合格

$V$ 是加權平均，直接計算需要除法，而且會有捨入誤差。[`vruntime_eligible`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L918) 改成比較

$$
\sum_j w_j (v_j - v_0) \;\ge\; (v_i - v_0) \sum_j w_j
$$

兩邊都是整數。$v_0$ 是一個靠近平均的參考點，用來避免數值過大；在 64 位元機器上甚至用 128 位元相乘。

## nice 值與權重

[`sched_prio_to_weight`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/core.c#L10666) 是一張 40 格的表，相鄰兩級約差 1.25 倍：nice 0 是 1024，nice 5 是 335，nice −5 是 3121。所以 nice 0 與 nice 5 競爭時，時間約為 3 比 1。

## 睡覺不能抹掉欠債

若睡一下就能把負的落後量歸零，程式只要經常小睡就能占便宜。因此 `DELAY_DEQUEUE` 讓欠債的工作睡著後**仍留在佇列中**，等落後量隨時間消掉才真的移除，見 [`kernel/sched/features.h`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/features.h)。

## 不要太頻繁地打斷

若嚴格照規則，每當有人期限更早就要切換。`RUN_TO_PARITY` 讓目前的工作先跑完一段受保護的時間，減少切換；`PREEMPT_SHORT` 則允許要求更短時間片的工作打破這個保護。

## v7.4 的其他變化

- **搶占模型**：x86 等架構預設為 `PREEMPT_LAZY`，對一般工作較不急著打斷，見 [`kernel/Kconfig.preempt`](https://elixir.bootlin.com/linux/v7.4/source/kernel/Kconfig.preempt)。
- **代理執行**：`__schedule` 中的 `find_proxy_task` 讓等待 mutex 的工作把自己的執行資格借給持有者。它由 `SCHED_PROXY_EXEC` 選項控制，並非預設開啟。
- **sched_ext**：在公平類別之下多了一個類別，可以載入以 [[linux-ebpf|BPF]] 撰寫的排程器。發生錯誤時會自動退回公平排程。

# 程式實作 {#implementation level=5}

## 模擬 EEVDF

每個工作以 `(權重, 時間片)` 表示，回傳依序選中的工作編號：

```python
NICE_0 = 1024

def eevdf(tasks, picks):
    v = [0.0] * len(tasks)                                  # vruntime
    d = [r * NICE_0 / w for w, r in tasks]                  # 虛擬期限
    total = sum(w for w, _ in tasks)
    order = []
    for _ in range(picks):
        weighted = sum(w * x for (w, _), x in zip(tasks, v))
        ready = [i for i in range(len(tasks)) if v[i] * total <= weighted + 1e-6]
        i = min(ready, key=lambda i: (d[i], i))
        w, r = tasks[i]
        v[i] += r * NICE_0 / w                              # 執行完整個時間片
        d[i] = v[i] + r * NICE_0 / w
        order.append(i)
    return order
```

```javascript
const NICE_0 = 1024

function eevdf(tasks, picks) {
  const v = tasks.map(() => 0)                              // vruntime
  const d = tasks.map(([w, r]) => r * NICE_0 / w)           // 虛擬期限
  const total = tasks.reduce((s, [w]) => s + w, 0)
  const order = []
  for (let k = 0; k < picks; k++) {
    const weighted = tasks.reduce((s, [w], i) => s + w * v[i], 0)
    let best = -1
    tasks.forEach((_, i) => {
      if (v[i] * total <= weighted + 1e-6 && (best < 0 || d[i] < d[best])) best = i
    })
    const [w, r] = tasks[best]
    v[best] += r * NICE_0 / w                               // 執行完整個時間片
    d[best] = v[best] + r * NICE_0 / w
    order.push(best)
  }
  return order
}
```

這裡每次都執行完整個時間片，相當於 `RUN_TO_PARITY` 的行為，也省略了睡眠與喚醒。核心用紅黑樹取代這裡的逐一檢查。

## 常見錯誤

1. **以為 nice 是優先順序。** 它是比例。nice 19 的工作仍然會輪到，只是份額小。
2. **以為時間片短就能拿到更多時間。** 它只改變多快輪到。
3. **把 `SCHED_FIFO` 用在會長時間運算的程式。** 它屬於較高的類別，會讓一般程式幾乎排不到。

# 延伸學習 {#beyond level=6}

## 自己觀察

- `/proc/<pid>/sched` 顯示一個工作的 vruntime 與切換次數。
- `chrt`、`nice` 可以改變類別與權重；`sched_setattr` 可以指定時間片。
- `/sys/kernel/sched_ext/state` 顯示是否正在使用 BPF 排程器。

## 接下來可以讀什麼？

- 它取代的前一代排程器：[[linux-cfs|CFS]]。
- 如何限制一整組工作的用量：[[linux-cgroups|cgroup]]。
- 沒有工作可做時由誰喚醒處理器：[[linux-interrupts|中斷]]。
