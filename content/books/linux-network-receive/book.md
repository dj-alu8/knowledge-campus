---
id: linux-network-receive
slug: linux-network-receive
title: "Linux：一個封包的接收之旅"
englishTitle: "Linux: The Journey of a Received Packet"
type: system-mechanism
collectionIds: [operating-system]
categoryIds: [operating-system/linux-io]
tags: ["Linux","網路","NAPI","sk_buff","TCP"]
difficulty: advanced
summary: "讀 v7.4 的 net/ 與 e1000e 驅動程式，跟著一個封包從網路卡、軟中斷、IP、TCP 走到等待中的程式。"
coreIdea: "第一個封包用中斷叫醒核心，之後關掉中斷、成批輪詢；收完了才重新開啟中斷。"
cover: { motif: graph/network, palette: sky }
metadata:
  constraints: ["以 IPv4、TCP 與 e1000e 為例","許多網路卡會先在硬體中合併或分流"]
  applications: ["網路伺服器調校","排查封包遺失","理解防火牆與 XDP 的掛載位置"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: linux-interrupts, note: "硬中斷與軟中斷" }
  - { type: prerequisite, targetId: linux-system-call, note: "程式如何等待並取得資料" }
  - { type: related, targetId: linux-slab, note: "每個封包都需要一個 sk_buff" }
  - { type: related, targetId: linux-ebpf, note: "XDP 在最早的位置處理封包" }
  - { type: related, targetId: linux-io-uring, note: "等待連線可讀的另一種方式" }
  - { type: related, targetId: linux-namespaces, note: "每個網路命名空間有自己的介面與規則" }
