---
id: cpu-scheduling
summary: "Compares first come first served, shortest job first and round robin, showing why the shortest average wait and quick responses are hard to have together."
coreIdea: "There are few processors and many tasks; scheduling decides who goes next and for how long."
tags: ["round robin","waiting time","response time","fairness"]
metadata:
  constraints: ["How long a job needs is usually unknown in advance","No method is best on every measure"]
  applications: ["Desktop and phone operating systems","Request scheduling in servers","Real-time control systems","Cluster job scheduling"]
relationships:
  process-and-thread: { note: "Understand the ready, running and blocked states first" }
  queue: { note: "Round robin is a queue that goes round and round" }
  binary-heap: { note: "Picks the next job by priority" }
  synchronization: { note: "A lock holder that never gets scheduled delays more important work" }
  linux-cfs: { note: "The fair scheduler of Linux up to 6.5" }
  linux-scheduler: { note: "EEVDF, the scheduler Linux actually uses" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Many tasks are ready but there are only a few processors. The scheduler decides **who runs next** and **how long before switching**.

## Three basic methods

| Method | Rule | Character |
| --- | --- | --- |
| First come, first served (FCFS) | In arrival order, each until done | Simple, but short jobs can be stuck behind long ones |
| Shortest job first (SJF) | Pick the shortest | Shortest average wait, but needs the length in advance |
| Round robin (RR) | Run at most one time slice, then go to the back of the line | Quick responses, more switching |

## A simple example

Three jobs: P1 (arrives at 0, needs 5), P2 (arrives at 1, needs 3) and P3 (arrives at 2, needs 1).

```mermaid
gantt
  dateFormat X
  axisFormat %s
  section FCFS
  P1 :0, 5
  P2 :5, 8
  P3 :8, 9
  section RR (q=2)
  P1 :0, 2
  P2 :2, 4
  P3 :4, 5
  P1 :5, 7
  P2 :7, 8
  P1 :8, 9
```

FCFS makes P3, which needs only 1 unit, wait for 6. Round robin with a slice of 2 finishes it at time 5.

# Intuition {#intuition level=2}

## An everyday analogy

A supermarket has one checkout. You have a bottle of water, and the person ahead has a full cart:

- First come, first served: fair, but you wait a long time.
- Fewest items first: the shortest average wait, but if people with one bottle keep coming, the full cart never gets served. That is **starvation**.
- Scan 5 items each, then switch: nobody waits long to begin, but the cashier keeps switching and the total grows.

## What should be optimized?

| Measure | Meaning | Who cares |
| --- | --- | --- |
| Turnaround time | From arrival to completion | Batch computing |
| Waiting time | Total time spent in the ready line | Batch computing |
| Response time | From arrival to the **first** run | Interactive programs |
| Fairness | The share each job receives | Multiple users |

Choosing a scheduling method really means choosing which measure matters most.

# How It Works {#how-it-works level=3}

## Steps of round robin

1. New jobs join the back of the queue.
2. Take the front job and run it for at most one time slice $q$.
3. If it is done, it leaves; otherwise it goes to the back.

## A worked example (q = 2)

| Time | Runs | Queue afterwards |
| :-: | :-: | --- |
| 0–2 | P1 (3 left) | P2, P3, P1 |
| 2–4 | P2 (1 left) | P3, P1, P2 |
| 4–5 | P3 done | P1, P2 |
| 5–7 | P1 (1 left) | P2, P1 |
| 7–8 | P2 done | P1 |
| 8–9 | P1 done | (empty) |

The convention here: at the same instant, a new arrival joins ahead of the job that was just switched out.

## Comparison

| Method | Average wait | Average response |
| --- | :-: | :-: |
| FCFS | 3.33 | 3.33 |
| SJF (non-preemptive) | 2.67 | 2.67 |
| RR, $q = 2$ | 3.33 | 1.00 |

Use the interactive demo below to enter your own jobs and switch methods.

# Deep Dive {#deep-dive level=4}

## Why does shortest-first minimize the average wait?

Assume all jobs arrive together, and use an **exchange argument**. If some order has a long job $a$ right before a short job $b$ (with $a > b$), swap them:

- The wait of $b$ falls by $a$, and the wait of $a$ rises by $b$.
- The total changes by $b - a < 0$, so it shrinks. No other job is affected.

As long as a long job sits right before a shorter one, the order can be improved. When no improvement remains, jobs are sorted from short to long. If jobs keep arriving, you need the preemptive version: always pick the shortest **remaining** time.

## How long should a slice be?

- Too long: round robin degrades into first come, first served.
- Too short: most of the time goes to switching. If a switch costs $s$, the wasted fraction is about $\frac{s}{q + s}$.

A common rule is to make the slice much longer than a switch, yet short enough that users notice no pause.

## What if the length is unknown?

A **multi-level feedback queue** infers it from behaviour. New jobs start at the highest priority level. One that uses its whole slice looks like long computation, so it drops a level. One that often waits for input looks interactive, so it stays high. Periodically everything is raised to the top again to prevent starvation.

## Modern Linux

For many years Linux used [[linux-cfs|CFS]], which aims to give each task a fair share of time. From version 6.6 it has been moving to [[linux-scheduler|EEVDF]], also based on fairness, which lets tasks that want shorter slices run sooner.

# Implementation {#implementation level=5}

## Simulating the methods

Jobs are `(arrival, burst)` pairs. The functions return the completion time of each job:

```python
from collections import deque

def run_to_completion(jobs, pick):
    """Use pick to choose a ready job and run it to the end"""
    done, t, left = [0] * len(jobs), 0, set(range(len(jobs)))
    while left:
        ready = [i for i in left if jobs[i][0] <= t]
        if not ready:
            t = min(jobs[i][0] for i in left)    # idle until the next arrival
            continue
        i = min(ready, key=lambda i: (pick(jobs[i]), i))
        t += jobs[i][1]
        done[i] = t
        left.remove(i)
    return done

def fcfs(jobs):
    return run_to_completion(jobs, lambda job: job[0])

def sjf(jobs):
    return run_to_completion(jobs, lambda job: job[1])

def round_robin(jobs, q):
    left = [burst for _, burst in jobs]
    done, t = [0] * len(jobs), 0
    coming = deque(sorted(range(len(jobs)), key=lambda i: (jobs[i][0], i)))
    ready = deque()
    while coming or ready:
        if not ready:
            t = max(t, jobs[coming[0]][0])
        while coming and jobs[coming[0]][0] <= t:
            ready.append(coming.popleft())
        i = ready.popleft()
        run = min(q, left[i])
        t += run
        left[i] -= run
        while coming and jobs[coming[0]][0] <= t:
            ready.append(coming.popleft())       # new arrivals line up first
        if left[i]:
            ready.append(i)
        else:
            done[i] = t
    return done
```

```javascript
// use pick to choose a ready job and run it to the end
function runToCompletion(jobs, pick) {
  const done = new Array(jobs.length).fill(0)
  const left = new Set(jobs.keys())
  let t = 0
  while (left.size) {
    const ready = [...left].filter((i) => jobs[i][0] <= t)
    if (!ready.length) {
      t = Math.min(...[...left].map((i) => jobs[i][0]))   // idle until the next arrival
      continue
    }
    const i = ready.sort((a, b) => pick(jobs[a]) - pick(jobs[b]) || a - b)[0]
    t += jobs[i][1]
    done[i] = t
    left.delete(i)
  }
  return done
}

const fcfs = (jobs) => runToCompletion(jobs, ([arrival]) => arrival)
const sjf = (jobs) => runToCompletion(jobs, ([, burst]) => burst)

function roundRobin(jobs, q) {
  const left = jobs.map(([, burst]) => burst)
  const done = new Array(jobs.length).fill(0)
  const coming = [...jobs.keys()].sort((a, b) => jobs[a][0] - jobs[b][0] || a - b)
  const ready = []
  let t = 0
  const arrive = () => { while (coming.length && jobs[coming[0]][0] <= t) ready.push(coming.shift()) }
  while (coming.length || ready.length) {
    if (!ready.length) t = Math.max(t, jobs[coming[0]][0])
    arrive()
    const i = ready.shift()
    const run = Math.min(q, left[i])
    t += run
    left[i] -= run
    arrive()                         // new arrivals line up first
    if (left[i]) ready.push(i)
    else done[i] = t
  }
  return done
}
```

Waiting time = completion − arrival − burst.

## Common mistakes

1. **Not handling idle time.** When nothing is ready, jump to the next arrival.
2. **Looking only at averages.** A method with a fine average may leave one job waiting forever.
3. **Confusing waiting with response.** Round robin does not necessarily shorten the average wait; it improves response.

# Beyond {#beyond level=6}

## Real-time systems

When controlling brakes or playing sound, the point is not the average but **never missing a deadline**. In 1973 Liu and Layland proved that for independent periodic tasks whose deadlines equal their periods, on a single processor, "earliest deadline first" meets every deadline as long as total utilization is at most 100%.

## The same idea elsewhere

- Printers, network packets and cloud clusters all decide whom to serve next.
- Disk scheduling also considers how far the head must move.

## What to read next

- What happens if a task is switched out while holding a lock: [[synchronization|synchronization]].
- The data structure for picking by priority: [[binary-heap|binary heap]].
