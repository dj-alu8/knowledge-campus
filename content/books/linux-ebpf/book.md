---
id: linux-ebpf
slug: linux-ebpf
title: "Linux：eBPF 與驗證器"
englishTitle: "Linux: eBPF and the Verifier"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-isolation, operating-system/linux-tracing]
tags: ["Linux","eBPF","驗證器","JIT","XDP"]
difficulty: advanced
summary: "讀 v7.4 的 kernel/bpf：一小段程式如何載入、驗證器怎麼追蹤每個暫存器可能的值，以及它如何掛到 kprobe、追蹤點與網路上。"
coreIdea: "在執行之前，先沿著每一條可能的路徑證明程式不會出錯，之後就能放心在核心裡全速執行。"
cover: { motif: gears, palette: night }
metadata:
  constraints: ["驗證器會拒絕一些其實安全的程式","分析的指令總數上限為一百萬","大多數用途需要特權"]
  applications: ["bpftrace 與 BCC 觀測工具","XDP 與負載平衡","以 sched_ext 撰寫排程器","安全稽核"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-system-call, note: "以 bpf() 系統呼叫載入" }
  - { type: prerequisite, targetId: linux-kernel, note: "核心的整體位置" }
  - { type: related, targetId: linux-kprobes, note: "最常見的掛載點之一" }
  - { type: related, targetId: linux-ftrace, note: "追蹤點與 fentry 也能觸發程式" }
  - { type: related, targetId: linux-network-receive, note: "XDP 在最早的位置處理封包" }
  - { type: related, targetId: linux-scheduler, note: "sched_ext 以 BPF 撰寫排程器" }
  - { type: related, targetId: graph, note: "驗證器先檢查控制流程圖" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "RFC 9669: BPF Instruction Set Architecture (ISA)", authors: "Dave Thaler", year: 2024, source: "RFC Editor", url: "https://www.rfc-editor.org/rfc/rfc9669", verified: true }
  - { title: "eBPF verifier", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/bpf/verifier.html", verified: true }
  - { title: "bpftrace: High-level tracing language for Linux", authors: "The bpftrace project", source: "GitHub", url: "https://github.com/bpftrace/bpftrace", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

想在核心裡加一點自己的邏輯，例如「記錄每次開檔案的程式名稱」，過去必須修改核心或寫模組，寫錯就可能當機。

**eBPF** 讓你載入一小段程式，掛到核心的某個事件上。核心在執行前先**驗證**它不會越界、不會卡死，通過後再編譯成機器碼。

## 一支程式的一生

```mermaid
flowchart LR
  A["C / bpftrace"] --> B["BPF 指令"] --> C["bpf()"] --> D{"驗證器"}
  D -->|"不安全"| X["拒絕並說明原因"]
  D -->|"安全"| E["JIT"] --> F["掛到事件"] --> G["map"]
```

## 三個組成

| 部分 | 說明 |
| --- | --- |
| 程式 | 使用 R0–R10 共 11 個 64 位元暫存器與一般為 512 位元組的堆疊 |
| **map** | 核心中的資料結構（雜湊表、陣列、環形緩衝區），程式與使用者空間共用 |
| 輔助函式 | 核心允許程式呼叫的功能，例如取得時間 |

BPF 的指令集已由 IETF 發布為 RFC 9669。

# 建立直覺 {#intuition level=2}

## 生活化比喻

遊樂園要讓遊客自己設計一段軌道接到雲霄飛車上。園方不會先試坐再說，而是拿著設計圖，**把每一個岔路都走過一遍**：速度最快時會不會飛出去？最慢時會不會停在半路？只要有一條路說不清楚，就退件。

通過審查之後，搭乘時不必再有人盯著，可以全速前進。

這就是與一般沙箱的差別：沙箱在**執行時**檢查，每次都要付出成本；eBPF 在**載入時**證明，之後幾乎沒有額外負擔。

## 區間：驗證器眼中的數值

驗證器不知道封包的內容，但知道讀進一個位元組後，值一定在 0 到 255 之間。經過 `if (x < 16)`，成立的那一側就變成 0 到 15。此時拿 `x` 當作 16 格陣列的索引，才會被接受。

# 運作原理 {#how-it-works level=3}

## 載入：從位元組到可以執行

使用者空間以 `bpf()` 系統呼叫交出指令，[`bpf_prog_load`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/syscall.c#L2952) 檢查權限後呼叫 [`bpf_check`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/verifier.c#L24008)。每個指令固定 8 位元組：

```c
/* include/uapi/linux/bpf.h:93 · Linux v7.4 · GPL-2.0 */
struct bpf_insn {
	__u8	code;		/* opcode */
	__u8	dst_reg:4;	/* dest register */
	__u8	src_reg:4;	/* source register */
	__s16	off;		/* signed offset */
	__s32	imm;		/* signed immediate constant */
};
```

`bpf_check` 的主要步驟：

1. 找出所有子程式，讀取 BTF 型別資訊。
2. 檢查控制流程圖：不能有到達不了的指令，也不能跳到程式外。
3. 分析迴圈與每個位置還活著的暫存器。
4. **逐條路徑模擬執行**（[`do_check`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/verifier.c#L20647)）。
5. 檢查所有呼叫加起來的堆疊深度。
6. 改寫部分指令，交給 JIT 編譯成機器碼。

## 模擬執行時追蹤什麼？

每個暫存器記著「它是什麼」：純量、指向堆疊、指向 map 的值、指向封包……，以及範圍與已知的位元。遇到分支時，兩側都要檢查：先走一側，另一側的狀態存起來，稍後再回來。

讀取記憶體時檢查：指標種類正確、範圍完全落在物件之內、內容已經初始化。

指令總數有上限：

```c
/* kernel/bpf/verifier.c:20647 · Linux v7.4 · GPL-2.0 */
		if (env->insn_processed > BPF_COMPLEXITY_LIMIT_INSNS) {
			verbose(env,
				"BPF program is too large. Processed %d insn\n",
				env->insn_processed);
			return -E2BIG;
		}
```

# 深入分析 {#deep-dive level=4}

## 路徑會爆炸，怎麼辦？

$k$ 個連續的分支最多有 $2^k$ 條路徑。驗證器在每個匯合點記住已經證明安全的狀態；若新的狀態被舊的**包含**，例如舊的在 0 到 100 都安全，而新的是 0 到 50，就不必再走一次。這稱為**狀態修剪**。

## 迴圈

早期完全禁止往回跳。現在允許能證明會結束的迴圈：驗證器實際展開每一圈，或使用 `bpf_loop` 等輔助函式。偵測到狀態沒有變化的迴圈時，會以「infinite loop detected」拒絕。

## 為什麼一定保守？

一般而言，無法判定任意程式是否安全（停機問題）。驗證器選擇「寧可錯殺」：通過的一定符合它檢查的規則，但有些安全的程式會被拒絕。改寫程式、加上明確的範圍檢查，通常就能通過。驗證器本身也可能有錯，所以多數發行版預設禁止一般使用者載入。

## 掛到哪裡？

| 掛載點 | 用途 |
| --- | --- |
| [[linux-kprobes|kprobe、uprobe]] | 幾乎任何函式，但介面不保證穩定 |
| [[linux-ftrace|追蹤點、fentry]] | 較穩定或較快的觀測 |
| [[linux-perf|perf 事件]] | 定時取樣 |
| XDP、tc | 封包處理 |
| LSM | 安全決策 |
| struct_ops | 取代整組函式，例如 sched_ext 排程器 |

## 執行期間

程式執行時不能搬到其他處理器，多數情況也不能睡覺。沒有 JIT 時由 [`___bpf_prog_run`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/core.c#L1876) 直譯；一般都會用 JIT。

## CO-RE：編譯一次，到處執行

不同版本的核心，結構欄位的位置可能不同。編譯器記下「我要的是哪個欄位」，載入時再依目標核心的 BTF 換成正確的位移。

# 程式實作 {#implementation level=5}

## 迷你驗證器

支援六種指令，追蹤每個暫存器的範圍。`load` 以暫存器當作 16 格陣列的索引：

```python
def verify(prog, size=16, limit=1000):
    todo, seen = [(0, {})], 0                    # (指令位置, 每個暫存器的範圍)
    while todo:
        pc, regs = todo.pop()
        while True:
            seen += 1
            if seen > limit:
                return "too large"
            if not 0 <= pc < len(prog):
                return f"invalid insn {pc}"
            op, *a = prog[pc]
            if op == "exit":
                break
            r = a[0]
            if op == "mov":
                regs = {**regs, r: (a[1], a[1])}
            elif op == "byte":                   # 未知的輸入
                regs = {**regs, r: (0, 255)}
            elif r not in regs:
                return f"R{r} !read_ok"
            else:
                lo, hi = regs[r]
                if op == "add":
                    regs = {**regs, r: (lo + a[1], hi + a[1])}
                elif op == "load" and (lo < 0 or hi >= size):
                    return f"R{r} out of range {lo}..{hi}"
                elif op == "jge":                # if (r >= k) goto target
                    k, target = a[1], a[2]
                    if hi >= k:
                        todo.append((target, {**regs, r: (max(lo, k), hi)}))
                    if lo >= k:
                        break                    # 不可能往下走
                    regs = {**regs, r: (lo, min(hi, k - 1))}
            pc += 1
    return "ok"
```

```javascript
function verify(prog, size = 16, limit = 1000) {
  const todo = [[0, {}]]                         // [指令位置, 每個暫存器的範圍]
  let seen = 0
  while (todo.length) {
    let [pc, regs] = todo.pop()
    for (;; pc++) {
      if (++seen > limit) return 'too large'
      if (pc < 0 || pc >= prog.length) return `invalid insn ${pc}`
      const [op, r, k, target] = prog[pc]
      if (op === 'exit') break
      if (op === 'mov') { regs = { ...regs, [r]: [k, k] }; continue }
      if (op === 'byte') { regs = { ...regs, [r]: [0, 255] }; continue }   // 未知的輸入
      if (!regs[r]) return `R${r} !read_ok`
      const [lo, hi] = regs[r]
      if (op === 'add') regs = { ...regs, [r]: [lo + k, hi + k] }
      else if (op === 'load' && (lo < 0 || hi >= size)) return `R${r} out of range ${lo}..${hi}`
      else if (op === 'jge') {                   // if (r >= k) goto target
        if (hi >= k) todo.push([target, { ...regs, [r]: [Math.max(lo, k), hi] }])
        if (lo >= k) break                       // 不可能往下走
        regs = { ...regs, [r]: [lo, Math.min(hi, k - 1)] }
      }
    }
  }
  return 'ok'
}
```

`byte` 之後直接 `load` 會被拒絕，因為索引可能到 255。加上一次比較就能通過。真正的驗證器還會追蹤位元、指標種類與堆疊，並做狀態修剪。

## 常見錯誤

1. **使用 map 查詢的結果前沒有檢查是否為空。** 驗證器會拒絕。
2. **以為 kprobe 程式換個核心版本仍然能用。** 函式可能改名或被內嵌；應優先使用追蹤點。
3. **每個事件都送到使用者空間。** 應該在核心中先彙總到 map，只取結果。

# 延伸學習 {#beyond level=6}

## 自己動手

以下兩行出自 bpftrace 官方教學，需要 root 與支援的核心：

```bash
bpftrace -e 'tracepoint:raw_syscalls:sys_enter { @[comm] = count(); }'
bpftrace -e 'tracepoint:syscalls:sys_enter_openat { printf("%s %s\n", comm, str(args.filename)); }'
```

第一行統計每個程式的系統呼叫次數；第二行即時列出誰開了什麼檔案。`bpftool prog` 可以列出目前載入的所有程式。

## 接下來可以讀什麼？

- 各種工具如何選擇：[[linux-tracing-tools|Linux 追蹤工具總覽]]。
- 動態探測如何做到：[[linux-kprobes|kprobes]]。
