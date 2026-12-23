---
id: union-find
summary: "Maintains disjoint groups and supports merging two groups and finding which group an item belongs to, in almost constant time per operation."
coreIdea: "Each group picks a representative; to tell whether two members share a group, compare representatives."
tags: ["connectivity","path compression","grouping"]
metadata:
  complexityAssumptions: "Uses both path compression and union by size. α is the inverse Ackermann function: O(α(n)) amortized, and O(log n) for the worst single operation."
  constraints: ["Groups can be merged but not split","Tells you whether things are connected, not how"]
  applications: ["Minimum spanning trees","Connected regions in images","Detecting cycles in undirected graphs","Merging accounts"]
relationships:
  big-o-notation: { note: "Understand what an amortized bound means" }
  kruskal: { note: "Decides whether adding an edge would create a cycle" }
  bfs: { note: "When the graph is fixed, one traversal finds all groups" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Union-find manages many disjoint groups and offers just two operations:

- `find(x)`: return the **representative** of the group containing $x$.
- `union(x, y)`: merge the two groups into one.

## A simple example

Take five people, 1 to 5. After merging (1, 2), (3, 4) and (2, 3):

```mermaid
flowchart BT
  B((2)) --> A((1))
  C((3)) --> A
  D((4)) --> C
  E((5))
```

`find(1)` and `find(4)` return the same representative, so 1 and 4 are connected even though they were never merged directly.

## Why do we need it?

Traversing the whole graph to answer "are they connected?" costs $O(V + E)$ each time. If edges arrive one by one, union-find answers in almost no time.

## Complexity at a glance

Both operations take $O(\alpha(n))$ amortized. $\alpha$ grows so slowly that it never exceeds 4 for any practical $n$, so treat it as a constant.

# Intuition {#intuition level=2}

## An everyday analogy

Every school club has a president. To know whether two people are in the same club, you do not compare member lists; you ask each "who is your president?". When two clubs merge, one president simply reports to the other, and members need not be told.

## Improving it step by step

1. Give everyone a group number: lookups are fast, but merging rewrites a whole group.
2. Let everyone record only one "superior", forming a tree: merging changes one pointer, but the tree may become a long chain and lookups slow down.
3. When merging, attach **the smaller tree under the larger**, so trees stay low.
4. During a lookup, **reattach everyone on the path directly to the representative**, making the next lookup faster.

# How It Works {#how-it-works level=3}

## Steps

An array `parent` records superiors. At first everyone is their own superior.

- **find(x)**: follow `parent` until you reach someone who is their own superior: the representative. On the way back, attach everyone on the path to it.
- **union(x, y)**: find both representatives. If they are equal, do nothing; otherwise attach the smaller group under the larger and update the size.

## Path compression

```mermaid
flowchart LR
  subgraph S1 ["Before"]
    direction BT
    D((4)) --> C((3)) --> B((2)) --> A((1))
  end
  subgraph S2 ["After find(4)"]
    direction BT
    H((4)) --> E((1))
    G((3)) --> E
    F((2)) --> E
  end
  S1 --> S2
```

After one `find(4)` the whole chain is flat, and the next lookup of 4 or 3 takes a single step.

## Detecting a cycle

Add the edges of an undirected graph one at a time. If both ends are **already** in the same group, this edge creates a cycle. [[kruskal|Kruskal's algorithm]] uses exactly this test to decide whether to take an edge.

# Deep Dive {#deep-dive level=4}

## Union by size keeps the height within log₂ n

Consider a node $x$. Its depth grows by 1 only when its group is attached under another, and that other group is at least as large, so the group containing $x$ at least doubles. A group has at most $n$ members and can double at most $\log_2 n$ times, so the depth is at most $\log_2 n$.

This argument does not need path compression. Union by size alone already gives $O(\log n)$ in the worst case.

## Adding path compression

With both techniques, $m$ operations take $O(m\,\alpha(n))$ in total, proved by Tarjan in 1975. $\alpha$ is the inverse Ackermann function, which grows far more slowly than $\log \log n$. A single operation may still take $O(\log n)$; "almost constant" describes the amortized cost.

## Why can't groups be split?

After path compression, the information about which merge connected two items is gone, so it cannot be undone. If you need to undo, avoid compression: use union by size alone and record each change.

# Implementation {#implementation level=5}

## Implementation

```python
class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.groups = n

    def find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:            # path compression
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, x, y):
        """Return True if merged, False if already in one group"""
        a, b = self.find(x), self.find(y)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a                       # the smaller goes under the larger
        self.size[a] += self.size[b]
        self.groups -= 1
        return True
```

```javascript
class UnionFind {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i)
    this.size = new Array(n).fill(1)
    this.groups = n
  }
  find(x) {
    let root = x
    while (this.parent[root] !== root) root = this.parent[root]
    while (this.parent[x] !== root) {            // path compression
      const next = this.parent[x]
      this.parent[x] = root
      x = next
    }
    return root
  }
  // return true if merged, false if already in one group
  union(x, y) {
    let a = this.find(x)
    let b = this.find(y)
    if (a === b) return false
    if (this.size[a] < this.size[b]) [a, b] = [b, a]
    this.parent[b] = a                           // the smaller goes under the larger
    this.size[a] += this.size[b]
    this.groups--
    return true
  }
}
```

## Common mistakes

1. **Linking x and y directly instead of their representatives.** The rest of the group is left behind.
2. **Testing `parent[x] == parent[y]`.** A superior is not necessarily the representative; use `find`.
3. **Writing `find` recursively without union by size.** A long chain can overflow the stack.

# Beyond {#beyond level=6}

## In practice

- [[kruskal|Kruskal's algorithm]] for minimum spanning trees.
- Image processing: merging adjacent pixels of the same colour into regions.
- Checking whether two computers are already on the same network.

## Compared with graph traversal

| Situation | Suits |
| --- | --- |
| Edges keep arriving and queries come any time | Union-find |
| The graph is fixed and grouped once | [[bfs|BFS]] or [[dfs|DFS]] |
| You need the actual path | BFS or DFS |
| Edges get removed | More advanced dynamic connectivity structures |
