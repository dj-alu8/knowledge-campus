---
id: linux-process
summary: "Reading task_struct, kernel_clone and do_exit in v7.4 to see how a process is copied, woken, ended and finally collected by its parent."
coreIdea: "The kernel knows only tasks; processes and threads differ merely in which resources were shared at creation."
tags: ["Linux","task_struct","clone","zombie"]
metadata:
  constraints: ["A zombie keeps its PID until the parent collects it","CLONE_THREAD also requires sharing signal handlers"]
  applications: ["Understanding the states in ps","Tracking down zombies","The basis of thread libraries and containers"]
relationships:
  process-and-thread: { note: "The ideas of process, thread and copy-on-write" }
  linux-system-call: { note: "How clone and exit enter the kernel" }
  linux-scheduler: { note: "Once woken, a task queues to run" }
  linux-namespaces: { note: "New namespaces can be chosen at creation" }
  linux-page-fault: { note: "Copy-on-write is completed in page faults" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Every path of execution is a [`task_struct`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/sched.h#L836) inside the kernel. Processes and threads use the same structure and are created by the same function, [`kernel_clone`](https://elixir.bootlin.com/linux/v7.4/source/kernel/fork.c#L2749). Only the arguments differ: share, or make a copy.

## Four stages of life

```mermaid
flowchart LR
  A["kernel_clone<br/>copy"] --> B["wake_up_new_task<br/>queue"] --> C["run and wait"] --> D["do_exit<br/>return resources"] --> E["EXIT_ZOMBIE"] --> F["release_task<br/>collected by parent"]
```

## Flags decide what is shared

| Flag | Set | Not set |
| --- | --- | --- |
| `CLONE_VM` | Share memory | Copy the address space (really copied only on write) |
| `CLONE_FILES` | Share open files | Copy the file table |
| `CLONE_THREAD` | Same thread group | A new process |

Creating a thread sets all of them; `fork` sets none.

# Intuition {#intuition level=2}

## An everyday analogy

A `task_struct` is like a personnel folder made mostly of **labels pointing elsewhere**: where you live (`mm`), which keys you hold (`files`), who you are (`cred`).

- A thread: photocopy the folder, but every label points to the same house and the same key ring.
- A process: a house of its own as well, except it starts with a sign saying "same as next door", and furniture is moved only when somebody changes something.

## What is in the folder?

| Field | Meaning |
| --- | --- |
| `__state` | Current state |
| `stack` | Kernel stack |
| `se` | Scheduling data; see [[linux-scheduler|scheduling]] |
| `mm` | Address space; empty for kernel threads |
| `pid`, `tgid` | Task number, thread group number |
| `files`, `fs` | Open files, current directory |
| `nsproxy` | [[linux-namespaces|Namespaces]] |
| `cgroups` | [[linux-cgroups|Resource groups]] |

`getpid()` returns `tgid`, which is why every thread of a process sees the same PID.

# How It Works {#how-it-works level=3}

## Creation

[`copy_process`](https://elixir.bootlin.com/linux/v7.4/source/kernel/fork.c#L2013) prepares each part in a fixed order:

1. `dup_task_struct`: allocate a new structure and kernel stack.
2. `copy_creds`: identity and permissions.
3. `sched_fork`: set up scheduling data, though the task may not run yet.
4. `copy_files`, `copy_fs`, `copy_sighand`, `copy_signal`, `copy_mm`, `copy_namespaces`.
5. `copy_thread`: set up registers so that the child's first run looks like returning from a system call.
6. `alloc_pid`: assign a number.

Every step follows the same pattern. For memory:

```c
/* kernel/fork.c:1559 · Linux v7.4 · GPL-2.0 */
	if (clone_flags & CLONE_VM) {
		mmget(oldmm);
		mm = oldmm;
	} else {
		mm = dup_mm(tsk, current->mm);
		if (!mm)
			return -ENOMEM;
	}
```

Only when all is ready does `kernel_clone` call `wake_up_new_task` to put it on a run queue.

## Ending

[`do_exit`](https://elixir.bootlin.com/linux/v7.4/source/kernel/exit.c#L900) releases memory, files and namespaces in turn, and finally [`exit_notify`](https://elixir.bootlin.com/linux/v7.4/source/kernel/exit.c#L742) marks the task `EXIT_ZOMBIE` and notifies the parent.

Why not vanish at once? Because the parent may want the exit code. A **zombie** has returned all its resources and is just a slip of paper bearing the result. When the parent calls `wait`, `release_task` clears it away.

# Deep Dive {#deep-dive level=4}

## States are bits, not an enumeration

```c
/* include/linux/sched.h:107 · Linux v7.4 · GPL-2.0 */
#define TASK_RUNNING			0x00000000
#define TASK_INTERRUPTIBLE		0x00000001
#define TASK_UNINTERRUPTIBLE		0x00000002
/* … */
#define TASK_WAKEKILL			0x00000100
/* … */
#define TASK_KILLABLE			(TASK_WAKEKILL | TASK_UNINTERRUPTIBLE)
```

With bits, a waker can say "wake it if it is in any of these states". `TASK_KILLABLE` is built this way: ordinary signals do not disturb it, but a fatal one still wakes it. The `D` shown by `ps` is an uninterruptible wait, usually for a disk.

Note that `TASK_RUNNING` means both "running" and "queued to run". To tell them apart, check whether it is the current task of its processor.

## Tasks without an address space

A kernel thread has an empty `mm`. When switching to one, [`context_switch`](https://elixir.bootlin.com/linux/v7.4/source/kernel/sched/core.c#L5552) simply **borrows** the previous task's `active_mm`. The kernel part is the same in every process, so there is no need to change page tables or refill the address translation cache.

## init must not die

`do_exit` contains a check: if the last thread of the global init exits, it calls `panic` at once. Without init nobody adopts orphans, and the system cannot work properly.

## What if a step fails?

Any step of `copy_process` can fail. At its end is a series of `goto` labels that undo the finished steps in reverse order. This is the most common way of handling errors in kernel C.

# Implementation {#implementation level=5}

## Simulating sharing and copying

```python
VM, FILES = 0x100, 0x400          # CLONE_VM, CLONE_FILES

class Shared:
    """A resource with a reference count"""
    def __init__(self, data):
        self.data, self.users = data, 1

    def get(self):
        self.users += 1
        return self

class Task:
    def __init__(self, mm, files):
        self.mm, self.files, self.state = mm, files, "RUNNING"

    def clone(self, flags):
        share = lambda r, flag: r.get() if flags & flag else Shared(dict(r.data))
        return Task(share(self.mm, VM), share(self.files, FILES))

    def exit(self):
        """Return resources and become a zombie; count what was really freed"""
        freed = 0
        for r in (self.mm, self.files):
            r.users -= 1
            freed += r.users == 0
        self.state = "ZOMBIE"
        return freed

def demo():
    parent = Task(Shared({"x": 1}), Shared({}))
    thread, child = parent.clone(VM | FILES), parent.clone(0)
    thread.mm.data["x"] = 2       # thread: the parent sees it
    child.mm.data["x"] = 9        # process: it does not
    return [parent.mm.data["x"], parent.mm.users, thread.exit(), parent.exit(), child.exit()]
```

```javascript
const VM = 0x100, FILES = 0x400   // CLONE_VM, CLONE_FILES

// A resource with a reference count
class Shared {
  constructor(data) { this.data = data; this.users = 1 }
  get() { this.users++; return this }
}

class Task {
  constructor(mm, files) { this.mm = mm; this.files = files; this.state = 'RUNNING' }

  clone(flags) {
    const share = (r, flag) => (flags & flag ? r.get() : new Shared({ ...r.data }))
    return new Task(share(this.mm, VM), share(this.files, FILES))
  }

  // Return resources and become a zombie; count what was really freed
  exit() {
    let freed = 0
    for (const r of [this.mm, this.files]) if (--r.users === 0) freed++
    this.state = 'ZOMBIE'
    return freed
  }
}

function demo() {
  const parent = new Task(new Shared({ x: 1 }), new Shared({}))
  const thread = parent.clone(VM | FILES), child = parent.clone(0)
  thread.mm.data.x = 2            // thread: the parent sees it
  child.mm.data.x = 9             // process: it does not
  return [parent.mm.data.x, parent.mm.users, thread.exit(), parent.exit(), child.exit()]
}
```

`shared` uses reference counts for how many tasks still use a resource. It is freed only when the last one leaves, which is exactly the role of `mmget` and `exit_mm`.

## Common mistakes

1. **A parent that never calls `wait`.** Zombies keep their PIDs. If the parent exits first, init or a designated reaper adopts and collects them.
2. **Continuing after `fork` in a multithreaded program.** The child has only the calling thread, so locks held by other threads are never released. The safe course is to `exec` at once.
3. **Trying to `kill -9` a zombie.** It is already dead; deal with its parent.

# Beyond {#beyond level=6}

## Newer interfaces

- `clone3` passes its arguments in a structure that can keep growing; `CLONE_INTO_CGROUP`, for example, places the child in a chosen cgroup from birth.
- A **pidfd** represents a process with a file descriptor, avoiding killing the wrong one after a number is reused.

## What to read next

- Who runs after being woken: [[linux-scheduler|the EEVDF scheduler]].
- Why copying an address space is so fast: [[linux-page-fault|page faults and copy-on-write]].
