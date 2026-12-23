---
id: linux-tracing-tools
summary: "Places strace, perf, ftrace and bpftrace on the kernel mechanisms they use, explains what each costs, and suggests where to start when something is wrong."
coreIdea: "There are many tools but only a few sources of events. Ask where the event you want comes from, and the tool chooses itself."
tags: ["Linux","strace","perf","bpftrace","observability"]
metadata:
  constraints: ["Most tools need root or CAP_PERFMON and CAP_BPF","Observing affects what is observed"]
  applications: ["Finding out why a program is slow","Finding who opened a file or connection","Low-overhead observation in production"]
relationships:
  linux-system-call: { note: "The easiest boundary to observe" }
  linux-kprobes: { note: "Probes almost any function dynamically" }
  linux-ftrace: { note: "Static tracepoints and function tracing" }
  linux-perf: { note: "Hardware counting and sampling" }
  linux-ebpf: { note: "Processes events inside the kernel" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

When a program slows down or misbehaves, guesses are usually wrong. Linux offers many tools that show what the kernel and programs are **doing right now**, mostly without changing the program.

## Choosing by question

| Question | Try first |
| --- | --- |
| Which system call is this program stuck in? | `strace -p <pid>` |
| Which functions use the processor time? | `perf record`, `perf report` |
| How often is a kernel function called and how long does it take? | `bpftrace` |
| How do kernel functions call each other? | ftrace's `function_graph` |
| Who keeps opening files? | `bpftrace` with a tracepoint |

## Four layers

```mermaid
flowchart TD
  A["tools<br/>strace · perf · trace-cmd · bpftrace"] --> B["interfaces<br/>ptrace · perf_event_open · tracefs · bpf()"]
  B --> C["processing<br/>ring buffer · BPF map"]
  C --> D["event sources<br/>tracepoint · fentry · kprobe · uprobe · PMU"]
```

Higher layers are easier to use, lower ones closer to the mechanism. This shelf covers each layer in turn.

# Intuition {#intuition level=2}

## An everyday analogy

There are several ways to learn why a factory has slowed down:

- **Follow one worker** and write down each visit to the service window (strace). Very detailed, but the worker must stop each time while you write.
- **Take a photo every second** to see who stands at which machine (perf sampling). Cheap, but brief events may be missed.
- **Use the counters already built into the machines** (tracepoints).
- **Install your own sensor** wherever you like (kprobes).
- **Have the sensor do the sums itself** and hand in a report at the end of the day (eBPF).

## Counting, sampling, tracing

| Way | What you get | Price |
| --- | --- | --- |
| Counting | The total number | Smallest |
| Sampling | An approximate distribution | Fixed by the frequency |
| Tracing | The details of every event | Proportional to the number of events |

# How It Works {#how-it-works level=3}

## strace: stopping the program

strace uses `ptrace`. On every entry to and exit from a system call, the kernel checks whether someone is tracing and, if so, pauses the program:

```c
/* include/linux/ptrace.h:408 · Linux v7.4 · GPL-2.0 */
	int ptrace = current->ptrace;
	int signr;

	if (!(ptrace & PT_PTRACED))
		return true;

	signr = ptrace_notify(SIGTRAP | ((ptrace & PT_TRACESYSGOOD) ? 0x80 : 0),
			      message);
```

`ptrace_notify` stops the traced program and switches to strace, which reads registers and memory before letting it continue. One system call thus gains **at least two stops and four context switches**, and programs that make many calls become many times slower. It suits debugging, not busy production systems.

## The others: handle the event on the spot

perf, ftrace and bpftrace do not make the program wait for another process. When an event occurs, a small piece of kernel code runs in place and writes to a ring buffer or map.

## Four sources of events

| Source | Example | Stable interface? | Cost when unused |
| --- | --- | :-: | --- |
| [[linux-ftrace|Tracepoints]] | `sched:sched_switch` | Mostly | Almost none |
| [[linux-ftrace|Function entries]] | fentry, ftrace | No | Almost none |
| [[linux-kprobes|kprobes, uprobes]] | Any instruction | No | None |
| [[linux-perf|perf events]] | Cycles, cache misses | Depends on hardware | None |

# Deep Dive {#deep-dive level=4}

## Which tool uses which mechanism

| Tool | Main mechanism |
| --- | --- |
| `strace` | ptrace |
| `ltrace`, `gdb` | ptrace plus breakpoints |
| `perf stat`, `perf record` | perf events |
| `perf trace` | System call tracepoints |
| `trace-cmd` | ftrace |
| `bpftrace`, BCC | eBPF attached to any of the above |

## Why did eBPF change this field?

Suppose there are a million events per second and you want only the average. The traditional way sends a million records to user space and computes there. [[linux-ebpf|eBPF]] adds each number to a map as the event happens and fetches a single result at the end. The difference is not how events are obtained but **where the data is reduced**.

## The observer effect

Overhead is the cost per event times the event rate. In early measurements quoted by the kernel documentation, an ordinary kprobe takes about 0.5 to 1 microsecond and an optimized one about 0.1 or less. The figures vary with hardware, but the proportions tell the story: negligible at a thousand per second, crushing at ten million.

So before probing a hot spot such as the scheduler or the memory allocator, count events first to learn the rate.

## Permissions

Tracing can reveal other people's data, so it is restricted by default. `kernel.perf_event_paranoid` defaults to 2 in the mainline kernel, which keeps ordinary users from observing the kernel itself.

# Implementation {#implementation level=5}

## A troubleshooting order

1. **Establish the problem**: is the processor busy, or is it waiting for a disk, a lock or another service? `vmstat 1` and `/proc/pressure/` tell them apart quickly.
2. **Processor busy** → sample with `perf` to see where time goes.
3. **Waiting** → see which system call it is stopped in (`/proc/<pid>/stack`, `strace`), or trace the time spent off the processor.
4. **Only after narrowing down** use kprobes or tracepoints to measure particular functions.

## Example commands

These commands need root and their output depends on the system; the `bpftrace` syntax is from its official tutorial:

```bash
strace -c -p 1234                              # count and time each system call
strace -f -e trace=openat,connect ./program     # only opens and connections, children included
bpftrace -l 'tracepoint:syscalls:sys_enter_*'  # which tracepoints are available
bpftrace -e 'tracepoint:sched:sched_switch { @[kstack] = count(); }'
```

## Common mistakes

1. **Running strace on the main program of a busy production server.** It may slow the service noticeably.
2. **Looking only at averages.** Latency problems often hide in a few very slow cases; look at the distribution.
3. **Changing whatever you happen to see.** Eliminating a function that takes 1% of the time gains only 1%.

# Beyond {#beyond level=6}

## Other books on this shelf

| Book | Question it answers |
| --- | --- |
| [[linux-kprobes|kprobes]] | How can a probe be inserted anywhere in a running kernel? |
| [[linux-ftrace|ftrace and tracepoints]] | Why do they cost almost nothing when off? |
| [[linux-perf|perf events]] | How does sampling know where time goes? |
| [[linux-ebpf|eBPF]] | How can your own code run safely in the kernel? |

## User space can be traced too

uprobes apply the same method to ordinary programs and libraries. Many language runtimes also contain USDT markers, which are plain no-ops until somebody observes them.
