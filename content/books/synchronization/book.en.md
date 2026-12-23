---
id: synchronization
summary: "When threads interleave, what looks like one line is really several steps. Locks, semaphores and condition variables keep those steps from interrupting each other."
coreIdea: "Let only one party change shared data at a time, or the result depends on who happens to get there first."
tags: ["race condition","critical section","mutex","condition variable"]
metadata:
  constraints: ["Locks make other threads wait and reduce parallelism","Misuse causes deadlock or starvation"]
  applications: ["Updating bank accounts","Producer-consumer queues","Database transactions","Thread-safe containers"]
relationships:
  process-and-thread: { note: "Coordination is needed because threads share memory" }
  deadlock: { note: "Locks waiting for each other bring everything to a halt" }
  queue: { note: "Producers and consumers cooperate through a bounded queue" }
  linux-locking: { note: "Spinlocks and mutexes in the kernel, and when each fits" }
  linux-rcu: { note: "A method that makes reading almost free" }
---

# Quick Insight {#quick-insight level=1}

## What is the problem?

Two threads each run `count = count + 1` once, starting from 0, and the result may be 1. That line is really three steps:

1. Read `count` from memory.
2. Add 1.
3. Write it back.

```mermaid
sequenceDiagram
  participant A as Thread A
  participant M as count = 0
  participant B as Thread B
  A->>M: reads 0
  B->>M: reads 0
  A->>M: writes 1
  B->>M: writes 1
  Note over M: Two increments, but the result is 1
```

Both read 0, both write 1, and one update disappears. The result depends on timing; this is a **race condition**.

## How is it solved?

Wrap the three steps into a **critical section** and use a **mutex** to guarantee that only one thread is inside at a time:

```text
lock(m)
count ← count + 1
unlock(m)
```

## Three tools

| Tool | Purpose |
| --- | --- |
| Mutex | Let only one in at a time |
| Semaphore | Let at most $n$ in, or signal that something is available |
| Condition variable | Wait until a condition becomes true |

# Intuition {#intuition level=2}

## An everyday analogy

You and a roommate share a fridge. You notice there is no milk and go out to buy some. The roommate notices too and also goes out. Now there are two bottles. Nobody was careless; the problem is the gap between checking and acting.

The fix is to put a note on the fridge before leaving: "I'm getting milk". But two people could stick notes at the same moment, so a truly reliable lock needs help from hardware: **one indivisible action** that checks and marks at once.

## Why does testing miss it?

Threads rarely interleave exactly between those three steps. It may fail once in a million runs and vanish as soon as you add a debug message. So "it passed the tests" is not enough; correctness must come from the design.

# How It Works {#how-it-works level=3}

## How is a lock built?

Hardware offers atomic instructions such as compare-and-swap: if memory holds the expected value, replace it with a new one, without any interruption. The simplest lock just keeps trying:

```text
lock(m):
    while not compare_and_swap(m, 0, 1):
        pause()
unlock(m):
    m ← 0
```

A lock that keeps spinning is a **spinlock** and suits extremely short waits. An ordinary mutex asks the kernel to put the thread to sleep when it cannot get the lock and to wake it later, so no processor time is wasted.

## Semaphores

A semaphore is a counter with two operations:

- `wait`: if the count is above 0, subtract 1 and pass; otherwise sleep.
- `signal`: add 1, and wake one waiter if there is any.

## Producers and consumers

A bounded queue needs three things: only one party modifies it at a time, producers wait when it is full, and consumers wait when it is empty.

```text
put(x):                              take():
    lock(m)                              lock(m)
    while full:  wait(not_full, m)       while empty: wait(not_empty, m)
    enqueue(x)                           x ← dequeue()
    signal(not_empty)                    signal(not_full)
    unlock(m)                            unlock(m); return x
```

`wait` releases the lock and falls asleep **in one step**, then takes the lock again on waking.

# Deep Dive {#deep-dive level=4}

## Three requirements of a critical section

