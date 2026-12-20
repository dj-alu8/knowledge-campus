---
id: prim
summary: Start from any node and repeatedly attach the node closest to the current tree, until everything is connected.
coreIdea: The cheapest edge between the tree and the outside is always safe to choose.
tags: [graph theory, minimum spanning tree, greedy, priority queue]
metadata:
  complexityAssumptions: The lazy version with adjacency lists and a binary heap; this is an upper bound. The version that scans an array is O(V²).
  input: A connected, undirected, weighted graph
  output: The edges of a minimum spanning tree and their total weight
  constraints: [The graph must be undirected, The graph must be connected for a spanning tree to exist, Weights may be negative]
  designParadigm: [Greedy]
  applications: [Network cabling, Minimum connection of dense graphs, Maze generation]
relationships:
  優先佇列 Priority Queue: { label: Priority Queue, note: Quickly takes out the cheapest candidate edge }
  圖 Graph: { label: Graph, note: Describes connections with nodes and edges }
  kruskal: { note: 'Sorts all edges first, then merges groups step by step' }
  dijkstra: { note: 'Almost the same program, but compares different keys' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Prim's algorithm lets a tree grow from a single node. Each step picks the cheapest edge between "inside the tree" and "outside the tree" and attaches the new node.

## Why do we need it?

Like [[kruskal|Kruskal]], it finds a minimum spanning tree, but it does not need to sort all edges first. On dense graphs, an array implementation takes only $O(V^2)$.

## What problem does it solve?

Connecting all nodes with the lowest total weight.

## A simple example

```mermaid
flowchart LR
  A ---|1| B
  B ---|2| C
  A ---|3| C
  C ---|4| D
  B ---|5| D
```

Starting from A: attach B(1), then C(2), and finally D(4). The total weight is 7.

## Complexity at a glance

Binary heap version $O((V+E) \log V)$; array version $O(V^2)$.

# Intuition {#intuition level=2}

## An everyday analogy

A city's water network expands from the waterworks. Each time, the neighborhood that is easiest to connect is attached. Once attached, it becomes a starting point for the next expansion.

## The obvious approach and its flaw

Scanning all edges at every step to find the cheapest outgoing one takes $O(VE)$. Most of those edges were already looked at in the previous step, so there is no need to check them again.

## Arriving at it step by step

1. Pick any node; it is certainly in the final tree.
2. The tree must connect to the outside sooner or later, so choose the cheapest outgoing edge.
3. After attaching a new node, only **the new node's edges** are new candidates.
4. Put the candidate edges into a priority queue and take the smallest each time.

## The core design idea

> Keep one tree that is always connected, and step outward at the lowest cost each time.

## Picture it: the tree and its boundary

| Inside the tree | Candidate edges (smallest first) | Chosen |
| --- | --- | --- |
| A | A–B(1), A–C(3) | A–B |
| A B | B–C(2), A–C(3), B–D(5) | B–C |
| A B C | A–C(3)✗, C–D(4), B–D(5) | C–D |

Both ends of A–C are already in the tree, so it is simply discarded when taken out.

# How It Works {#how-it-works level=3}

## The steps

1. Put $(0, s)$ into the priority queue.
2. Take out the candidate $(w, u)$ with the smallest weight. If $u$ is already in the tree, skip it.
3. Add $u$ to the tree and add $w$ to the total.
4. Insert the edges from $u$ to nodes outside the tree.
5. Repeat until all nodes are in the tree.

## A worked example

| Taken | Decision | Inserted | Total |
| :-: | --- | --- | :-: |
| (0, A) | Add A | (1, B) (3, C) | 0 |
| (1, B) | Add B | (2, C) (5, D) | 1 |
| (2, C) | Add C | (4, D) | 3 |
| (3, C) | C is already in the tree, skip | – | 3 |
| (4, D) | Add D, done | – | 7 |

## Pseudocode

```text
PRIM(G, s)
  inTree ← ∅;  total ← 0
  PQ ← {(0, s)}
  while PQ is not empty and |inTree| < |V|
      (w, u) ← EXTRACT-MIN(PQ)
      if u in inTree
          continue
      add u to inTree
      total ← total + w
      for each edge (u, v, weight)
          if v not in inTree
              INSERT(PQ, (weight, v))
  return total
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Cut property**: divide the nodes into two groups. If no chosen edge crosses this cut, then the minimum-weight edge crossing it can be placed in some minimum spanning tree together with the chosen edges. See [[kruskal|Kruskal]] for the proof.

**Invariant**: the chosen edges are contained in some minimum spanning tree.

At each step, take "inside the tree" and "outside the tree" as the cut. All chosen edges are inside the tree and do not cross it. The priority queue contains every edge crossing the cut (plus some that are no longer valid), so the smallest valid item taken out is the smallest edge crossing the cut. By the cut property, the invariant is maintained. After adding $V-1$ edges, the result is a minimum spanning tree.

## How it differs from Dijkstra

Both expand from one node and both use a priority queue. Only the key differs:

| | Key placed in the queue | Meaning |
| --- | --- | --- |
| Prim | $w(u, v)$ | How close to **the whole tree** |
| Dijkstra | $dist[u] + w(u, v)$ | How close to **the source** |

Prim can therefore handle negative weights: it only compares single edges and never accumulates.

## Deriving the complexity

Each undirected edge enters the queue at most twice, and each operation costs $O(\log E) = O(\log V)$, so $O(E \log V)$; adding node initialization, we write $O((V + E)\log V)$.

The array version records the cheapest connecting edge of every node outside the tree. Each step takes $O(V)$ to find the minimum and another $O(V)$ to update, for a total of $O(V^2)$. In a dense graph $E \approx V^2$, and this is better than the $O(V^2 \log V)$ of the heap version.

## Preconditions and edge cases

- If the graph is not connected, you only get a tree of the part containing the starting node.
- Self-loops are ignored because the node is already in the tree; for parallel edges the smaller one is used automatically.
- The starting node does not affect the total weight.

## Strengths and weaknesses

**Strengths**: always connected along the way, performs well on dense graphs, edges can be generated on the fly.

**Weaknesses**: needs an adjacency structure; harder to parallelize.

# Implementation {#implementation level=5}

## Priority queue and array versions

```cpp
#include <functional>
#include <queue>
#include <utility>
#include <vector>

// graph[u] holds {v, weight}. Returns the total weight; false if the graph is not connected
std::pair<bool, long long>
prim(const std::vector<std::vector<std::pair<int, long long>>>& graph) {
    if (graph.empty()) return {true, 0};
    using Item = std::pair<long long, int>;             // (weight, node)
    std::priority_queue<Item, std::vector<Item>, std::greater<Item>> pq;
    std::vector<bool> inTree(graph.size(), false);
    std::size_t count = 0;
    long long total = 0;
    pq.push({0, 0});
    while (!pq.empty() && count < graph.size()) {
        Item top = pq.top();
        pq.pop();
        int u = top.second;
        if (inTree[u]) continue;                        // already in the tree
        inTree[u] = true;
        total += top.first;
        ++count;
        for (const auto& edge : graph[u])
            if (!inTree[edge.first]) pq.push({edge.second, edge.first});
    }
    return {count == graph.size(), total};
}
```

```python
import heapq


def prim(graph, start):
    """graph[u] is a list of (v, weight). Returns (chosen edges, total weight)."""
    in_tree, tree, total = set(), [], 0
    pq = [(0, start, None)]                  # (weight, node, attached from)
    while pq and len(in_tree) < len(graph):
        w, u, parent = heapq.heappop(pq)
        if u in in_tree:                     # already in the tree
            continue
        in_tree.add(u)
        total += w
        if parent is not None:
            tree.append((parent, u, w))
        for v, weight in graph[u]:
            if v not in in_tree:
                heapq.heappush(pq, (weight, v, u))
    if len(in_tree) < len(graph):
        raise ValueError("the graph is not connected")
    return tree, total
```

```javascript
// Array version, O(V²), suited to dense graphs. weights[i][j] is Infinity if there is no edge
function prim(weights) {
  const n = weights.length
  const best = Array(n).fill(Infinity)      // lowest cost of attaching to the current tree
  const parent = Array(n).fill(-1)
  const inTree = Array(n).fill(false)
  const tree = []
  let total = 0
  if (n) best[0] = 0
  for (let step = 0; step < n; step++) {
    let u = -1
    for (let v = 0; v < n; v++) {
      if (!inTree[v] && (u === -1 || best[v] < best[u])) u = v
    }
    if (best[u] === Infinity) throw new Error('the graph is not connected')
    inTree[u] = true
    total += best[u]
    if (parent[u] !== -1) tree.push([parent[u], u, best[u]])
    for (let v = 0; v < n; v++) {
      if (!inTree[v] && weights[u][v] < best[v]) {   // compare single edges, don't accumulate
        best[v] = weights[u][v]
        parent[v] = u
      }
    }
  }
  return { tree, total }
}
```

## Input and output

```python
graph = {
    "A": [("B", 1), ("C", 3)],
    "B": [("A", 1), ("C", 2), ("D", 5)],
    "C": [("A", 3), ("B", 2), ("D", 4)],
    "D": [("C", 4), ("B", 5)],
}
print(prim(graph, "A"))   # ([('A', 'B', 1), ('B', 'C', 2), ('C', 'D', 4)], 7)
```

## Common mistakes

1. **Putting accumulated distances into the queue.** That turns it into Dijkstra and gives a shortest path tree.
2. **Marking a node as in the tree when it is inserted.** Mark it only when it is **taken out**.
3. **Forgetting to add both directions of an undirected edge to the adjacency lists.**
4. **Not checking connectivity.**

# Beyond {#beyond level=6}

## Practical applications

Network and circuit wiring, generating mazes with random weights, image segmentation, and minimum connection of a set of points in the plane (every pair has an edge, so the graph is dense).

## When to use it

The graph is dense, edges can be computed on the fly, or expansion must start from a given node.

## When not to use it

When you only have an edge list and the graph is sparse, [[kruskal|Kruskal]] is more direct.

## Compared with similar algorithms

| Algorithm | Chooses by | Result |
| --- | --- | --- |
| Prim | Node closest to the tree | Minimum spanning tree |
| Kruskal | Cheapest edge overall that forms no cycle | Minimum spanning tree |
| Dijkstra | Node closest to the source | Shortest path tree |

## Variants and improvements

- **Fibonacci heap**: $O(E + V \log V)$ in theory.
- **Eager version**: a heap with updatable keys, so that each node appears in the queue at most once.

## What to read next

Read the code of this book side by side with [[dijkstra|Dijkstra]] and find the one line that makes the difference.
