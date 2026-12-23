---
id: linux-system-call
summary: "Starting from the SYSCALL instruction, follow entry_SYSCALL_64 and do_syscall_64 in v7.4 and see how the kernel guards the boundary on every crossing."
coreIdea: "A system call switches stacks, saves registers, calls through a table, and finishes any pending work before it returns."
tags: ["Linux","system call","privilege switch","x86-64"]
metadata:
  constraints: ["Uses x86-64 as the example","At most six arguments, all passed in registers"]
  applications: ["Understanding strace output","Estimating the cost of system calls","seccomp sandboxes"]
relationships:
  system-call: { note: "Why system calls exist at all" }
  linux-process: { note: "fork and exec both enter here" }
  linux-vfs: { note: "The second half of read and open" }
  linux-io-uring: { note: "Uses shared memory to cross less often" }
  linux-interrupts: { note: "The other way into the kernel" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

When a program calls `read()`, the C library puts a number in `rax`, the arguments in other registers, and executes one `SYSCALL` instruction. This book covers what happens between that instruction and the point where the function starts its real work.

## Four stages

| Stage | Code | What it does |
| --- | --- | --- |
| 1 Enter | [`entry_SYSCALL_64`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/entry_64.S#L87) | Switches to the kernel's stack and page tables and saves all registers |
| 2 Dispatch | [`do_syscall_64`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/syscall_64.c#L84) | Checks the number and finds the function |
| 3 Run | The function defined by `SYSCALL_DEFINE` | The real work |
| 4 Leave | [`syscall_exit_to_user_mode`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/entry-common.h#L338) | Handles signals and rescheduling, then returns |

# Intuition {#intuition level=2}

## An everyday analogy

Picture a bank counter. The customer (a program) may not enter the vault, only fill in a form: a service code and a few fields. The clerk takes the customer to a desk inside (the kernel stack), stores their belongings (the registers), looks up the code to find the right officer, and afterwards returns everything untouched.

Before leaving, the clerk checks for anything to pass on: "there is a message for you" (a signal) or "please let the next person go first" (a reschedule).

## Why not use the program's own stack?

A program can set its stack pointer to anything, even to kernel memory. Trusting it would let the program choose where the kernel writes. So the first job on entry is to switch to the kernel's own stack, and the `SYSCALL` instruction does **not** do that for you.

# How It Works {#how-it-works level=3}

## Entering: a few lines of assembly

```c
/* arch/x86/entry/entry_64.S:87 · Linux v7.4 · GPL-2.0 */
	swapgs
	/* tss.sp2 is scratch space. */
	movq	%rsp, PER_CPU_VAR(cpu_tss_rw + TSS_sp2)
	SWITCH_TO_KERNEL_CR3 scratch_reg=%rsp
	movq	PER_CPU_VAR(cpu_current_top_of_stack), %rsp
/* … */
	/* Construct struct pt_regs on stack */
	pushq	$__USER_DS				/* pt_regs->ss */
	pushq	PER_CPU_VAR(cpu_tss_rw + TSS_sp2)	/* pt_regs->sp */
	pushq	%r11					/* pt_regs->flags */
	pushq	$__USER_CS				/* pt_regs->cs */
	pushq	%rcx					/* pt_regs->ip */
/* … */
	movslq	%eax, %rsi
/* … */
	call	do_syscall_64		/* returns with IRQs disabled */
```

- `swapgs` lets the kernel find the data belonging to this processor.
- `SWITCH_TO_KERNEL_CR3` switches to the kernel's page tables when page table isolation is on.
- The run of `pushq` builds a `struct pt_regs` on the stack, saving the program's state.
- `movslq %eax, %rsi` shows that the number is treated as a signed 32-bit integer.

## Dispatching: a table lookup

```c
/* arch/x86/entry/syscall_64.c:57 · Linux v7.4 · GPL-2.0 */
static __always_inline bool do_syscall_x64(struct pt_regs *regs, unsigned long nr)
{
	if (likely(nr < NR_syscalls)) {
		nr = array_index_nospec(nr, NR_syscalls);
		regs->ax = x64_sys_call(regs, (unsigned int)nr);
		return true;
	}
	return false;
}
```

[`x64_sys_call`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/syscall_64.c#L37) is a large `switch` generated from [`arch/x86/entry/syscalls/syscall_64.tbl`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/entry/syscalls/syscall_64.tbl). The table begins:

| Number | Name | Entry point |
| :-: | --- | --- |
| 0 | `read` | `sys_read` |
| 1 | `write` | `sys_write` |
| 2 | `open` | `sys_open` |
| 3 | `close` | `sys_close` |

A number out of range returns `-ENOSYS`.

## Leaving: is anything still pending?

Before returning, [`__exit_to_user_mode_loop`](https://elixir.bootlin.com/linux/v7.4/source/kernel/entry/common.c#L42) checks again and again until nothing is left:

- A reschedule is needed → call `schedule()`; see [[linux-scheduler|scheduling]].
- A signal is pending → arrange for its handler to run.
- Other deferred work → finish it.

That is why signals are usually delivered at the moment of returning to user space.

# Deep Dive {#deep-dive level=4}

## Bounds checks and speculation

`do_syscall_x64` has already checked `nr < NR_syscalls`, so why call `array_index_nospec` too? Because processors **speculate**: before the comparison is known they guess that it holds and run ahead. An attacker can read kernel data from the traces a wrong guess leaves in the cache (Spectre v1). `array_index_nospec` keeps the index in range even during speculation.

`IBRS_ENTER`, `UNTRAIN_RET` and `CLEAR_BRANCH_HISTORY` in the same entry code also defend against this family of attacks. Such defences are one reason a system call costs far more than a function call.

## A fast way back and a slow one

`do_syscall_64` returns a boolean saying whether the faster `SYSRET` may be used. The return address, flags and segments must all meet certain conditions; otherwise the kernel uses `IRET`, which is slower but complete. A comment in the source gives one reason: on Intel processors, `SYSRET` with a return address in an invalid form raises an exception **in kernel mode**, which could let the user take over the kernel.

## Defining a system call

```c
/* fs/read_write.c:703 · Linux v7.4 · GPL-2.0 */
SYSCALL_DEFINE3(read, unsigned int, fd, char __user *, buf, size_t, count)
{
	return ksys_read(fd, buf, count);
}
```

`SYSCALL_DEFINE3` expands into several wrappers. `__x64_sys_read` takes the arguments out of `pt_regs`, converts them to the right types and only then calls the body you wrote; see [`__SYSCALL_DEFINEx`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/include/asm/syscall_wrapper.h#L223). This ensures 32-bit arguments never arrive with junk in the upper half.

## Interception points

[`syscall_trace_enter`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/entry-common.h#L65) handles, in order: system call redirection, `ptrace` (debuggers and strace), **seccomp**, tracepoints and auditing. A comment notes that seccomp comes after ptrace so that it sees whatever the debugger changed.

# Implementation {#implementation level=5}

## Simulating dispatch and the exit loop

```python
ENOSYS = 38

def dispatch(table, nr, *args):
    """Call through the table, or return -ENOSYS for a bad number"""
    if 0 <= nr < len(table) and table[nr]:
        return table[nr](*args)
    return -ENOSYS

def exit_to_user(flags, handlers):
    """Work until nothing is pending; handling may add more"""
    done = []
    while flags:
        name = next(n for n in handlers if n in flags)   # in a fixed order
        flags = (flags - {name}) | set(handlers[name])
        done.append(name)
    return done
```

```javascript
const ENOSYS = 38

// Call through the table, or return -ENOSYS for a bad number
function dispatch(table, nr, ...args) {
  if (nr >= 0 && nr < table.length && table[nr]) return table[nr](...args)
  return -ENOSYS
}

// Work until nothing is pending; handling may add more
function exitToUser(flags, handlers) {
  const pending = new Set(flags), done = []
  while (pending.size) {
    const name = Object.keys(handlers).find((n) => pending.has(n))   // in a fixed order
    pending.delete(name)
    handlers[name].forEach((n) => pending.add(n))
    done.push(name)
  }
  return done
}
```

Handling one item on the way out can create another, so the flags must be **read again** rather than taken once on entry.

## Common mistakes

1. **Thinking every library function is a system call.** `printf` collects output and calls `write` later; `clock_gettime` is usually completed in user space by the vDSO.
2. **Ignoring the return value.** The kernel returns a negative error code, which the C library turns into −1 plus `errno`.
3. **Reading a user pointer directly inside the kernel.** It must go through functions such as `copy_from_user`, or an invalid address causes a fault.

# Beyond {#beyond level=6}

## Ways to cross less often

- **Combine**: `readv` and `writev` handle several pieces of data at once.
- **Stay out of the kernel**: the vDSO maps the time-reading code into the program's address space.
- **Share queues**: [[linux-io-uring|io_uring]] submits many operations with one call, or with none at all.

## What to read next

- What happens after `clone`: [[linux-process|the life of a process]].
- What happens after `read`: [[linux-vfs|the VFS]].
