---
id: linux-perf
summary: "Reading kernel/events in v7.4: how hardware counters become samples, why non-maskable interrupts are used, and how counts are estimated when counters run short."
coreIdea: "Have a counter interrupt after every N events and note what was running; places with more samples take more time."
tags: ["Linux","perf","PMU","sampling","flame graph"]
metadata:
  constraints: ["Sampling is an estimate and may miss brief events","Available hardware events depend on the processor","Virtual machines may lack hardware counters"]
  applications: ["Finding the most expensive functions","Measuring cache misses and branch prediction","Producing flame graphs"]
relationships:
  linux-tracing-tools: { note: "Counting, sampling and tracing compared" }
  linux-interrupts: { note: "Samples are triggered by interrupts" }
  linux-scheduler: { note: "Events can follow a task as it is switched" }
  linux-ebpf: { note: "Runs a program on every sample" }
  linux-ftrace: { note: "Tracepoints can serve as perf events" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Modern processors contain a set of **performance counters** (the PMU) that count cycles, instructions, cache misses and more. Linux unifies these with the kernel's own software events behind one system call, `perf_event_open`.

## Two ways to use it

| Way | Command | What you get |
| --- | --- | --- |
| Counting | `perf stat ./program` | Totals, such as instructions per cycle |
| Sampling | `perf record -g ./program` | Which functions take the time |

## A simple example

If 60 of 100 samples fall in `parse()`, it is estimated to take about 60% of the time. No timing code has to be added to the program.

# Intuition {#intuition level=2}

## An everyday analogy

To learn how a chef spends their time you need not film everything; just glance over every few minutes and note what they are doing. If 40 glances in 100 show chopping, chopping takes about 40%.

- More glances are more accurate, but also more disturbing.
- Something that takes a second may never be seen.
- If you happen to be in step with their rhythm you see the same thing every time and misjudge. That is why 99 is often chosen rather than 100, to avoid being in step with periodic work.

## Accuracy

When $n$ samples give an estimated share $p$, the standard error is about $\sqrt{p(1-p)/n}$. With 1000 samples and an estimate of 60%, that is about 1.5 percentage points; halving it takes four times as many samples.

# How It Works {#how-it-works level=3}

## How does a counter become samples?

To sample every million cycles, the kernel sets the counter so that it overflows after another million. When it does, an interrupt fires and [`x86_pmu_handle_irq`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/events/core.c#L2158) checks each counter:

```c
/* arch/x86/events/core.c:2158 · Linux v7.4 · GPL-2.0 */
		val = static_call(x86_pmu_update)(event);
		if (val & (1ULL << (x86_pmu.cntval_bits - 1)))
			continue;
/* … */
		if (!static_call(x86_pmu_set_period)(event))
			continue;
/* … */
		perf_event_overflow(event, &data, regs);
```

1. Did this counter overflow? If not, skip it.
2. Set the starting point for the next period.
3. Hand over to [`__perf_event_overflow`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/core.c#L10966) to record the instruction address, process, call stack and so on.

## Why a non-maskable interrupt?

With an ordinary interrupt, no samples could be taken while interrupts are off; they would all pile up at the moment interrupts are enabled again, and "enabling interrupts" would look like the most expensive operation. x86 delivers PMU interrupts as NMIs, so even code running with interrupts off can be sampled.

## Where do samples go?

Into a ring buffer shared with user space; see [`__perf_output_begin`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/ring_buffer.c#L153). The kernel advances only `data_head` and the tool only `data_tail`. When space runs out, samples are dropped and counted, and a "lost" record is inserted later, so the tool can tell you how many were missed.

# Deep Dive {#deep-dive level=4}

## Fixed frequency rather than fixed count

"Every million cycles" gives many samples when busy and few when idle. With `-F 99` the kernel keeps adjusting the period to get about 99 per second. [`perf_calculate_period`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/core.c#L4391) aims for:

$$
\text{period} = \frac{\text{count} \times 10^9}{\text{nsec} \times \text{frequency}}
$$

That is, "at the recent speed, how many events make up one sampling interval".

## Too few counters: take turns

Processors usually have only a handful of programmable counters. When more events are requested, the kernel rotates them periodically; each is measured for part of the time and scaled up:

$$
\text{estimate} = \text{raw count} \times \frac{\text{time\_enabled}}{\text{time\_running}}
$$

`perf stat` shows on the right what percentage of the time was measured. If the program behaves very differently in different phases the estimate may be off; use fewer events or several runs.

## Protecting the system

With sampling too frequent, handling interrupts alone could fill the processor. The kernel limits samples per clock tick and pauses an event that exceeds it. If handling takes too long it also lowers the limit automatically, with a message such as "perf: interrupt took too long".

## How are call stacks obtained?

| Method | Requires |
| --- | --- |
| Frame pointers | Keeping them at compile time (`-fno-omit-frame-pointer`) |
| DWARF | Copying part of the stack to analyse later; a lot of data |
| LBR | The processor records recent branches; limited depth |
| ORC | Used for the kernel's own functions |

Stacks that look broken or shallow usually mean the program was built without frame pointers.

## Other event sources

[[linux-ftrace|Tracepoints]], [[linux-kprobes|kprobes]] and hardware breakpoints can be opened with the same system call, and [[linux-ebpf|BPF programs]] can attach to events and aggregate samples inside the kernel.

# Implementation {#implementation level=5}

## From samples to a report

`fold` merges identical stacks, which is exactly the input format of flame graphs. `share` computes each function's own share and its share including callees, and `scale` converts multiplexed counts:

```python
def fold(samples):
    """Each sample is a call stack, outermost first"""
    counts = {}
    for stack in samples:
        key = ";".join(stack)
        counts[key] = counts.get(key, 0) + 1
    return counts

def share(samples):
    own, total = {}, {}
    for stack in samples:
        own[stack[-1]] = own.get(stack[-1], 0) + 1
        for func in set(stack):                  # count a recursive function once
            total[func] = total.get(func, 0) + 1
    n = len(samples)
    return {f: [100 * own.get(f, 0) / n, 100 * total[f] / n] for f in sorted(total)}

def scale(raw, enabled, running):
    return round(raw * enabled / running) if running else 0
```

```javascript
// Each sample is a call stack, outermost first
function fold(samples) {
  const counts = {}
  for (const stack of samples) {
    const key = stack.join(';')
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

function share(samples) {
  const own = {}, total = {}
  for (const stack of samples) {
    own[stack.at(-1)] = (own[stack.at(-1)] ?? 0) + 1
    for (const f of new Set(stack)) total[f] = (total[f] ?? 0) + 1   // count a recursive function once
  }
  const n = samples.length
  return Object.fromEntries(Object.keys(total).sort().map((f) => [f, [100 * (own[f] ?? 0) / n, 100 * total[f] / n]]))
}

function scale(raw, enabled, running) {
  return running ? Math.round(raw * enabled / running) : 0
}
```

`main` has a self share of 0 but 100% including callees. The functions to optimize are those with a high self share.

## Common mistakes

1. **Using processor time to investigate waiting.** A sleeping program is not sampled; trace off-processor time instead.
2. **Measuring an unoptimized build.** The result does not represent the release version.
3. **Drawing conclusions from small differences.** Check the number of samples and the error first.

# Beyond {#beyond level=6}

## Try it yourself

Output depends on the system, and observing the kernel or other users' programs needs extra privileges:

```bash
perf stat ./program                       # cycles, instructions, branch prediction
perf record -F 99 -g -- ./program         # about 99 per second, with call stacks
perf report                               # browse interactively
perf top                                  # the whole system, live
perf list                                 # which events are available
```

## How do you read a flame graph?

Each box is a function, its width is the share of samples, and vertical position shows who called whom. Left-to-right order does **not** represent time; it only groups identical items. Look first for wide boxes at the top: that is where the most self time is.

## What to read next

- Seeing every event instead of samples: [[linux-ftrace|ftrace]].
- Aggregating inside the kernel: [[linux-ebpf|eBPF]].
