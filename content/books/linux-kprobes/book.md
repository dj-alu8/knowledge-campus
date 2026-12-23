---
id: linux-kprobes
slug: linux-kprobes
title: "Linux：kprobes 動態探測"
englishTitle: "Linux: Dynamic Probing with kprobes"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-tracing]
tags: ["Linux","kprobe","kretprobe","uprobe","斷點"]
difficulty: advanced
summary: "讀 v7.4 的 kernel/kprobes.c：探測如何插進執行中的核心、三種由慢到快的實作，以及 kretprobe 與 uprobe 如何延伸同一個想法。"
coreIdea: "把一條指令的第一個位元組換成斷點；踩到時先執行你的函式，再執行那條指令的副本，然後繼續。"
cover: { motif: string/match, palette: night }
metadata:
  constraints: ["函式名稱與參數不是穩定介面","部分函式禁止探測","被內嵌的函式沒有單一位置可以探測"]
  applications: ["bpftrace 的 kprobe 與 kretprobe","量測核心函式的延遲","在不重新開機的情況下除錯"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-tracing-tools, note: "何時該使用動態探測" }
  - { type: prerequisite, targetId: linux-interrupts, note: "斷點是一種例外" }
  - { type: used-by, targetId: linux-ebpf, note: "探測觸發時執行 BPF 程式" }
  - { type: related, targetId: linux-ftrace, note: "位於函式開頭時改用它的機制" }
  - { type: related, targetId: linux-rcu, note: "確認沒有人正在執行被替換的指令" }
  - { type: related, targetId: hash-table, note: "以位址查出對應的探測" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Kernel Probes (Kprobes)", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/kprobes.html", verified: true }
  - { title: "Uprobe-tracer: Uprobe-based Event Tracing", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/uprobetracer.html", verified: true }
  - { title: "Fprobe - Function entry/exit probe", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/trace/fprobe.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

核心有數萬個函式，不可能事先在每一處都放好紀錄點。**kprobe** 讓你在**執行中**的核心，對幾乎任何一條指令裝上探測：每次執行到那裡，就呼叫你的函式，可以看到當時所有的暫存器。

不必重新編譯，也不必重新開機；拆掉之後，核心完全恢復原狀。

## 三種探測

| 種類 | 觸發時機 |
| --- | --- |
| kprobe | 執行到某條指令之前 |
| kretprobe | 某個函式返回時 |
| uprobe | 使用者程式執行到某個位置時 |

## 簡單範例

想知道 `vfs_read` 每次花多久：進入時記下時間，返回時相減。這行指令取自 bpftrace 官方教學：

```bash
bpftrace -e 'kprobe:vfs_read { @start[tid] = nsecs; } kretprobe:vfs_read /@start[tid]/ { @ns[comm] = hist(nsecs - @start[tid]); delete(@start, tid); }'
```

# 建立直覺 {#intuition level=2}

## 生活化比喻

想知道有誰翻到一本食譜的第 37 頁，可以把那一頁抽走，換成一張「請先來找我」的紙條。看到紙條的人來到你面前，你記下時間，再把原本那一頁的**影本**拿給他看，他接著從第 38 頁繼續。

為什麼給影本，而不是把原頁放回去？因為在放回去的那一刻，別人可能剛好翻過去，就漏記了。

## 為什麼斷點只有一個位元組？

x86 的指令長度從 1 到 15 個位元組不等。斷點指令 `INT3` 特別設計成一個位元組（`0xCC`），所以不論原指令多短都換得進去，而且改寫一個位元組是不可分割的：其他處理器看到的不是舊的就是新的。

# 運作原理 {#how-it-works level=3}

## 安裝

[`register_kprobe`](https://elixir.bootlin.com/linux/v7.4/source/kernel/kprobes.c#L2138) 的步驟：

1. 由函式名稱查出位址。
2. [`check_kprobe_address_safe`](https://elixir.bootlin.com/linux/v7.4/source/kernel/kprobes.c#L2039)：確認位址在核心程式碼內、不在禁止清單，也不是其他機制正在改寫的地方。
3. 複製原指令到另一塊可執行的記憶體，並在後面放一個 `INT3`。
4. 把探測加入以位址為鍵的雜湊表。
5. 把原位置的第一個位元組改成 `INT3`：

```c
/* arch/x86/kernel/kprobes/core.c:783 · Linux v7.4 · GPL-2.0 */
void arch_arm_kprobe(struct kprobe *p)
{
	u8 int3 = INT3_INSN_OPCODE;

	text_poke(p->addr, &int3, 1);
	smp_text_poke_sync_each_cpu();
```

`smp_text_poke_sync_each_cpu` 通知每顆處理器重新讀取指令，確保沒有人還在使用舊內容。

## 踩到時

處理器觸發例外，進入 [`kprobe_int3_handler`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/kprobes/core.c#L974)：

```c
/* arch/x86/kernel/kprobes/core.c:974 · Linux v7.4 · GPL-2.0 */
	addr = (kprobe_opcode_t *)(regs->ip - sizeof(kprobe_opcode_t));
/* … */
	p = get_kprobe(addr);
/* … */
			if (!p->pre_handler || !p->pre_handler(p, regs))
				setup_singlestep(p, regs, kcb, 0);
			else
				reset_current_kprobe();
			return 1;
```

1. 用位址查出探測，呼叫 `pre_handler`。
2. 把指令指標改到**副本**，返回後就會執行它。
3. 副本後面的第二個 `INT3` 再次觸發；[`resume_singlestep`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/kprobes/core.c#L916) 把指令指標換回原位置的下一條。
4. 呼叫 `post_handler`（如果有）。

```mermaid
sequenceDiagram
  participant C as 原程式
  participant K as kprobes
  participant S as 指令副本
  C->>K: INT3
  K->>K: pre_handler
  K->>S: 跳到副本
  S->>K: INT3
  K->>K: post_handler
  K->>C: 回到下一條指令
```

許多文章說第 2 步使用處理器的單步執行模式；v7.4 的 x86 版本已改用第二個斷點，常見的跳躍與呼叫指令則直接模擬，連副本都不必執行。

# 深入分析 {#deep-dive level=4}

## 三種速度

例外處理很慢，所以核心會盡可能換成更快的做法：

| 做法 | 條件 | 如何觸發 |
| --- | --- | --- |
| 斷點 | 幾乎任何指令 | 例外，需要兩次 |
| **跳躍最佳化** | 沒有 `post_handler`，且周圍的指令可以安全搬移 | 5 位元組的 `JMP` 直接跳到準備好的程式碼 |
| **ftrace** | 探測點在函式開頭 | 使用編譯器預留的位置 |

核心文件引用的測量（2.33 GHz 的 Xeon E5410）為：斷點 0.99 微秒、最佳化後 0.06 微秒。這是很舊的硬體，只適合比較倍數。

## 為什麼跳躍最佳化要等？

`JMP` 有 5 個位元組，可能蓋住好幾條指令。若有工作正好停在這幾條指令中間，醒來後就會執行到一半的 `JMP`。因此最佳化由背景執行緒處理，等 [[linux-rcu|Tasks RCU]] 確認每個工作都離開後才動手。最佳化之前，斷點版本照常運作，所以不會漏掉事件。

## 跨處理器修改程式碼

[`smp_text_poke_batch_finish`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/alternative.c#L2810) 用三個步驟安全地改寫多位元組指令：

1. 第一個位元組換成 `INT3`，同步所有處理器。
2. 寫入**其餘**的位元組，再同步。
3. 最後把第一個位元組換成新的，再同步。

期間若有處理器走到這裡，會碰到斷點，由處理函式模擬新指令，所以絕不會執行到一半新、一半舊的內容。

## kretprobe：攔截返回

函式可能有很多個 `return`，逐一探測不切實際。做法是在函式**開頭**放一個探測，觸發時把堆疊上的返回位址換成一段跳板。函式返回時便先到跳板，執行你的函式，再回到真正的返回位址。

真正的返回位址存在事先配置好的物件裡。物件用完時，[`pre_handler_kretprobe`](https://elixir.bootlin.com/linux/v7.4/source/kernel/kprobes.c#L2578) 只把 `nmissed` 加一，這次就不記錄：

```c
/* kernel/kprobes.c:2578 · Linux v7.4 · GPL-2.0 */
	ri = objpool_pop(&rph->pool);
	if (!ri) {
		rp->nmissed++;
		return 0;
	}
```

較新的 **fprobe** 專門處理函式的進入與返回，一次可以掛上許多函式。

## 為什麼有些函式禁止探測？

如果探測的處理函式本身也被探測，就會無限遞迴。這些函式以 `NOKPROBE_SYMBOL` 標記。即使如此仍可能重入，此時只累計次數，不會再呼叫處理函式。

## uprobe：使用者程式

uprobe 把 `INT3` 寫進程式的頁面。它以「檔案 + 位移」登記，所以所有執行同一個檔案的行程都會生效。[`uprobe_pre_sstep_notifier`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/uprobes.c#L2914) 在例外中只設定一個旗標，真正的工作等到返回使用者空間前，在可以睡覺的情境中完成，見 [`uprobe_notify_resume`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/uprobes.c#L2897)。

# 程式實作 {#implementation level=5}

## 模擬斷點與副本

程式是一串指令。安裝探測就是把其中一條換成 `int3`，原指令留在旁邊：

```python
class Machine:
    def __init__(self, code):
        self.code, self.probes = list(code), {}

    def register(self, addr, handler):
        self.probes[addr] = (self.code[addr], handler)    # 保留原指令
        self.code[addr] = ("int3",)

    def unregister(self, addr):
        self.code[addr] = self.probes.pop(addr)[0]

    def run(self, x):
        ip, regs = 0, {"x": x}
        while ip < len(self.code):
            insn = self.code[ip]
            if insn[0] == "int3":
                insn, handler = self.probes[ip]
                handler(ip, dict(regs))                   # pre_handler
            op, arg = insn                                # 執行原指令的副本
            if op == "add":
                regs["x"] += arg
            elif op == "mul":
                regs["x"] *= arg
            elif op == "jlt" and regs["x"] < arg[0]:      # if (x < limit) goto target
                ip = arg[1]
                continue
            ip += 1
        return regs["x"]

def demo():
    m, log = Machine([("add", 1), ("mul", 2), ("jlt", (20, 0))]), []
    plain = m.run(1)
    m.register(1, lambda ip, regs: log.append(regs["x"]))
    probed = m.run(1)
    m.unregister(1)
    return [plain, probed, log, m.code[1][0]]
```

```javascript
class Machine {
  constructor(code) { this.code = [...code]; this.probes = new Map() }

  register(addr, handler) {
    this.probes.set(addr, [this.code[addr], handler])     // 保留原指令
    this.code[addr] = ['int3']
  }

  unregister(addr) {
    this.code[addr] = this.probes.get(addr)[0]
    this.probes.delete(addr)
  }

  run(x) {
    for (let ip = 0; ip < this.code.length;) {
      let insn = this.code[ip]
      if (insn[0] === 'int3') {
        const [original, handler] = this.probes.get(ip)
        handler(ip, { x })                                // pre_handler
        insn = original
      }
      const [op, arg] = insn                              // 執行原指令的副本
      if (op === 'add') x += arg
      else if (op === 'mul') x *= arg
      else if (op === 'jlt' && x < arg[0]) { ip = arg[1]; continue }   // if (x < limit) goto target
      ip++
    }
    return x
  }
}

function demo() {
  const m = new Machine([['add', 1], ['mul', 2], ['jlt', [20, 0]]]), log = []
  const plain = m.run(1)
  m.register(1, (ip, regs) => log.push(regs.x))
  const probed = m.run(1)
  m.unregister(1)
  return [plain, probed, log, m.code[1][0]]
}
```

裝上探測後，結果與原本相同，只是多了紀錄；拆掉後，程式恢復原樣。

## 常見錯誤

1. **探測被內嵌的函式。** 編譯器可能把小函式直接展開，結果一次也沒觸發。可以在 `/proc/kallsyms` 查看是否存在。
2. **以為「沒觸發」等於「沒發生」。** 先看 `nmissed` 或工具回報的遺失數量。
3. **在處理函式中睡覺或印出大量訊息。** 處理函式在不可搶占的情境中執行，核心文件特別提醒不要使用 `printk`。

# 延伸學習 {#beyond level=6}

## 該選哪一種？

依序考慮：

1. 有合適的[[linux-ftrace|追蹤點]] → 用它，跨版本較穩定。
2. 要看函式的進入與返回 → fentry、fexit 或 fprobe，較快。
3. 要看函式**中間**的某條指令，或前兩者都不行 → kprobe。

## 觀察

- `/sys/kernel/tracing/kprobe_events`：不寫程式，直接以文字定義探測。
- `/sys/kernel/debug/kprobes/list`：目前所有探測，`[OPTIMIZED]` 與 `[FTRACE]` 標示採用哪種做法。

## 接下來可以讀什麼？

- 函式開頭預留的位置從何而來：[[linux-ftrace|ftrace]]。
- 探測觸發後執行的程式：[[linux-ebpf|eBPF]]。
