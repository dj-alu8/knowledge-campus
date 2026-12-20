---
id: dfs
summary: Follow one path to its end, then back up to the last junction. The order in which nodes are entered and left reveals the structure of the graph.
coreIdea: Explore one branch completely before moving on to the next.
tags: [graph theory, traversal, stack, recursion, cycle detection]
metadata:
  complexityAssumptions: Uses adjacency lists and traverses the whole graph. The best case is a graph without any edges. Space excludes the graph itself; the worst case is a call stack of depth V.
  input: A graph G = (V, E)
  output: The visiting order; can be extended to cycle detection, topological sorting and more
  constraints: [Does not guarantee shortest paths, The recursive version is limited by the call stack depth]
  designParadigm: [Graph traversal, Backtracking]
  applications: [Cycle detection, Topological sorting, Connected components, Mazes and combinatorial search]
relationships:
  recursion: { note: Recursion is the most natural way to write it }
  圖 Graph: { label: Graph, note: Describes connections with nodes and edges }
  bfs: { note: Expands layer by layer and finds unweighted shortest paths }
  tarjan-scc: { note: Finds all strongly connected components in a single DFS }
  拓撲排序 Topological Sort: { label: Topological Sort, note: The reversed finishing order is a topological order }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Depth-first search (DFS) picks a neighbor and follows it until there are no new nodes, then backs up to the last node that still has other choices.

## Why do we need it?

It remembers "the path walked so far", so it can answer structural questions: Is there a cycle? Which tasks must come first? How many pieces does the graph have?

## What problem does it solve?

Visiting every reachable node, and using the order of entering and leaving to analyze the structure of the graph.

## A simple example

```mermaid
flowchart TD
  A --> B
  A --> C
  B --> D
  C --> D
```

Choosing neighbors in alphabetical order: A → B → D, back to B, back to A, then C. D has already been visited, so we are done. The visiting order is A, B, D, C.

## Complexity at a glance

Traversing the whole graph takes $O(V + E)$; extra space $O(V)$.

# Intuition {#intuition level=2}

## An everyday analogy

Walking through a maze, you unroll a thread behind you. At each junction you pick a path you have not taken; at a dead end you follow the thread back to the last junction. The length of the thread is your current depth.

## The obvious approach and its flaw

Wandering at random may take you in circles or miss a corner. You need two things: **marks** on the places you have been, and a memory of **how to get back**.

## Arriving at it step by step

1. To avoid going in circles, mark every visited node.
2. To get back, remember the way you came, and leave the most recently entered node first.
3. Last in, first out is a stack, and function calls already form a stack.
4. So "visit a node" means "mark it, then visit every unmarked neighbor".

## The core design idea

> When we leave a node, every new node reachable beyond it has already been dealt with.

This moment of "finishing" is the basis of topological sorting and other applications.

## Picture it: entering and leaving

| Node | Enter | Leave |
| :-: | :-: | :-: |
| A | 1 | 8 |
| B | 2 | 5 |
| D | 3 | 4 |
| C | 6 | 7 |

The intervals behave like parentheses, either fully nested or fully separate: `A( B( D( ) ) C( ) )`.

# How It Works {#how-it-works level=3}

## The steps

1. Mark the current node and process it.
2. Look at each neighbor in turn; if it is unmarked, visit it recursively.
3. After all neighbors have been looked at, return to the previous level.
4. To cover a disconnected graph, repeat this for every unmarked node.

## A worked example

| Call stack | Action | Visiting order |
| --- | --- | --- |
| A | Enter A, choose B | A |
| A B | Enter B, choose D | A B |
| A B D | D has no outgoing edges, return | A B D |
| A B | B has no other neighbors, return | A B D |
| A C | Enter C, D is already marked | A B D C |
| (empty) | All done | A B D C |

## Pseudocode

```text
DFS(G)
  for each u in V
      if u is not visited
          VISIT(u)

VISIT(u)
  mark u as visited
  for each neighbor v of u
      if v is not visited
          VISIT(v)
  ▷ this is the moment u is "finished"
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Every node reachable from $s$ is visited.** By contradiction: suppose $v$ is reachable but not visited. Take a path from $s$ to $v$, let $y$ be the first unvisited node on it and $x$ the node before it. $x$ was visited, so the algorithm checked the edge $(x, y)$. If $y$ was unmarked at that time, it would have been visited, a contradiction.

**It always stops.** Each node is marked only once, so there are at most $V$ recursive calls.

## Deriving the time complexity

Each node is entered once and its adjacency list is scanned once. The total is $O(V + E)$.

## Space complexity

The marks take $O(V)$, and the call stack is at most $O(V)$ deep (for example, on a chain).

## Edge types and cycle detection

In a directed graph, label nodes with three states: unvisited, in progress (still on the stack) and finished.

- Reaching a node **in progress**: this is a **back edge**, so there is a cycle.
- Reaching a **finished** node: not a cycle, just another way to get there.

**Theorem**: a directed graph has a cycle if and only if DFS meets a back edge. If there is a cycle, let $v$ be the first node on it to be entered. Before $v$ finishes, all other nodes on the cycle are visited, including the one that points back to $v$, and at that time $v$ is still in progress. In the other direction, the back edge together with the path on the stack directly forms a cycle.

## Edge cases

- When detecting cycles in an undirected graph, you must ignore the edge you just came along.
- The visiting order depends on the order of the neighbors, so the answer may not be unique.
- Paths found by DFS are **not guaranteed to be shortest**.

## Strengths and weaknesses

**Strengths**: short code, path information is naturally kept on the stack, saves memory on narrow, deep graphs.

**Weaknesses**: no shortest path guarantee, recursion may overflow, and in an infinitely deep state space it may never come back.

# Implementation {#implementation level=5}

## Visiting order

```cpp
#include <vector>

