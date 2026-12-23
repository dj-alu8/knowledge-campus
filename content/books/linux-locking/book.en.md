---
id: linux-locking
summary: "Reading qspinlock and mutex in v7.4: how four bytes hold both a lock and its queue, and why a mutex spins before it sleeps."
coreIdea: "Uncontended, a lock costs one atomic operation; contended, each waiter watches its own variable instead of fighting over one cache line."
tags: ["Linux","spinlock","mutex","MCS","qspinlock"]
metadata:
  constraints: ["No sleeping while holding a spinlock","Mutexes cannot be used in interrupts","Both change implementation under PREEMPT_RT"]
  applications: ["Protecting run queues and lists","Long critical sections in file systems and drivers","Understanding bottlenecks on machines with many cores"]
relationships:
  synchronization: { note: "The ideas of critical section and mutual exclusion" }
  linux-kernel: { note: "Where this sits in the source" }
  linux-scheduler: { note: "Run queues are protected by spinlocks" }
  linux-rcu: { note: "The alternative when reads dominate" }
  linux-interrupts: { note: "Interrupts compete for the same locks" }
  deadlock: { note: "Avoided by taking locks in a fixed order" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The kernel has many kinds of lock, but two are used most:

| | Spinlock `spinlock_t` | Mutex `struct mutex` |
| --- | --- | --- |
| When it is taken | Spin in place | Spin a little, then sleep |
| May the holder sleep? | No | Yes |
| Usable in interrupts? | Yes | No |
| Suits | Very short critical sections | Longer ones that may wait for I/O |

## When nobody competes

Both do a single atomic "if it is 0, make it mine". Most of the time locks are free, so this path must be extremely fast.

# Intuition {#intuition level=2}

## An everyday analogy

Imagine a room that only one person may use.

**The simplest spinlock**: everyone crowds at the door rattling the handle. Each rattle disturbs the others, more people makes it slower, and luck decides who gets in.

**A queued spinlock (MCS)**: everyone takes a chair and remembers who is next. The person leaving taps **the next one** on the shoulder. Each watches only their own chair, nobody is disturbed and the order is fair.

**A mutex**: first look whether the person inside is busy (still running on a processor). If so they will be out soon, so stand and wait. If they have fallen asleep too, sign your name and go to sleep; someone will wake you when it is your turn.

## Why is crowding slow?

Processors fetch data one cache line at a time and must own a line exclusively before writing. When many processors change one variable, that line keeps moving between them.

# How It Works {#how-it-works level=3}

## qspinlock: four bytes

The whole lock is 32 bits, yet it must hold both the lock and its queue:

| Bits | Contents |
| --- | --- |
| 0–7 | Whether it is locked |
| 8–15 | Whether there is **one** stand-by (pending) |
| 16–17 | Which of that processor's nodes is at the tail |
| 18–31 | Which processor is at the tail (plus 1) |

The fast path is a single compare-and-swap:

```c
/* include/asm-generic/qspinlock.h:108 · Linux v7.4 · GPL-2.0 */
static __always_inline void queued_spin_lock(struct qspinlock *lock)
{
	int val = 0;

	if (likely(atomic_try_cmpxchg_acquire(&lock->val, &val, _Q_LOCKED_VAL)))
		return;

	queued_spin_lock_slowpath(lock, val);
}
```

On failure it enters [`queued_spin_lock_slowpath`](https://elixir.bootlin.com/linux/v7.4/source/kernel/locking/qspinlock.c#L152):

1. **One holder and nobody waiting** → set pending and watch the lock until it is released, with no queue at all.
2. **Someone is already waiting** → take a node belonging to this processor, swap yourself in as the tail and link behind the previous one.
3. **Spin on your own node** until the previous one notifies you.
4. At the head → wait until both lock and pending are clear, take the lock and notify the next one.

## mutex: three stages

The fast path of [`mutex_lock`](https://elixir.bootlin.com/linux/v7.4/source/kernel/locking/mutex.c#L314) swaps `owner` from 0 to the current task's pointer:

```c
/* kernel/locking/mutex.c:153 · Linux v7.4 · GPL-2.0 */
	unsigned long curr = (unsigned long)current;
	unsigned long zero = 0UL;
/* … */
	if (atomic_long_try_cmpxchg_acquire(&lock->owner, &zero, curr))
		return true;
```

On failure it tries [`mutex_optimistic_spin`](https://elixir.bootlin.com/linux/v7.4/source/kernel/locking/mutex.c#L474): while the holder is still running on some processor, wait in place. If the holder is not running, or this task must yield, it gives up spinning, joins the wait list and sleeps.

# Deep Dive {#deep-dive level=4}

## Why are four nodes per processor enough?

A processor can wait for a spinlock in at most four contexts at once: ordinary task, softirq, hard interrupt and non-maskable interrupt. There is no task switch while holding or waiting for a spinlock, so each context needs at most one node. The source still has a fallback: beyond four levels it simply spins on the lock itself.

## Flags hidden in a pointer

The address of a `task_struct` is aligned, so its lowest bits are always 0, and the mutex stores flags there:

```c
/* kernel/locking/mutex.h:33 · Linux v7.4 · GPL-2.0 */
#define MUTEX_FLAG_WAITERS	0x01
#define MUTEX_FLAG_HANDOFF	0x02
#define MUTEX_FLAG_PICKUP	0x04
```

- `WAITERS`: someone is asleep and must be woken on unlock.
- `HANDOFF`: on unlock, pass the lock straight to the head of the queue and let nobody cut in.
- `PICKUP`: the lock is already assigned to someone who has yet to collect it.

Optimistic spinners win the lock more easily than sleepers. That is good for throughput but could leave a sleeper waiting forever; `HANDOFF` guarantees that it gets the lock in the end.

## Competing with interrupts

If a task holding a spinlock is interrupted and the handler wants the same lock, it waits forever. Locks shared with hard interrupts therefore use `spin_lock_irqsave`, which disables local interrupts first.

## Real-time kernels

With `PREEMPT_RT`, `spinlock_t` becomes a lock that can sleep and supports priority inheritance; only places that truly must spin use `raw_spinlock_t`.

# Implementation {#implementation level=5}

## Simulating qspinlock's states

The state is `(tail, pending, locked)`. Processors acquire and release in turn, and the result lists who obtained the lock each time:

```python
class QSpinLock:
    def __init__(self):
        self.locked, self.pending, self.queue = None, None, []
        self.trace = []                      # (tail, pending, locked) after each step

    def lock(self, cpu):
        if self.locked is None and self.pending is None and not self.queue:
            self.locked = cpu                # fast path
        elif self.pending is None and not self.queue:
            self.pending = cpu               # the only stand-by
        else:
            self.queue.append(cpu)           # join the MCS queue
        self.note()

    def unlock(self):
        if self.pending is not None:         # pending goes before the queue
            self.locked, self.pending = self.pending, None
        else:
            self.locked = self.queue.pop(0) if self.queue else None
        self.note()
        return self.locked

    def note(self):
        tail = self.queue[-1] if self.queue else None
        self.trace.append([tail, self.pending is not None, self.locked is not None])

def demo():
    q = QSpinLock()
    for cpu in "ABCD":
        q.lock(cpu)
    return [[q.unlock() for _ in range(4)], q.trace[:4]]
```

```javascript
class QSpinLock {
  locked = null; pending = null; queue = []
  trace = []                                 // (tail, pending, locked) after each step

  lock(cpu) {
    if (this.locked === null && this.pending === null && !this.queue.length) {
      this.locked = cpu                      // fast path
    } else if (this.pending === null && !this.queue.length) {
      this.pending = cpu                     // the only stand-by
    } else {
      this.queue.push(cpu)                   // join the MCS queue
    }
    this.note()
  }

  unlock() {
    if (this.pending !== null) {             // pending goes before the queue
      this.locked = this.pending
      this.pending = null
    } else {
      this.locked = this.queue.shift() ?? null
    }
    this.note()
    return this.locked
  }

  note() {
    this.trace.push([this.queue.at(-1) ?? null, this.pending !== null, this.locked !== null])
  }
}

function demo() {
  const q = new QSpinLock()
  for (const cpu of 'ABCD') q.lock(cpu)
  return [[1, 2, 3, 4].map(() => q.unlock()), q.trace.slice(0, 4)]
}
```

The first waiter uses pending; only from the second onward do they join the queue. The real kernel performs each step with atomic operations; here they run one after another to show how the state changes.

## Common mistakes

1. **Calling a function that may sleep while holding a spinlock**, such as allocating with `GFP_KERNEL`.
2. **Taking two locks in different orders.** With `CONFIG_PROVE_LOCKING`, lockdep can report this before a real deadlock happens.
3. **Unlocking a mutex from another task.** Whoever locks a mutex must unlock it; use a completion to signal between tasks.

# Beyond {#beyond level=6}

## What other locks are there?

| Lock | Character |
| --- | --- |
| `rw_semaphore` | Many readers or one writer; may sleep |
| `seqlock` | Readers take no lock and retry if a write happened meanwhile |
| `percpu_rw_semaphore` | Very fast reads, very slow writes |
| [[linux-rcu|RCU]] | Readers cost almost nothing |

## Observing

`perf lock contention` lists the most contended locks. The usual order of remedies is to shorten the critical section, split one lock into several, switch to per-processor data, and only then consider a more complex lock.
