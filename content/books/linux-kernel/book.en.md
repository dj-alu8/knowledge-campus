---
id: linux-kernel
summary: "Based on Linux v7.4, released in December 2026: how the source tree is divided, the order in which subsystems come up at boot, and how to check every function in these books on Elixir and GitHub."
coreIdea: "The kernel has almost forty million lines, yet its core mechanisms live in a few small directories. Learn the map and you can follow any system call to the bottom."
tags: ["Linux","kernel","source code","boot"]
metadata:
  constraints: ["Line numbers and function names match v7.4 only and may differ elsewhere","Examples use x86-64, and other architectures enter the kernel differently"]
  applications: ["Reading kernel source","Finding the subsystem behind a function name while debugging","Choosing which book to read first"]
relationships:
  process-and-thread: { note: "Know what a process is first" }
  system-call: { note: "The door through which programs enter the kernel" }
  linux-system-call: { note: "Follows one call along its full path" }
  linux-scheduler: { note: "How the kernel decides who runs next" }
  linux-page-fault: { note: "How memory is allocated on first use" }
  linux-vfs: { note: "The interface shared by all file systems" }
  linux-tracing-tools: { note: "See what the kernel is doing" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The Linux kernel is the layer between hardware and programs. It shares out processors, memory and devices, and keeps programs apart. Its source is fully public, so every mechanism can be read directly.

This series is based on **v7.4**, released on 20 December 2026. Function names in these books are links that open the same line on [Elixir](https://elixir.bootlin.com/linux/v7.4/source).

## Six groups of mechanisms

| Group | Question it answers | Where to start |
| --- | --- | --- |
| Overview and processes | How programs enter the kernel, are created and take turns | [[linux-system-call|system calls]], [[linux-process|processes]], [[linux-scheduler|scheduling]], [[linux-cfs|CFS (the older scheduler)]] |
| Synchronization and interrupts | How many processors share data safely and respond to hardware | [[linux-locking|locks]], [[linux-rcu|RCU]], [[linux-interrupts|interrupts]] |
| Memory | Where pages come from, when they are given and taken back | [[linux-page-fault|page faults]], [[linux-page-allocator|page allocator]], [[linux-slab|slab]], [[linux-page-reclaim|reclaim]] |
| Files and networking | How data gets in and out | [[linux-vfs|VFS]], [[linux-page-cache|page cache]], [[linux-io-uring|io_uring]], [[linux-network-receive|network receive]] |
| Isolation and extension | What containers are made of, and how to add your own code safely | [[linux-namespaces|namespaces]], [[linux-cgroups|cgroups]], [[linux-ebpf|eBPF]] |
| Tracing and observability | How to see what the kernel is doing | [[linux-tracing-tools|tools overview]], [[linux-kprobes|kprobes]], [[linux-ftrace|ftrace]], [[linux-perf|perf]] |

# Intuition {#intuition level=2}

## Districts of a city

Think of the source as a city. `kernel/` and `mm/` are the civic centre: tiny in area, yet they set all the rules. `drivers/` is a vast industrial zone with one factory per kind of hardware, and your machine uses only a few of them.

## How big is each district?

Counting files ending in `.c`, `.h`, `.S` and `.rs` in v7.4, 38,859,445 lines in all:

| Directory | Lines | Share | Contents |
| --- | --: | --: | --- |
| `drivers/` | 26,771,199 | 68.9% | Device drivers; `drivers/gpu` alone has 8.73 million |
| `arch/` | 2,540,508 | 6.5% | Code specific to each processor architecture |
| `fs/` | 1,717,480 | 4.4% | The VFS and individual file systems |
| `sound/` | 1,712,667 | 4.4% | Audio |
| `tools/` | 1,538,495 | 4.0% | Tests and tools such as perf |
| `include/` | 1,493,091 | 3.8% | Shared headers |
| `net/` | 1,309,608 | 3.4% | Network protocols |
| `kernel/` | 592,170 | 1.5% | Scheduling, locks, interrupts, cgroups, BPF |
| `mm/` | 234,348 | 0.6% | Memory management |
| `rust/` | 173,241 | 0.4% | Interfaces and libraries for writing drivers in Rust |

The total need not scare you: most mechanisms in this series live in `kernel/` and `mm/`, about 2% of the tree.

# How It Works {#how-it-works level=3}

## Boot: mechanisms come up in order

After the assembly start-up code, the first C function is [`start_kernel`](https://elixir.bootlin.com/linux/v7.4/source/init/main.c#L1057). The order of its calls is a dependency graph:

```mermaid
flowchart LR
  A[start_kernel] --> B[trap_init] --> C[mm_core_init] --> D[sched_init] --> E[rcu_init]
  E --> F[early_irq_init] --> G[timers_init] --> H[softirq_init] --> I[rest_init]
  I --> J["PID 1<br/>kernel_init"]
  I --> K["PID 2<br/>kthreadd"]
  I --> L["idle task"]
```

1. `trap_init` sets up exception handling, so page faults can be handled from then on.
2. `mm_core_init` builds the memory allocators, so `kmalloc` becomes available.
3. `sched_init` creates a run queue for every processor.
4. `rcu_init`, `early_irq_init`, `timers_init` and `softirq_init` follow.
5. Finally it calls [`rest_init`](https://elixir.bootlin.com/linux/v7.4/source/init/main.c#L751).

## The first three tasks

`rest_init` does three things:

- Creates PID 1, which runs [`kernel_init`](https://elixir.bootlin.com/linux/v7.4/source/init/main.c#L1624) and later becomes the user-space init, such as systemd.
- Creates `kthreadd`, the parent of every later kernel thread.
- Enters `cpu_startup_entry` itself and becomes the idle task, which runs when there is nothing else to do.

# Deep Dive {#deep-dive level=4}

## A monolithic kernel with loadable modules

Linux is a **monolithic kernel**: scheduling, file systems and drivers share one address space, so calling each other is an ordinary, fast function call. The price is that a bug in one driver can bring down the whole system. Modules let drivers load at run time, but once loaded they live in the same space with no isolation.

By contrast, [[linux-ebpf|eBPF]] programs must pass verification before loading, and Rust rules out many memory errors at compile time. Both raise safety without giving up the monolithic design.

## Interfaces made of function pointers

C has no classes, so the kernel expresses an interface as **a structure full of function pointers**. Learn this pattern and you can read most of the kernel:

| Interface | Who implements it |
| --- | --- |
| [`sched_class`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/sched.h#L2715) | The scheduling classes |
| [`file_operations`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L1925) | File systems and devices |
| [`net_device_ops`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/netdevice.h#L1467) | Network card drivers |

When you see `x->ops->func()`, the next step is to find who filled in that field.

## Hot paths and cold paths

The source is full of `likely()` and `unlikely()`, which tell the compiler which side happens more often. Follow the `likely` side first and you are on the common path.

# Implementation {#implementation level=5}

## On the web

- **Elixir**: `https://elixir.bootlin.com/linux/v7.4/A/ident/<name>` lists the definition and every use of an identifier, which is ideal for following calls.
- **GitHub**: `https://github.com/torvalds/linux/tree/v7.4` is better for finding which change added a line and why.

## On your own machine

Fetching only the latest version, without contents you do not need, saves a lot of time:

```bash
git clone --depth 1 --branch v7.4 --filter=blob:none https://github.com/torvalds/linux
cd linux
git grep -n "pick_eevdf("            # find the definition and the callers
make tags                            # build an index for your editor
```

## How to read

1. Start from a concrete question, such as "how does `read` hand me the data?"
2. Find the entry point: system calls are defined with `SYSCALL_DEFINE`.
3. On the first pass follow only the `likely` path, skipping error handling and `#ifdef`.
4. When you meet a structure, read the comments on its fields first. Locking rules are often written there.

## Common mistakes

1. **Checking old articles against new code.** Many functions have been renamed or rewritten; the slab allocator in v7.4, for example, is nothing like most textbooks describe.
2. **Assuming every line runs.** `#ifdef CONFIG_…` means it depends on the build configuration.

# Beyond {#beyond level=6}

## Where versions come from

Mainline releases appear roughly every two to three months: a merge window of about two weeks, followed by weekly `-rc` releases while things settle. v7.4 went through rc1 to rc7. Some releases become long-term versions that receive only fixes.

## Suggested reading order

1. Begin with [[linux-system-call|the full path of a system call]], which joins user space to the kernel.
2. Then follow whichever group interests you; every book lists its prerequisites.
3. For general principles rather than what Linux does, read [[cpu-scheduling|CPU scheduling]], [[virtual-memory|virtual memory]] and [[file-system|file systems]] first.
