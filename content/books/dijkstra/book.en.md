---
id: dijkstra
summary: Starting from the source, repeatedly settle the node with the smallest distance so far, then use it to update its neighbors, until every shortest distance is known.
coreIdea: When no edge weight is negative, the unsettled node with the smallest distance can never be reached by a shorter path.
tags: [graph theory, shortest path, greedy, priority queue, relaxation]
metadata:
  complexityAssumptions: Uses adjacency lists, a binary heap and lazy deletion on a simple graph. In the best case the source has no outgoing edges and only the cost of initializing the arrays remains; the average column is the upper bound for general use. Space includes the graph itself.
  input: A graph G = (V, E) with nonnegative weights and a source s
  output: The shortest distance from the source to every node, and the previous node needed to recover each path
  constraints: [Every edge weight must be greater than or equal to 0, Works on directed and undirected graphs]
  designParadigm: [Greedy]
  applications: [Road navigation, Network routing, Pathfinding in games, Scheduling and state space search]
relationships:
  graph: { note: Describes connections with nodes and edges }
  binary-heap: { note: Quickly takes out the node with the smallest distance }
  bfs: { note: Shortest paths in unweighted graphs are the starting point for understanding this algorithm }
  貪婪演算法 Greedy: { label: Greedy, note: Every step settles the best choice available }
  a-star-search: { note: Adds an estimate of the distance to the target to guide the search }
  prim: { note: 'Almost the same program, but compares edge weights instead of accumulated distances' }
  bellman-ford: { note: Handles negative edges and detects negative cycles }
  floyd-warshall: { note: Finds the shortest distances between all pairs at once }
  網路路由 Network Routing: { label: Network Routing, note: Link-state routing protocols use it to compute routing tables }
  great-circle: { note: Great-circle distances serve as edge lengths for sea routes }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Dijkstra's algorithm computes the shortest distances from one source to **all** nodes of a graph. It settles nodes from near to far: each time, it picks the unsettled node with the smallest distance, then checks whether going through it brings its neighbors closer.

## Why do we need it?

The route with the fewest edges is not necessarily the one with the lowest total cost. A direct mountain road may take 60 minutes, while a detour over two stretches of highway takes only 35. [[bfs|Breadth-first search]] only counts how many edges are used; we need a method that handles different weights.

## What problem does it solve?

Given a graph whose edge weights are all **nonnegative** and a source $s$, find the smallest total weight from $s$ to every node, and be able to recover the paths.

## A simple example

```mermaid
flowchart LR
  A ---|4| B
  A ---|1| C
  C ---|2| B
  B ---|5| D
```

From A to B, the direct edge costs 4, but A → C → B costs only $1 + 2 = 3$. The shortest path from A to D is A → C → B → D, with a total of 8.

## Complexity at a glance

- Time: $O((V + E) \log V)$ with a binary heap
- Space: $O(V + E)$, including the graph itself
- Precondition: no negative edges

# Intuition {#intuition level=2}

## An everyday analogy

Imagine pouring water in at the source. It flows along every pipe at the same speed, and the length of a pipe is its weight. The time at which water **first** reaches a node is the shortest distance from the source to it. Dijkstra simulates exactly this: "Which node will the water touch next?"

## Background

The paper Dijkstra published in 1959 is only three pages long. It discusses two graph problems, one of which is the shortest path between two nodes.

## The obvious approaches and their flaws

**List all paths and take the minimum.** The number of paths can grow exponentially with the number of nodes, and soon becomes impossible to compute.

**Keep updating every edge until nothing changes.** This works, and it is [[bellman-ford|Bellman-Ford]]. But it checks the same edges again and again and needs $O(VE)$.

If we could find a **good processing order**, perhaps each node would need to be processed only once.

## Arriving at Dijkstra step by step

1. **When can we be sure of a node's distance?** The source is 0, which is certain.
2. **What about the neighbors of the source?** Suppose neighbor C has tentative distance 1, the smallest of all tentative distances. Any detour to C must first pass through another node whose tentative distance is at least 1.
3. **Can the detour be shorter?** Edge weights are not negative, so a detour can only be equal or longer. C is therefore settled.
4. **What good is settling it?** Going through C may bring its neighbors closer, so update their tentative distances.
5. **Repeat.** Finding the minimum among the unsettled nodes each time is exactly what a priority queue is good at.

