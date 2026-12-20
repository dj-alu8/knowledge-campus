---
id: bfs
summary: Visit nodes layer by layer from a starting point. The first time a node is seen, it has been reached over the fewest edges.
coreIdea: A first-in, first-out queue guarantees that closer nodes are always processed first.
tags: [graph theory, traversal, queue, unweighted shortest path]
metadata:
  complexityAssumptions: Uses adjacency lists and visits only what is reachable from a single source. In the best case the source has no neighbors and only the initialization cost remains. Space excludes the graph itself.
  input: A graph G = (V, E) and a source s
  output: The fewest edges from the source to every reachable node
  constraints: [The shortest path property only holds when all edges cost the same]
  designParadigm: [Graph traversal]
  applications: [Shortest path in a maze, Distance in social networks, Web crawlers, State space search]
relationships:
  佇列 Queue: { label: Queue, note: First-in first-out order is the key to correctness }
  圖 Graph: { label: Graph, note: Describes connections with nodes and edges }
  dfs: { note: Goes all the way down before turning back; good for exploring structure }
  dijkstra: { note: Extends the same idea of expansion to nonnegative weights }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Breadth-first search (BFS) starts from a source, visits all nodes at distance 1, then all nodes at distance 2, and so on.

## Why do we need it?

When every step costs the same, the first time it reaches a node it has taken a path with the **fewest steps**.

## What problem does it solve?

Visiting every reachable node, and finding shortest paths in unweighted graphs.

## A simple example

```mermaid
flowchart LR
  A --- B
  A --- C
  B --- D
  C --- D
  D --- E
```

Starting from A: layer 0 is A, layer 1 is B and C, layer 2 is D, layer 3 is E.

## Complexity at a glance

Time $O(V + E)$; extra space $O(V)$.

# Intuition {#intuition level=2}

## An everyday analogy

Drop a stone into a pond and the ripples spread in rings. A spot 1 meter from the center is always reached before a spot 2 meters away.

## The obvious approach and its flaw

We could list every path from the source to the target and take the shortest. But the number of paths can grow exponentially, and with cycles there may even be infinitely many.

## Arriving at it step by step

1. Nodes at distance 1 are easy: the neighbors of the source.
2. Nodes at distance 2 are those neighbors of distance-1 nodes that **have not been seen yet**.
3. So if we process nodes in the order they were discovered, we naturally go from near to far.
4. "First discovered, first processed" is exactly a queue.

## The core design idea

> Make the processing order match the distance order, and first seen means shortest.

## Picture it: two layers in the queue

| Moment | Queue | Distances |
| --- | --- | --- |
| Start | A | 0 |
| After processing A | B C | 1 1 |
| After processing B | C D | 1 2 |
| After processing C | D | 2 |

At any moment, the distances in the queue go from small to large and differ by at most 1.

# How It Works {#how-it-works level=3}

## The steps

1. Let $dist[s] = 0$ and put $s$ into the queue.
2. Take the node $u$ at the front of the queue.
3. For every neighbor $v$ not yet discovered, let $dist[v] = dist[u] + 1$, **mark it immediately** and put it into the queue.
4. Repeat until the queue is empty.

## A worked example

| Taken | Neighbors checked | Decision | Queue |
| :-: | --- | --- | --- |
| A | B, C | Both new, distance 1 | B C |
| B | A, D | A already discovered; D at distance 2 | C D |
| C | A, D | Both already discovered, skip | D |
| D | B, C, E | E at distance 3 | E |
| E | D | Already discovered | Empty |

## Pseudocode

