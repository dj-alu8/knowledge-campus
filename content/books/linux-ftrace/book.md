---
id: linux-ftrace
slug: linux-ftrace
title: "Linux：ftrace 與追蹤點"
englishTitle: "Linux: ftrace and Tracepoints"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-tracing]
tags: ["Linux","ftrace","tracepoint","fentry","環形緩衝區"]
difficulty: advanced
summary: "讀 v7.4 的 kernel/trace：編譯器預留的位置、可以開關的追蹤點，以及讓每顆處理器不上鎖就能寫入的環形緩衝區。"
coreIdea: "平時只是一條不做事的指令；要觀察時，才在執行中把它改成呼叫。"
cover: { motif: sorting/merge, palette: mustard }
metadata:
  constraints: ["追蹤全部函式時負擔很大","緩衝區滿了會覆蓋最舊的紀錄","追蹤點只存在於開發者放置的地方"]
  applications: ["觀察核心函式的呼叫關係","找出延遲的來源","perf、trace-cmd 與 bpftrace 的事件來源"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-tracing-tools, note: "何時使用靜態事件" }
  - { type: prerequisite, targetId: linux-kernel, note: "被追蹤的函式從哪裡來" }
  - { type: used-by, targetId: linux-ebpf, note: "BPF 程式可以掛在追蹤點與 fentry" }
  - { type: related, targetId: linux-kprobes, note: "位於函式開頭的探測會改用 ftrace" }
  - { type: related, targetId: linux-rcu, note: "更換處理函式清單時保護正在執行的舊清單" }
  - { type: related, targetId: stack, note: "以堆疊配對函式的進入與返回" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "ftrace - Function Tracer", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/ftrace.html", verified: true }
  - { title: "Using the Linux Kernel Tracepoints", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/tracepoints.html", verified: true }
  - { title: "Lockless Ring Buffer Design", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/ring-buffer-design.html", verified: true }
  - { title: "Event Tracing", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/events.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

核心內建兩種追蹤設施：

- **追蹤點**（tracepoint）：開發者在重要位置放好的事件，例如「切換到另一個工作」，附有整理好的欄位。
- **ftrace**：能追蹤幾乎**每一個**核心函式的進入與返回。

兩者都只需要讀寫 `/sys/kernel/tracing` 底下的檔案，不必安裝任何工具。

## 最大的難題

核心裡有上千個追蹤點和數萬個可追蹤的函式。若每一個都要檢查「現在有人在追蹤嗎？」，就算只多一次讀取與比較，累積起來也會拖慢整個系統。

解法是：不檢查。平時放一條**什麼都不做的指令**，需要時直接改寫程式碼。

# 建立直覺 {#intuition level=2}

## 生活化比喻

一條走廊上有很多房門。若每次經過都要看門上的燈是否亮著，走路就會變慢。另一種做法：平時走廊是直的；要請人進某個房間時，才搬一塊擋板把路改道。沒有擋板時，經過的人完全不受影響，連看都不用看。

搬擋板很麻煩，但很少需要搬；走路則每秒發生幾百萬次。

## 函式開頭的五個位元組

編譯核心時，編譯器在每個函式開頭放一個對 `__fentry__` 的呼叫。開機時，核心把它們全部改成 5 位元組的 NOP，並記下所有位置：

| 狀態 | 函式開頭的內容 | 成本 |
| --- | --- | --- |
| 編譯後 | `call __fentry__` | — |
| 開機後 | 5 位元組 NOP | 幾乎為零 |
| 追蹤中 | `call` 追蹤用的跳板 | 每次一個呼叫 |

# 運作原理 {#how-it-works level=3}

## 開啟追蹤

把函式名稱寫進 `set_ftrace_filter` 後，[`ftrace_replace_code`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/ftrace.c#L203) 逐一處理記錄過的位置：

```c
/* arch/x86/kernel/ftrace.c:203 · Linux v7.4 · GPL-2.0 */
			new = ftrace_call_replace(rec->ip, ftrace_get_addr_new(rec));
			break;

		case FTRACE_UPDATE_MAKE_NOP:
			new = ftrace_nop_replace();
			break;
		}

		smp_text_poke_batch_add((void *)rec->ip, new, MCOUNT_INSN_SIZE, NULL);
```

它先確認現在的內容與預期相同，再成批改寫。改寫用的是與 [[linux-kprobes|kprobes]] 相同的三步驟方法，所以其他處理器可以繼續執行。

被呼叫的跳板保存暫存器，再執行登記的函式。只有一個使用者時直接呼叫它；有多個時才逐一走訪。

## 函式何時返回？

`function_graph` 在進入時把堆疊上的返回位址換掉，真正的位址存進每個工作自己的影子堆疊，見 [`function_graph_enter_regs`](https://elixir.bootlin.com/linux/v7.4/source/kernel/trace/fgraph.c#L647)。返回時先到 [`__ftrace_return_to_handler`](https://elixir.bootlin.com/linux/v7.4/source/kernel/trace/fgraph.c#L803)，算出經過時間，再回到真正的位址。

## 追蹤點如何開關？

`trace_sched_switch(…)` 展開後大致是：

```c
/* include/linux/tracepoint.h:309 · Linux v7.4 · GPL-2.0 */
	static inline void trace_##name(proto)				\
	{								\
		if (static_branch_unlikely(&__tracepoint_##name.key))	\
			__do_trace_##name(args);			\
```

`static_branch_unlikely` 不讀取任何變數，它就是一條 NOP；啟用時改成跳躍。只有一個處理函式時，還會以 `static_call` 直接呼叫，避免間接跳躍的成本。

# 深入分析 {#deep-dive level=4}

## 環形緩衝區：不上鎖的寫入

追蹤可能發生在任何地方，包括持有鎖時、中斷中，甚至不可遮罩中斷中。若寫入紀錄需要上鎖，就會造成死結。

做法是**每顆處理器一個緩衝區**，只有本機會寫入。剩下的問題是中斷可能打斷正在寫的紀錄。[`__rb_reserve_next`](https://elixir.bootlin.com/linux/v7.4/source/kernel/trace/ring_buffer.c#L4854) 用一次加法預留空間：

```c
/* kernel/trace/ring_buffer.c:4854 · Linux v7.4 · GPL-2.0 */
 /*C*/	write = local_add_return(info->length, &tail_page->write);
/* … */
	tail = write - info->length;
```

後來的中斷會從新的位置開始，兩者不會重疊。因為中斷一定比被打斷的程式先結束，寫入就像堆疊一樣巢狀，最外層完成時才一起公布。

## 讀取者不擋寫入者

緩衝區是一圈頁面。讀取者手上另有一頁，讀的時候與圈中最舊的一頁**對調**。拿走的那一頁不會再有人寫，可以慢慢讀。

每筆紀錄只存與前一筆的時間差：標頭共 32 位元，其中 27 位元是時間差，5 位元是長度或類型。

## 更換處理函式清單

[`tracepoint_add_func`](https://elixir.bootlin.com/linux/v7.4/source/kernel/tracepoint.c#L353) 建立**新的**陣列，再一次換上，舊的等[[linux-rcu|寬限期]]過後才釋放。所以觸發事件的一方不必上鎖，即使同時有人在增減處理函式。

## 哪個比較快？

| 方式 | 觸發時 |
| --- | --- |
| 追蹤點、fentry | 一次直接呼叫 |
| 最佳化的 kprobe | 跳躍，再保存全部暫存器 |
| 斷點 kprobe | 兩次例外 |

所以 BPF 的 fentry 與 fexit 通常優於放在同一處的 kprobe。

# 程式實作 {#implementation level=5}

## 由進入與返回算出時間

`function_graph` 的核心是一個影子堆疊。輸入是依時間排序的事件，輸出每個函式的呼叫次數、總時間與**自身時間**（扣掉所呼叫的函式）：

```python
def function_graph(events):
    """events: (時間, 'enter'|'exit', 函式)"""
    stack, stats = [], {}
    for time, kind, name in events:
        if kind == "enter":
            stack.append([name, time, 0])            # 函式、進入時間、花在子函式的時間
            continue
        func, start, children = stack.pop()
        assert func == name
        total = time - start
        calls, t, own = stats.get(func, (0, 0, 0))
        stats[func] = (calls + 1, t + total, own + total - children)
        if stack:
            stack[-1][2] += total
    return {f: list(v) for f, v in stats.items()}
```

```javascript
// events: [時間, 'enter'|'exit', 函式]
function functionGraph(events) {
  const stack = [], stats = {}
  for (const [time, kind, name] of events) {
    if (kind === 'enter') {
      stack.push({ name, start: time, children: 0 })
      continue
    }
    const top = stack.pop()
    if (top.name !== name) throw new Error('mismatched return')
    const total = time - top.start
    const s = (stats[name] ??= [0, 0, 0])            // 次數、總時間、自身時間
    s[0]++; s[1] += total; s[2] += total - top.children
    if (stack.length) stack.at(-1).children += total
  }
  return stats
}
```

`vfs_read` 一共花了 10，但其中 7 是在等 `copy`，自己只用了 3。

## 常見錯誤

1. **不加過濾就開啟 `function` 追蹤。** 事件量極大，系統會明顯變慢，有用的紀錄也很快被覆蓋。
2. **忘記關閉。** 設定會一直有效到重新開機，用完要寫入 `nop`。
3. **把追蹤點的欄位當成永久不變的介面。** 核心會盡量維持，但應該讀取 `format` 檔案，不要寫死位移。

# 延伸學習 {#beyond level=6}

## 自己動手

以下指令需要 root；檔案名稱與用法依核心文件，輸出依系統而定：

```bash
cd /sys/kernel/tracing
cat available_tracers                       # 支援哪些追蹤器
echo vfs_read > set_graph_function          # 只看 vfs_read 之下的呼叫
echo function_graph > current_tracer
head -40 trace
echo nop > current_tracer                   # 記得關閉
cat events/sched/sched_switch/format        # 追蹤點有哪些欄位
```

`trace-cmd` 是同一組功能較方便的前端，KernelShark 則提供圖形介面。

## 接下來可以讀什麼？

- 沒有追蹤點的地方怎麼辦：[[linux-kprobes|kprobes]]。
- 用取樣找出熱點：[[linux-perf|perf]]。
