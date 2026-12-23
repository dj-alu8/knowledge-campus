---
id: linux-scheduler
summary: "Reading kernel/sched in v7.4: how scheduling classes are layered, how EEVDF picks the next task by lag and virtual deadline, and how nice values become weights."
coreIdea: "First rule out tasks that have used more than their share, then pick the earliest virtual deadline among the rest."
tags: ["Linux","EEVDF","fair scheduling","vruntime","sched_ext"]
metadata:
  constraints: ["Orders tasks on one processor only, with load balancing handled separately","Fairness is a long-term proportion, not a real-time guarantee"]
  applications: ["The default on desktops and servers","Adjusting shares with nice and cgroups","Shorter slices for latency-sensitive programs"]
relationships:
  cpu-scheduling: { note: "Basic methods and measures of scheduling" }
  linux-cfs: { note: "Keeps its vruntime, weights and red-black tree" }
  linux-process: { note: "The task_struct being scheduled" }
  binary-search-tree: { note: "Runnable tasks are kept in a red-black tree" }
  linux-cgroups: { note: "cpu.max limits a group of tasks" }
  linux-ebpf: { note: "sched_ext lets schedulers be written in BPF" }
  linux-locking: { note: "A lock holder that cannot run holds others up" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Every processor has its own run queue. When it is time to change, [`__schedule`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/core.c#L7253) picks the next task and switches to it. Ordinary programs are governed by **EEVDF** (earliest eligible virtual deadline first), which has been replacing [[linux-cfs|CFS]] since version 6.6.

## Two questions

1. **Who is eligible?** Tasks that have not yet used more than their fair share.
2. **Which of those runs?** The one with the earliest virtual deadline.

The first rule gives fairness; the second gives responsiveness, since a shorter requested slice means an earlier deadline and a sooner turn.

## A simple example

A asks for 3 units at a time, B for 1, with equal weights:

| Turn | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Runs | B | A | B | B | B | A |

B responds quickly but does not get more time because of it.

# Intuition {#intuition level=2}

## An everyday analogy

Several people share a photocopier, and each keeps an account:

- **Virtual runtime (vruntime)**: how much you have used. With a higher weight, the account grows more slowly.
- **Average progress V**: the weighted average of everyone's account.
- **Lag**: V minus your progress. Positive means you are owed time, negative means you are ahead.

Those who are ahead wait. Among the others, whoever wants a single page goes first, because their "finish by" time is earliest.

## Queues of different rank

Some work is more urgent than ordinary programs. Linux divides tasks into **scheduling classes**, from high to low:

| Order | Class | Purpose |
| :-: | --- | --- |
| 1 | `stop` | Internal work that stops a whole processor |
| 2 | `dl` | Tasks with explicit deadlines (`SCHED_DEADLINE`) |
| 3 | `rt` | Real-time tasks of fixed priority (`SCHED_FIFO`, `SCHED_RR`) |
| 4 | `fair` | Ordinary programs, using EEVDF |
| 5 | `ext` | Schedulers written in BPF |
| 6 | `idle` | Nothing to do |

While a higher class has work, a lower one does not run.

# How It Works {#how-it-works level=3}

## While running: keep the account

```c
/* kernel/sched/fair.c:2174 · Linux v7.4 · GPL-2.0 */
	curr->vruntime += calc_delta_fair(delta_exec, curr);
	resched = update_deadline(cfs_rq, curr);
```

`calc_delta_fair` turns real time into virtual time: $\Delta v = \Delta t \times \dfrac{1024}{w}$, where 1024 is the weight of nice 0.

## Slice used up: set a new deadline

[`update_deadline`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L1234) sets the next one when progress reaches the deadline:

$$
d_i = v_i + \frac{r_i}{w_i}
$$

$r_i$ is the requested slice. Without a special request it is [`sysctl_sched_base_slice`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L85), whose base value is 0.7 milliseconds and which is scaled up with the number of processors.

## Changing: search the tree

A task is eligible when $v_i \le V$. [`pick_eevdf`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L1132) must find the earliest deadline among the eligible ones:

```c
/* kernel/sched/fair.c:1132 · Linux v7.4 · GPL-2.0 */
	while (node) {
		struct rb_node *left = node->rb_left;
/* … */
		if (left && vruntime_eligible(cfs_rq,
					__node_2_se(left)->min_vruntime)) {
			node = left;
			continue;
		}

		se = __node_2_se(node);
/* … */
		if (entity_eligible(cfs_rq, se)) {
			best = se;
			break;
		}

		node = node->rb_right;
	}
```

The red-black tree is ordered by deadline, and every node also records **the smallest vruntime in its subtree**. If the left subtree's minimum is eligible, an earlier eligible task must be there, so every step discards half the tree, giving $O(\log n)$.

The interactive demo below lets you change the weights and slices.

# Deep Dive {#deep-dive level=4}

## Testing eligibility without division

$V$ is a weighted average; computing it directly needs a division and brings rounding errors. [`vruntime_eligible`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L918) compares instead

$$
\sum_j w_j (v_j - v_0) \;\ge\; (v_i - v_0) \sum_j w_j
$$

where both sides are integers. $v_0$ is a reference point near the average that keeps the numbers small; on 64-bit machines the product even uses 128 bits.

## Nice values and weights

[`sched_prio_to_weight`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/core.c#L10666) is a table of 40 entries in which neighbours differ by about 1.25 times: nice 0 is 1024, nice 5 is 335 and nice −5 is 3121. So nice 0 competing with nice 5 gets roughly three times as much time.

## Sleeping must not erase a debt

If a short sleep reset negative lag to zero, a program could gain by napping often. `DELAY_DEQUEUE` therefore keeps a task in debt **on the queue even after it sleeps**, removing it only when the lag has worn off; see [`kernel/sched/features.h`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/features.h).

## Do not interrupt too often

Followed strictly, the rule would switch whenever someone has an earlier deadline. `RUN_TO_PARITY` lets the current task finish a protected stretch first, which reduces switching, while `PREEMPT_SHORT` lets a task asking for a shorter slice break that protection.

## Other changes in v7.4

- **Preemption model**: architectures such as x86 default to `PREEMPT_LAZY`, which is less eager to interrupt ordinary tasks; see [`kernel/Kconfig.preempt`](https://elixir.bootlin.com/linux/v7.4/source/kernel/Kconfig.preempt).
- **Proxy execution**: `find_proxy_task` in `__schedule` lets a task waiting for a mutex lend its right to run to the holder. It is controlled by `SCHED_PROXY_EXEC` and is not on by default.
- **sched_ext**: an extra class below the fair class can load schedulers written in [[linux-ebpf|BPF]]. On errors it falls back to fair scheduling automatically.

# Implementation {#implementation level=5}

## Simulating EEVDF

Each task is `(weight, slice)`, and the result lists the tasks chosen in order:

```python
NICE_0 = 1024

def eevdf(tasks, picks):
    v = [0.0] * len(tasks)                                  # vruntime
    d = [r * NICE_0 / w for w, r in tasks]                  # virtual deadline
    total = sum(w for w, _ in tasks)
    order = []
    for _ in range(picks):
        weighted = sum(w * x for (w, _), x in zip(tasks, v))
        ready = [i for i in range(len(tasks)) if v[i] * total <= weighted + 1e-6]
        i = min(ready, key=lambda i: (d[i], i))
        w, r = tasks[i]
        v[i] += r * NICE_0 / w                              # run the whole slice
        d[i] = v[i] + r * NICE_0 / w
        order.append(i)
    return order
```

```javascript
const NICE_0 = 1024

function eevdf(tasks, picks) {
  const v = tasks.map(() => 0)                              // vruntime
  const d = tasks.map(([w, r]) => r * NICE_0 / w)           // virtual deadline
  const total = tasks.reduce((s, [w]) => s + w, 0)
  const order = []
  for (let k = 0; k < picks; k++) {
    const weighted = tasks.reduce((s, [w], i) => s + w * v[i], 0)
    let best = -1
    tasks.forEach((_, i) => {
      if (v[i] * total <= weighted + 1e-6 && (best < 0 || d[i] < d[best])) best = i
    })
    const [w, r] = tasks[best]
    v[best] += r * NICE_0 / w                               // run the whole slice
    d[best] = v[best] + r * NICE_0 / w
    order.push(best)
  }
  return order
}
```

Here every pick runs a full slice, as with `RUN_TO_PARITY`, and sleeping and waking are left out. The kernel replaces this linear scan with a red-black tree.

## Common mistakes

1. **Thinking nice is a priority.** It is a proportion. A nice 19 task still gets its turn, just a small one.
2. **Thinking a short slice brings more time.** It only changes how soon the turn comes.
3. **Using `SCHED_FIFO` for long computations.** It belongs to a higher class and leaves almost nothing for ordinary programs.

# Beyond {#beyond level=6}

## Look for yourself

- `/proc/<pid>/sched` shows a task's vruntime and number of switches.
- `chrt` and `nice` change class and weight; `sched_setattr` can request a slice.
- `/sys/kernel/sched_ext/state` shows whether a BPF scheduler is in use.

## What to read next

- The scheduler it replaced: [[linux-cfs|CFS]].
- Limiting a whole group of tasks: [[linux-cgroups|cgroups]].
- What wakes a processor with nothing to do: [[linux-interrupts|interrupts]].
