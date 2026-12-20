---
id: floyd-warshall
summary: Open up each node in turn as a stopover and check whether it brings any two nodes closer. Three nested loops give the shortest distance between every pair.
coreIdea: A shortest path either passes through node k or it doesn't. Both cases follow from answers computed earlier.
tags: [graph theory, shortest path, dynamic programming, matrix]
metadata:
  complexityAssumptions: Uses a V × V distance matrix; the number of steps does not depend on the number of edges or on the data.
  input: A directed graph as an adjacency matrix; weights may be negative
  output: A matrix of shortest distances between every two nodes
  constraints: [Pairs affected by a negative cycle have no shortest distance]
  designParadigm: [Dynamic programming]
  applications: [Small dense graphs, Transitive closure, Diameter and center of a network]
relationships:
  big-o-notation: { note: Understand the cost of three nested loops }
  fibonacci-dp: { note: First get familiar with states and transitions in dynamic programming }
  dijkstra: { note: Running it once per source is faster on sparse graphs with nonnegative weights }
  bellman-ford: { note: Cheaper when only a single source is needed }
  遞移閉包 Transitive Closure: { label: Transitive Closure, note: Replace addition and minimum with AND and OR }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Floyd-Warshall finds the shortest distance between **any two nodes** of a graph. It lets each node in turn act as a stopover and checks whether that shortens any distance.

## Why do we need it?

To build a table of shortest distances between any two cities, it needs only three nested loops and a matrix, and it supports negative edges.

## What problem does it solve?

All-pairs shortest paths.

## A simple example

```mermaid
flowchart LR
  A -->|3| B
  B -->|2| C
  A -->|8| C
  C -->|1| A
```

Once B is opened as a stopover, A → C drops from 8 to $3 + 2 = 5$.

## Complexity at a glance

Time $O(V^3)$, regardless of the number of edges; space $O(V^2)$.

# Intuition {#intuition level=2}

## An everyday analogy

An airline opens up transfer cities one at a time. At first there are only direct flights. After opening transfers in Tokyo, it checks every pair of cities again to see whether the trip has become cheaper; then it opens Singapore, and so on. Once every city is open, the price list is optimal.

## The obvious approach and its flaw

Running [[bellman-ford|Bellman-Ford]] once per source takes $O(V^4)$ on a dense graph. Many intermediate results could actually be shared between sources.

## Arriving at it step by step

1. Asking directly "what is the shortest distance from $i$ to $j$" is too hard, so add a restriction that makes the problem smaller: **only the first $k$ nodes may be passed through**.
2. With $k = 0$ no stopovers are allowed, and the answer is the direct edge.
3. When one more node $k$ is opened, the shortest path has only two possibilities:
   - It does not pass through $k$: the answer is the same as before.
   - It passes through $k$: split it into $i \to k$ and $k \to j$, each using only nodes opened earlier.
4. Take the smaller of the two. Once everything is open, there is no restriction left.

## The core design idea

> Instead of gradually increasing the number of edges in a path, gradually increase the **stopovers that may be used**.

## Picture it: one transition

```mermaid
flowchart LR
  i -->|"dist[i][j]"| j
  i -->|"dist[i][k]"| k
  k -->|"dist[k][j]"| j
```

# How It Works {#how-it-works level=3}

## The steps

1. Build the matrix: $dist[i][i] = 0$; the weight if there is an edge; otherwise $\infty$.
2. For each stopover $k$, check all pairs $(i, j)$:

$$
dist[i][j] \leftarrow \min(dist[i][j],\; dist[i][k] + dist[k][j])
$$

3. If $dist[i][i] < 0$ for some $i$ at the end, there is a negative cycle.

## A worked example

| Stopover opened | Update | Reason |
| --- | --- | --- |
| A | C → B: ∞ → 4 | C → A → B = 1 + 3 |
| B | A → C: 8 → 5 | A → B → C = 3 + 2 |
| C | B → A: ∞ → 3 | B → C → A = 2 + 1 |

The final matrix:

| From \ To | A | B | C |
| :-: | :-: | :-: | :-: |
| **A** | 0 | 3 | 5 |
| **B** | 3 | 0 | 2 |
| **C** | 1 | 4 | 0 |

## Pseudocode

```text
FLOYD-WARSHALL(dist)
  n ← number of rows in dist
  for k ← 0 to n − 1          ▷ stopovers must be the outermost loop
      for i ← 0 to n − 1
          for j ← 0 to n − 1
              if dist[i][k] + dist[k][j] < dist[i][j]
                  dist[i][j] ← dist[i][k] + dist[k][j]
  return dist
```

# Deep Dive {#deep-dive level=4}

## States and transitions

Let $D_k[i][j]$ be the shortest distance from $i$ to $j$ when stopovers may only be taken from the first $k$ nodes. Without negative cycles,

$$
D_k[i][j] = \min\left(D_{k-1}[i][j],\; D_{k-1}[i][k] + D_{k-1}[k][j]\right)
$$

## Proof of correctness

