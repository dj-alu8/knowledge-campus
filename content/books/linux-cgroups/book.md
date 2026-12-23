---
id: linux-cgroups
slug: linux-cgroups
title: "Linux：cgroup 資源控制"
englishTitle: "Linux: Resource Control with cgroups"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-isolation]
tags: ["Linux","cgroup","資源限制","容器"]
difficulty: advanced
summary: "讀 v7.4 的 cgroup、記憶體控制器、pids 控制器與 CPU 頻寬控制，看「限制一組程式」在程式碼裡究竟是什麼。"
coreIdea: "行程排成一棵樹；每用一份資源，就在自己到根的每一層都記上一筆，任何一層超過都不行。"
cover: { motif: graph/bfs, palette: terracotta }
metadata:
  constraints: ["以 cgroup v2 為準","層數越深，每次計費走的路越長，因此記憶體採批次預收"]
  applications: ["容器的記憶體與 CPU 上限","systemd 管理服務","防止 fork 炸彈"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-process, note: "每個工作屬於一個 cgroup" }
  - { type: related, targetId: linux-namespaces, note: "容器的另一半：隔離視野" }
  - { type: related, targetId: linux-scheduler, note: "CPU 的權重與頻寬在排程器中實現" }
  - { type: related, targetId: linux-page-reclaim, note: "超過上限時只回收這一組" }
  - { type: related, targetId: binary-search-tree, note: "計費是沿著父節點往根走" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "Control Group v2", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/admin-guide/cgroup-v2.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

單一行程的限制擋不住「開很多行程一起用」。**cgroup** 把行程分組，對整組設定上限、權重與統計。

在 cgroup v2 中，整個系統只有一棵樹，以檔案系統的形式掛在 `/sys/fs/cgroup`。建立目錄就是建立群組，寫入檔案就是設定。

## 常用的設定

| 檔案 | 作用 |
| --- | --- |
| `cgroup.procs` | 寫入 PID，把行程移進來 |
| `memory.max` | 記憶體硬上限，回收不下來就觸發 OOM |
| `memory.high` | 超過後開始放慢並回收 |
| `cpu.max` | 每個週期最多用多少 CPU 時間 |
| `cpu.weight` | 競爭時的相對比例，預設 100 |
| `pids.max` | 最多幾個工作 |

# 建立直覺 {#intuition level=2}

## 生活化比喻

公司的預算是一棵樹：公司 → 部門 → 小組。小組買東西時，同時計入小組、部門與公司的支出。只要有一層超支，這筆採購就不准，而且已經記到其他層的帳要**撤銷**。

所以，即使小組自己還有額度，部門用完了也不能買。

## 限制與權重

- **限制**（`max`）：無論有沒有人搶，都不能超過。
- **權重**（`weight`）：只有大家搶的時候才有用；沒人搶時，可以用到全部。
- **保護**（`min`、`low`）：別人不夠用時，也不會來搶走這一份。

# 運作原理 {#how-it-works level=3}

## 沿著樹往上計費

記憶體的計數器在 [`page_counter_try_charge`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_counter.c#L139)：

```c
/* mm/page_counter.c:139 · Linux v7.4 · GPL-2.0 */
	for (c = counter; c; c = c->parent) {
		long new;
/* … */
		new = atomic_long_add_return(nr_pages, &c->usage);
		if (new > c->max) {
			atomic_long_sub(nr_pages, &c->usage);
/* … */
			*fail = c;
			goto failed;
		}
/* … */
failed:
	for (c = counter; c != *fail; c = c->parent)
		page_counter_cancel(c, nr_pages);
```

先加，再檢查；失敗時，把這一層與之前每一層都減回來。先加再檢查，是為了讓多顆處理器同時計費時也不會一起超過上限。

## 記憶體超過上限時

[`try_charge_memcg`](https://elixir.bootlin.com/linux/v7.4/source/mm/memcontrol.c#L2708) 依序嘗試：

1. 使用這顆處理器**事先預收**的額度，完全不必走訪整棵樹。
2. 沿著樹計費；為了補充預收額度，一次多收一批。
3. 超過上限 → 只針對**超過的那一層**回收記憶體，再試一次。
4. 仍然不行 → 在這個群組內啟動 [[linux-page-reclaim|OOM killer]]，不影響其他群組。

## 行程數量

[`pids_can_fork`](https://elixir.bootlin.com/linux/v7.4/source/kernel/cgroup/pids.c#L278) 在 `fork` 途中檢查。寫法與上面幾乎相同，失敗時 `fork` 回傳 `-EAGAIN`。這足以擋下 fork 炸彈。

## 一個工作如何知道自己屬於誰？

`task_struct` 的 `cgroups` 指向 [`css_set`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/cgroup-defs.h#L286)，裡面有每個控制器的指標。多個行程的組合相同時，就共用同一個。

# 深入分析 {#deep-dive level=4}

## CPU 頻寬：額度與週期

`cpu.max` 寫入 `50000 100000`，表示每 100 毫秒最多使用 50 毫秒。實作在 [[linux-scheduler|排程器]]：

1. 每個週期開始時，[`__refill_cfs_bandwidth_runtime`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L6789) 補滿全域額度。
2. 每顆處理器一次領走一小段，預設 5 毫秒。
3. 執行時扣除，見 [`__account_cfs_rq_runtime`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L6842)。
4. 領不到就暫停整組，直到下個週期。

## 為什麼平均用量很低卻會卡頓？

假設額度是每 100 毫秒 50 毫秒，程式有 10 條執行緒同時工作：5 毫秒的實際時間就用完額度，接下來 95 毫秒全部暫停。從平均看只用了半顆處理器，使用者卻感受到延遲。

`cpu.stat` 的 `nr_throttled` 會顯示這種情況。`cpu.max.burst` 可以累積沒用完的額度，用來應付短暫的高峰。

## 只有葉節點可以放行程

v2 規定：一個群組若要把控制器分給子群組，自己就不能直接包含行程（根除外）。否則「自己的行程」與「子群組」之間該如何競爭，沒有明確的定義。

## 記憶體算誰的？

以**第一個用到這一頁**的群組為準。共用的檔案快取因此可能全部算在先讀取的人身上。搬移行程時，已經用掉的記憶體也不會跟著過去。

## 成本

每次計費與樹的深度成正比。記憶體配置太頻繁，所以用預收把成本攤薄；`fork` 較少，直接走訪即可。

# 程式實作 {#implementation level=5}

## 模擬階層計費

```python
class Counter:
    def __init__(self, limit, parent=None):
        self.usage, self.limit, self.parent = 0, limit, parent

    def try_charge(self, n):
        c = self
        while c:
            c.usage += n
            if c.usage > c.limit:            # 這一層超過：全部撤銷
                fail, c = c, self
                while c is not fail:
                    c.usage -= n
                    c = c.parent
                fail.usage -= n
                return fail
            c = c.parent
        return None                          # 成功

def demo():
    company = Counter(100)
    dept = Counter(8, company)
    team, other = Counter(10, dept), Counter(100, company)
    usage = lambda: [c.usage for c in (team, dept, company)]
    first = team.try_charge(5) is None
    second = team.try_charge(5) is dept
    return [first, second, usage(), other.try_charge(90) is None, team.try_charge(3) is None, usage()]
```

```javascript
class Counter {
  constructor(limit, parent = null) { this.usage = 0; this.limit = limit; this.parent = parent }

  tryCharge(n) {
    for (let c = this; c; c = c.parent) {
      c.usage += n
      if (c.usage > c.limit) {               // 這一層超過：全部撤銷
        for (let u = this; u !== c; u = u.parent) u.usage -= n
        c.usage -= n
        return c
      }
    }
    return null                              // 成功
  }
}

function demo() {
  const company = new Counter(100)
  const dept = new Counter(8, company)
  const team = new Counter(10, dept), other = new Counter(100, company)
  const usage = () => [team, dept, company].map((c) => c.usage)
  const first = team.tryCharge(5) === null
  const second = team.tryCharge(5) === dept
  return [first, second, usage(), other.tryCharge(90) === null, team.tryCharge(3) === null, usage()]
}
```

小組自己的上限是 10，但部門只有 8，所以第二次請求 5 會失敗，而且計數恢復原狀。

## 常見錯誤

1. **失敗時忘記撤銷已經加上的層。** 額度會越來越少。
2. **只設 `memory.max`，不設 `memory.high`。** 沒有緩衝，一超過就可能被終止。
3. **讓程式依主機的處理器數量決定執行緒數。** 在 `cpu.max` 很小的容器裡，會很快用完額度而暫停。

# 延伸學習 {#beyond level=6}

## 自己動手

以下指令需要 root，並假設系統使用 cgroup v2：

```bash
mkdir /sys/fs/cgroup/demo
echo 50M > /sys/fs/cgroup/demo/memory.max
echo $$  > /sys/fs/cgroup/demo/cgroup.procs    # 把目前的 shell 移進去
cat /sys/fs/cgroup/demo/memory.events          # max 與 oom_kill 的次數
systemd-run --scope -p MemoryMax=50M 程式       # 由 systemd 代勞
```

`memory.pressure`、`cpu.pressure` 與 `io.pressure` 會顯示這個群組有多少時間在等待資源，比單看用量更能反映是否受到影響。

## 接下來可以讀什麼？

- 容器的另一半：[[linux-namespaces|命名空間]]。
- 權重如何變成時間：[[linux-scheduler|EEVDF 排程器]]。
