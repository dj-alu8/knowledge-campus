---
id: bellman-ford
summary: Check every edge again and again to see whether it shortens a distance. Slower than Dijkstra, but handles negative weights and can detect negative cycles.
coreIdea: Without negative cycles, a shortest path has at most V − 1 edges, so relaxing all edges for V − 1 rounds is enough.
tags: [graph theory, shortest path, negative edges, negative cycles, relaxation]
metadata:
  complexityAssumptions: Uses an edge list. The best case requires stopping early after a round without updates. The average column is the upper bound for general use. Space excludes the graph itself.
  input: The edge list of a directed graph (weights may be negative) and a source s
  output: The shortest distance from the source to every node, or a report that a reachable negative cycle exists
  constraints: [Shortest distances are undefined when a negative cycle is reachable]
  designParadigm: [Dynamic programming]
  applications: [Networks with negative costs, Systems of difference constraints, Distance-vector routing, Detecting arbitrage cycles]
relationships:
  big-o-notation: { note: Compare O(VE) with O((V + E) log V) }
  dijkstra: { note: Much faster when weights are nonnegative }
  floyd-warshall: { note: Finds distances between all pairs and also handles negative edges }
  fibonacci-dp: { note: Also builds up step by step from smaller subproblems }
  網路路由 Network Routing: { label: Network Routing, note: Distance-vector protocols are its distributed version }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Bellman-Ford computes the shortest distances from a single source to all nodes. Instead of picking nodes, it goes through **every edge** round after round and checks whether using it gives a shorter path.

## Why do we need it?

[[dijkstra|Dijkstra]] assumes weights are not negative. When edges represent "income" or "energy recovery", a cost may be negative, and this method is needed.

## What problem does it solve?

Finding shortest paths in directed graphs that allow negative weights, and deciding whether there is a **negative cycle** that can lower the cost forever.

## A simple example

```mermaid
flowchart LR
  S -->|4| A
  S -->|5| B
  B -->|"−3"| A
  A -->|2| T
```

Going directly to A costs 4, but S → B → A costs only $5 - 3 = 2$. So the shortest distance to T is $2 + 2 = 4$.

## Complexity at a glance

Worst case $O(VE)$; best case $O(V + E)$ with early stopping; space $O(V)$.

# Intuition {#intuition level=2}

## An everyday analogy

Everyone knows only their own estimated travel time to the destination and tells it to their neighbors at regular intervals. On hearing of a faster route, they update their own estimate. After enough exchanges, everyone's estimate is correct.

## The obvious approach and its flaw

Once Dijkstra takes a node out, it decides that the node's distance will never change. With negative edges, one that appears later may overturn an earlier decision.

## Arriving at it step by step

1. Don't rush to settle any node; treat every distance as tentative.
2. How many updates are enough? Consider the edges $e_1, e_2, \dots, e_k$ of a shortest path.
3. If these edges are relaxed **in this order**, the distance of the last node is correct.
4. If every round checks all edges, round $i$ certainly includes $e_i$. So $k$ rounds are enough.
5. Without negative cycles, a shortest path need not repeat a node, so it has at most $V-1$ edges.

## The core design idea

> If you don't know the right processing order, cover every possible order by repetition.

## Picture it: correctness spreads outward round by round

| Rounds completed | Nodes guaranteed correct |
| :-: | --- |
| 0 | The source |
| 1 | Nodes whose shortest path needs only 1 edge |
| 2 | Nodes whose shortest path has at most 2 edges |
| $V-1$ | All reachable nodes |

# How It Works {#how-it-works level=3}

## The steps

1. Let $dist[s] = 0$ and everything else $\infty$.
2. Repeat for $V - 1$ rounds: for every edge $(u, v, w)$, if $dist[u] + w < dist[v]$, update $dist[v]$.
3. If a round makes no update, we can stop early.
4. Check all edges once more. If something can still be updated, a reachable negative cycle exists.

## A worked example

We deliberately use a poor order: A→T(2), B→A(−3), S→A(4), S→B(5).

| Round | S | A | B | T | What happens |
| :-: | :-: | :-: | :-: | :-: | --- |
| 0 | 0 | ∞ | ∞ | ∞ | Initialization |
| 1 | 0 | 4 | 5 | ∞ | The first two edges still start from ∞, so only the last two have an effect |
| 2 | 0 | 2 | 5 | 6 | First A = 4 gives T = 6, then B updates A = 2 |
| 3 | 0 | 2 | 5 | 4 | A's new value reaches T |

There are 4 nodes, and $V - 1 = 3$ rounds are exactly used up. With a better edge order, values can travel several steps in one round.

## Pseudocode

