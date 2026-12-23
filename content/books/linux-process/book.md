---
id: linux-process
slug: linux-process
title: "Linux：行程的一生"
englishTitle: "Linux: The Life of a Process"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-core]
tags: ["Linux","task_struct","clone","殭屍行程"]
difficulty: intermediate
summary: "讀 v7.4 的 task_struct、kernel_clone 與 do_exit，看一個行程如何被複製出來、喚醒、結束，最後由父行程收走。"
coreIdea: "核心裡只有「工作」；行程與執行緒的差別，只在產生時選擇共用哪些資源。"
cover: { motif: gears, palette: terracotta }
metadata:
  constraints: ["殭屍行程會佔用 PID 直到父行程收走","CLONE_THREAD 必須同時共用訊號處理"]
  applications: ["理解 ps 顯示的狀態","排查殭屍行程","執行緒函式庫與容器的基礎"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: process-and-thread, note: "行程、執行緒與寫入時複製的概念" }
  - { type: prerequisite, targetId: linux-system-call, note: "clone 與 exit 的進入點" }
  - { type: used-by, targetId: linux-scheduler, note: "被喚醒之後就排隊等待執行" }
  - { type: used-by, targetId: linux-namespaces, note: "產生時可以換上新的命名空間" }
  - { type: related, targetId: linux-page-fault, note: "寫入時複製在分頁錯誤中完成" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "clone(2) — Linux manual page", authors: "Linux man-pages project", source: "man7.org", url: "https://man7.org/linux/man-pages/man2/clone.2.html", verified: true }
  - { title: "The UNIX Time-Sharing System", authors: "Dennis M. Ritchie, Ken Thompson", year: 1974, source: "Communications of the ACM 17(7), 365–375", url: "https://doi.org/10.1145/361011.361061", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

每一條執行路線在核心裡都是一個 [`task_struct`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/sched.h#L836)。行程與執行緒用的是同一個結構，也由同一個函式 [`kernel_clone`](https://elixir.bootlin.com/linux/v7.4/source/kernel/fork.c#L2749) 產生。差別只在參數：要共用，還是複製一份。

## 一生的四個階段

```mermaid
flowchart LR
  A["kernel_clone<br/>複製"] --> B["wake_up_new_task<br/>排隊"] --> C["執行與等待"] --> D["do_exit<br/>歸還資源"] --> E["EXIT_ZOMBIE"] --> F["release_task<br/>父行程收走"]
```

## 共用什麼，由旗標決定

| 旗標 | 有設定 | 沒設定 |
| --- | --- | --- |
| `CLONE_VM` | 共用記憶體 | 複製位址空間（寫入時才真的複製） |
| `CLONE_FILES` | 共用開啟的檔案 | 複製一份檔案表 |
| `CLONE_THREAD` | 同一個執行緒群組 | 新的行程 |

建立執行緒時全部設定；`fork` 則全部不設定。

# 建立直覺 {#intuition level=2}

## 生活化比喻

`task_struct` 像一份人事檔案夾，裡面多半是**指向別處的標籤**：住哪裡（`mm`）、手上有哪些鑰匙（`files`）、身分是什麼（`cred`）。

- 執行緒：影印檔案夾，但標籤都指向同一間房子、同一串鑰匙。
- 行程：連房子也另外準備一間，只是先掛上「與隔壁相同」的牌子，有人動了家具才真的搬。

## 一份檔案夾裡有什麼？

| 欄位 | 意義 |
| --- | --- |
| `__state` | 目前狀態 |
| `stack` | 核心堆疊 |
| `se` | 排程用的資料，見[[linux-scheduler|排程]] |
| `mm` | 位址空間；核心執行緒為空 |
| `pid`、`tgid` | 工作編號、執行緒群組編號 |
| `files`、`fs` | 開啟的檔案、目前目錄 |
| `nsproxy` | [[linux-namespaces|命名空間]] |
| `cgroups` | [[linux-cgroups|資源群組]] |

`getpid()` 回傳的是 `tgid`，所以同一行程的每條執行緒看到的 PID 都相同。

# 運作原理 {#how-it-works level=3}

## 產生

[`copy_process`](https://elixir.bootlin.com/linux/v7.4/source/kernel/fork.c#L2013) 依固定順序準備每一部分：

1. `dup_task_struct`：配置新的結構與核心堆疊。
2. `copy_creds`：身分與權限。
3. `sched_fork`：設定排程資料，但還不能執行。
4. `copy_files`、`copy_fs`、`copy_sighand`、`copy_signal`、`copy_mm`、`copy_namespaces`。
5. `copy_thread`：設定暫存器，讓子行程第一次執行時像是剛從系統呼叫返回。
6. `alloc_pid`：分配編號。

每一步都遵守同一個模式。以記憶體為例：

```c
/* kernel/fork.c:1559 · Linux v7.4 · GPL-2.0 */
	if (clone_flags & CLONE_VM) {
		mmget(oldmm);
		mm = oldmm;
	} else {
		mm = dup_mm(tsk, current->mm);
		if (!mm)
			return -ENOMEM;
	}
```

準備好之後，`kernel_clone` 才呼叫 `wake_up_new_task`，把它放進執行佇列。

## 結束

[`do_exit`](https://elixir.bootlin.com/linux/v7.4/source/kernel/exit.c#L900) 依序放掉記憶體、檔案、命名空間，最後在 [`exit_notify`](https://elixir.bootlin.com/linux/v7.4/source/kernel/exit.c#L742) 把自己標成 `EXIT_ZOMBIE`，並通知父行程。

為什麼不直接消失？因為父行程可能想知道結束代碼。**殭屍行程**就是「資源都還了，只剩一張寫著結果的紙條」。父行程呼叫 `wait` 時，才由 `release_task` 清掉。

# 深入分析 {#deep-dive level=4}

## 狀態是位元，不是列舉

```c
/* include/linux/sched.h:107 · Linux v7.4 · GPL-2.0 */
#define TASK_RUNNING			0x00000000
#define TASK_INTERRUPTIBLE		0x00000001
#define TASK_UNINTERRUPTIBLE		0x00000002
/* … */
#define TASK_WAKEKILL			0x00000100
/* … */
#define TASK_KILLABLE			(TASK_WAKEKILL | TASK_UNINTERRUPTIBLE)
```

以位元表示，喚醒者就能一次指定「符合其中任何一種就喚醒」。`TASK_KILLABLE` 就是這樣組合出來的：不受一般訊號打擾，但致命訊號仍然可以叫醒。`ps` 顯示的 `D` 就是不可中斷的等待，通常在等磁碟。

注意 `TASK_RUNNING` 同時代表「正在執行」與「排隊中」。要分辨兩者，得看它是不是該處理器目前的工作。

## 沒有位址空間的工作

核心執行緒的 `mm` 是空的。切換到它時，[`context_switch`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/core.c#L5552) 直接**借用**前一個工作的 `active_mm`，因為所有行程的核心區段都相同，不必更換分頁表，也省下重新填滿位址轉換快取的成本。

## init 不能死

`do_exit` 中有一段檢查：若全域 init 的最後一條執行緒結束，就直接 `panic`。沒有 init，孤兒行程就沒有人收養，系統無法正常運作。

## 失敗時怎麼辦？

`copy_process` 的任何一步都可能失敗。它在函式尾端放了一串 `goto` 標籤，依相反順序撤銷已完成的步驟。這是核心 C 程式最常見的錯誤處理方式。

# 程式實作 {#implementation level=5}

## 模擬共用與複製

```python
VM, FILES = 0x100, 0x400          # CLONE_VM, CLONE_FILES

class Shared:
    """有參考計數的資源"""
    def __init__(self, data):
        self.data, self.users = data, 1

    def get(self):
        self.users += 1
        return self

class Task:
    def __init__(self, mm, files):
        self.mm, self.files, self.state = mm, files, "RUNNING"

    def clone(self, flags):
        share = lambda r, flag: r.get() if flags & flag else Shared(dict(r.data))
        return Task(share(self.mm, VM), share(self.files, FILES))

    def exit(self):
        """歸還資源，成為殭屍；回傳真正釋放的數量"""
        freed = 0
        for r in (self.mm, self.files):
            r.users -= 1
            freed += r.users == 0
        self.state = "ZOMBIE"
        return freed

def demo():
    parent = Task(Shared({"x": 1}), Shared({}))
    thread, child = parent.clone(VM | FILES), parent.clone(0)
    thread.mm.data["x"] = 2       # 執行緒：父行程看得到
    child.mm.data["x"] = 9        # 行程：看不到
    return [parent.mm.data["x"], parent.mm.users, thread.exit(), parent.exit(), child.exit()]
```

```javascript
const VM = 0x100, FILES = 0x400   // CLONE_VM, CLONE_FILES

// 有參考計數的資源
class Shared {
  constructor(data) { this.data = data; this.users = 1 }
  get() { this.users++; return this }
}

class Task {
  constructor(mm, files) { this.mm = mm; this.files = files; this.state = 'RUNNING' }

  clone(flags) {
    const share = (r, flag) => (flags & flag ? r.get() : new Shared({ ...r.data }))
    return new Task(share(this.mm, VM), share(this.files, FILES))
  }

  // 歸還資源，成為殭屍；回傳真正釋放的數量
  exit() {
    let freed = 0
    for (const r of [this.mm, this.files]) if (--r.users === 0) freed++
    this.state = 'ZOMBIE'
    return freed
  }
}

function demo() {
  const parent = new Task(new Shared({ x: 1 }), new Shared({}))
  const thread = parent.clone(VM | FILES), child = parent.clone(0)
  thread.mm.data.x = 2            // 執行緒：父行程看得到
  child.mm.data.x = 9             // 行程：看不到
  return [parent.mm.data.x, parent.mm.users, thread.exit(), parent.exit(), child.exit()]
}
```

`shared` 用參考計數表示還有幾個工作在用。最後一個離開時才真的釋放，這正是 `mmget` 與 `exit_mm` 的角色。

## 常見錯誤

1. **父行程沒有呼叫 `wait`。** 殭屍會一直占用 PID。若父行程先結束，孤兒會由 init 或指定的收養者接手並回收。
2. **在多執行緒程式中呼叫 `fork` 後繼續執行。** 子行程只有呼叫者那一條執行緒，其他執行緒當時握著的鎖永遠不會解開。安全的做法是立刻 `exec`。
3. **試圖 `kill -9` 殭屍。** 它已經結束了，要處理的是父行程。

# 延伸學習 {#beyond level=6}

## 更新的介面

- `clone3` 以結構傳遞參數，可以繼續增加欄位，例如 `CLONE_INTO_CGROUP` 讓子行程一出生就在指定的 cgroup。
- **pidfd** 用檔案描述子代表行程，避免編號被回收後誤殺別人。

## 接下來可以讀什麼？

- 被喚醒之後輪到誰：[[linux-scheduler|EEVDF 排程器]]。
- 複製位址空間為什麼這麼快：[[linux-page-fault|分頁錯誤與寫入時複製]]。