references:
  - { title: "Linux kernel source tree, v7.4", authors: "Linus Torvalds and the Linux kernel contributors", year: 2026, source: "GitHub, torvalds/linux", url: "https://github.com/torvalds/linux/tree/v7.4", verified: true }
  - { title: "NAPI", authors: "The Linux Kernel documentation", source: "kernel.org", url: "https://docs.kernel.org/networking/napi.html", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

網路卡收到資料後，要經過好幾層才會到你的程式。這本書跟著一個 TCP 封包走完全程。

## 路線圖

```mermaid
flowchart LR
  A["網路卡<br/>DMA"] --> B["硬中斷"] --> C["NET_RX<br/>軟中斷"] --> D["IP"] --> E["TCP"] --> F["接收佇列"] --> G["recv()"]
```

## 為什麼不是每個封包都中斷一次？

每秒若有一百萬個小封包，每個都中斷一次，處理器就會忙著進出中斷，什麼正事都做不了。**NAPI** 的做法是：第一個封包用中斷通知，之後改為主動查看，直到沒有新封包。

# 建立直覺 {#intuition level=2}

## 生活化比喻

信箱裡裝了一個鈴。平常有信就響一聲，你去拿。但在過年期間，每分鐘都有賀卡，一直響鈴反而讓你無法工作。

聰明的做法是：鈴響後先**關掉鈴**，去信箱把信一次拿完；拿到信箱空了，再把鈴打開。信很多時，你也不會一直站在信箱旁，每趟最多拿 64 封，讓家裡其他事也能進行。

## 封包在記憶體中的樣子

核心用 [`sk_buff`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/skbuff.h#L893) 描述一個封包。它不直接包含內容，而是以指標指向緩衝區。

每往上一層，只要把 `data` 指標往後移，跳過乙太網路、IP、TCP 標頭。內容從頭到尾不必搬動，直到最後複製給程式。

# 運作原理 {#how-it-works level=3}

## 第一段：中斷

網路卡先用 DMA 把內容直接寫進記憶體，再發出中斷。驅動程式的 [`e1000_intr_msi`](https://elixir.bootlin.com/linux/v7.4/source/drivers/net/ethernet/intel/e1000e/netdev.c#L1770) 幾乎什麼都不做，只呼叫 `__napi_schedule`：把自己掛到這顆處理器的待輪詢清單，並觸發 `NET_RX` [[linux-interrupts|軟中斷]]。e1000e 的這類中斷在硬體上會自動遮蔽，直到驅動程式重新開啟。

## 第二段：成批輪詢

[`net_rx_action`](https://elixir.bootlin.com/linux/v7.4/source/net/core/dev.c#L8203) 逐一輪詢清單上的裝置，並有兩個上限：

```c
/* net/core/dev.c:8203 · Linux v7.4 · GPL-2.0 */
		n = list_first_entry(&list, struct napi_struct, poll_list);
		budget -= napi_poll(n, &repoll);
/* … */
		if (unlikely(budget <= 0 ||
			     time_after_eq(jiffies, time_limit))) {
/* … */
			WRITE_ONCE(sd->time_squeeze, sd->time_squeeze + 1);
			break;
		}
```

每個裝置一次最多 64 個，整輪最多 300 個，時間最多約 2 個時脈週期。超過就記一次 `time_squeeze`，剩下的留給下一輪。

驅動程式的 [`e1000e_poll`](https://elixir.bootlin.com/linux/v7.4/source/drivers/net/ethernet/intel/e1000e/netdev.c#L2680) 決定何時恢復中斷：

```c
/* drivers/net/ethernet/intel/e1000e/netdev.c:2680 · Linux v7.4 · GPL-2.0 */
	if (!tx_cleaned || work_done == budget)
		return budget;
/* … */
	if (likely(napi_complete_done(napi, work_done))) {
```

收到的數量**少於**配額，代表已經收完；用滿配額則表示可能還有，不開中斷，等待下次輪詢。

## 第三段：往上交

1. [`__netif_receive_skb_core`](https://elixir.bootlin.com/linux/v7.4/source/net/core/dev.c#L6215)：依協定編號交給對應的處理者。tcpdump 在這裡取得副本。
2. [`ip_rcv`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/ip_input.c#L614)：檢查標頭，經過防火牆的 PREROUTING，再查路由表。
3. [`ip_local_deliver`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/ip_input.c#L256)：目的地是本機時，重組分片，經過 INPUT 規則。
4. [`tcp_v4_rcv`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/tcp_ipv4.c#L2118)：用來源與目的的位址和埠號找出連線。
5. [`tcp_rcv_established`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/tcp_input.c#L6607)：依序號放進接收佇列，喚醒等待中的程式。

程式呼叫的 `recv` 醒來後，把資料從佇列複製到自己的緩衝區。

# 深入分析 {#deep-dive level=4}

## 輪詢與中斷的取捨

封包少時，中斷延遲低，也不浪費處理器；封包多時，輪詢省下進出中斷的成本。NAPI 不需要設定門檻：只要輪詢追得上流量，就會自然回到中斷模式；追不上，就一直留在輪詢模式。

## 合併封包（GRO）

處理一個封包的成本，大多與長度無關。GRO 在往上交之前，把同一條連線的連續封包合併成一個大的，讓後面每一層只跑一次。

## 分散到多顆處理器

| 方法 | 在哪裡分流 |
| --- | --- |
| RSS | 網路卡依連線的雜湊值分到多個佇列 |
| RPS | 由軟體把封包轉交給其他處理器 |
| RFS | 轉交給正在執行該程式的處理器 |

同一條連線一律交給同一顆處理器，避免順序被打亂。

## 封包在哪裡遺失？

1. 網路卡的環已滿：軟中斷處理得太慢。
2. 被防火牆或路由規則丟棄。
3. 接收緩衝區已滿：程式讀得太慢。TCP 會縮小視窗要求對方慢一點；UDP 則直接丟棄。

核心為每次丟棄附上原因，例如 `tcp_v4_rcv` 中的 `drop_reason`，可以用追蹤點 `skb:kfree_skb` 觀察。

## 更早攔截

[[linux-ebpf|XDP]] 可以在建立 `sk_buff` 之前，就由驅動程式執行一段 BPF 程式，決定丟棄、轉送或放行。它常用來抵擋大量攻擊流量。

# 程式實作 {#implementation level=5}

## 模擬 NAPI

`arrivals[i]` 是第 i 輪開始前到達的封包數。回傳每一輪處理的數量，以及一共用了幾次中斷：

```python
def napi(arrivals, weight=64):
    queue, polling, rounds, interrupts = 0, False, [], 0
    for new in arrivals:
        queue += new
        if not polling and queue:                # 中斷開著：通知並進入輪詢
            interrupts += 1
            polling = True
        if polling:
            work = min(queue, weight)
            queue -= work
            rounds.append(work)
            polling = work == weight             # 沒用滿配額就恢復中斷
    return [rounds, interrupts, queue]
```

```javascript
function napi(arrivals, weight = 64) {
  let queue = 0, polling = false, interrupts = 0
  const rounds = []
  for (const arrived of arrivals) {
    queue += arrived
    if (!polling && queue) {                     // 中斷開著：通知並進入輪詢
      interrupts++
      polling = true
    }
    if (polling) {
      const work = Math.min(queue, weight)
      queue -= work
      rounds.push(work)
      polling = work === weight                  // 沒用滿配額就恢復中斷
    }
  }
  return [rounds, interrupts, queue]
}
```

流量很大時中斷只有一次；流量零星時，每次都由中斷通知。

## 常見錯誤

1. **把 `netdev_budget` 無限調大。** 軟中斷占用更久，其他工作的延遲會增加。
2. **所有佇列的中斷都送到同一顆處理器。** 一顆滿載，其餘閒置。
3. **以為 `recv` 一次就能收到對方一次 `send` 的內容。** TCP 是位元組串流，沒有訊息邊界。

# 延伸學習 {#beyond level=6}

## 觀察

- `/proc/net/softnet_stat`：每列一顆處理器，第 2 欄是丟棄數，第 3 欄是 `time_squeeze`，以十六進位表示。
- `ethtool -S <介面>`：網路卡自己的統計。
- `ss -tnmi`：每條連線的佇列與緩衝區。

## 接下來可以讀什麼？

- 寫自己的封包處理程式：[[linux-ebpf|eBPF]]。
- 追蹤封包經過哪些函式：[[linux-ftrace|ftrace]]。
