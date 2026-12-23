---
id: linux-rcu
summary: "Reading kernel/rcu in v7.4: why the read side is almost free, and how the kernel uses a tree to confirm that every processor has passed a quiescent state."
coreIdea: "Readers take no lock; writers publish a new version, wait until every reader who might see the old one has left, and only then free it."
tags: ["Linux","RCU","grace period","lock-free reads"]
metadata:
  constraints: ["Readers may see slightly old data","Writers still need a lock among themselves","Grace periods usually take milliseconds, so updates are not fast"]
  applications: ["Path name lookup","Routing tables","Lists of modules and tracepoint handlers"]
relationships:
  synchronization: { note: "Why shared data needs protection" }
  linux-locking: { note: "Where the cost of locks comes from" }
  linux-vfs: { note: "Path lookup runs under RCU first" }
  linux-page-fault: { note: "VMAs are looked up under RCU" }
  linux-interrupts: { note: "Deferred callbacks run in softirqs or kernel threads" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Much kernel data is **read often and rarely changed**, such as routing and mount tables. If every read took a lock, merely updating the lock's state would send cache lines back and forth between processors.

With RCU, readers write no shared data at all. Writers pay instead:

1. **Copy** the data and modify the copy.
2. **Publish** the new version with a single pointer assignment.
3. **Wait for a grace period**, until all readers who began before the publication have left.
4. **Reclaim** the old version.

## A simple example

| Time | Reader A | Reader B | Writer |
| :-: | --- | --- | --- |
| 1 | Starts, sees the old version | | |
| 2 | Still reading the old one | | Publishes the new one and starts waiting |
| 3 | Leaves | Starts, sees the new version | A has left |
| 4 | | Still reading the new one | Frees the old one **without waiting for B** |

# Intuition {#intuition level=2}

## An everyday analogy

A library replaces a notice book. The librarian puts the new one on the shelf, so everyone arriving later takes the new one, while those already reading the old one may finish. The librarian does not ask "are you done?" but waits until **everyone who was inside at that moment has walked out of the door at least once**. Then nobody can be reading the old book, and it can be destroyed.

"Walking out once" is a **quiescent state**: the processor switched tasks, went idle or returned to user space. Readers must not leave (must not sleep) while reading, so having walked out proves they had finished.

## How cheap is a reader?

On a non-preemptible-RCU kernel, [`rcu_read_lock`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/rcupdate.h#L844) boils down to one thing:

```c
/* include/linux/rcupdate.h:110 · Linux v7.4 · GPL-2.0 */
static inline void __rcu_read_lock(void)
{
	preempt_disable();
}
```

If the kernel has no preemption at all, even that line produces no instructions.

# How It Works {#how-it-works level=3}

## Publishing and reading

The writer uses [`rcu_assign_pointer`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/rcupdate.h#L567), which contains `smp_store_release`: the new contents are guaranteed to be written before the pointer becomes visible. Readers fetch the pointer with `rcu_dereference`, so that what they read afterwards is complete.

## Collecting reports with a tree

With thousands of processors, updating one shared counter would be very slow. The kernel arranges them in a tree of [`rcu_node`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.h#L41), where each node keeps a bit mask, `qsmask`, of who has not reported yet:

```mermaid
flowchart TD
  R["root<br/>qsmask = 10"] --> A["leaf<br/>qsmask = 00"]
  R --> B["leaf<br/>qsmask = 01"]
  A --> C0["CPU 0 ✓"]
  A --> C1["CPU 1 ✓"]
  B --> C2["CPU 2 …"]
  B --> C3["CPU 3 ✓"]
```

After a quiescent state a processor clears its bit in its leaf. [`rcu_report_qs_rnp`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L2372) climbs a level only when the node is **completely clear**:

```c
/* kernel/rcu/tree.c:2372 · Linux v7.4 · GPL-2.0 */
		WRITE_ONCE(rnp->qsmask, rnp->qsmask & ~mask);
/* … */
		if (rnp->qsmask != 0 || rcu_preempt_blocked_readers_cgp(rnp)) {
/* … */
			raw_spin_unlock_irqrestore_rcu_node(rnp, flags);
			return;
		}
		rnp->completedqs = rnp->gp_seq;
		mask = rnp->grpmask;
		if (rnp->parent == NULL) {
```

Most reports therefore touch only the lock of a leaf, and only the last one reaches the root and ends the grace period.

## Driving grace periods

The kernel thread [`rcu_gp_kthread`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L2304) repeats three phases: set all the masks, wait while prodding processors that have not reported, then clean up and wake those waiting.

# Deep Dive {#deep-dive level=4}

## Readers that can be preempted

If readers may be preempted in the middle, "switched tasks" no longer proves they are done. [`__rcu_read_lock`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree_plugin.h#L410) then increments a nesting counter in the task itself, and a reader that is switched out joins the leaf's `blkd_tasks` list. In `rcu_report_qs_rnp`, `rcu_preempt_blocked_readers_cgp` checks that list and stops the climb while old readers remain.

## Two ways of waiting

| Function | Behaviour |
| --- | --- |
| [`synchronize_rcu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L3494) | Sleeps until the grace period ends; not usable in interrupts |
| [`call_rcu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/rcu/tree.c#L3393) | Returns at once; the given function runs after the grace period |

`call_rcu` suits cases that only need to free memory. The simpler `kfree_rcu` frees an object directly after the grace period.

## Why is it correct?

Suppose the old version is replaced at time $t$. Readers starting later see only the new pointer. For readers that started before $t$, their processor passes no quiescent state until they finish. So once every processor has passed one quiescent state after $t$, no reader can still hold the old pointer.

A grace period **may last longer than necessary** but is never too short. RCU trades delay for free reads.

## Reading for too long

If a processor passes no quiescent state for a long time, the grace period cannot end and memory waiting to be freed piles up. After 21 seconds by default the kernel prints a warning such as `rcu: INFO: … detected stall` along with the stack of the culprit.

# Implementation {#implementation level=5}

## Simulating the tree of reports

`fanout` is the number of children per node. `report` returns how many levels it climbed, and `done` is true once the grace period completes:

```python
class GracePeriod:
    def __init__(self, cpus, fanout):
        self.fanout, self.levels = fanout, []
        n = cpus
        while True:                              # leaf to root: which children are still missing
            nodes = -(-n // fanout)
            self.levels.append([set(range(i * fanout, min(n, (i + 1) * fanout))) for i in range(nodes)])
            if nodes == 1:
                break
            n = nodes
        self.done = False

    def report(self, child):
        """Clear one bit; climb only when the node is empty"""
        for depth, level in enumerate(self.levels, 1):
            node = child // self.fanout
            level[node].discard(child)
            if level[node]:
                return depth
            child = node
        self.done = True
        return depth

def climb(cpus, fanout, order):
    gp = GracePeriod(cpus, fanout)
    return [[gp.report(c) for c in order], gp.done]
```

```javascript
class GracePeriod {
  constructor(cpus, fanout) {
    this.fanout = fanout; this.levels = []; this.done = false
    let n = cpus
    for (;;) {                                   // leaf to root: which children are still missing
      const level = Array.from({ length: Math.ceil(n / fanout) }, () => new Set())
      for (let i = 0; i < n; i++) level[Math.floor(i / fanout)].add(i)
      this.levels.push(level)
      if (level.length === 1) break
      n = level.length
    }
  }

  // Clear one bit; climb only when the node is empty
  report(child) {
    let depth = 0
    for (const level of this.levels) {
      depth++
      const node = Math.floor(child / this.fanout)
      level[node].delete(child)
      if (level[node].size) return depth
      child = node
    }
    this.done = true
    return depth
  }
}

function climb(cpus, fanout, order) {
  const gp = new GracePeriod(cpus, fanout)
  return [order.map((c) => gp.report(c)), gp.done]
}
```

With eight processors and two children per node, eight reports touch 8 + 4 + 2 + 1 = 15 nodes instead of walking from leaf to root every time.

## Common mistakes

1. **Sleeping in a read-side section.** Ordinary RCU forbids it; use SRCU when sleeping is needed.
2. **Using the pointer after leaving the read-side section.** To keep it, take a reference first.
3. **Thinking RCU replaces locks between writers.** If two writers copy and publish at once, one change is lost.

# Beyond {#beyond level=6}

## The RCU family

| Kind | Difference |
| --- | --- |
| SRCU | Readers may sleep, and each user has its own domain |
| Tasks RCU | Waits until every task has voluntarily yielded; used to remove trampolines from traced code |
| Expedited grace periods | Prod processors with inter-processor interrupts: faster but more disruptive |

## Where will you meet it?

- [[linux-vfs|Path lookup]] first walks the whole path under RCU and takes locks only if that fails.
- [[linux-page-fault|Page faults]] find the VMA under RCU.
- [[linux-ftrace|Tracepoints]] use RCU to protect the old handler list while it may still be running.