## The core design idea

> Nonnegative weights guarantee that going further never gets you closer, so the nearest unsettled node has no chance of becoming any nearer.

Negative weights break this guarantee, which is why Dijkstra cannot handle negative edges.

## Picture it: an expanding boundary

```mermaid
flowchart LR
  subgraph Settled
    S((A: 0))
    C((C: 1))
  end
  subgraph Boundary
    B((B: 3))
  end
  subgraph Not reached yet
    D((D: ∞))
  end
  S --> C --> B -.-> D
```

# How It Works {#how-it-works level=3}

## The steps

1. Let $dist[s] = 0$ and every other distance $\infty$, and put $(0, s)$ into the priority queue.
2. Take out the item $(d, u)$ with the smallest distance.
3. If $d > dist[u]$, the item is outdated; skip it.
4. For every outgoing edge $(u, v, w)$ of $u$, if $dist[u] + w < dist[v]$, update $dist[v]$, record $prev[v] = u$ and insert a new item. This action is called **relaxation**.
5. Stop when the queue is empty.

## A worked example

Using the earlier graph, starting from A:

| Step | Taken | Updates | A | B | C | D | Priority queue |
| :-: | :-: | --- | :-: | :-: | :-: | :-: | --- |
| 0 | – | Initialize | 0 | ∞ | ∞ | ∞ | (0, A) |
| 1 | (0, A) | B = 4, C = 1 | **0** | 4 | 1 | ∞ | (1, C) (4, B) |
| 2 | (1, C) | B = 1 + 2 = 3 | **0** | 3 | **1** | ∞ | (3, B) (4, B) |
| 3 | (3, B) | D = 3 + 5 = 8 | **0** | **3** | **1** | 8 | (4, B) (8, D) |
| 4 | (4, B) | 4 > 3, outdated, skip | **0** | **3** | **1** | 8 | (8, D) |
| 5 | (8, D) | No shorter path | **0** | **3** | **1** | **8** | Empty |

Step 4 is a detail that is easy to miss: the queue still holds B's old distance. Instead of modifying the inside of the heap, we check when an item is taken out. This is called **lazy deletion**.

## Recovering the path

Walk back from the target along `prev`: D ← B ← C ← A. Reversed, this gives A → C → B → D.

## Pseudocode

```text
DIJKSTRA(G, s)
  for each v in V
      dist[v] ← ∞;  prev[v] ← NIL
  dist[s] ← 0
  PQ ← {(0, s)}
  while PQ is not empty
      (d, u) ← EXTRACT-MIN(PQ)
      if d > dist[u]
          continue
      for each edge (u, v, w)
          if dist[u] + w < dist[v]
              dist[v] ← dist[u] + w
              prev[v] ← u
              INSERT(PQ, (dist[v], v))
  return dist, prev
```

## Try it yourself

Below you can change the graph, the source and the weights. Try entering an edge with a negative weight and see why it is rejected.

# Deep Dive {#deep-dive level=4}

## Proof of correctness

Let $\delta(v)$ be the true shortest distance from the source $s$ to $v$. In the algorithm, $dist[v]$ is always the length of some actual path or $\infty$, so $dist[v] \ge \delta(v)$.

**Invariant**: when a node $u$ is first taken out as a valid item, $dist[u] = \delta(u)$.

**By contradiction**: suppose $u$ is the first node to violate this, so $dist[u] > \delta(u)$. Clearly $u \ne s$. Take a true shortest path from $s$ to $u$, let $y$ be the first node on it not yet taken out, and $x$ the node before it.

- $x$ was taken out before $u$, so $dist[x] = \delta(x)$, and the edge $(x, y)$ has been relaxed, so $dist[y] = \delta(y)$.
- Edge weights are nonnegative and $y$ lies on a shortest path to $u$, so $\delta(y) \le \delta(u)$.
- Together: $dist[y] = \delta(y) \le \delta(u) < dist[u]$.

But the priority queue chose $u$ rather than $y$, which means $dist[u] \le dist[y]$, a contradiction. ∎

The second point uses the nonnegative weights. Without that condition, the argument falls apart.

## A counterexample with a negative edge

```mermaid
flowchart LR
  S -->|2| A
  S -->|5| B
  B -->|"−4"| A
  A -->|1| T
```

