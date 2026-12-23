---
id: linux-tracing-tools
slug: linux-tracing-tools
title: "Linux 追蹤工具總覽"
englishTitle: "An Overview of Linux Tracing Tools"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-tracing]
tags: ["Linux","strace","perf","bpftrace","可觀測性"]
difficulty: beginner
summary: "把 strace、perf、ftrace、bpftrace 放回它們使用的核心機制，說明各自的代價，以及遇到問題時該從哪一個開始。"
coreIdea: "工具很多，底層的事件來源卻只有幾種；先問「我要看的事件從哪裡來」，工具自然就選好了。"
cover: { motif: searching/linear, palette: mustard }
metadata:
  constraints: ["多數工具需要 root 或 CAP_PERFMON、CAP_BPF 權限","觀察本身會影響被觀察的程式"]
  applications: ["找出程式為什麼慢","找出是誰開了檔案或連線","在正式環境中低負擔地觀測"]
relationships:
  - { type: prerequisite, targetId: linux-system-call, note: "最容易觀察的邊界" }
  - { type: used-by, targetId: linux-kprobes, note: "動態探測幾乎任何函式" }
  - { type: used-by, targetId: linux-ftrace, note: "靜態追蹤點與函式追蹤" }
  - { type: used-by, targetId: linux-perf, note: "硬體計數與取樣" }
  - { type: used-by, targetId: linux-ebpf, note: "在核心中處理事件" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "strace(1) — Linux manual page", authors: "The strace developers", source: "man7.org", url: "https://man7.org/linux/man-pages/man1/strace.1.html", verified: true }
  - { title: "ptrace(2) — Linux manual page", authors: "Linux man-pages project", source: "man7.org", url: "https://man7.org/linux/man-pages/man2/ptrace.2.html", verified: true }
  - { title: "Event Tracing", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/events.html", verified: true }
  - { title: "bpftrace: High-level tracing language for Linux", authors: "The bpftrace project", source: "GitHub", url: "https://github.com/bpftrace/bpftrace", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

程式變慢或行為異常時，猜測往往是錯的。Linux 提供許多工具，讓你看見核心與程式**正在做什麼**，而且大多不必修改程式。

## 從問題選工具

| 問題 | 先試試 |
| --- | --- |
| 這個程式卡在哪個系統呼叫？ | `strace -p <pid>` |
| 處理器時間花在哪些函式？ | `perf record`、`perf report` |
| 某個核心函式被呼叫幾次、花多久？ | `bpftrace` |
| 核心函式之間如何呼叫？ | ftrace 的 `function_graph` |
| 是誰一直在開檔案？ | `bpftrace` 搭配追蹤點 |

## 四層架構

```mermaid
flowchart TD
  A["工具<br/>strace · perf · trace-cmd · bpftrace"] --> B["介面<br/>ptrace · perf_event_open · tracefs · bpf()"]
  B --> C["處理<br/>ring buffer · BPF map"]
  C --> D["事件來源<br/>tracepoint · fentry · kprobe · uprobe · PMU"]
```

越上層越好用，越下層越接近機制。這個書架依序介紹每一層。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想知道一間工廠為什麼變慢，有幾種做法：

- **跟著一位員工**，記下他每次去窗口的時間（strace）。很詳細，但他每次都得停下來等你寫完。
- **每隔一秒拍一張照片**，看誰在哪台機器前（perf 取樣）。負擔很小，但短暫的事可能沒拍到。
- **使用機器上原本就有的計數器**（追蹤點）。
- **自己裝一個感應器**在任何想看的地方（kprobe）。
- **讓感應器自己先統計**，下班再交一張報表（eBPF）。

## 計數、取樣、追蹤

| 方式 | 得到什麼 | 代價 |
| --- | --- | --- |
| 計數 | 總共幾次 | 最小 |
| 取樣 | 大約的分布 | 固定，由頻率決定 |
| 追蹤 | 每一次的細節 | 與事件數量成正比 |

# 運作原理 {#how-it-works level=3}

## strace：讓程式停下來

strace 使用 `ptrace`。每次系統呼叫進入與離開時，核心都會檢查是否有人在追蹤，若有就讓程式暫停：

```c
/* include/linux/ptrace.h:408 · Linux v7.4 · GPL-2.0 */
	int ptrace = current->ptrace;
	int signr;

	if (!(ptrace & PT_PTRACED))
		return true;

	signr = ptrace_notify(SIGTRAP | ((ptrace & PT_TRACESYSGOOD) ? 0x80 : 0),
			      message);
```

`ptrace_notify` 會讓被追蹤的程式停住，切換到 strace，等它讀完暫存器與記憶體再繼續。一次系統呼叫因此多出**至少兩次停頓、四次情境切換**，大量呼叫系統的程式會慢上許多倍。它適合除錯，不適合忙碌的正式環境。

## 其他工具：在事件發生的當下處理

perf、ftrace 與 bpftrace 不會讓程式停下來等另一個行程。事件發生時，直接在原地執行一小段核心程式碼，把資料寫進環形緩衝區或 map。

## 四種事件來源

| 來源 | 例子 | 介面穩定嗎？ | 沒有使用時的成本 |
| --- | --- | :-: | --- |
| [[linux-ftrace|追蹤點]] | `sched:sched_switch` | 大致穩定 | 幾乎為零 |
| [[linux-ftrace|函式進入點]] | fentry、ftrace | 否 | 幾乎為零 |
| [[linux-kprobes|kprobe、uprobe]] | 任何指令 | 否 | 零 |
| [[linux-perf|perf 事件]] | 處理器週期、快取失誤 | 依硬體 | 零 |

# 深入分析 {#deep-dive level=4}

## 工具與機制的對應

| 工具 | 主要使用的機制 |
| --- | --- |
| `strace` | ptrace |
| `ltrace`、`gdb` | ptrace 加上斷點 |
| `perf stat`、`perf record` | perf 事件 |
| `perf trace` | 系統呼叫的追蹤點 |
| `trace-cmd` | ftrace |
| `bpftrace`、BCC | eBPF，掛在以上任何來源 |

## 為什麼 eBPF 改變了這個領域？

假設每秒有一百萬次事件，而你只想知道平均值。傳統做法把一百萬筆記錄送到使用者空間再計算；[[linux-ebpf|eBPF]] 在事件發生時直接把數字加進 map，最後只取一個結果。兩者的差別不在取得事件的方式，而在**資料在哪裡被縮小**。

## 觀察者效應

每次事件的成本乘上事件的頻率，就是負擔。核心文件引用的早期測量中，一般 kprobe 約需 0.5 到 1 微秒，最佳化後約 0.1 微秒以下；數字會隨硬體改變，但比例說明一切：每秒一千次時可以忽略，每秒一千萬次時會壓垮系統。

所以在排程器或記憶體配置這種熱點掛上探測之前，先用計數確認頻率。

## 權限

追蹤可以看到其他人的資料，因此預設受到限制。`kernel.perf_event_paranoid` 在主線核心的預設值是 2，表示一般使用者不能觀察核心本身。

# 程式實作 {#implementation level=5}

## 一個排查的順序

1. **確認問題**：是處理器忙、等待磁碟、等待鎖，還是等待別的服務？`vmstat 1` 與 `/proc/pressure/` 可以快速分辨。
2. **處理器忙** → 用 `perf` 取樣，看時間花在哪裡。
3. **在等待** → 看它停在哪個系統呼叫（`/proc/<pid>/stack`、`strace`），或追蹤離開處理器的時間。
4. **縮小範圍後**，才用 kprobe 或追蹤點量測特定函式。

## 指令範例

以下指令需要 root，且輸出依系統而定；`bpftrace` 的寫法取自官方教學：

```bash
strace -c -p 1234                              # 統計每種系統呼叫的次數與時間
strace -f -e trace=openat,connect ./程式        # 只看開檔案與連線，包含子行程
bpftrace -l 'tracepoint:syscalls:sys_enter_*'  # 有哪些追蹤點可用
bpftrace -e 'tracepoint:sched:sched_switch { @[kstack] = count(); }'
```

## 常見錯誤

1. **在忙碌的正式伺服器上對主要程式使用 strace。** 可能慢到影響服務。
2. **只看平均值。** 延遲問題常藏在少數特別慢的情況中，應該看分布圖。
3. **看到什麼就改什麼。** 占用 1% 時間的函式，就算完全消除也只快 1%。

# 延伸學習 {#beyond level=6}

## 本書架的其他書

| 書 | 回答的問題 |
| --- | --- |
| [[linux-kprobes|kprobes]] | 如何在執行中的核心任意位置插入探測？ |
| [[linux-ftrace|ftrace 與追蹤點]] | 為什麼關閉時幾乎沒有成本？ |
| [[linux-perf|perf 事件]] | 取樣如何知道時間花在哪裡？ |
| [[linux-ebpf|eBPF]] | 如何安全地在核心中執行自己的程式？ |

## 使用者空間也能追蹤

uprobe 把同樣的方法用在一般程式與函式庫上。許多語言的執行環境還內建 USDT 標記，平時只是一個空指令，有人觀察時才啟用。
