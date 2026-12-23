---
id: linux-io-uring
slug: linux-io-uring
title: "Linux：io_uring 非同步 I/O"
englishTitle: "Linux: Asynchronous I/O with io_uring"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-io]
tags: ["Linux","io_uring","非同步 I/O","環形緩衝區"]
difficulty: advanced
summary: "讀 v7.4 的 io_uring/：共用的環如何運作，核心又如何先試著立刻完成，做不到才等待就緒或交給工作執行緒。"
coreIdea: "程式與核心共用兩個環：一個放要做的事，一個放做完的事；一次系統呼叫可以送出一整批。"
cover: { motif: recursion, palette: mustard }
metadata:
  constraints: ["完成的順序不一定與提交相同","緩衝區在完成前必須保持有效","有些系統基於安全考量停用它"]
  applications: ["高並行的網路與儲存伺服器","資料庫引擎","減少系統呼叫次數"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-system-call, note: "系統呼叫的成本" }
  - { type: prerequisite, targetId: linux-vfs, note: "讀寫最後仍由檔案系統完成" }
  - { type: related, targetId: linux-page-cache, note: "資料已在快取時可以立刻完成" }
  - { type: related, targetId: linux-network-receive, note: "等待連線可讀時使用就緒通知" }
  - { type: related, targetId: queue, note: "兩個環都是先進先出佇列" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "io_uring(7) — Linux manual page", authors: "Linux man-pages project", source: "man7.org", url: "https://man7.org/linux/man-pages/man7/io_uring.7.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

傳統的 `read` 一次處理一件事，而且可能讓整條執行緒停下來等。**io_uring** 讓程式把許多操作寫進一塊與核心共用的記憶體，之後再收取結果。

## 兩個環

| 環 | 誰寫入 | 誰讀取 | 內容 |
| --- | --- | --- | --- |
| 提交佇列 SQ | 程式 | 核心 | 要做什麼：操作、檔案、緩衝區 |
| 完成佇列 CQ | 核心 | 程式 | 結果：回傳值與你附上的 `user_data` |

`user_data` 是程式自己填的 64 位元值，核心原封不動還回來，用來辨認是哪一件工作完成了。

## 簡單範例

要讀 100 個檔案：傳統方式需要 100 次 `read`；使用 io_uring 時，填好 100 個項目，呼叫一次 `io_uring_enter` 即可。

# 建立直覺 {#intuition level=2}

## 生活化比喻

餐廳外場與廚房之間有兩條輸送帶。外場把點菜單放上第一條，廚房做好後把菜放上第二條，菜上夾著原本的桌號。

- 不必每張單子都走進廚房一趟。
- 廚房可以先做快的，所以上菜順序不一定等於點菜順序。
- 外場一邊送單，一邊隨時收菜。

最極端的做法是廚房派一個人一直盯著輸送帶（`SQPOLL`），外場連喊一聲都不必。

## 為什麼不用上鎖？

每個環只有一方寫、一方讀。寫的人只前進 `tail`，讀的人只前進 `head`，兩個數字各有唯一的主人。只要保證「先寫好內容，再公布新的 `tail`」，就不需要鎖。

# 運作原理 {#how-it-works level=3}

## 從提交到完成

[`io_uring_enter`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L2849) 呼叫 [`io_submit_sqes`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L2155) 逐一取出項目。位置的計算只需要一次位元運算：

```c
/* io_uring/io_uring.c:2123 · Linux v7.4 · GPL-2.0 */
	unsigned mask = ctx->sq_entries - 1;
	unsigned head = ctx->cached_sq_head++ & mask;
```

環的大小一定是 2 的次方，所以 `head & mask` 就是餘數。`head` 本身一直增加，不必歸零。

## 先試著立刻完成

```c
/* io_uring/io_uring.c:1789 · Linux v7.4 · GPL-2.0 */
	unsigned int issue_flags = IO_URING_F_NONBLOCK |
				   IO_URING_F_COMPLETE_DEFER | extra_flags;
	int ret;

	ret = io_issue_sqe(req, issue_flags);
```

每件工作都先以「不准等待」的方式執行。很多時候這樣就完成了，例如資料已在[[linux-page-cache|分頁快取]]中。

做不到時會得到 `-EAGAIN`，由 [`io_queue_async`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L1764) 決定：

```c
/* io_uring/io_uring.c:1764 · Linux v7.4 · GPL-2.0 */
	switch (io_arm_poll_handler(req, 0)) {
	case IO_APOLL_READY:
/* … */
		io_req_task_queue(req);
		break;
	case IO_APOLL_ABORTED:
		io_queue_iowq(req);
		break;
	case IO_APOLL_OK:
		break;
	}
```

1. 這種檔案支援就緒通知（例如網路連線）→ 登記後離開，可讀時再試一次。**不占用任何執行緒**。
2. 不支援（例如一般磁碟檔案）→ [`io_queue_iowq`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L437) 交給 io-wq 工作執行緒，在那裡允許等待。

# 深入分析 {#deep-dive level=4}

## 兩種思維：就緒與完成

| | `epoll` | io_uring |
| --- | --- | --- |
| 告訴你什麼 | 「現在可以讀了」 | 「已經讀好了」 |
| 還要做什麼 | 自己再呼叫 `read` | 直接使用資料 |
| 磁碟檔案 | 沒有幫助，永遠回報就緒 | 支援 |
| 緩衝區 | 讀的時候才需要 | 從提交到完成都要保持有效 |

## 何時完成並通知？

若完成時立刻打斷程式，會影響效能。幾個設定可以改善：

- `COOP_TASKRUN`：不特地打斷，等程式下次進入核心時再處理。
- `DEFER_TASKRUN`：只在程式主動等待完成時處理，必須搭配 `SINGLE_ISSUER`。
- `IOPOLL`：不靠中斷，改為主動詢問儲存裝置，適合極快的裝置。

## 串接與固定資源

- `IOSQE_IO_LINK` 把多個項目串起來，前一個成功才做下一個。
- 事先登記緩衝區與檔案，可以省下每次檢查與固定記憶體的成本。

## 完成佇列滿了怎麼辦？

若程式來不及收取，核心會把多出來的結果先放在內部清單，等有空位再放進環裡，並設定旗標告知。只有連內部記憶體都配置失敗時才會真的遺失。

## 安全

它讓一個系統呼叫可以做很多種操作，也因此增加了攻擊面，並繞過以系統呼叫編號設計的 seccomp 規則。`kernel.io_uring_disabled` 可以限制或停用它；v7.4 也已提供以 BPF 過濾個別操作的方法。

# 程式實作 {#implementation level=5}

## 模擬兩個環

`ready` 是可以立刻完成的操作；其餘在之後才完成：

```python
EAGAIN = 11

class Ring:
    def __init__(self, entries):                 # 大小必須是 2 的次方
        self.slots, self.mask, self.head, self.tail = [None] * entries, entries - 1, 0, 0

    def push(self, item):
        if self.tail - self.head > self.mask:
            return False                         # 滿了
        self.slots[self.tail & self.mask] = item
        self.tail += 1                           # 內容寫好後才公布
        return True

    def pop(self):
        if self.head == self.tail:
            return None
        item = self.slots[self.head & self.mask]
        self.head += 1
        return item

def enter(sq, cq, ready):
    """提交全部；不能立刻完成的稍後再做"""
    waiting = []
    while (sqe := sq.pop()) is not None:
        user_data, result = sqe
        res = result if user_data in ready else -EAGAIN
        if res == -EAGAIN:
            waiting.append(sqe)
        else:
            cq.push((user_data, res))
    for sqe in waiting:
        cq.push(sqe)

def demo():
    sq, cq = Ring(4), Ring(8)
    pushed = [sq.push((c, n)) for n, c in enumerate("abcde", 1)]
    enter(sq, cq, ready={"b", "d"})
    return [pushed, [cq.pop()[0] for _ in range(4)], sq.push(("e", 5)), sq.tail & sq.mask]
```

```javascript
const EAGAIN = 11

class Ring {
  constructor(entries) {                         // 大小必須是 2 的次方
    this.slots = Array(entries).fill(null); this.mask = entries - 1; this.head = 0; this.tail = 0
  }

  push(item) {
    if (this.tail - this.head > this.mask) return false   // 滿了
    this.slots[this.tail & this.mask] = item
    this.tail++                                  // 內容寫好後才公布
    return true
  }

  pop() {
    return this.head === this.tail ? null : this.slots[this.head++ & this.mask]
  }
}

// 提交全部；不能立刻完成的稍後再做
function enter(sq, cq, ready) {
  const waiting = []
  for (let sqe; (sqe = sq.pop()) !== null;) {
    const [userData, result] = sqe
    const res = ready.has(userData) ? result : -EAGAIN
    if (res === -EAGAIN) waiting.push(sqe)
    else cq.push([userData, res])
  }
  for (const sqe of waiting) cq.push(sqe)
}

function demo() {
  const sq = new Ring(4), cq = new Ring(8)
  const pushed = [...'abcde'].map((c, i) => sq.push([c, i + 1]))
  enter(sq, cq, new Set(['b', 'd']))
  return [pushed, [1, 2, 3, 4].map(() => cq.pop()[0]), sq.push(['e', 5]), sq.tail & sq.mask]
}
```

結果顯示完成順序與提交順序不同，因此必須用 `user_data` 對應。

## 常見錯誤

1. **在完成之前就釋放或重複使用緩衝區。** 核心會寫進別人的資料。
2. **只檢查 `io_uring_enter` 的回傳值。** 個別操作的錯誤放在 CQE 的 `res`，以負數表示。
3. **以為項目會依順序執行。** 需要順序時要用 `IOSQE_IO_LINK`。

# 延伸學習 {#beyond level=6}

## 實務上

多數程式不會直接操作環，而是使用 `liburing`，或由語言的執行環境代為處理。

是否值得採用，取決於並行量：只有少數連線時，`epoll` 與一般 `read` 已經足夠；當系統呼叫本身成為瓶頸時，才會明顯受益。

## 接下來可以讀什麼？

- 網路連線如何變成可讀：[[linux-network-receive|封包接收]]。
- 另一種把程式交給核心執行的方式：[[linux-ebpf|eBPF]]。