void visit(const std::vector<std::vector<int>>& graph, int u,
           std::vector<bool>& seen, std::vector<int>& order) {
    seen[u] = true;
    order.push_back(u);
    for (int v : graph[u])
        if (!seen[v]) visit(graph, v, seen, order);
}

std::vector<int> dfs(const std::vector<std::vector<int>>& graph) {
    std::vector<bool> seen(graph.size(), false);
    std::vector<int> order;
    for (int u = 0; u < static_cast<int>(graph.size()); ++u)  // cover disconnected parts
        if (!seen[u]) visit(graph, u, seen, order);
    return order;
}
```

```python
def dfs(graph):
    seen, order = set(), []

    def visit(u):
        seen.add(u)
        order.append(u)
        for v in graph[u]:
            if v not in seen:
                visit(v)

    for u in graph:                  # cover disconnected parts
        if u not in seen:
            visit(u)
    return order
```

```javascript
function dfs(graph) {
  const seen = new Set()
  const order = []
  function visit(u) {
    seen.add(u)
    order.push(u)
    for (const v of graph[u]) {
      if (!seen.has(v)) visit(v)
    }
  }
  for (const u of Object.keys(graph)) {   // cover disconnected parts
    if (!seen.has(u)) visit(u)
  }
  return order
}
```

## Application: detecting cycles in a directed graph

```cpp
#include <vector>

// state: 0 unvisited, 1 in progress, 2 finished
bool findsCycle(const std::vector<std::vector<int>>& graph, int u, std::vector<int>& state) {
    state[u] = 1;
    for (int v : graph[u]) {
        if (state[v] == 1) return true;                        // back edge
        if (state[v] == 0 && findsCycle(graph, v, state)) return true;
    }
    state[u] = 2;
    return false;
}

bool hasCycle(const std::vector<std::vector<int>>& graph) {
    std::vector<int> state(graph.size(), 0);
    for (int u = 0; u < static_cast<int>(graph.size()); ++u)
        if (state[u] == 0 && findsCycle(graph, u, state)) return true;
    return false;
}
```

```python
def has_cycle(graph):
    state = {u: 0 for u in graph}         # 0 unvisited, 1 in progress, 2 finished

    def visit(u):
        state[u] = 1
        for v in graph[u]:
            if state[v] == 1:             # back edge
                return True
            if state[v] == 0 and visit(v):
                return True
        state[u] = 2
        return False

    return any(state[u] == 0 and visit(u) for u in graph)
```

```javascript
function hasCycle(graph) {
  const state = {}                        // undefined unvisited, 1 in progress, 2 finished
  function visit(u) {
    state[u] = 1
    for (const v of graph[u]) {
      if (state[v] === 1) return true     // back edge
      if (!state[v] && visit(v)) return true
    }
    state[u] = 2
    return false
  }
  return Object.keys(graph).some((u) => !state[u] && visit(u))
}
```

## Input and output

```python
graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}
print(dfs(graph))         # ['A', 'B', 'D', 'C']
print(has_cycle(graph))   # False
```

## Common mistakes

1. **Using only two states to detect cycles in a directed graph.** In the example, C → D points to a finished node and is not a cycle. "In progress" and "finished" must be told apart.
2. **Treating a path found by DFS as a shortest path.** Use [[bfs|BFS]] instead.
3. **Using recursion on large graphs.** The depth may exceed the stack limit; switch to a stack you manage yourself.
4. **Starting from a single node only.** Disconnected parts are missed.

# Beyond {#beyond level=6}

## Practical applications

Package managers checking for circular dependencies, build systems deciding the compilation order, compilers analyzing control flow, and backtracking searches such as Sudoku and the eight queens.

## When to use it

You need structural information such as cycles, a topological order or connected components, or you want to enumerate all possibilities.

## When not to use it

You need the fewest steps, or branches may be infinitely deep.

## Compared with similar algorithms

| | BFS | DFS |
| --- | --- | --- |
| Data structure | Queue | Stack or recursion |
| Order | Near to far | All the way down |
| Unweighted shortest paths | Yes | No |
| Memory depends on | Width of the graph | Depth of the graph |
| Typical uses | Fewest steps | Cycles, topological sort, backtracking |

## Variants and improvements

- **Iterative deepening DFS**: limit the depth and relax it gradually, combining the low memory of DFS with the fewest-steps property of BFS.
- **Backtracking**: restore the state when leaving a node; used to enumerate combinations.
- **[[tarjan-scc|Tarjan's algorithm]]**: records the earliest node that can be reached back to, finding strongly connected components in linear time.

## What to read next

If the call stack is still unfamiliar, read [[recursion|Recursion]] first; then read [[bfs|Breadth-First Search]] to compare.