```text
BFS(G, s)
  for each v in V
      dist[v] ← ∞
  dist[s] ← 0
  Q ← {s}
  while Q is not empty
      u ← DEQUEUE(Q)
      for each neighbor v of u
          if dist[v] = ∞
              dist[v] ← dist[u] + 1
              ENQUEUE(Q, v)
  return dist
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

Let $\delta(v)$ be the fewest edges from $s$ to $v$.

**Lemma**: the distances in the queue are in nondecreasing order, and the largest and smallest differ by at most 1. At the start there is only $s$, so it holds. When a node at distance $d$ is taken out, only nodes at distance $d+1$ are added at the back, so the property is preserved.

**Theorem**: when BFS ends, $dist[v] = \delta(v)$. We use induction on $\delta$. For $\delta = 0$ there is only $s$. Assume every node with $\delta = k$ is correct. Let $\delta(v) = k+1$. Then its predecessor $u$ on some shortest path satisfies $\delta(u) = k$, and $dist[u] = k$. When $u$ is processed, either $v$ has not been discovered and receives $k+1$, or it was discovered by a node processed earlier and its distance is at most $k+1$. Since $dist[v]$ is the length of an actual path, it cannot be less than $\delta(v)$, so it is exactly $k+1$.

## Deriving the time complexity

Each node enters and leaves the queue at most once, $O(V)$ in total. When a node leaves the queue, its adjacency list is checked once; the total length of all adjacency lists is $E$ for a directed graph and $2E$ for an undirected one. Together that is $O(V + E)$. With an adjacency matrix, each node requires checking $V$ cells, so the time becomes $O(V^2)$.

## Space complexity

The distance table and the queue are $O(V)$ each. In a star graph all the leaves are in the queue at the same time, so this upper bound does occur.

## Preconditions and edge cases

- When edges have different weights, the fewest edges is not the lowest cost.
- In a disconnected graph, only the part containing the source is visited. To visit everything, restart from each undiscovered node.
- Self-loops and parallel edges are ignored because their endpoint is already discovered.

## Strengths and weaknesses

**Strengths**: unweighted shortest paths, simple, always finds the nearest solution.

**Weaknesses**: with a lot of branching, the queue can take a great deal of memory.

# Implementation {#implementation level=5}

## Computing distances

```cpp
#include <queue>
#include <vector>

// Returns the fewest edges to every node; -1 if unreachable
std::vector<int> bfs(const std::vector<std::vector<int>>& graph, int source) {
    std::vector<int> dist(graph.size(), -1);
    std::queue<int> q;
    dist[source] = 0;
    q.push(source);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : graph[u]) {
            if (dist[v] != -1) continue;   // already discovered
            dist[v] = dist[u] + 1;         // mark when entering the queue
            q.push(v);
        }
    }
    return dist;
}
```

```python
from collections import deque


def bfs(graph, source):
    """Returns {node: fewest edges}, reachable nodes only."""
    dist = {source: 0}
    queue = deque([source])
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if v not in dist:              # not discovered yet
                dist[v] = dist[u] + 1      # mark when entering the queue
                queue.append(v)
    return dist
```

```javascript
// Returns Map(node → fewest edges), reachable nodes only
function bfs(graph, source) {
  const dist = new Map([[source, 0]])
  const queue = [source]
  for (let head = 0; head < queue.length; head++) {  // move an index to avoid the cost of shift()
    const u = queue[head]
    for (const v of graph[u]) {
      if (dist.has(v)) continue                      // already discovered
      dist.set(v, dist.get(u) + 1)                   // mark when entering the queue
      queue.push(v)
    }
  }
  return dist
}
```

## Input and output

```python
graph = {"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "D"],
         "D": ["B", "C", "E"], "E": ["D"]}
print(bfs(graph, "A"))   # {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 3}
```

To recover the paths, also record which node discovered each node, then walk back from the target.

## Common mistakes

1. **Marking only when a node leaves the queue.** The same node may be put into the queue many times. Mark it when it **enters** the queue.
2. **Using it on weighted graphs.** Use [[dijkstra|Dijkstra]] instead.
3. **Using `list.pop(0)` in Python.** Each call moves $O(n)$ elements; use `deque`.
4. **Forgetting about cycles.** Without marking discovered nodes, the loop never ends.

# Beyond {#beyond level=6}

## Practical applications

Grid mazes, degrees of separation in social networks, crawlers that start from a home page, the fewest moves in sliding puzzles, and reachability analysis in garbage collection.

## When to use it

Every step costs the same and you need the fewest steps; or the target is probably close to the source.

## When not to use it

Edges have different weights; or the graph is very wide and the target is deep, so memory runs out.

## Compared with similar algorithms

| Algorithm | Pending structure | Order | Shortest path |
| --- | --- | --- | --- |
| BFS | Queue | Near to far | Unweighted graphs |
| DFS | Stack | All the way down | Not guaranteed |
| Dijkstra | Priority queue | By accumulated cost | Nonnegative weights |

## Variants and improvements

- **Multi-source BFS**: start with several sources to find each node's distance to its nearest source.
- **Bidirectional BFS**: search from both ends at once, which usually visits far fewer nodes.
- **0-1 BFS**: uses a double-ended queue when weights are 0 or 1.

## What to read next

Read [[dfs|Depth-First Search]] to compare the two traversal orders, or [[dijkstra|Dijkstra]] to handle weighted graphs.
