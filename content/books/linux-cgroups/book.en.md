---
id: linux-cgroups
summary: "Reading cgroups, the memory and pids controllers and CPU bandwidth control in v7.4, to see what \"limiting a group of programs\" means in code."
coreIdea: "Processes form a tree; every use of a resource is charged at each level up to the root, and no level may exceed its limit."
tags: ["Linux","cgroup","resource limits","container"]
metadata:
  constraints: ["Based on cgroup v2","Deeper trees mean longer charging paths, which is why memory is charged in batches"]
  applications: ["Memory and CPU limits for containers","Services under systemd","Stopping fork bombs"]
relationships:
  linux-process: { note: "Every task belongs to a cgroup" }
  linux-namespaces: { note: "The other half of containers: isolating visibility" }
  linux-scheduler: { note: "CPU weights and bandwidth live in the scheduler" }
  linux-page-reclaim: { note: "Over the limit, only this group is reclaimed" }
  binary-search-tree: { note: "Charging walks from a node up to the root" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Limits on one process do not stop someone from starting many. **cgroups** put processes in groups and apply limits, weights and statistics to the whole group.

In cgroup v2 the system has a single tree, mounted as a file system at `/sys/fs/cgroup`. Creating a directory creates a group; writing to a file changes a setting.

## Common settings

| File | Effect |
| --- | --- |
| `cgroup.procs` | Write a PID to move a process in |
| `memory.max` | Hard memory limit; the OOM killer runs if reclaim cannot get below it |
| `memory.high` | Slow down and reclaim when exceeded |
| `cpu.max` | How much CPU time may be used per period |
| `cpu.weight` | Relative share under contention, 100 by default |
| `pids.max` | Maximum number of tasks |

# Intuition {#intuition level=2}

## An everyday analogy

A company's budget is a tree: company → department → team. When a team buys something, it counts against the team, the department and the company at once. If any level is over budget the purchase is refused, and what was already booked at other levels must be **undone**.

So even if the team has money left, it cannot buy when the department has run out.

## Limits and weights

- A **limit** (`max`) may never be exceeded, contested or not.
- A **weight** matters only under contention; when nobody else wants it, a group may use everything.
- **Protection** (`min`, `low`) keeps others from taking this share when they run short.

# How It Works {#how-it-works level=3}

## Charging up the tree

The counter for memory is [`page_counter_try_charge`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_counter.c#L139):

```c
/* mm/page_counter.c:139 · Linux v7.4 · GPL-2.0 */
	for (c = counter; c; c = c->parent) {
		long new;
/* … */
		new = atomic_long_add_return(nr_pages, &c->usage);
		if (new > c->max) {
			atomic_long_sub(nr_pages, &c->usage);
/* … */
			*fail = c;
			goto failed;
		}
/* … */
failed:
	for (c = counter; c != *fail; c = c->parent)
		page_counter_cancel(c, nr_pages);
```

It adds first and checks afterwards; on failure, this level and every earlier one are taken back. Adding first ensures that processors charging at the same time cannot jointly slip past the limit.

## When memory exceeds the limit

[`try_charge_memcg`](https://elixir.bootlin.com/linux/v7.4/source/mm/memcontrol.c#L2708) tries in order:

1. Use the amount this processor has **charged in advance**, with no walk of the tree at all.
2. Charge up the tree, taking a batch at a time to refill that stock.
3. Over a limit → reclaim memory only from **the level that is over**, and retry.
4. Still not enough → start the [[linux-page-reclaim|OOM killer]] within this group, leaving others alone.

## Number of processes

[`pids_can_fork`](https://elixir.bootlin.com/linux/v7.4/source/kernel/cgroup/pids.c#L278) checks during `fork`. It is written almost the same way, and on failure `fork` returns `-EAGAIN`. That is enough to stop a fork bomb.

## How does a task know its group?

`cgroups` in `task_struct` points to a [`css_set`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/cgroup-defs.h#L286) holding a pointer for each controller. Processes with the same combination share one.

# Deep Dive {#deep-dive level=4}

## CPU bandwidth: quota and period

Writing `50000 100000` to `cpu.max` allows at most 50 ms in every 100 ms. The implementation is in the [[linux-scheduler|scheduler]]:

1. At the start of each period, [`__refill_cfs_bandwidth_runtime`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L6789) refills the global quota.
2. Each processor takes a slice at a time, 5 ms by default.
3. Running deducts from it; see [`__account_cfs_rq_runtime`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/fair.c#L6842).
4. If none is left, the whole group is paused until the next period.

## Why stalls when average use is low?

Suppose the quota is 50 ms per 100 ms and the program has 10 threads running at once. The quota is gone after 5 ms of real time and everything stops for the remaining 95 ms. On average only half a processor was used, yet users feel the delay.

`nr_throttled` in `cpu.stat` reveals this. `cpu.max.burst` lets unused quota accumulate for short peaks.

## Only leaves may hold processes

In v2, a group that hands controllers down to children may not contain processes itself (the root excepted). Otherwise there would be no clear definition of how its own processes compete with its child groups.

## Who pays for memory?

The group that **first touches** a page. Shared file cache may therefore be charged entirely to whoever read it first. Moving a process does not move memory it has already used.

## Cost

Each charge is proportional to the depth of the tree. Memory is allocated so often that charging in advance spreads the cost; `fork` is rarer, so it simply walks up.

# Implementation {#implementation level=5}

## Simulating hierarchical charging

```python
class Counter:
    def __init__(self, limit, parent=None):
        self.usage, self.limit, self.parent = 0, limit, parent

    def try_charge(self, n):
        c = self
        while c:
            c.usage += n
            if c.usage > c.limit:            # over at this level: undo everything
                fail, c = c, self
                while c is not fail:
                    c.usage -= n
                    c = c.parent
                fail.usage -= n
                return fail
            c = c.parent
        return None                          # success

def demo():
    company = Counter(100)
    dept = Counter(8, company)
    team, other = Counter(10, dept), Counter(100, company)
    usage = lambda: [c.usage for c in (team, dept, company)]
    first = team.try_charge(5) is None
    second = team.try_charge(5) is dept
    return [first, second, usage(), other.try_charge(90) is None, team.try_charge(3) is None, usage()]
```

```javascript
class Counter {
  constructor(limit, parent = null) { this.usage = 0; this.limit = limit; this.parent = parent }

  tryCharge(n) {
    for (let c = this; c; c = c.parent) {
      c.usage += n
      if (c.usage > c.limit) {               // over at this level: undo everything
        for (let u = this; u !== c; u = u.parent) u.usage -= n
        c.usage -= n
        return c
      }
    }
    return null                              // success
  }
}

function demo() {
  const company = new Counter(100)
  const dept = new Counter(8, company)
  const team = new Counter(10, dept), other = new Counter(100, company)
  const usage = () => [team, dept, company].map((c) => c.usage)
  const first = team.tryCharge(5) === null
  const second = team.tryCharge(5) === dept
  return [first, second, usage(), other.tryCharge(90) === null, team.tryCharge(3) === null, usage()]
}
```

The team's own limit is 10 but the department has only 8, so the second request for 5 fails and the counts are restored.

## Common mistakes

1. **Forgetting to undo levels already charged on failure.** The available amount keeps shrinking.
2. **Setting `memory.max` without `memory.high`.** There is no cushion, and exceeding the limit may kill the program.
3. **Letting a program choose its thread count from the host's processors.** In a container with a small `cpu.max` it soon exhausts the quota and is paused.

# Beyond {#beyond level=6}

## Try it yourself

These commands need root and assume cgroup v2:

```bash
mkdir /sys/fs/cgroup/demo
echo 50M > /sys/fs/cgroup/demo/memory.max
echo $$  > /sys/fs/cgroup/demo/cgroup.procs    # move the current shell in
cat /sys/fs/cgroup/demo/memory.events          # counts of max and oom_kill
systemd-run --scope -p MemoryMax=50M program    # let systemd do it
```

`memory.pressure`, `cpu.pressure` and `io.pressure` show how much time the group spends waiting for a resource, which says more than usage alone.

## What to read next

- The other half of containers: [[linux-namespaces|namespaces]].
- How weights become time: [[linux-scheduler|the EEVDF scheduler]].
