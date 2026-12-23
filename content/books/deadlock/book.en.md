---
id: deadlock
summary: "Deadlock needs four conditions at once. Break any one of them to prevent it; fixing the order in which locks are taken is the most common way."
coreIdea: "Everyone holds what someone else needs and waits for what someone else holds, so nobody can move."
tags: ["circular wait","resource allocation","banker's algorithm"]
metadata:
  constraints: ["The banker's algorithm needs each process's maximum demand in advance","After detection you must still choose a victim"]
  applications: ["Lock ordering in multithreaded programs","Deadlock detection in database transactions","Resource allocation in operating systems"]
relationships:
  synchronization: { note: "Understand what locks are for first" }
  dfs: { note: "Finding a cycle in the wait-for graph detects deadlock" }
  graph: { note: "Who waits for whom is a directed graph" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Thread 1 holds lock A and wants lock B. Thread 2 holds lock B and wants lock A. Neither lets go, so they wait forever.

```mermaid
flowchart LR
  T1(["Thread 1"]) -->|waits for| B["Lock B"]
  B -->|held by| T2(["Thread 2"])
  T2 -->|waits for| A["Lock A"]
  A -->|held by| T1
```

## Four necessary conditions

Whenever a deadlock exists, these four **all hold at once**:

| Condition | Meaning |
| --- | --- |
| Mutual exclusion | A resource goes to one party at a time |
| Hold and wait | Holding some while waiting for others |
| No preemption | Nobody can take a resource by force |
| Circular wait | The waiting forms a circle |

Make any one of them impossible and deadlock cannot happen.

## The most practical trick

Give all locks a fixed order and have everyone take them **from low to high**. A circle can then never form.

# Intuition {#intuition level=2}

## An everyday analogy

Four cars reach a crossroads together and each pushes into the middle, blocking the car on its right. Everyone waits for the car ahead to leave, and that car is waiting too. No single move was wrong, yet the whole is stuck.

## The dining philosophers

Five philosophers sit around a table with one chopstick between each pair, and each needs both neighbours to eat. If everyone picks up the left one first, all five are taken, everyone waits for the right one, and nobody ever eats.

Three solutions, each breaking one condition:

- Number the chopsticks and always take the lower number first: breaks **circular wait**.
- Take both at once or none at all: breaks **hold and wait**.
- After waiting too long, put yours down and retry later: breaks **no preemption**.

# How It Works {#how-it-works level=3}

## Four strategies

| Strategy | How | Example |
| --- | --- | --- |
| Prevention | Make one condition impossible by design | A fixed lock order |
| Avoidance | Before each grant, confirm the result is still safe | The banker's algorithm |
| Detection and recovery | Let it happen, look for cycles, then break them | A database aborting one transaction |
| Ignoring | Too rare; restart when it happens | Many general-purpose systems |

## Detection: the wait-for graph

Each process is a node, and "P waits for something Q holds" is an edge P → Q. When there is a single copy of each resource, **a cycle means deadlock**, and [[dfs|depth-first search]] finds it.

## Avoidance: the banker's algorithm

Every process declares its maximum demand. On each request the system pretends to grant it, then checks whether some order lets every process obtain what it needs, finish and give everything back. If so the state is **safe** and the request is granted; otherwise the process waits.

Three kinds of resources, with (3, 3, 2) left:

| Process | Holds | Maximum | Still needs |
| :-: | :-: | :-: | :-: |
| P0 | 0 1 0 | 7 5 3 | 7 4 3 |
| P1 | 2 0 0 | 3 2 2 | 1 2 2 |
| P2 | 3 0 2 | 9 0 2 | 6 0 0 |
| P3 | 2 1 1 | 2 2 2 | 0 1 1 |
| P4 | 0 0 2 | 4 3 3 | 4 3 1 |

Satisfy P1 first; after it returns everything, (5, 3, 2) is left. Then P3, P4, P0 and P2 can finish in turn, so the state is safe.

# Deep Dive {#deep-dive level=4}

## Why does a fixed order work?

Suppose every lock has a number and everyone waits only for a lock **numbered higher than all the ones they hold**. If a cycle $P_1 \to P_2 \to \dots \to P_k \to P_1$ did form, let $P_i$ be waiting for lock $r_i$. Since $P_{i+1}$ holds $r_i$ and waits for $r_{i+1}$, we get $r_i < r_{i+1}$. Going around once gives

$$
r_1 < r_2 < \dots < r_k < r_1
$$

a contradiction, so no cycle can exist.

## Can the greedy search for a safe order go wrong?

No. A finished process only **returns** resources, so the available amount never shrinks. A process that can finish now can still finish later, so choosing any of them first never destroys an existing safe order.

## Unsafe does not mean deadlocked

Unsafe only means "if everyone asked for their maximum, we might get stuck". Processes may never need that much. The banker's algorithm is therefore conservative, and it needs maximum demands in advance, so general-purpose systems rarely use it. Its main value is making the idea of safety precise.

## Similar but different

- **Livelock**: everyone keeps moving and yielding but nothing progresses, like two people sidestepping the same way in a corridor.
- **Starvation**: the system progresses, but one party never gets its turn.

# Implementation {#implementation level=5}

## Detection and avoidance

```python
def find_cycle(waits_for):
    """Find a cycle in the wait-for graph, or return an empty list"""
    state, path = {}, []
    def visit(p):
        state[p] = 'open'
        path.append(p)
        for q in waits_for.get(p, []):
            if state.get(q) == 'open':
                return path[path.index(q):]
            if q not in state:
                found = visit(q)
                if found:
                    return found
        state[p] = 'done'
        path.pop()
        return []
    for p in waits_for:
        if p not in state:
            found = visit(p)
            if found:
                return found
    return []

def safe_order(available, held, maximum):
    """Return a safe completion order, or None if unsafe"""
    free, order, left = list(available), [], list(range(len(held)))
    while left:
        progress = False
        for p in list(left):
            if all(m - h <= f for m, h, f in zip(maximum[p], held[p], free)):
                free = [f + h for f, h in zip(free, held[p])]   # returned when finished
                order.append(p)
                left.remove(p)
                progress = True
        if not progress:
            return None
    return order
```

```javascript
// find a cycle in the wait-for graph, or return an empty array
function findCycle(waitsFor) {
  const state = new Map()
  const path = []
  const visit = (p) => {
    state.set(p, 'open')
    path.push(p)
    for (const q of waitsFor[p] ?? []) {
      if (state.get(q) === 'open') return path.slice(path.indexOf(q))
      if (!state.has(q)) {
        const found = visit(q)
        if (found.length) return found
      }
    }
    state.set(p, 'done')
    path.pop()
    return []
  }
  for (const p of Object.keys(waitsFor)) {
    if (state.has(p)) continue
    const found = visit(p)
    if (found.length) return found
  }
  return []
}

// return a safe completion order, or null if unsafe
function safeOrder(available, held, maximum) {
  let free = [...available]
  const order = []
  const left = new Set(held.keys())
  while (left.size) {
    let progress = false
    for (const p of [...left]) {
      if (!maximum[p].every((m, r) => m - held[p][r] <= free[r])) continue
      free = free.map((f, r) => f + held[p][r])   // returned when finished
      order.push(p)
      left.delete(p)
      progress = true
    }
    if (!progress) return null
  }
  return order
}
```

## Common mistakes

1. **When transferring between two accounts, locking the source account first.** Two transfers in opposite directions deadlock. Lock the account with the lower number first.
2. **Calling unfamiliar functions while holding a lock.** They may take other locks inside.
3. **Using timeouts but retrying after the same delay.** Everyone wakes and gets stuck together again; add a random wait.

# Beyond {#beyond level=6}

## What to do in practice

1. Take only one lock at a time whenever possible.
2. When several are needed, write down the order and check it in code review.
3. Use functions that try to acquire, or acquire several locks together, such as `std::scoped_lock` in C++.
4. Database transactions may be aborted because of deadlock, so be ready to **retry**.

## What to read next

- [[synchronization|Synchronization]]: basic use of locks and condition variables.
- [[tarjan-scc|Tarjan SCC]]: find every group of mutually waiting nodes at once.
