---
id: linux-namespaces
slug: linux-namespaces
title: "Linux：命名空間"
englishTitle: "Linux: Namespaces"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-isolation]
tags: ["Linux","命名空間","容器","PID"]
difficulty: intermediate
summary: "讀 v7.4 的 nsproxy 與 PID 命名空間，看同一個行程為什麼可以同時擁有好幾個編號，以及容器如何由八種命名空間組成。"
coreIdea: "不改變資源本身，只改變每個行程「看得到什麼」；容器就是一組換過命名空間的普通行程。"
cover: { motif: mst/grow, palette: sky }
metadata:
  constraints: ["只隔離視野，不限制用量，用量由 cgroup 負責","所有容器共用同一個核心"]
  applications: ["Docker 與 Kubernetes","沙箱","在測試中模擬多台主機的網路"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-process, note: "命名空間在 clone 時決定" }
  - { type: related, targetId: linux-cgroups, note: "容器的另一半：限制用量" }
  - { type: related, targetId: linux-vfs, note: "掛載命名空間決定看到的檔案樹" }
  - { type: related, targetId: linux-network-receive, note: "每個網路命名空間各有介面與規則" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "namespaces(7) — Linux manual page", authors: "Linux man-pages project", source: "man7.org", url: "https://man7.org/linux/man-pages/man7/namespaces.7.html", verified: true }
  - { title: "clone(2) — Linux manual page", authors: "Linux man-pages project", source: "man7.org", url: "https://man7.org/linux/man-pages/man2/clone.2.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

一般情況下，所有行程看到同一份行程清單、同一個主機名稱、同一組網路介面。**命名空間**讓不同的行程看到不同的版本。

核心中其實沒有「容器」這種物件。容器是使用者空間的工具把命名空間、[[linux-cgroups|cgroup]] 與權限限制組合起來的結果。

## 八種命名空間

| 旗標 | 隔離什麼 |
| --- | --- |
| `CLONE_NEWNS` | 掛載點 |
| `CLONE_NEWPID` | 行程編號 |
| `CLONE_NEWNET` | 網路介面、路由、防火牆 |
| `CLONE_NEWUTS` | 主機名稱 |
| `CLONE_NEWIPC` | System V IPC、POSIX 訊息佇列 |
| `CLONE_NEWUSER` | 使用者編號與權限 |
| `CLONE_NEWCGROUP` | cgroup 的根目錄 |
| `CLONE_NEWTIME` | 開機後經過的時間 |

# 建立直覺 {#intuition level=2}

## 生活化比喻

一棟大樓裡有幾間公司。每家公司都有自己的「1 號員工」，在公司內說「1 號」絕不會弄錯。但大樓管理員另有一份總名冊，同一個人在上面可能是 5071 號。

- 公司內的人看不到其他公司的員工。
- 管理員看得到所有人，用的是另一套編號。

PID 命名空間就是這樣：**同一個行程在每一層各有一個編號**。

## 巢狀的編號

```mermaid
flowchart TD
  R["根命名空間（第 0 層）<br/>PID 1, 2, 3, 4"] --> A["容器甲（第 1 層）<br/>根的 3 號在這裡是 1 號"]
  R --> B["容器乙（第 1 層）<br/>根的 4 號在這裡是 1 號"]
```

從外面看得到裡面，從裡面看不到外面。最多可以巢狀 32 層。

# 運作原理 {#how-it-works level=3}

## 建立

`clone`、`unshare` 或 `setns` 可以改變命名空間。建立行程時走到 [`copy_namespaces`](https://elixir.bootlin.com/linux/v7.4/source/kernel/nsproxy.c#L169)：

```c
/* kernel/nsproxy.c:169 · Linux v7.4 · GPL-2.0 */
	if (likely(!(flags & (CLONE_NS_ALL & ~CLONE_NEWUSER)))) {
		if ((flags & CLONE_VM) ||
		    likely(old_ns->time_ns_for_children == old_ns->time_ns)) {
			get_nsproxy(old_ns);
			return 0;
		}
	} else if (!ns_capable(user_ns, CAP_SYS_ADMIN))
		return -EPERM;
```

- 沒有要求新的命名空間（最常見）→ 只把共用的 `nsproxy` 參考計數加一。
- 有要求 → 檢查權限，再由 [`create_new_namespaces`](https://elixir.bootlin.com/linux/v7.4/source/kernel/nsproxy.c#L88) 逐一處理每種命名空間。

## nsproxy：集中一處

每個工作的 `nsproxy` 指向一組命名空間：

```c
/* include/linux/nsproxy.h:32 · Linux v7.4 · GPL-2.0 */
struct nsproxy {
	refcount_t count;
	struct uts_namespace *uts_ns;
	struct ipc_namespace *ipc_ns;
	struct mnt_namespace *mnt_ns;
	struct pid_namespace *pid_ns_for_children;
	struct net 	     *net_ns;
	struct time_namespace *time_ns;
	struct time_namespace *time_ns_for_children;
	struct cgroup_namespace *cgroup_ns;
};
```

絕大多數行程的組合都相同，所以共用一個結構，`fork` 時只需更動一個計數。

使用者命名空間不在這裡，而是放在身分資料 `cred` 中，因為它決定的是權限。

## 編號如何對應？

[`struct pid`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/pid.h#L17) 的 `numbers` 陣列記錄每一層的編號，層數就是索引。查詢只需要一次陣列存取：

```c
/* kernel/pid.c:542 · Linux v7.4 · GPL-2.0 */
	if (pid && ns && ns->level <= pid->level) {
		upid = &pid->numbers[ns->level];
		if (upid->ns == ns)
			nr = upid->nr;
	}
	return nr;
```

不在該命名空間中時回傳 0，表示「看不到」。[`alloc_pid`](https://elixir.bootlin.com/linux/v7.4/source/kernel/pid.c#L159) 建立行程時，從最內層往外到根，每一層都分配一個編號。

# 深入分析 {#deep-dive level=4}

## PID 1 的特別責任

每個 PID 命名空間的第一個行程就是該空間的 init：

- 孤兒行程由它收養，它必須呼叫 `wait`，否則殭屍會累積。
- 它結束時，同一空間的所有行程都會被 `SIGKILL` 終止。
- 沒有設定處理函式的訊號，從空間內部送給它不會生效。

許多容器用小型的 init 程式當作 1 號行程，就是為了前兩點。

## 為什麼 unshare 之後自己的 PID 沒變？

`nsproxy` 裡的欄位叫做 `pid_ns_for_children`：新的 PID 命名空間只對**之後產生的子行程**有效。行程的編號一旦分配就不能改變，否則已經記住這個編號的程式會全部出錯。

## 使用者命名空間：沒有特權也能建立容器

在新的使用者命名空間中，一般使用者可以被對應成編號 0，並擁有**僅限該空間內**的完整權限。檢查權限時，`ns_capable(user_ns, …)` 會指明是在哪個空間。所以他可以掛載自己的檔案系統，卻不能修改主機的時鐘。

這也讓一般使用者碰得到更多核心程式碼，因此有些發行版會限制它。

## 不是虛擬機

| | 容器 | 虛擬機 |
| --- | --- | --- |
| 核心 | 與主機共用 | 自己一份 |
| 啟動 | 建立行程的時間 | 開機的時間 |
| 隔離強度 | 核心漏洞可能影響主機 | 多一層硬體虛擬化保護 |

所以容器通常還會搭配 seccomp、capabilities 與 LSM。

# 程式實作 {#implementation level=5}

## 模擬巢狀編號

`spawn` 在指定的空間中建立行程，並從最內層到根各分配一個編號；`nr_in` 對應 `pid_nr_ns`：

```python
class PidNamespace:
    def __init__(self, parent=None):
        self.parent, self.last = parent, 0
        self.level = parent.level + 1 if parent else 0

def spawn(ns):
    """每一層各分配一個編號"""
    numbers = [None] * (ns.level + 1)
    while ns:
        ns.last += 1
        numbers[ns.level] = (ns, ns.last)
        ns = ns.parent
    return numbers

def nr_in(numbers, ns):
    if ns.level < len(numbers) and numbers[ns.level][0] is ns:
        return numbers[ns.level][1]
    return 0                             # 看不到

def demo():
    root = PidNamespace()
    spawn(root), spawn(root)             # init, kthreadd
    a, b = PidNamespace(root), PidNamespace(root)
    in_a, in_b = spawn(a), spawn(b)
    return [[nr_in(p, ns) for ns in (root, a, b)] for p in (in_a, in_b, spawn(a))]
```

```javascript
class PidNamespace {
  constructor(parent = null) {
    this.parent = parent; this.last = 0
    this.level = parent ? parent.level + 1 : 0
  }
}

// 每一層各分配一個編號
function spawn(ns) {
  const numbers = Array(ns.level + 1)
  for (; ns; ns = ns.parent) numbers[ns.level] = [ns, ++ns.last]
  return numbers
}

function nrIn(numbers, ns) {
  const entry = numbers[ns.level]
  return entry && entry[0] === ns ? entry[1] : 0   // 0 表示看不到
}

function demo() {
  const root = new PidNamespace()
  spawn(root); spawn(root)               // init, kthreadd
  const a = new PidNamespace(root), b = new PidNamespace(root)
  const inA = spawn(a), inB = spawn(b)
  return [inA, inB, spawn(a)].map((p) => [root, a, b].map((ns) => nrIn(p, ns)))
}
```

容器中的 1 號行程，在主機上是 3 號；另一個容器看它則是 0，也就是看不到。

## 常見錯誤

1. **以為命名空間會限制資源用量。** 它只隔離視野。
2. **在容器內看 `/proc/meminfo` 就當作容器的上限。** 這個檔案不受命名空間影響，顯示的是整台主機。
3. **把主機的 Docker socket 掛進容器。** 等於交出主機的控制權。

# 延伸學習 {#beyond level=6}

## 自己動手

以下指令需要 root 或允許使用者命名空間的系統，輸出依環境而定：

```bash
ls -l /proc/self/ns                        # 目前所屬的每個命名空間
unshare --user --map-root-user --pid --fork --mount-proc bash
ps aux                                     # 只看得到少數幾個行程
lsns                                       # 列出系統中的命名空間
```

命名空間以檔案的形式出現在 `/proc/<pid>/ns/`。只要有人開著這個檔案，或裡面還有行程，它就會存在。

## 接下來可以讀什麼？

- 容器的用量限制：[[linux-cgroups|cgroup]]。
- 每個容器各自的檔案樹：[[linux-vfs|VFS]]。