```text
BELLMAN-FORD(V, E, s)
  for each v in V
      dist[v] ← ∞
  dist[s] ← 0
  for i ← 1 to |V| − 1
      changed ← false
      for each edge (u, v, w) in E
          if dist[u] ≠ ∞ and dist[u] + w < dist[v]
              dist[v] ← dist[u] + w
              changed ← true
      if not changed
          return dist
  for each edge (u, v, w) in E
      if dist[u] ≠ ∞ and dist[u] + w < dist[v]
          report "negative cycle"
  return dist
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Invariant**: after $i$ rounds, for every node $v$, $dist[v]$ is not larger than the length of the shortest path from $s$ to $v$ using at most $i$ edges; and if $dist[v]$ is finite, it is the length of an actual walk.

- $i = 0$: only $s$ can be reached with 0 edges, so it holds.
- Assume it holds for $i-1$. Consider a shortest path with at most $i$ edges whose last edge is $(u, v)$. The part before it has at most $i-1$ edges, so when round $i$ processes $(u,v)$, $dist[u]$ is already not larger than the length of that part, and after relaxation $dist[v]$ is not larger than the length of the whole path.

Without a reachable negative cycle, removing a cycle never makes a walk longer, so there is a shortest path with at most $V-1$ edges. Taking $i = V-1$ completes the proof.

## Proof of negative cycle detection

Suppose there is a reachable negative cycle $v_0, v_1, \dots, v_k = v_0$ but no edge can be relaxed any further. Then every edge satisfies $dist[v_{i}] \le dist[v_{i-1}] + w_i$. Adding these up around the cycle, the $dist$ sums on both sides are equal, which gives

$$
0 \le \sum_{i=1}^{k} w_i
$$

This contradicts the cycle being negative. So whenever a negative cycle is reachable, an extra round can always make another update.

## Deriving the complexity

At most $V$ rounds of $E$ edges each, plus $O(V)$ for initialization, so $O(VE)$. In a dense graph $E \approx V^2$, which gives $O(V^3)$.

## Preconditions and edge cases

- Only negative cycles **reachable from the source** are detected.
- A negative edge in an undirected graph can be walked back and forth, which is itself a negative cycle, so the method does not apply.
- When a negative cycle exists, nodes that cannot be reached from it still have correct distances.

## Strengths and weaknesses

**Strengths**: supports negative edges, detects negative cycles, needs only an edge list, easy to distribute.

**Weaknesses**: much slower than Dijkstra.

# Implementation {#implementation level=5}

## With early stopping and negative cycle detection

```cpp
#include <limits>
#include <optional>
#include <vector>

struct Edge { int from, to; long long weight; };
const long long INF = std::numeric_limits<long long>::max();

// Returns std::nullopt if a negative cycle is reachable (requires C++17)
std::optional<std::vector<long long>>
bellmanFord(int n, const std::vector<Edge>& edges, int source) {
    std::vector<long long> dist(n, INF);
    dist[source] = 0;
    for (int round = 0; round < n; ++round) {
        bool changed = false;
        for (const Edge& e : edges) {
            if (dist[e.from] == INF) continue;        // avoid overflow when adding to INF
            if (dist[e.from] + e.weight < dist[e.to]) {
                dist[e.to] = dist[e.from] + e.weight;
                changed = true;
            }
        }
        if (!changed) return dist;                    // already stable
    }
    return std::nullopt;                              // round n still makes updates
}
```

```python
def bellman_ford(n, edges, source):
    """Nodes are 0..n-1, edges are (u, v, w). Raises ValueError if a negative cycle is reachable."""
    dist = [float("inf")] * n
    dist[source] = 0
    for _ in range(n):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:                   # already stable
            return dist
    raise ValueError("a negative cycle is reachable")      # round n still makes updates
```

```javascript
// Nodes are 0..n-1, edges are [u, v, w]. Returns null if a negative cycle is reachable
function bellmanFord(n, edges, source) {
  const dist = Array(n).fill(Infinity)
  dist[source] = 0
  for (let round = 0; round < n; round++) {
    let changed = false
    for (const [u, v, w] of edges) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w
        changed = true
      }
    }
    if (!changed) return dist             // already stable
  }
  return null                             // round n still makes updates
}
```

Here the "extra check" is merged in as round $n$: if round $n$ still makes an update, there is a negative cycle.

## Input and output

```python
S, A, B, T = range(4)
edges = [(S, A, 4), (S, B, 5), (B, A, -3), (A, T, 2)]
print(bellman_ford(4, edges, S))   # [0, 2, 5, 4]
```

## Common mistakes

1. **Adding to infinity.** With fixed-width integers it overflows into a very small number.
2. **Leaving out the final check.** Wrong values caused by a negative cycle are taken as the answer.
3. **Assuming it detects every negative cycle.** Those not reachable from the source go unnoticed.
4. **Splitting a negative undirected edge into two directed edges.** This directly creates a negative cycle.

# Beyond {#beyond level=6}

## Practical applications

- **Distance-vector routing**: protocols such as RIP let routers exchange distances only with their neighbors, which is the same concept.
- **Difference constraints**: $x_v - x_u \le w$ can be turned into an edge $(u, v, w)$; a negative cycle means there is no solution.
- **Currency arbitrage**: with $-\log(\text{rate})$ as the weight, a negative cycle is a loop of exchanges whose product is greater than 1.

## When to use it

There are negative edges, you need to detect negative cycles, or nodes can only obtain local information.

## When not to use it

When all weights are nonnegative, use [[dijkstra|Dijkstra]].

## Compared with similar algorithms

| | Dijkstra | Bellman-Ford |
| --- | --- | --- |
| Strategy | Greedy, settles one node at a time | Relaxes all edges repeatedly |
| Negative edges | No | Yes |
| Detects negative cycles | No | Yes |
| Time | $O((V+E)\log V)$ | $O(VE)$ |

## Variants and improvements

- **SPFA**: only checks outgoing edges of nodes that were just updated. Often faster in practice, but still $O(VE)$ in the worst case.
- **Shortest paths in a DAG**: relax in topological order; one round is enough, $O(V + E)$.
- **Johnson's algorithm**: uses it to adjust the weights, then runs Dijkstra several times.

## What to read next

[[floyd-warshall|Floyd-Warshall]] uses another kind of dynamic programming to find the distances between all pairs of nodes at once.
