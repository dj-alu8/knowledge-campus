---
id: kruskal
summary: Sort all edges from cheapest to most expensive and take them in order, keeping each one that does not form a cycle. The result connects all nodes at the lowest total cost.
coreIdea: The cheapest edge connecting two different groups can always be placed in some minimum spanning tree.
tags: [graph theory, minimum spanning tree, greedy, disjoint set union]
metadata:
  complexityAssumptions: Processes edges with a comparison sort and uses a disjoint set union with path compression and union by size. E log E and E log V have the same order in a simple graph.
  input: The number of nodes and the edge list of an undirected weighted graph
  output: The edges of a minimum spanning tree and their total weight; a minimum spanning forest if the graph is not connected
  constraints: [The graph must be undirected, Weights may be negative]
  designParadigm: [Greedy]
  applications: [Laying networks and pipelines, Single-linkage clustering, Approximation algorithms]
relationships:
  並查集 Disjoint Set Union: { label: Disjoint Set Union, note: Quickly tells whether two nodes are already connected }
  圖 Graph: { label: Graph, note: Describes connections with nodes and edges }
  prim: { note: Expands step by step from one node; suited to dense graphs }
  merge-sort: { note: The main cost comes from sorting the edges }
  貪婪演算法 Greedy: { label: Greedy, note: An exchange argument proves the local choice correct }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Kruskal's algorithm finds a **minimum spanning tree**: all nodes connected with the lowest total weight and no cycles. It picks edges starting from the cheapest and skips any that would form a cycle.

## Why do we need it?

When connecting many towns with cables, not every two towns need a direct link, as long as the whole is connected. The question is which routes are cheapest.

## What problem does it solve?

In an undirected weighted graph, choose $V-1$ edges that connect all nodes and minimize the total weight.

## A simple example

```mermaid
flowchart LR
  A ---|1| B
  B ---|2| C
  A ---|3| C
  C ---|4| D
  B ---|5| D
```

Take A–B(1) and B–C(2); A–C(3) would form a cycle, so skip it; take C–D(4). The total weight is 7.

## Complexity at a glance

Time $O(E \log E)$, mostly from sorting; space $O(V + E)$.

# Intuition {#intuition level=2}

## An everyday analogy

A group of islands is to be connected by bridges. Each time, build the cheapest remaining bridge, but if two islands can already reach each other, there is no need for another one. The groups of islands gradually merge until they form a whole.

## The obvious approach and its flaw

List all spanning trees and take the minimum. A complete graph has $V^{V-2}$ spanning trees; with 10 nodes that is already one hundred million.

## Arriving at it step by step

1. The final result certainly has no cycle: remove the most expensive edge of a cycle, and everything is still connected at no higher cost.
2. So we only need to decide which edges to keep. Considering cheap edges first is natural.
3. When should an edge not be chosen? When its ends are already connected, adding it only forms a cycle.
4. We need a fast answer to "are these two nodes already connected?" That is the job of a disjoint set union.

## The core design idea

> Sort first, then decide one by one; no decision ever has to be taken back.

## Picture it: a forest gradually merging

| Edge chosen | Groups |
| --- | --- |
| Start | {A} {B} {C} {D} |
| A–B (1) | {A B} {C} {D} |
| B–C (2) | {A B C} {D} |
| C–D (4) | {A B C D} |

# How It Works {#how-it-works level=3}

## The steps

1. Every node forms its own group.
2. Sort all edges by weight in ascending order.
3. Check each edge $(u, v)$ in turn: if its ends are in different groups, choose it and merge the groups.
4. Stop after choosing $V-1$ edges.

## A worked example

| Edge | Weight | Groups of the two ends | Decision | Total |
| :-: | :-: | --- | --- | :-: |
| A–B | 1 | {A} and {B} | Choose | 1 |
| B–C | 2 | {A B} and {C} | Choose | 3 |
| A–C | 3 | Same group | Skip, would form a cycle | 3 |
| C–D | 4 | {A B C} and {D} | Choose, now there are 3 edges | 7 |

## How does a disjoint set union work?

Each group is a tree, and its root represents the group. `find` walks up to the root; `union` attaches one tree under another. Along the way, nodes are pointed directly at higher ancestors (path compression), which makes later lookups fast.

## Pseudocode

```text
KRUSKAL(V, E)
  T ← ∅
  for each v in V
      MAKE-SET(v)
  sort E by weight ascending
  for each edge (u, v, w) in E
      if FIND(u) ≠ FIND(v)
          T ← T ∪ {(u, v, w)}
          UNION(u, v)
  return T
```

# Deep Dive {#deep-dive level=4}

## The cut property

Divide the nodes into two groups (a **cut**). If no chosen edge crosses the cut, then the minimum-weight edge $e$ crossing it can be placed in some minimum spanning tree together with the chosen edges.

**Proof (exchange argument)**: let the minimum spanning tree $T$ contain the chosen edges but not $e$. Adding $e$ to $T$ forms a cycle, and the cycle must contain another edge $f$ crossing the cut. Since $w(e) \le w(f)$, replacing $f$ with $e$ still gives a spanning tree whose total weight does not increase. So it is also a minimum spanning tree, and it contains $e$ and all chosen edges ($f$ crosses the cut, so it is not a chosen edge). ∎

## Proof of correctness

**Invariant**: the set of chosen edges is always contained in some minimum spanning tree.