By induction on $k$. $D_0$ holds the distances without stopovers, which is correct. Assume $D_{k-1}$ is correct. Without negative cycles there is a shortest path that repeats no node, so node $k$ appears at most once. If it does not appear, the answer is $D_{k-1}[i][j]$. If it appears once, the stopovers of the parts before and after it all come from the first $k-1$ nodes, and each part must itself be shortest. The recurrence therefore covers every case.

## Why is one matrix enough?

Round $k$ reads row $k$ and column $k$. Do they change during this round?

$$
D_k[i][k] = \min(D_{k-1}[i][k],\; D_{k-1}[i][k] + D_{k-1}[k][k])
$$

Without negative cycles $D_{k-1}[k][k] = 0$, so the value stays the same. The same goes for row $k$. Updating in place is safe, and the space drops from $O(V^3)$ to $O(V^2)$.

## Why must k be the outermost loop?

When $(i, j)$ is updated, $dist[i][k]$ and $dist[k][j]$ must already take all earlier stopovers into account. If $i$ and $j$ are the outer loops, each pair is processed only once and may use results that are not finished yet.

## Deriving the complexity

Three nested loops of $V$ iterations each make $V^3$ constant-time operations, so the time is $\Theta(V^3)$.

## Edge cases

- Pairs that are not connected stay at $\infty$.
- For parallel edges, take the minimum during initialization.
- With a negative cycle, the affected values are meaningless, and their absolute values may grow quickly enough to overflow.

## Strengths and weaknesses

**Strengths**: very short code, supports negative edges, regular memory access.

**Weaknesses**: slow once $V$ reaches the thousands; gains nothing from sparse graphs.

# Implementation {#implementation level=5}

## Basic version

```cpp
#include <limits>
#include <vector>

const long long INF = std::numeric_limits<long long>::max() / 4;  // adding two still doesn't overflow

void floydWarshall(std::vector<std::vector<long long>>& dist) {
    const std::size_t n = dist.size();
    for (std::size_t k = 0; k < n; ++k)              // stopovers in the outermost loop
        for (std::size_t i = 0; i < n; ++i) {
            if (dist[i][k] >= INF) continue;         // the stopover is unreachable
            for (std::size_t j = 0; j < n; ++j)
                if (dist[k][j] < INF && dist[i][k] + dist[k][j] < dist[i][j])
                    dist[i][j] = dist[i][k] + dist[k][j];
        }
}
```

```python
INF = float("inf")


def floyd_warshall(weights):
    """weights[i][j] is the edge weight, INF if there is no edge, 0 on the diagonal."""
    n = len(weights)
    dist = [row[:] for row in weights]          # don't modify the input
    for k in range(n):                          # stopovers in the outermost loop
        for i in range(n):
            for j in range(n):
                if dist[i][k] + dist[k][j] < dist[i][j]:
                    dist[i][j] = dist[i][k] + dist[k][j]
    return dist
```

```javascript
// weights[i][j] is the edge weight, Infinity if there is no edge, 0 on the diagonal
function floydWarshall(weights) {
  const n = weights.length
  const dist = weights.map((row) => [...row])   // don't modify the input
  for (let k = 0; k < n; k++) {                 // stopovers in the outermost loop
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const through = dist[i][k] + dist[k][j]
        if (through < dist[i][j]) dist[i][j] = through
      }
    }
  }
  return dist
}
```

## Input and output

```python
weights = [[0, 3, 8],
           [INF, 0, 2],
           [1, INF, 0]]
print(floyd_warshall(weights))   # [[0, 3, 5], [3, 0, 2], [1, 4, 0]]
```

## Common mistakes

1. **Putting $k$ in an inner loop.** This is the most common mistake, and small tests may happen to pass.
2. **Forgetting to set the diagonal to 0.**
3. **Choosing an infinity that is too large.** Adding two maximum integers overflows.
4. **Not checking for negative cycles.** At the end, confirm that the diagonal has no negative values.

# Beyond {#beyond level=6}

## Practical applications

Distance tables for small road networks, the diameter and center of a network, deciding whether any two nodes are connected, and precomputing distances between areas in games.

## When to use it

You need answers for all pairs, with up to roughly a few hundred nodes; the graph is dense, or has negative edges.

## When not to use it

- Only one source is needed.
- The graph is large or sparse: run [[dijkstra|Dijkstra]] from every node, or use Johnson's algorithm.

## Compared with similar algorithms

| Method | All-pairs time | Negative edges |
| --- | --- | :-: |
| Floyd-Warshall | $O(V^3)$ | Yes |
| $V$ runs of Dijkstra | $O(V(V+E)\log V)$ | No |
| $V$ runs of Bellman-Ford | $O(V^2E)$ | Yes |
| Johnson | $O(V(V+E)\log V)$ plus one $O(VE)$ | Yes |

## Variants and improvements

- **Recovering paths**: also store `next[i][j]`, and set it to `next[i][k]` whenever a distance is updated.
- **Transitive closure**: use booleans and speed it up with bit operations.
- **Bottleneck paths**: replace addition with maximum to find the path whose largest edge is smallest.

## What to read next

If "states" and "transitions" are still unfamiliar, read [[fibonacci-dp|Fibonacci with Dynamic Programming]] first.
