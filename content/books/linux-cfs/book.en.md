---
id: linux-cfs
summary: "CFS was the default Linux scheduler from 2.6.23 to 6.5. Reading kernel/sched/fair.c in v6.5: how it divides time, how it favours tasks that just woke up, and why EEVDF replaced it."
coreIdea: "Keep a weighted time account for every task and always run whoever has used the least."
tags: ["Linux","CFS","fair scheduling","vruntime","red-black tree"]
metadata:
  constraints: ["Source code is from v6.5, and the picking rule became EEVDF in 6.6","Covers one processor only, without load balancing or group scheduling"]
  applications: ["Understanding kernels up to 6.5","Reading scheduling parameters in textbooks and older documents","Seeing what EEVDF changed"]
relationships:
  cpu-scheduling: { note: "The ideas of round robin and response time" }
  linux-scheduler: { note: "EEVDF replaced the picking rule from 6.6" }
  binary-search-tree: { note: "Tasks are ordered by vruntime in a red-black tree" }
  linux-process: { note: "The task_struct being scheduled" }
  linux-cgroups: { note: "Time can be divided between groups" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

**CFS** (Completely Fair Scheduler) was proposed by Ingo Molnar in 2007. It was the default Linux scheduler from 2.6.23 until version 6.6 moved to [[linux-scheduler|EEVDF]].

Its rule fits in one sentence: **run the task that has used the least time.**

The time used, called **vruntime**, is adjusted by weight. Tasks are ordered by it in a red-black tree, and the leftmost one is next.

> The source in this book comes from **v6.5**, the last version with the CFS rule. The other Linux books use v7.4.

## A simple example

Three tasks of equal weight all want to run continuously; each column unit is one timer tick:

| Time | 0–2 | 3–5 | 6–8 | 9–11 |
| --- | :-: | :-: | :-: | :-: |
| Runs | A | B | C | A |

Each gets a third of the time in turn.

# Intuition {#intuition level=2}

## An ideal processor

Imagine a processor that can run every task at once: with two tasks, each advances at half speed. That would be perfectly fair at every moment.

A real processor runs one at a time, so someone is always ahead and someone behind. CFS keeps letting whoever is furthest behind catch up.

## Weight: a faster or slower account

A task with a high nice value is not put at the back of a queue. Its **account simply grows faster**:

| Task | Weight | vruntime added by 1 ms of running |
| --- | :-: | :-: |
| nice 0 | 1024 | 1 ms |
| nice 5 | 335 | about 3.06 ms |
| nice −5 | 3121 | about 0.33 ms |

Its vruntime soon passes the others, so its turn comes less often.

## No fixed time slice

Classic round robin gives everyone a fixed length. CFS works the other way round: it sets a **period** in which everyone should run once, then divides it by weight. With more tasks, each piece gets shorter.

# How It Works {#how-it-works level=3}

## Keeping the account

```c
/* kernel/sched/fair.c:897 · Linux v6.5 · GPL-2.0 */
	curr->vruntime += calc_delta_fair(delta_exec, curr);
	update_min_vruntime(cfs_rq);
```

$\Delta v = \Delta t \times \dfrac{1024}{w}$. The `min_vruntime` updated alongside is the progress of the whole queue; it only moves forward.

## Period and ideal time

```c
/* kernel/sched/fair.c:725 · Linux v6.5 · GPL-2.0 */
	if (unlikely(nr_running > sched_nr_latency))
		return nr_running * sysctl_sched_min_granularity;
	else
		return sysctl_sched_latency;
```

By default the period is 6 milliseconds and the minimum per task 0.75; with more than 8 tasks the period grows. Both are also scaled with the number of processors: from 8 upwards the factor is 4, giving 24 and 3 milliseconds.

[`sched_slice`](https://elixir.bootlin.com/linux/v6.5/source/kernel/sched/fair.c#L741) then divides by weight:

$$
\text{ideal}_i = \max\left(\text{period} \times \frac{w_i}{\sum_j w_j},\; 0.75\,\text{ms}\right)
$$

## At every timer tick: time to change?

```c
/* kernel/sched/fair.c:4993 · Linux v6.5 · GPL-2.0 */
	ideal_runtime = min_t(u64, sched_slice(cfs_rq, curr), sysctl_sched_latency);

	delta_exec = curr->sum_exec_runtime - curr->prev_sum_exec_runtime;
	if (delta_exec > ideal_runtime) {
		resched_curr(rq_of(cfs_rq));
```

A second condition follows: if the current task's vruntime is ahead of the leftmost by more than one ideal time, it must also give way.

## Changing: take the leftmost

```c
/* kernel/sched/fair.c:5084 · Linux v6.5 · GPL-2.0 */
	if (!left || (curr && entity_before(curr, left)))
		left = curr;

	se = left; /* ideally we run the leftmost entity */
```

The kernel remembers the leftmost node separately, so looking at it is $O(1)$; putting a task back into the tree is $O(\log n)$.

The interactive demo below runs CFS and then EEVDF on the same tasks.

# Deep Dive {#deep-dive level=4}

## Where does a newly woken task go?

A task that slept for an hour has a vruntime far behind. Taken at face value, it would hold the processor for a long time. [`place_entity`](https://elixir.bootlin.com/linux/v6.5/source/kernel/sched/fair.c#L4732) therefore pulls it close to the queue's progress and leaves only a small bonus:

```c
/* kernel/sched/fair.c:4732 · Linux v6.5 · GPL-2.0 */
		if (sched_feat(GENTLE_FAIR_SLEEPERS))
			thresh >>= 1;

		vruntime -= thresh;
/* … */
		se->vruntime = max_vruntime(se->vruntime, vruntime);
```

The bonus is half a period:

$$
v = \max\left(v_{\text{old}},\; v_{\min} - \tfrac{1}{2}\,\text{latency}\right)
$$

The maximum stops tasks from gaining by napping: one that was already ahead does not have its account reduced by a short sleep.

## Wakeup preemption

A woken task does not always run at once. [`wakeup_preempt_entity`](https://elixir.bootlin.com/linux/v6.5/source/kernel/sched/fair.c#L7885) compares the gap:

```c
/* kernel/sched/fair.c:7885 · Linux v6.5 · GPL-2.0 */
	s64 gran, vdiff = curr->vruntime - se->vruntime;

	if (vdiff <= 0)
		return -1;

	gran = wakeup_gran(se);
	if (vdiff > gran)
		return 1;
```

It interrupts only when the gap exceeds 1 millisecond (also adjusted by weight and processor count), to avoid switching too often. Programs waiting for a keyboard or the network are usually far enough behind, so they respond quickly.

## Why was it replaced?

These rules give fairness but leave no way to say **"I need little time, but I need it soon"**. The only way to lower latency is a higher weight, which also takes more time.

The sleeper bonus and wakeup preemption are heuristics that make up for this, and how well they work depends on the workload.

| | CFS (v6.5) | EEVDF (v7.4) |
| --- | --- | --- |
| Tree order | vruntime | Virtual deadline |
| Who runs | Smallest vruntime | Earliest deadline among the eligible |
| For how long | The period divided by weight | The task's own slice |
| Asking to run sooner | No direct way | Request a shorter slice |
| After sleeping | A bonus of half a period | The lag from before is kept |

Much is shared, too: vruntime, the weight table, the red-black tree and `cfs_rq` are all still in use.

# Implementation {#implementation level=5}

## Simulating CFS

One step is one timer tick, and the period is given in ticks. `cfs` returns the task running in each tick; `place` and `preempts` are the two rules for waking up, in milliseconds:

```python
NICE_0 = 1024

def cfs(weights, ticks, period=8):
    ran = [0] * len(weights)
    v = lambda i: ran[i] * NICE_0 / weights[i]              # vruntime
    tree = list(range(len(weights)))                        # ordered by v
    out = []
    while len(out) < ticks:
        now = tree.pop(0)                                   # leftmost
        ideal = max(1, period * weights[now] / sum(weights))
        used = 0
        while len(out) < ticks:
            ran[now] += 1
            used += 1
            out.append(now)
            if used >= ideal or (tree and v(now) - v(tree[0]) > ideal):
                break
        tree.append(now)
        tree.sort(key=v)                                    # ties keep insertion order
    return out

def place(old, min_vruntime, latency=6):                    # waking up
    return max(old, min_vruntime - latency / 2)

def preempts(current, woken, weight=NICE_0, granularity=1):
    return current - woken > granularity * NICE_0 / weight
```

```javascript
const NICE_0 = 1024

function cfs(weights, ticks, period = 8) {
  const ran = weights.map(() => 0)
  const v = (i) => ran[i] * NICE_0 / weights[i]             // vruntime
  const total = weights.reduce((a, b) => a + b, 0)
  const tree = weights.map((_, i) => i)                     // ordered by v
  const out = []
  while (out.length < ticks) {
    const now = tree.shift()                                // leftmost
    const ideal = Math.max(1, period * weights[now] / total)
    for (let used = 1; out.length < ticks; used++) {
      ran[now]++
      out.push(now)
      if (used >= ideal || (tree.length && v(now) - v(tree[0]) > ideal)) break
    }
    tree.push(now)
    tree.sort((a, b) => v(a) - v(b))                        // ties keep insertion order
  }
  return out
}

function place(old, minVruntime, latency = 6) {             // waking up
  return Math.max(old, minVruntime - latency / 2)
}

function preempts(current, woken, weight = NICE_0, granularity = 1) {
  return current - woken > granularity * NICE_0 / weight
}
```

Group scheduling, the buddy hints (`next`, `last`, `skip`) and scaling by processor count are left out. The kernel replaces this linear comparison with a red-black tree.

## Common mistakes

1. **Thinking CFS has a fixed time slice.** The length changes with the number of tasks and their weights.
2. **Thinking vruntime is real time.** The two agree only at nice 0.
3. **Looking for `sched_latency` or `wakeup_granularity` in kernels after 6.6.** These parameters went away with the CFS rule.
4. **Seeing `cfs_rq` and assuming CFS is still in use.** v7.4 keeps the name, but the picking rule has changed.

# Beyond {#beyond level=6}

## Which one does my kernel use?

Run `uname -r` to see the version: up to 6.5 it is CFS, from 6.6 it is EEVDF. Distributions may backport changes, so their own notes have the last word.

## What to read next

- The rule that replaced it: [[linux-scheduler|the EEVDF scheduler]].
- More basic scheduling methods: [[cpu-scheduling|CPU scheduling]].
- Letting a whole group share one portion of time: [[linux-cgroups|cgroups]].
