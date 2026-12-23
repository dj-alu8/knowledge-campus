---
id: linux-network-receive
summary: "Reading net/ and the e1000e driver in v7.4, following a packet from the network card through softirqs, IP and TCP to the waiting program."
coreIdea: "The first packet wakes the kernel with an interrupt; then interrupts are turned off and packets are polled in batches until the queue is empty."
tags: ["Linux","networking","NAPI","sk_buff","TCP"]
metadata:
  constraints: ["Uses IPv4, TCP and e1000e as examples","Many cards merge or steer packets in hardware first"]
  applications: ["Tuning network servers","Tracking down packet loss","Understanding where firewalls and XDP hook in"]
relationships:
  linux-interrupts: { note: "Hard interrupts and softirqs" }
  linux-system-call: { note: "How a program waits for and obtains data" }
  linux-slab: { note: "Every packet needs an sk_buff" }
  linux-ebpf: { note: "XDP handles packets at the earliest point" }
  linux-io-uring: { note: "Another way to wait for sockets" }
  linux-namespaces: { note: "Each network namespace has its own interfaces and rules" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Data arriving at the network card passes through several layers before reaching your program. This book follows one TCP packet all the way.

## The route

```mermaid
flowchart LR
  A["network card<br/>DMA"] --> B["hard interrupt"] --> C["NET_RX<br/>softirq"] --> D["IP"] --> E["TCP"] --> F["receive queue"] --> G["recv()"]
```

## Why not one interrupt per packet?

At a million small packets per second, one interrupt each would keep the processor entering and leaving interrupts with no time for real work. **NAPI** uses an interrupt for the first packet and then checks actively until no more arrive.

# Intuition {#intuition level=2}

## An everyday analogy

Your letterbox has a bell. Normally it rings and you fetch the letter. But in the holiday season cards arrive every minute, and constant ringing keeps you from working.

The clever way is to **switch off the bell** after it rings, empty the box in one go, and switch the bell back on once the box is empty. When there is a lot of mail you do not stand there forever either: at most 64 letters per trip, so other chores get done.

## What a packet looks like in memory

The kernel describes a packet with an [`sk_buff`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/skbuff.h#L893). It does not contain the data but points to a buffer.

Each layer just moves the `data` pointer forward past the Ethernet, IP and TCP headers. The contents stay put from start to finish, until they are copied to the program.

# How It Works {#how-it-works level=3}

## Part one: the interrupt

The card writes the contents straight into memory by DMA and then raises an interrupt. The driver's [`e1000_intr_msi`](https://elixir.bootlin.com/linux/v7.4/source/drivers/net/ethernet/intel/e1000e/netdev.c#L1770) does almost nothing but call `__napi_schedule`: put itself on this processor's poll list and raise the `NET_RX` [[linux-interrupts|softirq]]. On e1000e this kind of interrupt masks itself in hardware until the driver re-enables it.

## Part two: polling in batches

[`net_rx_action`](https://elixir.bootlin.com/linux/v7.4/source/net/core/dev.c#L8203) polls each device on the list, within two limits:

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

At most 64 packets per device at a time, 300 per round and about 2 clock ticks in total. Beyond that it counts a `time_squeeze` and leaves the rest for the next round.

The driver's [`e1000e_poll`](https://elixir.bootlin.com/linux/v7.4/source/drivers/net/ethernet/intel/e1000e/netdev.c#L2680) decides when to restore interrupts:

```c
/* drivers/net/ethernet/intel/e1000e/netdev.c:2680 · Linux v7.4 · GPL-2.0 */
	if (!tx_cleaned || work_done == budget)
		return budget;
/* … */
	if (likely(napi_complete_done(napi, work_done))) {
```

Receiving **fewer** than the quota means everything has been collected. Using up the quota means there may be more, so interrupts stay off until the next poll.

## Part three: up the stack

1. [`__netif_receive_skb_core`](https://elixir.bootlin.com/linux/v7.4/source/net/core/dev.c#L6215): hand over by protocol number. tcpdump takes its copy here.
2. [`ip_rcv`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/ip_input.c#L614): check the header, pass the firewall's PREROUTING hook and look up the route.
3. [`ip_local_deliver`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/ip_input.c#L256): for packets addressed to this machine, reassemble fragments and pass the INPUT rules.
4. [`tcp_v4_rcv`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/tcp_ipv4.c#L2118): find the connection from the source and destination addresses and ports.
5. [`tcp_rcv_established`](https://elixir.bootlin.com/linux/v7.4/source/net/ipv4/tcp_input.c#L6607): place the data in the receive queue by sequence number and wake the waiting program.

The program's `recv` then wakes up and copies the data from the queue to its own buffer.

# Deep Dive {#deep-dive level=4}

## Trading polling against interrupts

With few packets, interrupts give low latency and waste no processor time; with many, polling saves the cost of entering and leaving interrupts. NAPI needs no threshold: whenever polling keeps up with traffic it falls back to interrupts by itself, and when it cannot, it stays in polling mode.

## Merging packets (GRO)

Most of the cost of a packet does not depend on its length. Before passing them up, GRO merges consecutive packets of one connection into a big one, so every later layer runs only once.

## Spreading over processors

| Method | Where the split happens |
| --- | --- |
| RSS | The card distributes to several queues by a hash of the connection |
| RPS | Software passes packets to other processors |
| RFS | Passes them to the processor running that program |

One connection always goes to one processor, so that order is preserved.

## Where do packets get lost?

1. The card's ring is full: softirqs are too slow.
2. Dropped by firewall or routing rules.
3. The receive buffer is full: the program reads too slowly. TCP shrinks its window to slow the sender; UDP simply drops.

The kernel attaches a reason to each drop, such as `drop_reason` in `tcp_v4_rcv`, which can be observed with the tracepoint `skb:kfree_skb`.

## Intercepting earlier

[[linux-ebpf|XDP]] lets the driver run a BPF program before an `sk_buff` is even created, to drop, forward or pass the packet. It is often used against floods of attack traffic.

# Implementation {#implementation level=5}

## Simulating NAPI

`arrivals[i]` is the number of packets that arrive before round i. The result is how many are processed each round and how many interrupts were used:

```python
def napi(arrivals, weight=64):
    queue, polling, rounds, interrupts = 0, False, [], 0
    for new in arrivals:
        queue += new
        if not polling and queue:                # interrupts on: notify and start polling
            interrupts += 1
            polling = True
        if polling:
            work = min(queue, weight)
            queue -= work
            rounds.append(work)
            polling = work == weight             # below the quota: turn interrupts back on
    return [rounds, interrupts, queue]
```

```javascript
function napi(arrivals, weight = 64) {
  let queue = 0, polling = false, interrupts = 0
  const rounds = []
  for (const arrived of arrivals) {
    queue += arrived
    if (!polling && queue) {                     // interrupts on: notify and start polling
      interrupts++
      polling = true
    }
    if (polling) {
      const work = Math.min(queue, weight)
      queue -= work
      rounds.push(work)
      polling = work === weight                  // below the quota: turn interrupts back on
    }
  }
  return [rounds, interrupts, queue]
}
```

Under heavy traffic there is only one interrupt; with sporadic traffic each arrival is announced by one.

## Common mistakes

1. **Raising `netdev_budget` without limit.** Softirqs run longer and everything else is delayed.
2. **Sending every queue's interrupt to one processor.** One is saturated while the rest idle.
3. **Expecting one `recv` to match one `send`.** TCP is a byte stream without message boundaries.

# Beyond {#beyond level=6}

## Observing

- `/proc/net/softnet_stat`: one line per processor; column 2 counts drops and column 3 `time_squeeze`, in hexadecimal.
- `ethtool -S <interface>`: the card's own statistics.
- `ss -tnmi`: queues and buffers of each connection.

## What to read next

- Writing your own packet handling: [[linux-ebpf|eBPF]].
- Tracing which functions a packet passes through: [[linux-ftrace|ftrace]].
