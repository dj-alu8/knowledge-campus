---
id: linux-kernel
slug: linux-kernel
title: "Linux 核心原始碼地圖"
englishTitle: "A Map of the Linux Kernel Source"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-core]
tags: ["Linux","核心","原始碼","開機"]
difficulty: intermediate
summary: "以 2026 年 12 月發布的 Linux v7.4 為準，說明原始碼目錄如何分工、開機時依什麼順序建立各子系統，以及怎麼在 Elixir 與 GitHub 上查證書中的每一個函式。"
coreIdea: "核心雖有近四千萬行，機制的主幹卻集中在幾個小目錄；先認得地圖，就能從任何一個系統呼叫走到底層。"
cover: { motif: structure, palette: night }
metadata:
  constraints: ["行號與函式名稱只對應 v7.4，其他版本可能不同","以 x86-64 為例，其他架構的進入點不同"]
  applications: ["閱讀核心原始碼","除錯時從函式名稱找到子系統","決定從哪一本書開始讀"]
relationships:
  - { type: prerequisite, targetId: process-and-thread, note: "先知道行程是什麼" }
  - { type: prerequisite, targetId: system-call, note: "使用者程式進入核心的門" }
  - { type: used-by, targetId: linux-system-call, note: "追蹤一次呼叫的完整路徑" }
  - { type: used-by, targetId: linux-scheduler, note: "核心如何決定下一個執行誰" }
  - { type: used-by, targetId: linux-page-fault, note: "記憶體如何在第一次使用時才配置" }
  - { type: used-by, targetId: linux-vfs, note: "所有檔案系統共用的介面" }
  - { type: used-by, targetId: linux-tracing-tools, note: "看見核心正在做什麼" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "HOWTO do Linux kernel development", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/process/howto.html", verified: true }
  - { title: "Rust", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/rust/index.html", verified: true }
  - { title: "The UNIX Time-Sharing System", authors: "Dennis M. Ritchie, Ken Thompson", year: 1974, source: "Communications of the ACM 17(7), 365–375", url: "https://doi.org/10.1145/361011.361061", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

Linux 核心是在硬體與程式之間的那一層：分配處理器、記憶體與裝置，並讓程式彼此隔離。它的原始碼完全公開，任何一個機制都可以直接讀到。

這個系列的書以 **v7.4**（2026 年 12 月 20 日發布）為準。書中的函式名稱都是連結，點下去會到 [Elixir](https://elixir.bootlin.com/linux/v7.4/source) 上的同一行。

## 六大類機制

| 類別 | 回答的問題 | 從哪裡讀起 |
| --- | --- | --- |
| 總覽與行程 | 程式如何進入核心、如何產生、輪到誰執行 | [[linux-system-call|系統呼叫]]、[[linux-process|行程]]、[[linux-scheduler|排程]]、[[linux-cfs|CFS（舊版排程）]] |
| 同步與中斷 | 多顆處理器如何安全地共用資料、如何回應硬體 | [[linux-locking|鎖]]、[[linux-rcu|RCU]]、[[linux-interrupts|中斷]] |
| 記憶體 | 頁從哪裡來、何時給、何時收回 | [[linux-page-fault|分頁錯誤]]、[[linux-page-allocator|頁配置器]]、[[linux-slab|slab]]、[[linux-page-reclaim|回收]] |
| 檔案與網路 | 資料如何進出 | [[linux-vfs|VFS]]、[[linux-page-cache|分頁快取]]、[[linux-io-uring|io_uring]]、[[linux-network-receive|網路接收]] |
| 隔離與擴充 | 容器靠什麼做成、如何安全地加入自己的程式 | [[linux-namespaces|命名空間]]、[[linux-cgroups|cgroup]]、[[linux-ebpf|eBPF]] |
| 追蹤與觀測 | 如何看見核心正在做什麼 | [[linux-tracing-tools|工具總覽]]、[[linux-kprobes|kprobes]]、[[linux-ftrace|ftrace]]、[[linux-perf|perf]] |

# 建立直覺 {#intuition level=2}

## 一座城市的分區

把原始碼想成一座城市。`kernel/`、`mm/` 是市政中心，面積很小，卻決定所有規則。`drivers/` 是廣大的工業區，每一家工廠對應一種硬體；你的電腦只會用到其中幾家。

## 各區有多大？

以下統計 v7.4 中副檔名為 `.c`、`.h`、`.S`、`.rs` 的檔案，共 38,859,445 行：

| 目錄 | 行數 | 占比 | 內容 |
| --- | --: | --: | --- |
| `drivers/` | 26,771,199 | 68.9% | 裝置驅動程式，光是 `drivers/gpu` 就有 873 萬行 |
| `arch/` | 2,540,508 | 6.5% | 各處理器架構的專屬程式 |
| `fs/` | 1,717,480 | 4.4% | VFS 與各種檔案系統 |
| `sound/` | 1,712,667 | 4.4% | 音效 |
| `tools/` | 1,538,495 | 4.0% | 測試與 perf 等工具 |
| `include/` | 1,493,091 | 3.8% | 共用標頭檔 |
| `net/` | 1,309,608 | 3.4% | 網路協定 |
| `kernel/` | 592,170 | 1.5% | 排程、鎖、中斷、cgroup、BPF |
| `mm/` | 234,348 | 0.6% | 記憶體管理 |
| `rust/` | 173,241 | 0.4% | 讓驅動程式能以 Rust 撰寫的介面與函式庫 |

所以不必被總行數嚇到：本系列談的機制，大多在合計約 2% 的 `kernel/` 與 `mm/` 裡。

# 運作原理 {#how-it-works level=3}

## 開機：機制依序就位

組合語言的啟動碼完成後，第一個 C 函式是 [`start_kernel`](https://elixir.bootlin.com/linux/v7.4/source/init/main.c#L1057)。它的呼叫順序就是一張相依關係圖：

```mermaid
flowchart LR
  A[start_kernel] --> B[trap_init] --> C[mm_core_init] --> D[sched_init] --> E[rcu_init]
  E --> F[early_irq_init] --> G[timers_init] --> H[softirq_init] --> I[rest_init]
  I --> J["PID 1<br/>kernel_init"]
  I --> K["PID 2<br/>kthreadd"]
  I --> L["閒置工作"]
```

1. `trap_init` 設好例外處理，之後才能處理分頁錯誤。
2. `mm_core_init` 建立記憶體配置器，之後才有 `kmalloc` 可用。
3. `sched_init` 建立每顆處理器的執行佇列。
4. `rcu_init`、`early_irq_init`、`timers_init`、`softirq_init` 依序就位。
5. 最後呼叫 [`rest_init`](https://elixir.bootlin.com/linux/v7.4/source/init/main.c#L751)。

## 三個最早的行程

`rest_init` 做了三件事：

- 產生 PID 1，執行 [`kernel_init`](https://elixir.bootlin.com/linux/v7.4/source/init/main.c#L1624)，稍後變成使用者空間的 init（例如 systemd）。
- 產生 `kthreadd`，之後所有核心執行緒都由它建立。
- 自己進入 `cpu_startup_entry`，變成閒置工作：沒有事做時就執行它。

# 深入分析 {#deep-dive level=4}

## 單體核心，但可以載入模組

Linux 是**單體核心**：排程、檔案系統與驅動程式都在同一個位址空間裡，互相呼叫就是一般的函式呼叫，很快；代價是一個驅動程式的錯誤可能弄壞整個系統。模組讓驅動程式可以在執行時載入，但載入後仍然在同一個空間，並沒有隔離。

相對地，[[linux-ebpf|eBPF]] 程式在載入前要通過驗證，Rust 則在編譯時排除許多記憶體錯誤，兩者都是在不放棄單體架構的前提下提高安全性。

## 用函式指標做出「介面」

C 沒有類別，核心以**裝滿函式指標的結構**表達介面。讀懂這個模式，就能讀懂大半的核心：

| 介面 | 誰來實作 |
| --- | --- |
| [`sched_class`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/sched.h#L2715) | 各種排程類別 |
| [`file_operations`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L1925) | 檔案系統與裝置 |
| [`net_device_ops`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/netdevice.h#L1467) | 網路卡驅動程式 |

看到 `x->ops->func()` 時，下一步就是找「誰填了這個欄位」。

## 熱路徑與冷路徑

原始碼裡常見 `likely()` 與 `unlikely()`，它們告訴編譯器哪一邊比較常發生。閱讀時先跟著 `likely` 那一側走，就是最常見的路徑。

# 程式實作 {#implementation level=5}

## 在網站上查

- **Elixir**：`https://elixir.bootlin.com/linux/v7.4/A/ident/<名稱>` 會列出一個識別字的定義與所有使用處，適合追蹤呼叫關係。
- **GitHub**：`https://github.com/torvalds/linux/tree/v7.4`，適合看某一行是哪次修改加入的，以及修改者寫的理由。

## 在自己的電腦查

只抓最新一版、並且不下載用不到的內容，可以省下大量時間：

```bash
git clone --depth 1 --branch v7.4 --filter=blob:none https://github.com/torvalds/linux
cd linux
git grep -n "pick_eevdf("            # 找出定義與呼叫處
make tags                            # 建立編輯器用的索引
```

## 閱讀步驟

1. 從一個具體問題開始，例如「`read` 怎麼把資料交給我」。
2. 找到進入點：系統呼叫都以 `SYSCALL_DEFINE` 定義。
3. 第一遍只看 `likely` 的路徑，跳過錯誤處理與 `#ifdef`。
4. 遇到結構時，先讀欄位的註解。鎖的規則往往寫在那裡。

## 常見錯誤

1. **拿舊文章對照新程式碼。** 許多函式已經改名或整個重寫，例如 v7.4 的 slab 配置器與多數教科書的描述完全不同。
2. **以為每一段都會執行。** `#ifdef CONFIG_…` 表示取決於編譯設定。

# 延伸學習 {#beyond level=6}

## 版本怎麼來的？

主線大約每兩三個月發布一版：先開放兩週左右的合併窗口，再以每週一個 `-rc` 穩定下來。v7.4 就經過 rc1 到 rc7。部分版本會成為長期維護版，只收修正。

## 建議的閱讀順序

1. 先讀 [[linux-system-call|系統呼叫的完整路徑]]，它把使用者空間與核心接起來。
2. 再依興趣選一類往下走；每本書都會標明先備知識。
3. 想知道一般原理而不是 Linux 的做法，可以先讀[[cpu-scheduling|CPU 排程]]、[[virtual-memory|虛擬記憶體]]與[[file-system|檔案系統]]。
