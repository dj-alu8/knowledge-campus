---
id: linux-interrupts
summary: "Reading how v7.4 gets from a hardware interrupt to a driver's handler, and how it defers the rest without letting deferred work take over the processor."
coreIdea: "An interrupt handler does only what it must; the rest goes to softirqs, interrupt threads or workqueues according to urgency."
tags: ["Linux","interrupt","softirq","workqueue","bottom half"]
metadata:
  constraints: ["No sleeping in hard interrupts or softirqs","The same softirq can run on several processors at once"]
  applications: ["Network and disk drivers","Timers","Reading /proc/interrupts and /proc/softirqs"]
relationships:
  linux-kernel: { note: "The overall map" }
  process-and-thread: { note: "The idea of a context switch" }
  linux-network-receive: { note: "Packets are received in the NET_RX softirq" }
  linux-locking: { note: "Data shared with interrupts needs them disabled" }
  linux-scheduler: { note: "ksoftirqd and workers are run by the scheduler" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

When hardware has something to say, it interrupts what the processor is doing. While an **interrupt** is handled, other interrupts on that processor are normally off, so the longer it takes, the worse the system responds.

The answer is to split the work in two: the **top half** does the minimum at once, and the **bottom half** does the rest a little later.

## Four ways to run

| Way | Where it runs | May it sleep? | Example |
| --- | --- | :-: | --- |
| Hard interrupt | Interrupts the current task | No | Acknowledge the network card |
| Softirq | As the hard interrupt ends, or in `ksoftirqd` | No | Process a batch of packets |
| Interrupt thread | A dedicated kernel thread | Yes | Read a sensor over a slow bus |
| Workqueue | Shared kernel threads | Yes | Write file system data back |

# Intuition {#intuition level=2}

## An everyday analogy

The clinic's phone rings (a hard interrupt). The nurse answers, notes the essentials and hangs up; otherwise no one else could get through.

- If the note is urgent, it is handled right after hanging up (a softirq).
- If urgent matters keep coming and are not done after a while, a dedicated person takes over (`ksoftirqd`) so that patients can still be seen.
- Things that involve waiting go to the back office (a workqueue). When one person there waits, another steps in, so work never stops.

## Ten softirqs

The kinds of softirq are fixed, and lower numbers go first:

| 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| HI | TIMER | NET_TX | NET_RX | BLOCK | IRQ_POLL | TASKLET | SCHED | HRTIMER | RCU |

Ordinary drivers cannot add a kind; they use mechanisms built on top, such as NAPI or workqueues.

# How It Works {#how-it-works level=3}

## From hardware to handler

1. The processor jumps through the interrupt vector to [`common_interrupt`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/irq.c#L273).
2. The per-processor `vector_irq` table turns the vector into an `irq_desc`.
3. The interrupt's flow handler is called, for example [`handle_edge_irq`](https://elixir.bootlin.com/linux/v7.4/source/kernel/irq/chip.c#L827) for edge-triggered lines. It acknowledges the interrupt controller.
4. [`__handle_irq_event_percpu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/irq/handle.c#L185) calls each registered driver in turn. When a line is shared, everyone is asked "is this yours?"

The handler's return value decides what happens next:

| Return value | Meaning |
| --- | --- |
| `IRQ_NONE` | Not mine |
| `IRQ_HANDLED` | Done |
| `IRQ_WAKE_THREAD` | Please wake my interrupt thread |

## Softirqs on the way out

Before a hard interrupt ends, [`__irq_exit_rcu`](https://elixir.bootlin.com/linux/v7.4/source/kernel/softirq.c#L767) checks for pending softirqs. The heart of [`handle_softirqs`](https://elixir.bootlin.com/linux/v7.4/source/kernel/softirq.c#L625) is this loop:

```c
/* kernel/softirq.c:625 · Linux v7.4 · GPL-2.0 */
	while ((softirq_bit = ffs(pending))) {
/* … */
		h += softirq_bit - 1;
/* … */
		h->action();
/* … */
		h++;
		pending >>= softirq_bit;
	}
```

Interrupts are on while `h->action()` runs, so new softirqs may appear, and the kernel must check again after the loop.

# Deep Dive {#deep-dive level=4}

## Keeping softirqs from taking over

Under heavy network traffic, softirqs might never finish. `handle_softirqs` starts another round only when three conditions all hold:

```c
/* kernel/softirq.c:625 · Linux v7.4 · GPL-2.0 */
	local_irq_disable();

	pending = local_softirq_pending();
	if (pending) {
		if (time_before(jiffies, end) && !need_resched() &&
		    --max_restart)
			goto restart;

		wakeup_softirqd();
	}
```

The time limit is 2 milliseconds and the count limit is 10. Beyond either, or when another task is waiting to run, it wakes `ksoftirqd/<CPU number>`. That is a kernel thread of ordinary priority to which the [[linux-scheduler|scheduler]] gives a fair share, so ordinary programs do not starve.

## How workqueues keep just enough workers

Work functions may sleep. If nobody stepped in meanwhile, later work would be stuck; starting many threads up front would waste resources. The kernel's test is a single line:

```c
/* kernel/workqueue.c:990 · Linux v7.4 · GPL-2.0 */
static bool need_more_worker(struct worker_pool *pool)
{
	return !list_empty(&pool->worklist) && !pool->nr_running;
}
```

That is: "work is queued and nobody is running". Before a worker sleeps, the scheduler calls [`wq_worker_sleeping`](https://elixir.bootlin.com/linux/v7.4/source/kernel/workqueue.c#L1522), which decrements `nr_running` and wakes another worker if needed.

## Changed names

Newer kernels replace the easily misunderstood `system_wq` and `system_unbound_wq` with the explicit `system_percpu_wq` and `system_dfl_wq`, and the old names are deprecated. Work that must run in softirq context can use a `WQ_BH` workqueue, intended to replace the old tasklets.

## Interrupt threads

When registered with `request_threaded_irq`, the handler has two parts: a quick acknowledgement in the hard interrupt and a second part in the thread `irq/<number>-<name>`; see [`irq_thread`](https://elixir.bootlin.com/linux/v7.4/source/kernel/irq/manage.c#L1251). The thread uses `SCHED_FIFO` and goes ahead of ordinary programs. Under `PREEMPT_RT` most interrupts are forced into this form.

# Implementation {#implementation level=5}

## Simulating the softirq loop

`raises` says which softirqs each one triggers when it runs. The result is the order of execution and whether `ksoftirqd` had to take over:

```python
NAMES = "HI TIMER NET_TX NET_RX BLOCK IRQ_POLL TASKLET SCHED HRTIMER RCU".split()

def handle_softirqs(pending, raises, max_restart=10):
    ran = []
    while pending:
        batch, pending = pending, set()          # clear first, then run with interrupts on
        for name in NAMES:                       # lowest number first
            if name in batch:
                ran.append(name)
                pending |= set(raises.get(name, []))
        max_restart -= 1
        if pending and max_restart == 0:
            return [ran, True]                   # hand over to ksoftirqd
    return [ran, False]
```

```javascript
const NAMES = 'HI TIMER NET_TX NET_RX BLOCK IRQ_POLL TASKLET SCHED HRTIMER RCU'.split(' ')

function handleSoftirqs(pending, raises, maxRestart = 10) {
  const ran = []
  pending = new Set(pending)
  while (pending.size) {
    const batch = pending
    pending = new Set()                          // clear first, then run with interrupts on
    for (const name of NAMES) {                  // lowest number first
      if (!batch.has(name)) continue
      ran.push(name)
      for (const next of raises[name] ?? []) pending.add(next)
    }
    if (pending.size && --maxRestart === 0) return [ran, true]   // hand over to ksoftirqd
  }
  return [ran, false]
}
```

A softirq that keeps raising itself runs for at most ten rounds, and the rest is handed over. Only the count limit is simulated here, not time or rescheduling.

## Common mistakes

1. **Doing too much in a hard interrupt.** Other interrupts are delayed or even lost.
2. **Thinking a softirq never runs concurrently with itself.** It can run on every processor at once, so shared data still needs protection.
3. **Wanting to disable a busy `ksoftirqd`.** It is busy because there are too many softirqs; find the source, usually network traffic concentrated on one processor.

# Beyond {#beyond level=6}

## Observing

- `/proc/interrupts`: how often each line fired on each processor.
- `/proc/softirqs`: counts for each kind of softirq.
- `/proc/irq/<number>/smp_affinity`: which processors may receive the interrupt.

## What to read next

- The most important user of softirqs: [[linux-network-receive|receiving packets]].
- How to measure the time interrupts take: [[linux-ftrace|ftrace and tracepoints]].