A is taken out first with distance 2, then T with distance 3. But the true shortest path is S → B → A with distance 1, so the distance to T should be 2.

A version that does not allow nodes to be processed again gives the wrong answer. The lazy version in this book inserts the shorter item into the queue again, and without negative cycles it may end up with the correct result. But neither the proof above nor the time guarantee holds any longer, and the worst case may become exponential. If a negative cycle is reachable, it never stops.

## Deriving the time complexity

- Each directed edge is successfully relaxed at most once (because each node is validly taken out only once), so at most $E + 1$ items enter the queue.
- Each insertion and removal costs $O(\log E)$.
- In a simple graph $E \le V^2$, so $\log E \le 2 \log V = O(\log V)$.

Adding $O(V)$ for initialization:

$$
O(V + E \log V) \subseteq O((V + E) \log V)
$$

| Priority queue | Time | Suited to |
| --- | --- | --- |
| None (scan an array each time) | $O(V^2 + E)$ | Dense graphs |
| Binary heap | $O((V + E) \log V)$ | Sparse graphs, the most common choice |
| Fibonacci heap | $O(E + V \log V)$ | Better in theory, larger constants |

In a dense graph $E \approx V^2$, so a binary heap needs $O(V^2 \log V)$, which is worse than the $O(V^2)$ of simply scanning an array.

## Space complexity

`dist` and `prev` take $O(V)$; the queue of the lazy version holds at most $O(E)$; the adjacency lists of the graph take $O(V + E)$.

## Edge cases

- **Unreachable nodes**: the distance stays $\infty$; check this before recovering a path.
- **Zero-weight edges**: handled correctly, including zero-weight cycles.
- **Parallel edges**: the shorter one is used automatically.
- **Several shortest paths**: `prev` records only one of them.

## Strengths and weaknesses

**Strengths**: gives the answer for every node at once; for a single target, it can stop as soon as the target is taken out.

**Weaknesses**: cannot handle negative weights; expands in every direction, which may be wasted work when there is only one target.

# Implementation {#implementation level=5}

## With a binary heap

```cpp
#include <functional>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

struct Edge { int to; long long weight; };
const long long INF = std::numeric_limits<long long>::max();

// graph[u] holds all edges leaving u. Returns {distances, previous nodes}
std::pair<std::vector<long long>, std::vector<int>>
dijkstra(const std::vector<std::vector<Edge>>& graph, int source) {
    std::vector<long long> dist(graph.size(), INF);
    std::vector<int> prev(graph.size(), -1);
    using Item = std::pair<long long, int>;                    // (distance, node)
    std::priority_queue<Item, std::vector<Item>, std::greater<Item>> pq;

    dist[source] = 0;
    pq.push({0, source});
    while (!pq.empty()) {
        Item top = pq.top();
        pq.pop();
        long long d = top.first;
        int u = top.second;
        if (d > dist[u]) continue;                             // outdated item
        for (const Edge& e : graph[u]) {
            long long candidate = d + e.weight;
            if (candidate < dist[e.to]) {                      // relaxation
                dist[e.to] = candidate;
                prev[e.to] = u;
                pq.push({candidate, e.to});
            }
        }
    }
    return {dist, prev};
}
```

```python
import heapq


def dijkstra(graph, source):
    """graph[u] is a list of (v, weight). Returns (distances, previous nodes)."""
    dist = {u: float("inf") for u in graph}
    prev = {}
    dist[source] = 0
    pq = [(0, source)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:                   # outdated item
            continue
        for v, w in graph[u]:
            candidate = d + w
            if candidate < dist[v]:       # relaxation
                dist[v] = candidate
                prev[v] = u
                heapq.heappush(pq, (candidate, v))
    return dist, prev


def path_to(dist, prev, target):
    """Recovers the path; returns an empty list if unreachable."""
    if dist[target] == float("inf"):
        return []
    path = [target]
    while path[-1] in prev:
        path.append(prev[path[-1]])
    return path[::-1]
```

