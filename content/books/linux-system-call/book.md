---
id: linux-system-call
slug: linux-system-call
title: "Linux：系統呼叫的完整路徑"
englishTitle: "Linux: The Full Path of a System Call"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-core]
tags: ["Linux","系統呼叫","特權切換","x86-64"]
difficulty: intermediate
summary: "從 SYSCALL 指令開始，跟著 v7.4 的 entry_SYSCALL_64 與 do_syscall_64 走一遍，看核心如何在每次進出之間守住邊界。"
coreIdea: "一次系統呼叫就是切換堆疊、存下暫存器、查表呼叫，再把還沒處理的事做完才回去。"
cover: { motif: gears, palette: sky }
metadata:
  constraints: ["以 x86-64 為例","最多六個參數，都經由暫存器傳遞"]
  applications: ["理解 strace 的輸出","估計系統呼叫的成本","seccomp 沙箱"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: system-call, note: "為什麼需要系統呼叫" }
  - { type: used-by, targetId: linux-process, note: "fork 與 exec 都從這裡進入" }
  - { type: used-by, targetId: linux-vfs, note: "read 與 open 的後半段" }
  - { type: related, targetId: linux-io-uring, note: "用共用記憶體減少進出次數" }
  - { type: related, targetId: linux-interrupts, note: "另一種進入核心的方式" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Adding a New System Call", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/process/adding-syscalls.html", verified: true }
  - { title: "syscalls(2) — Linux manual page", authors: "Linux man-pages project", year: 2026, source: "man7.org", url: "https://man7.org/linux/man-pages/man2/syscalls.2.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

程式呼叫 `read()` 時，C 函式庫把編號放進 `rax`、參數放進其他暫存器，然後執行一條 `SYSCALL` 指令。從這條指令到函式真正開始工作，中間發生的事就是本書的內容。

## 四個階段

| 階段 | 負責的程式 | 做什麼 |
| --- | --- | --- |
| 1 進入 | [`entry_SYSCALL_64`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/entry_64.S#L87) | 換成核心的堆疊與分頁表，存下所有暫存器 |
| 2 分派 | [`do_syscall_64`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/syscall_64.c#L84) | 檢查編號，查到對應的函式 |
| 3 執行 | `SYSCALL_DEFINE` 定義的函式 | 真正的工作 |
| 4 離開 | [`syscall_exit_to_user_mode`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/entry-common.h#L338) | 處理訊號與重新排程，再回到程式 |

# 建立直覺 {#intuition level=2}

## 生活化比喻

想像銀行的櫃台。客戶（程式）不能走進金庫，只能填單子：業務代號加上幾個欄位。行員先把客戶帶到內側的桌子（核心堆疊）、收好隨身物品（暫存器），查代號找到承辦人，辦完後把東西原封不動還給客戶。

離開前，行員還會看一眼有沒有要轉達的事：「有您的訊息」（訊號），或「請先讓下一位」（重新排程）。

## 為什麼不能直接用程式的堆疊？

程式可以把堆疊指標設成任何值，甚至指向核心的記憶體。核心若信任它，等於讓程式決定核心要寫到哪裡。所以進來的第一件事就是換成自己的堆疊，而 `SYSCALL` 指令本身**不會**幫忙換。

# 運作原理 {#how-it-works level=3}

## 進入：組合語言的幾行

```c
/* arch/x86/entry/entry_64.S:87 · Linux v7.4 · GPL-2.0 */
	swapgs
	/* tss.sp2 is scratch space. */
	movq	%rsp, PER_CPU_VAR(cpu_tss_rw + TSS_sp2)
	SWITCH_TO_KERNEL_CR3 scratch_reg=%rsp
	movq	PER_CPU_VAR(cpu_current_top_of_stack), %rsp
/* … */
	/* Construct struct pt_regs on stack */
	pushq	$__USER_DS				/* pt_regs->ss */
	pushq	PER_CPU_VAR(cpu_tss_rw + TSS_sp2)	/* pt_regs->sp */
	pushq	%r11					/* pt_regs->flags */
	pushq	$__USER_CS				/* pt_regs->cs */
	pushq	%rcx					/* pt_regs->ip */
/* … */
	movslq	%eax, %rsi
/* … */
	call	do_syscall_64		/* returns with IRQs disabled */
```

- `swapgs` 讓核心找到這顆處理器專屬的資料。
- `SWITCH_TO_KERNEL_CR3` 在啟用分頁表隔離時，換成核心的分頁表。
- 連續的 `pushq` 在堆疊上組出一個 `struct pt_regs`，保存程式的狀態。
- `movslq %eax, %rsi` 說明系統呼叫編號被當成有號的 32 位元整數。

## 分派：查表

```c
/* arch/x86/entry/syscall_64.c:57 · Linux v7.4 · GPL-2.0 */
static __always_inline bool do_syscall_x64(struct pt_regs *regs, unsigned long nr)
{
	if (likely(nr < NR_syscalls)) {
		nr = array_index_nospec(nr, NR_syscalls);
		regs->ax = x64_sys_call(regs, (unsigned int)nr);
		return true;
	}
	return false;
}
```

[`x64_sys_call`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/syscall_64.c#L37) 是一個由 [`arch/x86/entry/syscalls/syscall_64.tbl`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/syscalls/syscall_64.tbl) 產生的大型 `switch`。表格的前幾行是：

| 編號 | 名稱 | 進入點 |
| :-: | --- | --- |
| 0 | `read` | `sys_read` |
| 1 | `write` | `sys_write` |
| 2 | `open` | `sys_open` |
| 3 | `close` | `sys_close` |

編號超出範圍就回傳 `-ENOSYS`。

## 離開：還有事沒做完嗎？

回到程式之前，[`__exit_to_user_mode_loop`](https://elixir.bootlin.com/linux/v7.4/source/kernel/entry/common.c#L42) 會重複檢查，直到沒有待辦：

- 需要重新排程 → 呼叫 `schedule()`，見[[linux-scheduler|排程]]。
- 有訊號待處理 → 安排執行訊號處理函式。
- 有其他延後的工作 → 做完。

這就是為什麼訊號通常在「回到使用者空間的那一刻」才送達。

# 深入分析 {#deep-dive level=4}

## 邊界檢查與推測執行

`do_syscall_x64` 已經檢查過 `nr < NR_syscalls`，為什麼還要呼叫 `array_index_nospec`？因為處理器會**推測執行**：在比較結果出來之前，先猜測條件成立並繼續往下跑。攻擊者可以利用猜錯時留在快取裡的痕跡讀出核心資料（Spectre v1）。`array_index_nospec` 讓索引即使在推測時也不會超出範圍。

同一段進入碼裡的 `IBRS_ENTER`、`UNTRAIN_RET`、`CLEAR_BRANCH_HISTORY` 也是為了防止這一類攻擊。這些防護是系統呼叫比一般函式呼叫貴得多的原因之一。

## 快的回程與慢的回程

`do_syscall_64` 回傳布林值，代表能不能用較快的 `SYSRET` 返回。它要求返回位址、旗標與區段都符合條件，否則改用功能完整但較慢的 `IRET`。原始碼註解說明其中一個理由：在 Intel 處理器上，若返回位址不是合法形式，`SYSRET` 會在**核心模式**下觸發例外，讓使用者有機會接管核心。

## 定義一個系統呼叫

```c
/* fs/read_write.c:703 · Linux v7.4 · GPL-2.0 */
SYSCALL_DEFINE3(read, unsigned int, fd, char __user *, buf, size_t, count)
{
	return ksys_read(fd, buf, count);
}
```

`SYSCALL_DEFINE3` 會展開成幾層包裝：`__x64_sys_read` 從 `pt_regs` 取出參數，再轉成正確的型別，最後才呼叫你寫的內容，見 [`__SYSCALL_DEFINEx`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/include/asm/syscall_wrapper.h#L223)。這樣可以確保 32 位元的參數不會帶著上半部的垃圾值進來。

## 攔截點

[`syscall_trace_enter`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/entry-common.h#L65) 依序處理：系統呼叫轉送、`ptrace`（除錯器與 strace）、**seccomp**、追蹤點、稽核。註解特別指出 seccomp 放在 ptrace 之後，才能檢查到除錯器修改過的內容。

# 程式實作 {#implementation level=5}

## 模擬分派與離開前的迴圈

```python
ENOSYS = 38

def dispatch(table, nr, *args):
    """編號有效就查表呼叫，否則回傳 -ENOSYS"""
    if 0 <= nr < len(table) and table[nr]:
        return table[nr](*args)
    return -ENOSYS

def exit_to_user(flags, handlers):
    """處理到沒有待辦為止；處理的過程可能又產生新的待辦"""
    done = []
    while flags:
        name = next(n for n in handlers if n in flags)   # 依固定順序
        flags = (flags - {name}) | set(handlers[name])
        done.append(name)
    return done
```

```javascript
const ENOSYS = 38

// 編號有效就查表呼叫，否則回傳 -ENOSYS
function dispatch(table, nr, ...args) {
  if (nr >= 0 && nr < table.length && table[nr]) return table[nr](...args)
  return -ENOSYS
}

// 處理到沒有待辦為止；處理的過程可能又產生新的待辦
function exitToUser(flags, handlers) {
  const pending = new Set(flags), done = []
  while (pending.size) {
    const name = Object.keys(handlers).find((n) => pending.has(n))   // 依固定順序
    pending.delete(name)
    handlers[name].forEach((n) => pending.add(n))
    done.push(name)
  }
  return done
}
```

離開時每處理一件事都可能產生新的待辦，所以必須**重新讀取**旗標，而不是只看進入時的那一份。

## 常見錯誤

1. **以為每個函式庫函式都是系統呼叫。** `printf` 會先累積內容，之後才呼叫一次 `write`；`clock_gettime` 多半由 vDSO 在使用者空間完成。
2. **沒有檢查回傳值。** 核心回傳負的錯誤碼，C 函式庫把它轉成 −1 並設定 `errno`。
3. **在核心中直接讀取使用者的指標。** 必須經過 `copy_from_user` 之類的函式，否則不合法的位址會造成錯誤。

# 延伸學習 {#beyond level=6}

## 減少進出的方法

- **合併**：`readv`、`writev` 一次處理多段資料。
- **不進核心**：vDSO 把取得時間的程式碼對應到程式的位址空間。
- **共用佇列**：[[linux-io-uring|io_uring]] 讓一次呼叫提交很多工作，甚至完全不用呼叫。

## 接下來可以讀什麼？

- 呼叫 `clone` 之後發生的事：[[linux-process|行程的一生]]。
- 呼叫 `read` 之後發生的事：[[linux-vfs|VFS]]。
