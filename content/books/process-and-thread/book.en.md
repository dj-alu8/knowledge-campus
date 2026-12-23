---
id: process-and-thread
summary: "Operating systems use processes to keep programs apart, threads to let one program do several things at once, and fast switching so a few processors can serve many tasks."
coreIdea: "A process is a running program with its own resources; a thread is one path of execution inside it."
tags: ["process","thread","context switch"]
metadata:
  constraints: ["Processes cannot directly read or write each other's memory","Threads share memory and must coordinate"]
  applications: ["Browsers isolating pages in separate processes","Servers handling many connections","Separating the interface thread from background work"]
relationships:
  cpu-scheduling: { note: "Decides who runs next" }
  synchronization: { note: "Threads sharing data need coordination" }
  virtual-memory: { note: "Makes each process believe it has memory to itself" }
  stack: { note: "Every thread has its own call stack" }
  linux-process: { note: "How Linux implements processes and threads with task_struct and clone" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A **program** is a file on disk. A **process** is that program while running, with its own memory, open files and current position. Open the same program twice and you have two processes.

A **thread** is one path of execution inside a process. A process has at least one and may have many running at the same time.

## What is shared?

| Item | Threads of one process | Different processes |
| --- | :-: | :-: |
| Code and global data | Shared | Separate |
| Heap (dynamically allocated memory) | Shared | Separate |
| Open files | Shared | Separate by default |
| Stack and registers | Separate | Separate |

## Why have both?

Processes provide **isolation**: if one crashes, the others are unaffected. Threads provide **cheap cooperation**: they share memory and need not send data around.

# Intuition {#intuition level=2}

## An everyday analogy

Each process is a separate kitchen with its own stoves and ingredients. Threads are the cooks inside. Cooks in one kitchen can grab ingredients from the same counter, so they cooperate quickly, but they may also reach for the same knife. Separate kitchens never interfere, yet sharing ingredients means sending someone over.

## One processor, many things at once?

The answer is **taking turns**. Each task runs for a few milliseconds and then the next one goes. If the turns are quick enough, people see them as simultaneous.

That is **concurrency**. When several cores really execute at the same instant, it is **parallelism**. The first is a way of organizing work, the second a capability of the hardware.

# How It Works {#how-it-works level=3}

## States of a process

```mermaid
stateDiagram-v2
  state "Ready" as R
  state "Running" as X
  state "Blocked" as W
  [*] --> R
  R --> X: chosen
  X --> R: time is up
  X --> W: waits for I/O
  W --> R: data arrives
  X --> [*]: exits
```

- **Ready**: able to run, just waiting for its turn.
- **Running**: using a processor now.
- **Blocked**: waiting for a disk, the network or the keyboard; a processor would not help.

## The context switch

To switch from process A to B, the kernel:

1. Saves the registers and program counter of A into its control block.
2. Picks B (the job of [[cpu-scheduling|scheduling]]).
3. Switches to the memory mappings of B, if it is a different process.
4. Loads the registers of B and continues from where it last stopped.

A never notices that it was paused.

## How are new processes created?

On UNIX systems, `fork` creates a nearly identical child, and `exec` then replaces it with a new program. Copying sounds expensive, but the two share the same memory at first, and a page is copied only when someone writes to it. This is **copy-on-write**.

# Deep Dive {#deep-dive level=4}

## Where does the cost of switching come from?

Saving and loading registers is quick. The real cost often comes afterwards:

- With new memory mappings, the cache of address translations may have to be refilled.
- The processor cache is full of the previous task's data, so the new task waits for memory a lot at first.

That is why switching between threads of one process is usually cheaper than switching processes.

## Are more threads always better?

No. For compute-heavy work, more threads than cores only adds switching. For work that often waits for input and output you can afford more, because most of them are asleep. Every thread also needs its own stack, so with tens of thousands of connections, an event loop served by a few threads is common.

## How much faster can it get?

If a fraction $p$ of the work can run in parallel, the speedup with $n$ cores is at most

$$
S = \frac{1}{(1 - p) + p / n}
$$

This is Amdahl's law. With $p = 0.9$, no number of cores gives more than 10 times, because the remaining 10% must always run in sequence.

# Implementation {#implementation level=5}

## Simulating context switches with generators

Real switches are done by the kernel and the hardware. A generator can also stop in the middle, keep its state and continue later, which makes it a clear model of taking turns:

```python
from collections import deque

def task(name, steps, log):
    for i in range(1, steps + 1):
        log.append(f'{name}{i}')
        yield                        # give up the processor; state stays in the generator

def run_all(jobs):
    """Take turns until all finish and return the log"""
    log = []
    ready = deque(task(name, steps, log) for name, steps in jobs)
    while ready:
        current = ready.popleft()
        try:
            next(current)            # load the state and continue
            ready.append(current)    # not finished, so back of the line
        except StopIteration:
            pass
    return log
```

```javascript
function* task(name, steps, log) {
  for (let i = 1; i <= steps; i++) {
    log.push(name + i)
    yield                            // give up the processor; state stays in the generator
  }
}

// take turns until all finish and return the log
function runAll(jobs) {
  const log = []
  const ready = jobs.map(([name, steps]) => task(name, steps, log))
  while (ready.length) {
    const current = ready.shift()
    if (!current.next().done) ready.push(current)   // not finished, so back of the line
  }
  return log
}
```

`yield` is like giving up the processor voluntarily, and the generator object keeps the state of the task, playing the role of the control block.

## Common mistakes

1. **Assuming threads run in creation order.** The scheduler decides, and it may differ every time.
2. **Doing slow work on the interface thread.** The screen freezes.
3. **Forgetting to wait for child processes or threads to finish.**

# Beyond {#beyond level=6}

## Which one to choose?

| Need | Suits |
| --- | --- |
| A crash in one part must not affect others | Multiple processes |
| Running untrusted code | Multiple processes with restricted permissions |
| Much shared data and frequent communication | Multiple threads |
| Many connections that mostly wait | An event loop or asynchronous code |

## What to read next

- Who runs first: [[cpu-scheduling|CPU scheduling]].
- What goes wrong with shared data: [[synchronization|synchronization]].
- Waiting for each other forever: [[deadlock|deadlock]].