```javascript
// JavaScript has no built-in priority queue, so here is a minimal binary heap
class MinHeap {
  items = []
  get size() { return this.items.length }
  push(item) {
    const h = this.items
    let i = h.push(item) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (h[parent][0] <= h[i][0]) break
      ;[h[parent], h[i]] = [h[i], h[parent]]
      i = parent
    }
  }
  pop() {
    const h = this.items
    const top = h[0]
    const last = h.pop()
    if (h.length) {
      h[0] = last
      for (let i = 0; ;) {
        let best = i
        for (const child of [2 * i + 1, 2 * i + 2]) {
          if (child < h.length && h[child][0] < h[best][0]) best = child
        }
        if (best === i) break
        ;[h[best], h[i]] = [h[i], h[best]]
        i = best
      }
    }
    return top
  }
}

// graph[u] is an array of [v, weight]. Returns distances and previous nodes
function dijkstra(graph, source) {
  const dist = Object.fromEntries(Object.keys(graph).map((u) => [u, Infinity]))
  const prev = {}
  const pq = new MinHeap()
  dist[source] = 0
  pq.push([0, source])
  while (pq.size) {
    const [d, u] = pq.pop()
    if (d > dist[u]) continue             // outdated item
    for (const [v, w] of graph[u]) {
      const candidate = d + w
      if (candidate < dist[v]) {          // relaxation
        dist[v] = candidate
        prev[v] = u
        pq.push([candidate, v])
      }
    }
  }
  return { dist, prev }
}
```

## Input and output

```python
graph = {
    "A": [("B", 4), ("C", 1)],
    "B": [("A", 4), ("C", 2), ("D", 5)],
    "C": [("A", 1), ("B", 2)],
    "D": [("B", 5)],
}
dist, prev = dijkstra(graph, "A")
print(dist)                       # {'A': 0, 'B': 3, 'C': 1, 'D': 8}
print(path_to(dist, prev, "D"))   # ['A', 'C', 'B', 'D']
```

## Common mistakes

1. **Forgetting to check for outdated items.** The result may still be correct, but neighbors are scanned repeatedly and the time guarantee is lost.
2. **Marking a node as settled when it is inserted.** A node is settled only when it is **taken out**; otherwise shorter paths are missed.
3. **Using it on graphs with negative edges.** Use Bellman-Ford instead. Adding the same constant to every edge does not work either, because paths with more edges have it added more times.
4. **C++'s `priority_queue` is a max-heap by default.** You need `std::greater`.
5. **Integer overflow.** Sums of distances may exceed a 32-bit integer; also, never add to "infinity".

# Beyond {#beyond level=6}

## Practical applications

- **Network routing**: link-state protocols such as OSPF give every router the network topology, then use Dijkstra to compute the shortest paths to everywhere.
- **Map navigation**: large road networks add precomputed or heuristic information to avoid expanding the whole map.
- **Pathfinding in games**: different terrain has different movement costs.

## When to use it

- Edge weights differ and are all nonnegative.
- You need distances from one source to many nodes.

## When not to use it

- All edges have the same weight: [[bfs|BFS]] takes only $O(V + E)$.
- There are negative edges: use [[bellman-ford|Bellman-Ford]].
- You need distances between all pairs, and the graph is small and dense: [[floyd-warshall|Floyd-Warshall]] is simpler.
- There is a single target and the remaining distance can be estimated: consider A*.

## Compared with similar algorithms

| Algorithm | Scope | Negative edges | Time |
| --- | --- | :-: | --- |
| BFS | Single source, unweighted | – | $O(V + E)$ |
| Dijkstra | Single source | No | $O((V + E) \log V)$ |
| Bellman-Ford | Single source | Yes | $O(VE)$ |
| Floyd-Warshall | All pairs | Yes | $O(V^3)$ |

None of the three weighted shortest path algorithms can give meaningful shortest distances when there is a negative cycle, but Bellman-Ford and Floyd-Warshall can detect one.

## Variants and improvements

- **0-1 BFS**: when weights are only 0 or 1, a double-ended queue replaces the heap and the time is $O(V + E)$.
- **Bidirectional Dijkstra**: searches from the source and the target at once, which usually narrows the explored area.
- **A\***: orders by $dist + h$. With $h = 0$ it is Dijkstra.
- **Johnson's algorithm**: first uses Bellman-Ford to adjust the weights and remove negative edges, then runs Dijkstra from every node.

## What to read next

We suggest getting familiar with [[bfs|Breadth-First Search]] first, then comparing the similarly structured [[prim|Prim's Algorithm]]. The two programs differ by a single line but solve different problems.
