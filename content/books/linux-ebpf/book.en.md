---
id: linux-ebpf
summary: "Reading kernel/bpf in v7.4: how a small program is loaded, how the verifier tracks every register's possible values, and how programs attach to kprobes, tracepoints and the network."
coreIdea: "Before running, prove along every possible path that the program cannot go wrong; then it can run at full speed inside the kernel."
tags: ["Linux","eBPF","verifier","JIT","XDP"]
metadata:
  constraints: ["The verifier rejects some programs that are actually safe","At most one million instructions are analysed","Most uses require privileges"]
  applications: ["Observability with bpftrace and BCC","XDP and load balancing","Writing schedulers with sched_ext","Security auditing"]
relationships:
  linux-system-call: { note: "Loaded with the bpf() system call" }
  linux-kernel: { note: "The overall map" }
  linux-kprobes: { note: "One of the most common places to attach" }
  linux-ftrace: { note: "Tracepoints and fentry can trigger programs too" }
  linux-network-receive: { note: "XDP handles packets at the earliest point" }
  linux-scheduler: { note: "sched_ext writes schedulers in BPF" }
  graph: { note: "The verifier first checks the control flow graph" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Adding a bit of your own logic to the kernel, such as "record the name of every program that opens a file", used to mean modifying the kernel or writing a module, and a mistake could crash the machine.

**eBPF** lets you load a small program and attach it to a kernel event. Before running it, the kernel **verifies** that it cannot go out of bounds or hang, then compiles it to machine code.

## The life of a program

```mermaid
flowchart LR
  A["C / bpftrace"] --> B["BPF instructions"] --> C["bpf()"] --> D{"verifier"}
  D -->|"unsafe"| X["reject with a log"]
  D -->|"safe"| E["JIT"] --> F["attach to an event"] --> G["map"]
```

## Three components

| Part | Description |
| --- | --- |
| Program | Eleven 64-bit registers, R0–R10, and normally a 512-byte stack |
| **Map** | Data structures in the kernel (hash tables, arrays, ring buffers) shared with user space |
| Helper functions | What the kernel lets programs call, such as reading the time |

The BPF instruction set has been published by the IETF as RFC 9669.

# Intuition {#intuition level=2}

## An everyday analogy

An amusement park lets visitors design a piece of track to join onto the roller coaster. The park does not test it by riding; it takes the drawing and **walks through every fork**: at top speed, will it fly off? At the slowest, will it stop halfway? If any path cannot be accounted for, the design is rejected.

Once approved, nobody needs to watch during the ride, which can go at full speed.

That is the difference from an ordinary sandbox, which checks **while running** and pays each time. eBPF proves things **at load time** and then costs almost nothing.

## Ranges: how the verifier sees values

The verifier does not know what a packet contains, but it does know that a byte read from it is between 0 and 255. After `if (x < 16)`, on the true side it is between 0 and 15. Only then may `x` index an array of 16 entries.

# How It Works {#how-it-works level=3}

## Loading: from bytes to something runnable

User space hands over instructions with the `bpf()` system call. [`bpf_prog_load`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/syscall.c#L2952) checks privileges and calls [`bpf_check`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/verifier.c#L24008). Every instruction is 8 bytes:

```c
/* include/uapi/linux/bpf.h:93 · Linux v7.4 · GPL-2.0 */
struct bpf_insn {
	__u8	code;		/* opcode */
	__u8	dst_reg:4;	/* dest register */
	__u8	src_reg:4;	/* source register */
	__s16	off;		/* signed offset */
	__s32	imm;		/* signed immediate constant */
};
```

The main steps of `bpf_check`:

1. Find all subprograms and read BTF type information.
2. Check the control flow graph: no unreachable instructions and no jumps outside the program.
3. Analyse loops and which registers are live at each point.
4. **Simulate execution path by path** ([`do_check`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/verifier.c#L20647)).
5. Check the combined stack depth of all calls.
6. Rewrite some instructions and have the JIT compile everything to machine code.

## What does the simulation track?

Each register remembers what it is, such as a scalar, a pointer to the stack, to a map value or to a packet, together with its range and known bits. At a branch both sides must be checked: follow one and save the state of the other to come back to.

On a memory access it checks that the pointer is of the right kind, that the range lies entirely inside the object and that the contents have been initialized.

The number of instructions processed is limited:

```c
/* kernel/bpf/verifier.c:20647 · Linux v7.4 · GPL-2.0 */
		if (env->insn_processed > BPF_COMPLEXITY_LIMIT_INSNS) {
			verbose(env,
				"BPF program is too large. Processed %d insn\n",
				env->insn_processed);
			return -E2BIG;
		}
```

# Deep Dive {#deep-dive level=4}

## Paths explode; what then?

With $k$ branches in a row there are up to $2^k$ paths. At each join the verifier remembers states already proved safe. If a new state is **contained** in an old one, say 0 to 100 was safe and the new range is 0 to 50, there is no need to continue. This is **state pruning**.

## Loops

Jumping backwards used to be forbidden. Now loops that provably end are allowed: the verifier unrolls each iteration, or programs use helpers such as `bpf_loop`. A loop whose state does not change is rejected with "infinite loop detected".

## Why must it be conservative?

In general it is undecidable whether an arbitrary program is safe (the halting problem). The verifier errs on the side of refusal: whatever passes satisfies its rules, but some safe programs are rejected. Rewriting with explicit range checks usually helps. The verifier may itself have bugs, so most distributions forbid ordinary users from loading programs.

## Where can it attach?

| Attachment | Use |
| --- | --- |
| [[linux-kprobes|kprobes, uprobes]] | Almost any function, with no stability guarantee |
| [[linux-ftrace|tracepoints, fentry]] | More stable or faster observation |
| [[linux-perf|perf events]] | Periodic sampling |
| XDP, tc | Packet processing |
| LSM | Security decisions |
| struct_ops | Replace a whole set of functions, as sched_ext schedulers do |

## While running

A program may not migrate to another processor while running and usually may not sleep. Without a JIT, [`___bpf_prog_run`](https://elixir.bootlin.com/linux/v7.4/source/kernel/bpf/core.c#L1876) interprets it; normally the JIT is used.

## CO-RE: compile once, run everywhere

Field offsets may differ between kernel versions. The compiler records which field is wanted, and at load time the right offset is filled in from the target kernel's BTF.

# Implementation {#implementation level=5}

## A miniature verifier

It supports six instructions and tracks the range of each register. `load` uses a register to index an array of 16 entries:

```python
def verify(prog, size=16, limit=1000):
    todo, seen = [(0, {})], 0                    # (position, range of each register)
    while todo:
        pc, regs = todo.pop()
        while True:
            seen += 1
            if seen > limit:
                return "too large"
            if not 0 <= pc < len(prog):
                return f"invalid insn {pc}"
            op, *a = prog[pc]
            if op == "exit":
                break
            r = a[0]
            if op == "mov":
                regs = {**regs, r: (a[1], a[1])}
            elif op == "byte":                   # unknown input
                regs = {**regs, r: (0, 255)}
            elif r not in regs:
                return f"R{r} !read_ok"
            else:
                lo, hi = regs[r]
                if op == "add":
                    regs = {**regs, r: (lo + a[1], hi + a[1])}
                elif op == "load" and (lo < 0 or hi >= size):
                    return f"R{r} out of range {lo}..{hi}"
                elif op == "jge":                # if (r >= k) goto target
                    k, target = a[1], a[2]
                    if hi >= k:
                        todo.append((target, {**regs, r: (max(lo, k), hi)}))
                    if lo >= k:
                        break                    # falling through is impossible
                    regs = {**regs, r: (lo, min(hi, k - 1))}
            pc += 1
    return "ok"
```

```javascript
function verify(prog, size = 16, limit = 1000) {
  const todo = [[0, {}]]                         // [position, range of each register]
  let seen = 0
  while (todo.length) {
    let [pc, regs] = todo.pop()
    for (;; pc++) {
      if (++seen > limit) return 'too large'
      if (pc < 0 || pc >= prog.length) return `invalid insn ${pc}`
      const [op, r, k, target] = prog[pc]
      if (op === 'exit') break
      if (op === 'mov') { regs = { ...regs, [r]: [k, k] }; continue }
      if (op === 'byte') { regs = { ...regs, [r]: [0, 255] }; continue }   // unknown input
      if (!regs[r]) return `R${r} !read_ok`
      const [lo, hi] = regs[r]
      if (op === 'add') regs = { ...regs, [r]: [lo + k, hi + k] }
      else if (op === 'load' && (lo < 0 || hi >= size)) return `R${r} out of range ${lo}..${hi}`
      else if (op === 'jge') {                   // if (r >= k) goto target
        if (hi >= k) todo.push([target, { ...regs, [r]: [Math.max(lo, k), hi] }])
        if (lo >= k) break                       // falling through is impossible
        regs = { ...regs, [r]: [lo, Math.min(hi, k - 1)] }
      }
    }
  }
  return 'ok'
}
```

`load` straight after `byte` is rejected because the index could reach 255; one comparison makes it pass. The real verifier also tracks bits, pointer kinds and the stack, and prunes states.

## Common mistakes

1. **Using the result of a map lookup without checking for null.** The verifier rejects it.
2. **Assuming a kprobe program works on another kernel version.** Functions may be renamed or inlined; prefer tracepoints.
3. **Sending every event to user space.** Aggregate into a map in the kernel and fetch only the result.

# Beyond {#beyond level=6}

## Try it yourself

These two lines come from the official bpftrace tutorial and need root and a suitable kernel:

```bash
bpftrace -e 'tracepoint:raw_syscalls:sys_enter { @[comm] = count(); }'
bpftrace -e 'tracepoint:syscalls:sys_enter_openat { printf("%s %s\n", comm, str(args.filename)); }'
```

The first counts system calls per program; the second lists who opens which file as it happens. `bpftool prog` lists every loaded program.

## What to read next

- Choosing among the tools: [[linux-tracing-tools|an overview of Linux tracing tools]].
- How dynamic probing works: [[linux-kprobes|kprobes]].
