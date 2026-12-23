---
id: linux-io-uring
summary: "Reading io_uring/ in v7.4: how the shared rings work, and how the kernel first tries to finish at once, then waits for readiness, and only then uses worker threads."
coreIdea: "A program and the kernel share two rings, one for work to do and one for work done, so a single system call can submit a whole batch."
tags: ["Linux","io_uring","asynchronous I/O","ring buffer"]
metadata:
  constraints: ["Completions may arrive in a different order","Buffers must stay valid until completion","Some systems disable it for security reasons"]
  applications: ["Highly concurrent network and storage servers","Database engines","Reducing the number of system calls"]
relationships:
  linux-system-call: { note: "What a system call costs" }
  linux-vfs: { note: "File systems still do the reading and writing" }
  linux-page-cache: { note: "Completes at once when data is cached" }
  linux-network-receive: { note: "Readiness notification is used while waiting for sockets" }
  queue: { note: "Both rings are first-in, first-out queues" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A traditional `read` handles one thing at a time and may stop the whole thread to wait. **io_uring** lets a program write many operations into memory shared with the kernel and collect the results later.

## Two rings

| Ring | Written by | Read by | Contents |
| --- | --- | --- | --- |
| Submission queue (SQ) | Program | Kernel | What to do: operation, file, buffer |
| Completion queue (CQ) | Kernel | Program | The result: return value and your `user_data` |

`user_data` is a 64-bit value of the program's choosing. The kernel returns it untouched so that you can tell which operation finished.

## A simple example

To read 100 files the traditional way takes 100 calls to `read`; with io_uring you fill in 100 entries and call `io_uring_enter` once.

# Intuition {#intuition level=2}

## An everyday analogy

Two conveyor belts run between the waiters and the kitchen. Waiters put order slips on the first; the kitchen puts dishes on the second, each with its table number attached.

- Nobody walks into the kitchen for each slip.
- The kitchen may finish quick dishes first, so they need not come out in order.
- Waiters keep sending slips while collecting dishes.

At the extreme, the kitchen has someone watching the belt all the time (`SQPOLL`), so waiters need not even call out.

## Why no locks?

Each ring has one writer and one reader. The writer advances only `tail` and the reader only `head`, so each number has a single owner. As long as contents are written before the new `tail` is published, no lock is needed.

# How It Works {#how-it-works level=3}

## From submission to completion

[`io_uring_enter`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L2849) calls [`io_submit_sqes`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L2155), which takes entries one by one. Finding the slot takes a single bit operation:

```c
/* io_uring/io_uring.c:2123 · Linux v7.4 · GPL-2.0 */
	unsigned mask = ctx->sq_entries - 1;
	unsigned head = ctx->cached_sq_head++ & mask;
```

The ring's size is always a power of two, so `head & mask` is the remainder. `head` itself just keeps increasing and never needs resetting.

## Try to finish at once

```c
/* io_uring/io_uring.c:1789 · Linux v7.4 · GPL-2.0 */
	unsigned int issue_flags = IO_URING_F_NONBLOCK |
				   IO_URING_F_COMPLETE_DEFER | extra_flags;
	int ret;

	ret = io_issue_sqe(req, issue_flags);
```

Every operation is first tried in "no waiting" mode. Often that is enough, for example when the data is in the [[linux-page-cache|page cache]].

Otherwise the result is `-EAGAIN` and [`io_queue_async`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L1764) decides:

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

1. The file supports readiness notification (a socket, say) → register and leave, and try again when it is readable. **No thread is occupied.**
2. It does not (an ordinary disk file, say) → [`io_queue_iowq`](https://elixir.bootlin.com/linux/v7.4/source/io_uring/io_uring.c#L437) hands it to an io-wq worker thread, where waiting is allowed.

# Deep Dive {#deep-dive level=4}

## Two mindsets: readiness and completion

| | `epoll` | io_uring |
| --- | --- | --- |
| It tells you | "You can read now" | "It has been read" |
| What remains | Call `read` yourself | Just use the data |
| Disk files | No help; always reported ready | Supported |
| Buffers | Needed only when reading | Must stay valid from submission to completion |

## When are completions delivered?

Interrupting the program at every completion hurts performance. Some settings help:

- `COOP_TASKRUN`: do not interrupt; process when the program next enters the kernel.
- `DEFER_TASKRUN`: process only when the program waits for completions; requires `SINGLE_ISSUER`.
- `IOPOLL`: ask the storage device actively instead of using interrupts, for extremely fast devices.

## Chains and registered resources

- `IOSQE_IO_LINK` chains entries so that each runs only if the previous one succeeded.
- Registering buffers and files in advance saves the cost of checking and pinning them every time.

## What if the completion queue is full?

If the program is slow to collect, the kernel keeps the extra results on an internal list, moves them to the ring when there is room and sets a flag to say so. Results are truly lost only if even that internal memory cannot be allocated.

## Security

It lets one system call perform many kinds of operation, which enlarges the attack surface and bypasses seccomp rules written in terms of system call numbers. `kernel.io_uring_disabled` can restrict or disable it, and v7.4 also offers a way to filter individual operations with BPF.

# Implementation {#implementation level=5}

## Simulating the two rings

`ready` holds the operations that can finish at once; the others finish later:

```python
EAGAIN = 11

class Ring:
    def __init__(self, entries):                 # the size must be a power of two
        self.slots, self.mask, self.head, self.tail = [None] * entries, entries - 1, 0, 0

    def push(self, item):
        if self.tail - self.head > self.mask:
            return False                         # full
        self.slots[self.tail & self.mask] = item
        self.tail += 1                           # publish only after writing the contents
        return True

    def pop(self):
        if self.head == self.tail:
            return None
        item = self.slots[self.head & self.mask]
        self.head += 1
        return item

def enter(sq, cq, ready):
    """Submit everything; what cannot finish now is done later"""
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
  constructor(entries) {                         // the size must be a power of two
    this.slots = Array(entries).fill(null); this.mask = entries - 1; this.head = 0; this.tail = 0
  }

  push(item) {
    if (this.tail - this.head > this.mask) return false   // full
    this.slots[this.tail & this.mask] = item
    this.tail++                                  // publish only after writing the contents
    return true
  }

  pop() {
    return this.head === this.tail ? null : this.slots[this.head++ & this.mask]
  }
}

// Submit everything; what cannot finish now is done later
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

Completion order differs from submission order, so results must be matched by `user_data`.

## Common mistakes

1. **Freeing or reusing a buffer before completion.** The kernel will write into someone else's data.
2. **Checking only the return value of `io_uring_enter`.** Errors of individual operations are in the CQE's `res`, as negative numbers.
3. **Assuming entries run in order.** Use `IOSQE_IO_LINK` when order matters.

# Beyond {#beyond level=6}

## In practice

Most programs do not touch the rings directly but use `liburing` or let their language's runtime do it.

Whether it pays depends on concurrency. With a few connections, `epoll` and plain `read` are enough; the gains become clear when system calls themselves are the bottleneck.

## What to read next

- How a socket becomes readable: [[linux-network-receive|receiving packets]].
- Another way to hand work to the kernel: [[linux-ebpf|eBPF]].
