---
id: linux-namespaces
summary: "Reading nsproxy and PID namespaces in v7.4: why one process can have several numbers at once, and how containers are built from eight kinds of namespace."
coreIdea: "Resources stay the same; only what each process can see changes. A container is just ordinary processes with different namespaces."
tags: ["Linux","namespace","container","PID"]
metadata:
  constraints: ["Isolates visibility, not usage, which is the job of cgroups","All containers share one kernel"]
  applications: ["Docker and Kubernetes","Sandboxes","Simulating networks of several hosts in tests"]
relationships:
  linux-process: { note: "Namespaces are chosen at clone time" }
  linux-cgroups: { note: "The other half of containers: limiting usage" }
  linux-vfs: { note: "Mount namespaces decide the visible file tree" }
  linux-network-receive: { note: "Each network namespace has its own interfaces and rules" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Normally every process sees the same process list, the same host name and the same network interfaces. **Namespaces** let different processes see different versions.

The kernel has no "container" object. A container is what user-space tools produce by combining namespaces, [[linux-cgroups|cgroups]] and restricted privileges.

## Eight kinds of namespace

| Flag | What it isolates |
| --- | --- |
| `CLONE_NEWNS` | Mount points |
| `CLONE_NEWPID` | Process numbers |
| `CLONE_NEWNET` | Network interfaces, routes, firewall |
| `CLONE_NEWUTS` | Host name |
| `CLONE_NEWIPC` | System V IPC, POSIX message queues |
| `CLONE_NEWUSER` | User numbers and privileges |
| `CLONE_NEWCGROUP` | The root of the cgroup tree |
| `CLONE_NEWTIME` | Time since boot |

# Intuition {#intuition level=2}

## An everyday analogy

Several companies share a building. Each has its own "employee number 1", and inside a company nobody confuses who that is. The building manager keeps a master list on which the same person may be number 5071.

- People in one company cannot see another company's staff.
- The manager sees everyone, using a different set of numbers.

PID namespaces work this way: **one process has one number at each level**.

## Nested numbers

```mermaid
flowchart TD
  R["root namespace (level 0)<br/>PID 1, 2, 3, 4"] --> A["container A (level 1)<br/>root's 3 is 1 here"]
  R --> B["container B (level 1)<br/>root's 4 is 1 here"]
```

The outside can see in, but the inside cannot see out. Nesting can go up to 32 levels deep.

# How It Works {#how-it-works level=3}

## Creation

`clone`, `unshare` and `setns` can change namespaces. Creating a process reaches [`copy_namespaces`](https://elixir.bootlin.com/linux/v7.4/source/kernel/nsproxy.c#L169):

```c
/* kernel/nsproxy.c:169 · Linux v7.4 · GPL-2.0 */
	if (likely(!(flags & (CLONE_NS_ALL & ~CLONE_NEWUSER)))) {
		if ((flags & CLONE_VM) ||
		    likely(old_ns->time_ns_for_children == old_ns->time_ns)) {
			get_nsproxy(old_ns);
			return 0;
		}
	} else if (!ns_capable(user_ns, CAP_SYS_ADMIN))
		return -EPERM;
```

- No new namespace requested (the usual case) → just add one to the reference count of the shared `nsproxy`.
- Requested → check privileges, then [`create_new_namespaces`](https://elixir.bootlin.com/linux/v7.4/source/kernel/nsproxy.c#L88) deals with each kind in turn.

## nsproxy: all in one place

Each task's `nsproxy` points to a set of namespaces:

```c
/* include/linux/nsproxy.h:32 · Linux v7.4 · GPL-2.0 */
struct nsproxy {
	refcount_t count;
	struct uts_namespace *uts_ns;
	struct ipc_namespace *ipc_ns;
	struct mnt_namespace *mnt_ns;
	struct pid_namespace *pid_ns_for_children;
	struct net 	     *net_ns;
	struct time_namespace *time_ns;
	struct time_namespace *time_ns_for_children;
	struct cgroup_namespace *cgroup_ns;
};
```

Most processes have the same combination, so they share one structure and `fork` only changes one counter.

The user namespace is not here but in the credentials, `cred`, because it determines privileges.

## How are numbers mapped?

The `numbers` array of [`struct pid`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/pid.h#L17) records the number at every level, indexed by level. A query is a single array access:

```c
/* kernel/pid.c:542 · Linux v7.4 · GPL-2.0 */
	if (pid && ns && ns->level <= pid->level) {
		upid = &pid->numbers[ns->level];
		if (upid->ns == ns)
			nr = upid->nr;
	}
	return nr;
```

If the process is not in that namespace the result is 0, meaning "not visible". On creation, [`alloc_pid`](https://elixir.bootlin.com/linux/v7.4/source/kernel/pid.c#L159) assigns a number at every level from the innermost out to the root.

# Deep Dive {#deep-dive level=4}

## The special duty of PID 1

The first process of each PID namespace is its init:

- It adopts orphans and must call `wait`, or zombies accumulate.
- When it exits, every process in that namespace is killed with `SIGKILL`.
- Signals it has no handler for have no effect when sent from inside.

The first two points are why many containers use a tiny init program as process 1.

## Why does my PID stay the same after unshare?

The field in `nsproxy` is called `pid_ns_for_children`: a new PID namespace applies only to **children created afterwards**. A process's number cannot change once assigned, or every program that remembered it would break.

## User namespaces: containers without privilege

In a new user namespace, an ordinary user can be mapped to number 0 with full privileges **limited to that namespace**. Privilege checks say which one they mean, as in `ns_capable(user_ns, …)`. So that user can mount their own file systems but cannot change the host's clock.

It also exposes more kernel code to ordinary users, so some distributions restrict it.

## Not a virtual machine

| | Container | Virtual machine |
| --- | --- | --- |
| Kernel | Shared with the host | Its own |
| Start-up | As long as creating a process | As long as booting |
| Strength of isolation | A kernel bug can affect the host | An extra layer of hardware virtualization |

Containers therefore usually add seccomp, capabilities and an LSM.

# Implementation {#implementation level=5}

## Simulating nested numbers

`spawn` creates a process in a given namespace and assigns a number at each level from the innermost to the root; `nr_in` corresponds to `pid_nr_ns`:

```python
class PidNamespace:
    def __init__(self, parent=None):
        self.parent, self.last = parent, 0
        self.level = parent.level + 1 if parent else 0

def spawn(ns):
    """Assign one number at every level"""
    numbers = [None] * (ns.level + 1)
    while ns:
        ns.last += 1
        numbers[ns.level] = (ns, ns.last)
        ns = ns.parent
    return numbers

def nr_in(numbers, ns):
    if ns.level < len(numbers) and numbers[ns.level][0] is ns:
        return numbers[ns.level][1]
    return 0                             # not visible

def demo():
    root = PidNamespace()
    spawn(root), spawn(root)             # init, kthreadd
    a, b = PidNamespace(root), PidNamespace(root)
    in_a, in_b = spawn(a), spawn(b)
    return [[nr_in(p, ns) for ns in (root, a, b)] for p in (in_a, in_b, spawn(a))]
```

```javascript
class PidNamespace {
  constructor(parent = null) {
    this.parent = parent; this.last = 0
    this.level = parent ? parent.level + 1 : 0
  }
}

// Assign one number at every level
function spawn(ns) {
  const numbers = Array(ns.level + 1)
  for (; ns; ns = ns.parent) numbers[ns.level] = [ns, ++ns.last]
  return numbers
}

function nrIn(numbers, ns) {
  const entry = numbers[ns.level]
  return entry && entry[0] === ns ? entry[1] : 0   // 0 means not visible
}

function demo() {
  const root = new PidNamespace()
  spawn(root); spawn(root)               // init, kthreadd
  const a = new PidNamespace(root), b = new PidNamespace(root)
  const inA = spawn(a), inB = spawn(b)
  return [inA, inB, spawn(a)].map((p) => [root, a, b].map((ns) => nrIn(p, ns)))
}
```

Process 1 in the container is number 3 on the host, and 0 from another container, meaning invisible.

## Common mistakes

1. **Thinking namespaces limit resource usage.** They isolate only what is visible.
2. **Reading `/proc/meminfo` inside a container as its limit.** That file ignores namespaces and shows the whole host.
3. **Mounting the host's Docker socket into a container.** That hands over control of the host.

# Beyond {#beyond level=6}

## Try it yourself

These commands need root or a system that permits user namespaces, and output depends on your environment:

```bash
ls -l /proc/self/ns                        # every namespace you belong to
unshare --user --map-root-user --pid --fork --mount-proc bash
ps aux                                     # shows only a few processes
lsns                                       # list namespaces on the system
```

Namespaces appear as files under `/proc/<pid>/ns/`. One exists for as long as somebody holds that file open or a process is inside it.

## What to read next

- Limits for containers: [[linux-cgroups|cgroups]].
- A separate file tree for each container: [[linux-vfs|the VFS]].
