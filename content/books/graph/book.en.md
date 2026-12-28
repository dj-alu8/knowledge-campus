---
id: graph
summary: "Nodes stand for things and edges for relationships. An adjacency list saves space, an adjacency matrix answers faster, and density decides which to pick."
coreIdea: "Care only about who is connected to whom, and leave out every other detail."
tags: ["nodes and edges","adjacency list","adjacency matrix"]
metadata:
  complexityAssumptions: "For an adjacency list. An adjacency matrix needs O(V²). V is the number of nodes and E the number of edges."
  constraints: ["An adjacency list must scan neighbours to test for an edge","An adjacency matrix wastes space on sparse graphs"]
  applications: ["Roads and flight routes","Social networks","Links between web pages","Dependencies between tasks"]
relationships:
  dynamic-array: { note: "An adjacency list is an array of arrays" }
  bfs: { note: "Explores a graph from near to far" }
  dfs: { note: "Follows one path to its end before backing up" }
  dijkstra: { note: "Finds shortest paths in a weighted graph" }
  union-find: { note: "A lighter tool when only connectivity matters" }
  driving-side: { note: Countries are vertices and borders are edges }
  epidemic-sir: { note: Epidemics spread along a network of contacts }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A graph consists of **nodes** (vertices) and **edges**. Nodes are things, and an edge says that two things are related. It is not a statistical chart, and it does not matter where nodes are drawn, only who is connected to whom.

```mermaid
flowchart LR
  A((A)) --- B((B))
  A --- C((C))
  B --- C
  B --- D((D))
```

## Common kinds

| Kind | Meaning | Example |
| --- | --- | --- |
| Undirected | The relation goes both ways | Being friends |
| Directed | The relation has a direction | Following, web links |
| Weighted | Every edge has a number | Road lengths |

## Two ways to store it

| | Adjacency list | Adjacency matrix |
| --- | --- | --- |
| Space | $O(V + E)$ | $O(V^2)$ |
| Are $u$ and $v$ connected? | $O(\deg u)$ | $O(1)$ |
| List the neighbours of $u$ | $O(\deg u)$ | $O(V)$ |

$\deg u$ is the number of neighbours of $u$.

# Intuition {#intuition level=2}

## An everyday analogy

A metro map removes the real curves, distances and terrain and keeps only stations and lines. Because of that, you can see at a glance where to change trains. A graph is this habit of keeping only the relationships.

## Seeing the graph

Many problems do not look like graphs at first:

- **A maze**: every cell is a node, with an edge between adjacent open cells.
- **Course planning**: courses are nodes, and "must be taken before" is a directed edge.
- **A puzzle cube**: every state is a node, and one turn is an edge.

Once you recognize the graph, known algorithms apply directly.

# How It Works {#how-it-works level=3}

## Adjacency list

Store a list of neighbours for each node. The picture above becomes:

| Node | Neighbours |
| :-: | --- |
| A | B, C |
| B | A, C, D |
| C | A, B |
| D | B |

In an undirected graph every edge appears twice, so the lists hold $2E$ entries in total.

## Adjacency matrix

Use a $V \times V$ table with 1 for an edge and 0 for none:

| | A | B | C | D |
| :-: | :-: | :-: | :-: | :-: |
| **A** | 0 | 1 | 1 | 0 |
| **B** | 1 | 0 | 1 | 1 |
| **C** | 1 | 1 | 0 | 0 |
| **D** | 0 | 1 | 0 | 0 |

The matrix of an undirected graph is symmetric. For a weighted graph, replace 1 with the weight and use $\infty$ where there is no edge.

## Which one to choose?

- A hundred million users with a few hundred friends each: a matrix would need $10^{16}$ cells, which is impossible, so use lists.
- A few hundred nodes, nearly all connected, or constant queries for arbitrary pairs: a matrix is simple and fast. [[floyd-warshall|Floyd-Warshall]] computes directly on one.

# Deep Dive {#deep-dive level=4}

## Some basic facts

**Handshake lemma**: in an undirected graph the degrees add up to $2E$, because each edge contributes 1 to each of its two ends. It follows that the number of nodes with odd degree is even.

**Range of edges**: an undirected graph without self-loops or repeated edges has at most $\frac{V(V-1)}{2}$ edges. Near that limit it is **dense**; near $V$ it is **sparse**. Large real-world graphs are almost always sparse.

**Trees**: a connected undirected graph without cycles is a tree, with exactly $V - 1$ edges. Remove one and it falls apart; add one and a cycle appears.

## Why is a traversal O(V + E)?

With adjacency lists, each node is processed once and looks only at its own neighbours. All the lists together hold $2E$ entries, so the total is $O(V + E)$. With a matrix, each node scans an entire row, giving $O(V^2)$ however few edges there are.

# Implementation {#implementation level=5}

## Building a graph and converting it

```python
def adjacency_list(nodes, edges, directed=False):
    adj = {n: [] for n in nodes}     # isolated nodes get an empty list too
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)
    return adj

def to_matrix(adj):
    nodes = list(adj)
    at = {n: i for i, n in enumerate(nodes)}
    m = [[0] * len(nodes) for _ in nodes]
    for u in nodes:
        for v in adj[u]:
            m[at[u]][at[v]] = 1
    return m

def edge_count(adj):
    """Edges of an undirected graph: half the sum of degrees"""
    return sum(len(v) for v in adj.values()) // 2
```

```javascript
function adjacencyList(nodes, edges, directed = false) {
  const adj = new Map(nodes.map((n) => [n, []]))   // isolated nodes get an empty list too
  for (const [u, v] of edges) {
    adj.get(u).push(v)
    if (!directed) adj.get(v).push(u)
  }
  return adj
}

function toMatrix(adj) {
  const nodes = [...adj.keys()]
  return nodes.map((u) => nodes.map((v) => (adj.get(u).includes(v) ? 1 : 0)))
}

// edges of an undirected graph: half the sum of degrees
function edgeCount(adj) {
  return [...adj.values()].reduce((sum, list) => sum + list.length, 0) / 2
}
```

## Common mistakes

1. **Adding only one direction in an undirected graph.** Each edge goes in twice.
2. **Forgetting nodes without any edges.** They never appear in an edge list, so provide the node list separately.
3. **Not recording visited nodes during a traversal.** A graph may contain cycles, and you would go round forever.

# Beyond {#beyond level=6}

## What to read next

| You want to know | Read |
| --- | --- |
| The fewest steps to get there | [[bfs|Breadth-first search]] |
| Whether there is a cycle, or what is reachable | [[dfs|Depth-first search]] |
| Shortest paths with weights | [[dijkstra|Dijkstra]], [[bellman-ford|Bellman-Ford]] |
| One target, while visiting fewer nodes | [[a-star-search|A* search]] |
| The cheapest way to connect everything | [[kruskal|Kruskal]], [[prim|Prim]] |
| Groups that can all reach each other | [[tarjan-scc|Tarjan SCC]] |

## Other representations

- **Edge list**: just a list of $(u, v, w)$, which suits Kruskal because it sorts all edges.
- **Implicit graph**: store no edges in advance and compute neighbours when needed, as with mazes and game positions.
