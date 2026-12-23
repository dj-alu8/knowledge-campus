---
id: linux-perf
slug: linux-perf
title: "Linux：perf 事件與取樣"
englishTitle: "Linux: perf Events and Sampling"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-tracing]
tags: ["Linux","perf","PMU","取樣","火焰圖"]
difficulty: intermediate
summary: "讀 v7.4 的 kernel/events：硬體計數器如何變成取樣、為什麼要用不可遮罩中斷，以及計數器不夠時如何估計。"
coreIdea: "讓計數器每數到 N 就打斷一次，記下當時正在執行哪裡；樣本越多的地方，花的時間越多。"
cover: { motif: math/growth, palette: plum }
metadata:
  constraints: ["取樣是估計，短暫的事件可能看不到","可用的硬體事件依處理器而定","虛擬機中可能沒有硬體計數器"]
  applications: ["找出最耗時的函式","量測快取失誤與分支預測","產生火焰圖"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-tracing-tools, note: "計數、取樣與追蹤的差別" }
  - { type: prerequisite, targetId: linux-interrupts, note: "取樣由中斷觸發" }
  - { type: related, targetId: linux-scheduler, note: "事件可以跟著工作切換" }
  - { type: related, targetId: linux-ebpf, note: "在每個樣本上執行程式" }
  - { type: related, targetId: linux-ftrace, note: "追蹤點也能當作 perf 事件" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "perf_event_open(2) — Linux manual page", authors: "Linux man-pages project", source: "man7.org", url: "https://man7.org/linux/man-pages/man2/perf_event_open.2.html", verified: true }
  - { title: "Perf events and tool security", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/admin-guide/perf-security.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

現代處理器內建一組**效能計數器**（PMU），可以計算經過幾個週期、執行幾條指令、發生幾次快取失誤。Linux 以 `perf_event_open` 系統呼叫統一這些計數器，以及核心自己的軟體事件。

## 兩種使用方式

| 方式 | 指令 | 得到什麼 |
| --- | --- | --- |
| 計數 | `perf stat ./程式` | 總數，例如每個週期執行幾條指令 |
| 取樣 | `perf record -g ./程式` | 時間花在哪些函式 |

## 簡單範例

在 100 個樣本中，有 60 個落在 `parse()`，就估計它約占 60% 的時間。不需要在程式中加入任何計時。

# 建立直覺 {#intuition level=2}

## 生活化比喻

想知道一位主廚的時間花在哪裡，不必全程錄影，只要每隔幾分鐘看一眼並記下他在做什麼。看了一百次，有四十次在切菜，切菜大約就占四成。

- 看得越頻繁越準確，但也越打擾他。
- 只花一秒的動作很可能完全沒看到。
- 若你剛好與他的節奏同步，每次都看到同一件事，就會誤判。所以取樣頻率常選 99 而不是 100，避免與定時工作同步。

## 準確度

$n$ 個樣本中估計占比為 $p$ 時，標準誤差約為 $\sqrt{p(1-p)/n}$。1000 個樣本估計 60%，誤差約為 1.5 個百分點；要讓誤差減半，需要四倍的樣本。

# 運作原理 {#how-it-works level=3}

## 計數器如何變成取樣？

想要每 100 萬個週期取樣一次，核心就把計數器設成「還差 100 萬就溢位」。計數到了便溢位並觸發中斷，[`x86_pmu_handle_irq`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/events/core.c#L2158) 檢查每個計數器：

```c
/* arch/x86/events/core.c:2158 · Linux v7.4 · GPL-2.0 */
		val = static_call(x86_pmu_update)(event);
		if (val & (1ULL << (x86_pmu.cntval_bits - 1)))
			continue;
/* … */
		if (!static_call(x86_pmu_set_period)(event))
			continue;
/* … */
		perf_event_overflow(event, &data, regs);
```

1. 計數器溢位了嗎？沒有就跳過。
2. 重新設定下一次的起點。
3. 交給 [`__perf_event_overflow`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/core.c#L10966) 記錄：目前的指令位址、行程、呼叫堆疊等。

## 為什麼用不可遮罩中斷？

若使用一般中斷，核心關閉中斷的期間就取不到樣本，全部會堆到重新開啟的那一刻，結果看起來像是「開啟中斷」這個動作最耗時。x86 把 PMU 的中斷設為 NMI，因此連關閉中斷的程式碼也能取樣。

## 寫到哪裡？

樣本寫入與使用者空間共用的環形緩衝區，見 [`__perf_output_begin`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/ring_buffer.c#L153)。核心只推進 `data_head`，工具只推進 `data_tail`。空間不夠就丟棄並累計數量，之後再插入一筆「遺失」紀錄，所以工具可以告訴你漏了多少。

# 深入分析 {#deep-dive level=4}

## 固定頻率，而不是固定次數

「每 100 萬個週期一次」在忙碌時取樣很多，在閒置時很少。指定 `-F 99` 時，核心會不斷調整間隔，讓每秒大約 99 次。[`perf_calculate_period`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/core.c#L4391) 的目標是：

$$
\text{period} = \frac{\text{count} \times 10^9}{\text{nsec} \times \text{frequency}}
$$

也就是「依照最近的速度，數到多少次剛好是一個取樣間隔」。

## 計數器不夠時：輪流使用

處理器通常只有少數幾個可程式化的計數器。要求更多事件時，核心定時輪換，每個事件只量到一部分時間，再依比例放大：

$$
\text{估計值} = \text{原始計數} \times \frac{\text{time\_enabled}}{\text{time\_running}}
$$

`perf stat` 在右側以百分比標示實際量測的時間。若程式各階段的行為差異很大，這個估計可能不準；應該減少事件，或分批執行。

## 保護系統

若取樣太頻繁，光是處理中斷就會占滿處理器。核心限制每個時脈週期的樣本數，超過就暫時停止該事件；處理時間過長時，還會自動調低上限。這時會看到「perf: interrupt took too long」的訊息。

## 呼叫堆疊怎麼取得？

| 方法 | 需要 |
| --- | --- |
| 框架指標 | 編譯時保留（`-fno-omit-frame-pointer`） |
| DWARF | 複製一段堆疊，事後再解析，資料量大 |
| LBR | 處理器記錄最近的分支，深度有限 |
| ORC | 核心自己的函式使用 |

堆疊看起來斷掉或很淺時，多半是因為程式沒有保留框架指標。

## 其他事件來源

[[linux-ftrace|追蹤點]]、[[linux-kprobes|kprobe]] 與硬體斷點都能以同一個系統呼叫開啟；[[linux-ebpf|BPF 程式]]也可以掛在事件上，直接在核心中彙總樣本。

# 程式實作 {#implementation level=5}

## 從樣本到報表

`fold` 把相同的堆疊合併，這正是火焰圖的輸入格式；`share` 計算每個函式的自身占比與包含子函式的占比；`scale` 是輪流計數的換算：

```python
def fold(samples):
    """每個樣本是由外到內的呼叫堆疊"""
    counts = {}
    for stack in samples:
        key = ";".join(stack)
        counts[key] = counts.get(key, 0) + 1
    return counts

def share(samples):
    own, total = {}, {}
    for stack in samples:
        own[stack[-1]] = own.get(stack[-1], 0) + 1
        for func in set(stack):                  # 遞迴時同一個函式只算一次
            total[func] = total.get(func, 0) + 1
    n = len(samples)
    return {f: [100 * own.get(f, 0) / n, 100 * total[f] / n] for f in sorted(total)}

def scale(raw, enabled, running):
    return round(raw * enabled / running) if running else 0
```

```javascript
// 每個樣本是由外到內的呼叫堆疊
function fold(samples) {
  const counts = {}
  for (const stack of samples) {
    const key = stack.join(';')
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

function share(samples) {
  const own = {}, total = {}
  for (const stack of samples) {
    own[stack.at(-1)] = (own[stack.at(-1)] ?? 0) + 1
    for (const f of new Set(stack)) total[f] = (total[f] ?? 0) + 1   // 遞迴時同一個函式只算一次
  }
  const n = samples.length
  return Object.fromEntries(Object.keys(total).sort().map((f) => [f, [100 * (own[f] ?? 0) / n, 100 * total[f] / n]]))
}

function scale(raw, enabled, running) {
  return running ? Math.round(raw * enabled / running) : 0
}
```

`main` 的自身占比是 0，但包含子函式是 100%。要最佳化的是自身占比高的函式。

## 常見錯誤

1. **只看處理器時間，卻去查等待的問題。** 睡覺中的程式不會被取樣；應該追蹤離開處理器的時間。
2. **用沒有最佳化的版本量測。** 結果不能代表正式版本。
3. **對差距很小的結果下結論。** 先看樣本數與誤差。

# 延伸學習 {#beyond level=6}

## 自己動手

以下指令的輸出依系統而定；觀察核心或其他使用者的程式需要額外權限：

```bash
perf stat ./程式                          # 週期、指令、分支預測
perf record -F 99 -g -- ./程式            # 每秒約 99 次，附呼叫堆疊
perf report                               # 互動式檢視
perf top                                  # 即時顯示整個系統
perf list                                 # 有哪些事件可用
```

## 火焰圖怎麼看？

每個方塊是一個函式，寬度是樣本占比，上下是呼叫關係。左右順序**不代表**時間先後，只是把相同的合併在一起。先找最上層又寬的方塊：那裡就是自身時間最多的地方。

## 接下來可以讀什麼？

- 看見每一次事件，而不是取樣：[[linux-ftrace|ftrace]]。
- 在核心中彙總：[[linux-ebpf|eBPF]]。
