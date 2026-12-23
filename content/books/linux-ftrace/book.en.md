---
id: linux-ftrace
summary: "Reading kernel/trace in v7.4: the space reserved by the compiler, tracepoints that can be switched on and off, and the ring buffer that lets each processor write without locks."
coreIdea: "Normally it is an instruction that does nothing; only when someone wants to observe is it rewritten into a call."
tags: ["Linux","ftrace","tracepoint","fentry","ring buffer"]
metadata:
  constraints: ["Tracing every function is expensive","A full buffer overwrites the oldest records","Tracepoints exist only where developers put them"]
  applications: ["Watching how kernel functions call each other","Finding sources of latency","Event source for perf, trace-cmd and bpftrace"]
relationships:
  linux-tracing-tools: { note: "When to use static events" }
  linux-kernel: { note: "Where the traced functions come from" }
  linux-ebpf: { note: "BPF programs attach to tracepoints and fentry" }
  linux-kprobes: { note: "Probes at function entries use ftrace instead" }
  linux-rcu: { note: "Protects the old handler list while it may be running" }
  stack: { note: "A stack pairs function entries with returns" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The kernel has two built-in tracing facilities:

- **Tracepoints**: events that developers placed at important spots, such as "switching to another task", with neatly arranged fields.
- **ftrace**: traces entry to and return from almost **every** kernel function.

Both need only reading and writing files under `/sys/kernel/tracing`; no tools have to be installed.

## The biggest problem

The kernel has over a thousand tracepoints and tens of thousands of traceable functions. If each had to ask "is anyone tracing?", even one extra load and comparison would add up and slow the whole system.

The solution is not to check. Normally there is **an instruction that does nothing**, and when needed the code itself is rewritten.

# Intuition {#intuition level=2}

## An everyday analogy

A corridor has many doors. If you had to check a light on each door as you passed, walking would be slow. Alternatively, the corridor is normally straight, and a barrier is moved in to divert people only when they are wanted in a room. With no barrier, passers-by are unaffected and need not even look.

Moving the barrier is a nuisance but rare; walking past happens millions of times a second.

## Five bytes at the start of a function

When the kernel is built, the compiler places a call to `__fentry__` at the start of each function. At boot the kernel changes them all to 5-byte NOPs and records every location:

| State | Start of the function | Cost |
| --- | --- | --- |
| As compiled | `call __fentry__` | — |
| After boot | 5-byte NOP | Almost none |
| While tracing | `call` to a tracing trampoline | One call each time |

# How It Works {#how-it-works level=3}

## Turning tracing on

After function names are written to `set_ftrace_filter`, [`ftrace_replace_code`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/ftrace.c#L203) goes through the recorded locations:

```c
/* arch/x86/kernel/ftrace.c:203 · Linux v7.4 · GPL-2.0 */
			new = ftrace_call_replace(rec->ip, ftrace_get_addr_new(rec));
			break;

		case FTRACE_UPDATE_MAKE_NOP:
			new = ftrace_nop_replace();
			break;
		}

		smp_text_poke_batch_add((void *)rec->ip, new, MCOUNT_INSN_SIZE, NULL);
```

It first confirms that the current contents are as expected, then rewrites in a batch, using the same three-step method as [[linux-kprobes|kprobes]], so other processors keep running.

The trampoline that is called saves registers and runs the registered function. A single user is called directly; only with several does it go through a list.

## When does the function return?

On entry, `function_graph` replaces the return address on the stack and keeps the real one on a shadow stack belonging to the task; see [`function_graph_enter_regs`](https://elixir.bootlin.com/linux/v7.4/source/kernel/trace/fgraph.c#L647). On return, [`__ftrace_return_to_handler`](https://elixir.bootlin.com/linux/v7.4/source/kernel/trace/fgraph.c#L803) runs first, computes the elapsed time and then goes to the real address.

## How are tracepoints switched?

`trace_sched_switch(…)` expands to roughly:

```c
/* include/linux/tracepoint.h:309 · Linux v7.4 · GPL-2.0 */
	static inline void trace_##name(proto)				\
	{								\
		if (static_branch_unlikely(&__tracepoint_##name.key))	\
			__do_trace_##name(args);			\
```

`static_branch_unlikely` reads no variable at all: it is a NOP that becomes a jump when enabled. With a single handler, `static_call` calls it directly and avoids the cost of an indirect jump.

# Deep Dive {#deep-dive level=4}

## The ring buffer: writing without locks

Tracing can happen anywhere, including while holding a lock, in an interrupt or even in a non-maskable interrupt. If writing a record needed a lock, there would be deadlocks.

So there is **one buffer per processor**, written only locally. What remains is that an interrupt may cut into a record being written. [`__rb_reserve_next`](https://elixir.bootlin.com/linux/v7.4/source/kernel/trace/ring_buffer.c#L4854) reserves space with a single addition:

```c
/* kernel/trace/ring_buffer.c:4854 · Linux v7.4 · GPL-2.0 */
 /*C*/	write = local_add_return(info->length, &tail_page->write);
/* … */
	tail = write - info->length;
```

A later interrupt starts from the new position, so they never overlap. Since an interrupt always finishes before what it interrupted, writes nest like a stack and are published together when the outermost completes.

## Readers do not block writers

The buffer is a ring of pages. The reader holds one extra page and **swaps** it with the oldest in the ring. Nobody writes to the page taken out, so it can be read at leisure.

Each record stores only the time since the previous one: of the 32-bit header, 27 bits are the time difference and 5 the length or type.

## Changing the handler list

[`tracepoint_add_func`](https://elixir.bootlin.com/linux/v7.4/source/kernel/tracepoint.c#L353) builds a **new** array and swaps it in at once; the old one is freed after a [[linux-rcu|grace period]]. The side firing events needs no lock even while handlers are being added or removed.

## Which is faster?

| Method | On firing |
| --- | --- |
| Tracepoint, fentry | One direct call |
| Optimized kprobe | A jump, then saving all registers |
| Breakpoint kprobe | Two exceptions |

That is why BPF's fentry and fexit usually beat a kprobe at the same place.

# Implementation {#implementation level=5}

## Computing times from entries and returns

At the heart of `function_graph` is a shadow stack. The input is events in time order; the output is each function's number of calls, total time and **self time** (excluding the functions it calls):

```python
def function_graph(events):
    """events: (time, 'enter'|'exit', function)"""
    stack, stats = [], {}
    for time, kind, name in events:
        if kind == "enter":
            stack.append([name, time, 0])            # function, entry time, time in callees
            continue
        func, start, children = stack.pop()
        assert func == name
        total = time - start
        calls, t, own = stats.get(func, (0, 0, 0))
        stats[func] = (calls + 1, t + total, own + total - children)
        if stack:
            stack[-1][2] += total
    return {f: list(v) for f, v in stats.items()}
```

```javascript
// events: [time, 'enter'|'exit', function]
function functionGraph(events) {
  const stack = [], stats = {}
  for (const [time, kind, name] of events) {
    if (kind === 'enter') {
      stack.push({ name, start: time, children: 0 })
      continue
    }
    const top = stack.pop()
    if (top.name !== name) throw new Error('mismatched return')
    const total = time - top.start
    const s = (stats[name] ??= [0, 0, 0])            // calls, total time, self time
    s[0]++; s[1] += total; s[2] += total - top.children
    if (stack.length) stack.at(-1).children += total
  }
  return stats
}
```

`vfs_read` took 10 in total, but 7 of that was spent in `copy`, leaving 3 of its own.

## Common mistakes

1. **Enabling the `function` tracer without a filter.** There are so many events that the system slows noticeably and useful records are soon overwritten.
2. **Forgetting to turn it off.** Settings persist until reboot; write `nop` when finished.
3. **Treating tracepoint fields as a permanent interface.** The kernel tries to keep them, but read the `format` file rather than hard-coding offsets.

# Beyond {#beyond level=6}

## Try it yourself

These commands need root. File names and usage follow the kernel documentation, and output depends on the system:

```bash
cd /sys/kernel/tracing
cat available_tracers                       # which tracers are supported
echo vfs_read > set_graph_function          # only calls below vfs_read
echo function_graph > current_tracer
head -40 trace
echo nop > current_tracer                   # remember to turn it off
cat events/sched/sched_switch/format        # the fields of a tracepoint
```

`trace-cmd` is a handier front end to the same features, and KernelShark adds a graphical interface.

## What to read next

- What to do where there is no tracepoint: [[linux-kprobes|kprobes]].
- Finding hot spots by sampling: [[linux-perf|perf]].