When $(u, v)$ is chosen, let one side of the cut be the group containing $u$. All chosen edges lie inside groups and do not cross the cut. If any edge crossing the cut were cheaper, its ends would also have been in different groups when it was processed earlier, and it would already have been chosen. So $(u, v)$ is the smallest edge crossing the cut, and by the cut property the invariant is maintained.

## Deriving the complexity

- Sorting: $O(E \log E)$.
- $2E$ calls to `find` and at most $V-1$ calls to `union`: $O((V + E)\,\alpha(V))$, where $\alpha$ is the inverse Ackermann function, at most 4 in practice.
- Sorting is the main cost. In a simple graph $E \le V^2$, so $\log E \le 2\log V$, and it can also be written as $O(E \log V)$.

## Preconditions and edge cases

- If the graph is not connected, the result is a minimum spanning **forest** with fewer than $V-1$ edges.
- If all weights are distinct, the minimum spanning tree is unique; with equal weights there may be several, but their total weight is the same.
- Negative weights are handled correctly, because weights are only compared.
- It does not apply to directed graphs; use the Chu–Liu/Edmonds algorithm.

## Strengths and weaknesses

**Strengths**: simple concept, suited to sparse graphs, almost linear when the edges are already sorted.

**Weaknesses**: all edges must be available and sorted first.

# Implementation {#implementation level=5}

## With a disjoint set union

```cpp
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>

struct Edge { int u, v; long long weight; };

struct DisjointSet {
    std::vector<int> parent, size;
    explicit DisjointSet(int n) : parent(n), size(n, 1) {
        std::iota(parent.begin(), parent.end(), 0);
    }
    int find(int x) {
        while (parent[x] != x) x = parent[x] = parent[parent[x]];  // path compression
        return x;
    }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;                  // already connected
        if (size[a] < size[b]) std::swap(a, b);
        parent[b] = a;                             // attach the smaller under the larger
        size[a] += size[b];
        return true;
    }
};

// Returns the chosen edges; fewer than n - 1 means the graph is not connected
std::vector<Edge> kruskal(int n, std::vector<Edge> edges) {
    std::sort(edges.begin(), edges.end(),
              [](const Edge& a, const Edge& b) { return a.weight < b.weight; });
    DisjointSet groups(n);
    std::vector<Edge> tree;
    for (const Edge& e : edges)
        if (groups.unite(e.u, e.v)) tree.push_back(e);
    return tree;
}
```

```python
def kruskal(n, edges):
    """Nodes are 0..n-1, edges are (u, v, w). Returns (chosen edges, total weight)."""
    parent, size = list(range(n)), [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]      # path compression
            x = parent[x]
        return x

    tree, total = [], 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        a, b = find(u), find(v)
        if a == b:                             # already connected, would form a cycle
            continue
        if size[a] < size[b]:
            a, b = b, a
        parent[b] = a                          # attach the smaller under the larger
        size[a] += size[b]
        tree.append((u, v, w))
        total += w
    return tree, total
```

```javascript
// Nodes are 0..n-1, edges are [u, v, w]
function kruskal(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i)
  const size = Array(n).fill(1)
  const find = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]]   // path compression
    return x
  }
  const tree = []
  let total = 0
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    let a = find(u), b = find(v)
    if (a === b) continue                                       // already connected, would form a cycle
    if (size[a] < size[b]) [a, b] = [b, a]
    parent[b] = a                                               // attach the smaller under the larger
    size[a] += size[b]
    tree.push([u, v, w])
    total += w
  }
  return { tree, total }
}
```

## Input and output

```python
A, B, C, D = range(4)
edges = [(A, B, 1), (B, C, 2), (A, C, 3), (C, D, 4), (B, D, 5)]
print(kruskal(4, edges))   # ([(0, 1, 1), (1, 2, 2), (2, 3, 4)], 7)
```

## Common mistakes

1. **Comparing nodes instead of roots.** Compare `find(u)` with `find(v)`.
2. **Merging by directly setting `parent[u] = v`.** You must connect the two roots, or groups are torn apart.
3. **Forgetting to check connectivity.** With fewer than $V-1$ edges it is not a spanning tree.
4. **Treating a minimum spanning tree as shortest paths.** The path between two nodes in the tree is not necessarily the shortest.

# Beyond {#beyond level=6}

## Practical applications

Planning cables and water pipes; stopping early at $k$ groups gives **single-linkage clustering**; it is also the first step of a 2-approximation for the traveling salesman problem when the triangle inequality holds.

## When to use it

The graph is fairly sparse, an edge list is readily available, or the edges are already sorted.

## When not to use it

For very dense graphs, or when edges must be computed on the fly, consider [[prim|Prim]].

## Compared with similar algorithms

| | Kruskal | Prim |
| --- | --- | --- |
| How it grows | Many trees gradually merge | One tree gradually grows |
| Core structure | Sorting and disjoint set union | Priority queue |
| Time | $O(E \log E)$ | $O(E \log V)$ or $O(V^2)$ |
| Suited to | Sparse graphs | Dense graphs (array version) |

## Variants and improvements

- **Borůvka's algorithm**: in each round, all groups choose their cheapest outgoing edge at the same time; suited to parallelization.
- **Maximum spanning tree**: sort in descending order instead.
- **Filter-Kruskal**: uses partitioning similar to quick sort to avoid sorting edges that are not needed.

## What to read next

Read [[prim|Prim's Algorithm]]: the same cut property leads to a completely different program.
