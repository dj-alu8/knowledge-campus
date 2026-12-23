---
id: linux-kprobes
summary: "Reading kernel/kprobes.c in v7.4: how a probe is inserted into a running kernel, three implementations from slow to fast, and how kretprobes and uprobes extend the same idea."
coreIdea: "Replace the first byte of an instruction with a breakpoint; when hit, run your handler, then a copy of the instruction, and carry on."
tags: ["Linux","kprobe","kretprobe","uprobe","breakpoint"]
metadata:
  constraints: ["Function names and arguments are not a stable interface","Some functions may not be probed","Inlined functions have no single place to probe"]
  applications: ["kprobe and kretprobe in bpftrace","Measuring latency of kernel functions","Debugging without a reboot"]
relationships:
  linux-tracing-tools: { note: "When dynamic probing is the right choice" }
  linux-interrupts: { note: "A breakpoint is a kind of exception" }
  linux-ebpf: { note: "BPF programs run when a probe fires" }
  linux-ftrace: { note: "Its mechanism is used at function entries" }
  linux-rcu: { note: "Ensures nobody is executing the replaced instructions" }
  hash-table: { note: "Finds the probe for an address" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The kernel has tens of thousands of functions, so recording points cannot be placed everywhere in advance. A **kprobe** lets you put a probe on almost any instruction of a **running** kernel. Whenever execution reaches it, your function is called and can see every register at that moment.

There is no recompiling and no reboot, and once removed the kernel is exactly as before.

## Three kinds of probe

| Kind | Fires |
| --- | --- |
| kprobe | Before a certain instruction executes |
| kretprobe | When a function returns |
| uprobe | When a user program reaches a certain place |

## A simple example

To find how long each `vfs_read` takes, note the time on entry and subtract on return. This line is from the official bpftrace tutorial:

```bash
bpftrace -e 'kprobe:vfs_read { @start[tid] = nsecs; } kretprobe:vfs_read /@start[tid]/ { @ns[comm] = hist(nsecs - @start[tid]); delete(@start, tid); }'
```

# Intuition {#intuition level=2}

## An everyday analogy

To learn who turns to page 37 of a cookbook, take that page out and leave a note saying "please see me first". Whoever finds the note comes to you; you note the time and show them a **photocopy** of the page, and they carry on from page 38.

Why a copy rather than putting the page back? Because someone else might leaf past at that very moment and go uncounted.

## Why is the breakpoint a single byte?

x86 instructions are 1 to 15 bytes long. The breakpoint `INT3` was deliberately made one byte (`0xCC`), so it fits over any instruction, and writing one byte is indivisible: other processors see either the old one or the new.

# How It Works {#how-it-works level=3}

## Installing

The steps of [`register_kprobe`](https://elixir.bootlin.com/linux/v7.4/source/kernel/kprobes.c#L2138):

1. Look up the address from the function name.
2. [`check_kprobe_address_safe`](https://elixir.bootlin.com/linux/v7.4/source/kernel/kprobes.c#L2039): confirm that it lies in kernel code, is not on the forbidden list and is not a place another mechanism rewrites.
3. Copy the original instruction to separate executable memory and put an `INT3` after it.
4. Add the probe to a hash table keyed by address.
5. Change the first byte at the original place to `INT3`:

```c
/* arch/x86/kernel/kprobes/core.c:783 · Linux v7.4 · GPL-2.0 */
void arch_arm_kprobe(struct kprobe *p)
{
	u8 int3 = INT3_INSN_OPCODE;

	text_poke(p->addr, &int3, 1);
	smp_text_poke_sync_each_cpu();
```

`smp_text_poke_sync_each_cpu` tells every processor to re-read its instructions, so that none is still using the old contents.

## When it is hit

The processor raises an exception and enters [`kprobe_int3_handler`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/kprobes/core.c#L974):

```c
/* arch/x86/kernel/kprobes/core.c:974 · Linux v7.4 · GPL-2.0 */
	addr = (kprobe_opcode_t *)(regs->ip - sizeof(kprobe_opcode_t));
/* … */
	p = get_kprobe(addr);
/* … */
			if (!p->pre_handler || !p->pre_handler(p, regs))
				setup_singlestep(p, regs, kcb, 0);
			else
				reset_current_kprobe();
			return 1;
```

1. Find the probe by address and call `pre_handler`.
2. Point the instruction pointer at the **copy**, which runs after returning.
3. The second `INT3` after the copy fires; [`resume_singlestep`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/kprobes/core.c#L916) sets the pointer back to the instruction following the original.
4. Call `post_handler`, if there is one.

```mermaid
sequenceDiagram
  participant C as original code
  participant K as kprobes
  participant S as instruction copy
  C->>K: INT3
  K->>K: pre_handler
  K->>S: jump to the copy
  S->>K: INT3
  K->>K: post_handler
  K->>C: back to the next instruction
```

Many articles say step 2 uses the processor's single-step mode. The x86 version in v7.4 uses a second breakpoint instead, and common jumps and calls are emulated directly without running a copy at all.

# Deep Dive {#deep-dive level=4}

## Three speeds

Exceptions are slow, so the kernel switches to something faster whenever it can:

| Method | Condition | How it fires |
| --- | --- | --- |
| Breakpoint | Almost any instruction | Exceptions, twice |
| **Jump optimization** | No `post_handler`, and the surrounding instructions can be moved safely | A 5-byte `JMP` straight to prepared code |
| **ftrace** | The probe is at a function's entry | Uses the space the compiler reserved |

Measurements quoted in the kernel documentation (a 2.33 GHz Xeon E5410) are 0.99 microseconds for a breakpoint and 0.06 when optimized. That is very old hardware, so use them only for the ratio.

## Why must jump optimization wait?

A `JMP` is 5 bytes and may cover several instructions. If a task is stopped in the middle of them, it would wake up inside half a `JMP`. A background thread therefore does the optimization, acting only after [[linux-rcu|Tasks RCU]] confirms that every task has left. Until then the breakpoint version works as usual, so no event is missed.

## Changing code under other processors

[`smp_text_poke_batch_finish`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/kernel/alternative.c#L2810) rewrites multi-byte instructions safely in three steps:

1. Replace the first byte with `INT3` and synchronize all processors.
2. Write the **remaining** bytes and synchronize again.
3. Finally replace the first byte with the new one and synchronize.

A processor arriving meanwhile hits the breakpoint, whose handler emulates the new instruction, so a half-old, half-new instruction is never executed.

## kretprobe: catching returns

A function may have many `return`s, and probing each is impractical. Instead a probe at the function's **entry** replaces the return address on the stack with a trampoline. On return, execution reaches the trampoline first, runs your function and then goes on to the real return address.

The real address is kept in objects allocated in advance. When they run out, [`pre_handler_kretprobe`](https://elixir.bootlin.com/linux/v7.4/source/kernel/kprobes.c#L2578) just adds one to `nmissed` and that call goes unrecorded:

```c
/* kernel/kprobes.c:2578 · Linux v7.4 · GPL-2.0 */
	ri = objpool_pop(&rph->pool);
	if (!ri) {
		rp->nmissed++;
		return 0;
	}
```

The newer **fprobe** specializes in function entry and return and can attach to many functions at once.

## Why are some functions off limits?

If the probe's own handler were probed, it would recurse forever. Such functions are marked `NOKPROBE_SYMBOL`. Re-entry can still happen; the kernel then only counts it without calling the handler again.

## uprobe: user programs

A uprobe writes `INT3` into the program's page. It is registered by "file + offset", so it takes effect in every process running that file. In the exception, [`uprobe_pre_sstep_notifier`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/uprobes.c#L2914) only sets a flag; the real work is done just before returning to user space, where sleeping is allowed; see [`uprobe_notify_resume`](https://elixir.bootlin.com/linux/v7.4/source/kernel/events/uprobes.c#L2897).

# Implementation {#implementation level=5}

## Simulating the breakpoint and the copy

A program is a list of instructions. Installing a probe replaces one with `int3` and keeps the original aside:

```python
class Machine:
    def __init__(self, code):
        self.code, self.probes = list(code), {}

    def register(self, addr, handler):
        self.probes[addr] = (self.code[addr], handler)    # keep the original
        self.code[addr] = ("int3",)

    def unregister(self, addr):
        self.code[addr] = self.probes.pop(addr)[0]

    def run(self, x):
        ip, regs = 0, {"x": x}
        while ip < len(self.code):
            insn = self.code[ip]
            if insn[0] == "int3":
                insn, handler = self.probes[ip]
                handler(ip, dict(regs))                   # pre_handler
            op, arg = insn                                # execute the copy
            if op == "add":
                regs["x"] += arg
            elif op == "mul":
                regs["x"] *= arg
            elif op == "jlt" and regs["x"] < arg[0]:      # if (x < limit) goto target
                ip = arg[1]
                continue
            ip += 1
        return regs["x"]

def demo():
    m, log = Machine([("add", 1), ("mul", 2), ("jlt", (20, 0))]), []
    plain = m.run(1)
    m.register(1, lambda ip, regs: log.append(regs["x"]))
    probed = m.run(1)
    m.unregister(1)
    return [plain, probed, log, m.code[1][0]]
```

```javascript
class Machine {
  constructor(code) { this.code = [...code]; this.probes = new Map() }

  register(addr, handler) {
    this.probes.set(addr, [this.code[addr], handler])     // keep the original
    this.code[addr] = ['int3']
  }

  unregister(addr) {
    this.code[addr] = this.probes.get(addr)[0]
    this.probes.delete(addr)
  }

  run(x) {
    for (let ip = 0; ip < this.code.length;) {
      let insn = this.code[ip]
      if (insn[0] === 'int3') {
        const [original, handler] = this.probes.get(ip)
        handler(ip, { x })                                // pre_handler
        insn = original
      }
      const [op, arg] = insn                              // execute the copy
      if (op === 'add') x += arg
      else if (op === 'mul') x *= arg
      else if (op === 'jlt' && x < arg[0]) { ip = arg[1]; continue }   // if (x < limit) goto target
      ip++
    }
    return x
  }
}

function demo() {
  const m = new Machine([['add', 1], ['mul', 2], ['jlt', [20, 0]]]), log = []
  const plain = m.run(1)
  m.register(1, (ip, regs) => log.push(regs.x))
  const probed = m.run(1)
  m.unregister(1)
  return [plain, probed, log, m.code[1][0]]
}
```

With the probe installed the result is the same, plus a record; once it is removed the program is as before.

## Common mistakes

1. **Probing an inlined function.** The compiler may expand small functions in place, so the probe never fires. Check whether it exists in `/proc/kallsyms`.
2. **Taking "did not fire" for "did not happen".** Look at `nmissed` or the tool's count of lost events first.
3. **Sleeping or printing a lot in a handler.** Handlers run in a non-preemptible context, and the kernel documentation specifically warns against `printk`.

# Beyond {#beyond level=6}

## Which one to choose?

Consider in order:

1. A suitable [[linux-ftrace|tracepoint]] exists → use it; it is more stable across versions.
2. You want function entry and return → fentry, fexit or fprobe, which are faster.
3. You want an instruction in the **middle** of a function, or neither of those works → a kprobe.

## Observing

- `/sys/kernel/tracing/kprobe_events`: define probes as text, with no programming.
- `/sys/kernel/debug/kprobes/list`: all current probes, where `[OPTIMIZED]` and `[FTRACE]` show which method is in use.

## What to read next

- Where the reserved space at function entries comes from: [[linux-ftrace|ftrace]].
- The program that runs when a probe fires: [[linux-ebpf|eBPF]].