1. **Mutual exclusion**: at most one inside at any time.
2. **Progress**: when nobody is inside, someone who wants in eventually gets in.
3. **Bounded waiting**: nobody is overtaken forever.

## Why while rather than if?

After waking from `wait`, the condition is **not necessarily** still true:

- Between waking and regaining the lock, someone else may have taken the item.
- Many systems allow waking without any signal, a spurious wakeup.

So the condition must be checked again.

## How big should a lock be?

| | One big lock | Many small locks |
| --- | --- | --- |
| Correctness | Easy to confirm | Easy to get wrong, may [[deadlock|deadlock]] |
| Parallelism | Low | High |

Get it right with one lock first, and split it only after measurement shows it is the bottleneck.

## Priority inversion

A low-priority task L holds a lock that a high-priority task H is waiting for. Meanwhile a medium-priority task M keeps running, so L never gets a turn and H is stuck too. The Mars Pathfinder lander met this problem in 1997. A common remedy is **priority inheritance**: while L holds the lock, it temporarily borrows the priority of H.

# Implementation {#implementation level=5}

## Listing the outcome of every interleaving

Instead of running it and hoping, try **every** interleaving of the two threads and see what `count` can be:

```python
def outcomes(steps_a, steps_b):
    """Try every interleaving and return the possible final values of count"""
    results = set()
    def go(i, j, count, reg_a, reg_b):
        if i == len(steps_a) and j == len(steps_b):
            results.add(count)
        if i < len(steps_a):
            go(i + 1, j, *run(steps_a[i], count, reg_a), reg_b)
        if j < len(steps_b):
            c, r = run(steps_b[j], count, reg_b)
            go(i, j + 1, c, reg_a, r)
    go(0, 0, 0, 0, 0)
    return sorted(results)

def run(step, count, reg):
    """Run one indivisible step and return (count, register)"""
    if step == 'load':
        return count, count
    if step == 'add':
        return count, reg + 1
    if step == 'store':
        return reg, reg
    return count + 1, reg            # 'all': everything at once under a lock
```

```javascript
// run one indivisible step and return [count, register]
function run(step, count, reg) {
  if (step === 'load') return [count, count]
  if (step === 'add') return [count, reg + 1]
  if (step === 'store') return [reg, reg]
  return [count + 1, reg]            // 'all': everything at once under a lock
}

// try every interleaving and return the possible final values of count
function outcomes(stepsA, stepsB) {
  const results = new Set()
  const go = (i, j, count, regA, regB) => {
    if (i === stepsA.length && j === stepsB.length) results.add(count)
    if (i < stepsA.length) {
      const [c, r] = run(stepsA[i], count, regA)
      go(i + 1, j, c, r, regB)
    }
    if (j < stepsB.length) {
      const [c, r] = run(stepsB[j], count, regB)
      go(i, j + 1, c, regA, r)
    }
  }
  go(0, 0, 0, 0, 0)
  return [...results].sort((a, b) => a - b)
}
```

Without a lock the result can be 1 or 2. Treat the whole section as indivisible and only 2 remains.

## Common mistakes

1. **Locking writes but not reads.** You may read half-updated data.
2. **Returning early or throwing without unlocking.** Use `with`, `finally` or objects that release automatically.
3. **Holding a lock during network or disk operations.** Everyone else has to wait along.
4. **Believing `count += 1` is a single step.** In most languages it is not.

# Beyond {#beyond level=6}

## Ways to need fewer locks

- **Do not share**: let each thread handle its own data and merge at the end.
- **Do not modify**: immutable data can be shared safely.
- **Pass messages**: hand data over through a queue and never touch it again.
- **Atomic variables**: for a single counter, the hardware's atomic addition is enough.

## Comparison

| Tool | Suits | Watch out |
| --- | --- | --- |
| Spinlock | Very short critical sections on multiple cores | Uses the processor while waiting |
| Mutex | The general case | Sleeping and waking have a cost |
| Read-write lock | Far more reads than writes | Writers may starve |
| Semaphore | Limiting simultaneous use | Easy to forget a signal |
