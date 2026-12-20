---
id: tarjan-scc
summary: Find every group of nodes in a directed graph that can all reach one another. A single depth-first search, one stack and one number, low, are enough to find where each group ends.
coreIdea: If nothing in a node's subtree can get back to an earlier node, that node is the entrance of a strongly connected component.
tags: [graph theory, strongly connected components, SCC, DFS, low-link, condensation]
metadata:
  complexityAssumptions: Uses adjacency lists, and whether a node is on the stack can be checked in O(1). The best case is a graph without any edges. Space excludes the graph itself and includes the call stack.
  input: A directed graph G = (V, E)
  output: All strongly connected components, in reverse topological order of the condensed graph
  constraints: [Only applies to directed graphs, The recursive version is limited by the call stack depth]
  designParadigm: [Graph traversal, Depth-first search]
  applications: [Analyzing circular dependencies, Condensing a graph into a DAG, 2-SAT, Control flow analysis]
relationships:
  dfs: { note: The whole algorithm is a single DFS plus low values and a stack }
  recursion: { note: Low values are carried back to the caller as the recursion returns }
  Kosaraju 演算法 Kosaraju's Algorithm: { label: Kosaraju's Algorithm, note: 'Uses two DFS passes; easier to understand, but needs the reversed graph' }
  拓撲排序 Topological Sort: { label: Topological Sort, note: Components come out in reverse topological order of the condensed graph }
  2-SAT: { note: There is no solution when a variable and its negation are in the same component }
---

# Quick Insight {#quick-insight level=1}

## What is it?

In a directed graph, if A can reach B and B can get back to A, the two are **strongly connected**. A largest possible group of nodes that are all strongly connected to one another is called a **strongly connected component** (SCC).

Tarjan's algorithm finds all strongly connected components with a single depth-first search.

## Why do we need it?

Things that depend on one another must be handled together. Once these groups are found and each is shrunk to a single node, the remaining graph has no cycles, which makes many problems simpler.

## What problem does it solve?

Assigning every node of a directed graph to exactly one strongly connected component.

## A simple example

```mermaid
flowchart LR
  F --> A
  F --> E
  A --> B
  B --> C
  C --> A
  B --> D
  A --> E
  D --> E
  E --> D
```

- A, B and C form a loop, so they are one component.
- D and E point to each other, so they are one component.
- Nobody can get back to F, so F is a component by itself.

## Complexity at a glance

Time $O(V + E)$, extra space $O(V)$.

# Intuition {#intuition level=2}

## An everyday analogy

You explore a city of one-way streets and give every new junction a serial number. While exploring, keep one question in mind: going on from here, **what is the earliest junction I can get back to?**

If you set out from junction 5 and no route ever leads back to anything before 5, then junction 5 is the entrance of a district. Every junction discovered after it and not yet assigned belongs to that district.

## The obvious approach and its flaw

Search once from every node to find everything it can reach, then look for pairs that can reach each other.

That takes $V$ traversals and $O(V(V + E))$ time. Large parts of the graph are walked again and again, although a single traversal already contains enough information.

## Arriving at it step by step

1. [[dfs|DFS]] meets edges that point back to a node "in progress", which means there is a cycle. The nodes on a cycle are certainly in the same component.
2. Several cycles may overlap, so we need to know not only whether there is a cycle but **how far back we can get**.
3. Give each node an entry number `index`, and let `low` record an earlier number that its subtree can connect back to.
4. If `low` equals the node's own `index`, nothing earlier can be reached, and the node is the entrance of a component, called its **root**.
5. We also need to know who belongs to the component. Push visited nodes onto a stack in order; on meeting a root, pop from the top down to the root, and that is the whole component.

## The core design idea

> Every strongly connected component is one connected piece of the DFS tree. Find the highest point of the piece, and you can cut the whole piece off.

## Picture it: two stacks

What is easily confused is that there are two different stacks here:

| | Call stack | Component stack |
| --- | --- | --- |
| What it holds | Nodes on the current path | Nodes visited but not yet assigned |
| When they leave | When the node has been processed | All at once, when the component's root is found |

A node may already have returned and still be on the component stack, because its component is not complete yet.

# How It Works {#how-it-works level=3}

## The steps

1. Enter node $v$: set both `index[v]` and `low[v]` to the next serial number and push $v$ onto the stack.
2. Look at each edge $v \to w$:
   - $w$ has not been visited: visit $w$ recursively, then `low[v] = min(low[v], low[w])`.
   - $w$ is still on the stack: `low[v] = min(low[v], index[w])`.
   - $w$ is no longer on the stack: it belongs to a finished component, ignore it.
3. After all edges have been looked at, if `low[v] == index[v]`, pop nodes from the stack until $v$ is popped. These nodes form one component.
4. Repeat the steps above for every node not yet visited.

## A worked example

Using the earlier graph, with neighbors in alphabetical order.

| Action | index / low | Component stack |
| --- | --- | --- |
| Enter A | A 0/0 | A |
| Enter B | B 1/1 | A B |
| Enter C | C 2/2 | A B C |
| C → A, A is on the stack | C 2/**0** | A B C |
| C finishes, B takes its low | B 1/**0** | A B C |
| Enter D | D 3/3 | A B C D |
| Enter E | E 4/4 | A B C D E |
| E → D, D is on the stack | E 4/**3** | A B C D E |
| E finishes, D's low is still 3 | D 3/3 | A B C D E |
| D is a root, **pop {E, D}** | — | A B C |
| B finishes, A's low is still 0 | A 0/0 | A B C |
| A → E, E is not on the stack, ignore | A 0/0 | A B C |
| A is a root, **pop {C, B, A}** | — | (empty) |
| Enter F | F 5/5 | F |
| F → A, F → E, neither is on the stack | F 5/5 | F |
| F is a root, **pop {F}** | — | (empty) |

How the component stack changes after E finishes:

```diagram-array
A B C *D* *E* | D's low equals its index: pop down to D
A B C +D+ +E+ | The first component is complete
*A* *B* *C* | A's low equals its index: pop down to A
```

## Pseudocode

```text
TARJAN(G)
  counter ← 0;  S ← empty stack
  for each v in V
      if index[v] is undefined
          VISIT(v)

VISIT(v)
  index[v] ← low[v] ← counter;  counter ← counter + 1
  push v onto S
  for each edge (v, w)
      if index[w] is undefined
          VISIT(w)
          low[v] ← min(low[v], low[w])
      else if w is on S
          low[v] ← min(low[v], index[w])
  if low[v] = index[v]              ▷ v is the root of a component
      pop nodes from S up to and including v
      output them as one component
```

# Deep Dive {#deep-dive level=4}

Below, the node of a component that is **entered first** is called its root.

## Proof of correctness

**Property 1: the nodes of a component $C$ all lie in the subtree of its root $r$ and form one connected piece.**
When $r$ is entered, no other node of $C$ has been visited, and all of them can be reached from $r$ using only nodes of $C$ (a path between two nodes of $C$ never leaves $C$). So they are all visited before $r$ finishes and become descendants of $r$. If $u$ lies on the tree path from $r$ to some $v \in C$, then $r$ can reach $u$, $u$ can reach $v$, and $v$ can get back to $r$, so $u$ is in $C$ as well.

**Invariant: a node is on the stack if and only if it has been visited and the root of its component has not finished.**
We use induction over the order in which nodes finish: assuming every node that finished earlier was judged correctly, we show that the next one to finish, $v$, is judged correctly too.

**Property 2: `low[v]` is always the number of some node in the component of $v$.**
Consider the moment an edge $u \to w$ is used while $w$ is on the stack. By the invariant, the root $r_w$ of $w$ has not finished, so $r_w$ is on the current call path and can reach $u$. Then $r_w \to \dots \to u \to w \to \dots \to r_w$ is a cycle, and $u$ and $w$ belong to the same component.

This also holds for values passed back by children. If the child $w$ is not a root, it is in the same component as its parent $v$ (property 1). If $w$ is a root, then `low[w] = index[w] > index[v]`, and taking the minimum does not change `low[v]`.

**If $v$ is a root, then `low[v] = index[v]`.**
The root has the smallest number in its component, so by property 2, `low[v]` cannot be smaller.

**If $v$ is not a root, then `low[v] < index[v]`.**
Let $r$ be its root. $v$ can reach $r$, and $r$ is not in the subtree of $v$, so the path has a first edge $x \to y$ that leaves the subtree. Both $x$ and $y$ are in the same component as $v$.

- When this edge is looked at, $y$ must already have been visited; otherwise it would become a child of $x$ and stay inside the subtree.
- $y$ was visited before $v$ finished and is not a descendant of $v$, so `index[y] < index[v]`.
- $r$ is an ancestor of $v$ and has not finished, so $y$ is still on the stack, and `low[x]` is updated to a value not larger than `index[y]`.

The tree path from $x$ to $v$ lies entirely within the same component, so this value is passed all the way back, and `low[v] ≤ index[y] < index[v]`.

**The popped nodes are exactly one component.**
When a root $v$ finishes, the nodes on the stack from $v$ to the top are those in the subtree of $v$ that have not been popped. All other roots in the subtree have finished and their components have been popped, so every remaining node has $v$ as its root. The invariant therefore continues to hold. $\blacksquare$

## Deriving the time complexity

Each node is entered once, each edge is looked at once, and each node is pushed and popped once. With a boolean array, checking whether a node is on the stack takes $O(1)$, so the total time is $O(V + E)$.

If we scanned the stack to check whether a node is on it, each check could take up to $O(V)$ and the time would no longer be linear.

## Space complexity

`index`, `low`, the on-stack marks and the component stack are all $O(V)$, and the call stack is at most $O(V)$ deep.

## Output order

If there is an edge from component $X$ to another component $Y$, then $Y$ is always output **before** $X$.

- If $X$ is entered first: the nodes of $Y$ can be reached from the root of $X$, and there is no way back from $Y$ to $X$, so $Y$ is completely processed before the root of $X$ finishes.
- If $Y$ is entered first: $Y$ cannot reach $X$, so $X$ has not started when $Y$ finishes.

The output order is therefore a **reverse topological order** of the condensed graph. The example outputs {D, E}, {A, B, C}, {F}; reversed, this is F → {A, B, C} → {D, E}.

## Edge cases

- No edges: every node is its own component.
- A node pointing to itself (a self-loop): the grouping is unaffected, but a single-node component now **does have a cycle**. When using component size to detect cycles, check for self-loops separately.
- Duplicate edges: the result is unaffected.
- A disconnected graph: the outer loop covers all nodes.
- A very long chain: the recursion depth equals the number of nodes and may overflow.

## Strengths and weaknesses

**Strengths**: needs only one traversal, does not need the reversed graph, and gives topological information about the condensed graph for free.

**Weaknesses**: the meaning of `low` is hard to grasp at a glance, and correctness is harder to explain than for the two-pass approach; the recursive version has a depth limit.

# Implementation {#implementation level=5}

## Recursive version

```cpp
#include <algorithm>
#include <vector>

class TarjanScc {
public:
    explicit TarjanScc(const std::vector<std::vector<int>>& graph)
        : graph_(graph), index_(graph.size(), -1), low_(graph.size()), onStack_(graph.size(), false) {
        for (int v = 0; v < static_cast<int>(graph.size()); ++v)
            if (index_[v] == -1) visit(v);
    }
    const std::vector<std::vector<int>>& components() const { return components_; }

private:
    void visit(int v) {
        index_[v] = low_[v] = counter_++;
        stack_.push_back(v);
        onStack_[v] = true;
        for (int w : graph_[v]) {
            if (index_[w] == -1) {
                visit(w);
                low_[v] = std::min(low_[v], low_[w]);
            } else if (onStack_[w]) {              // ignore finished components
                low_[v] = std::min(low_[v], index_[w]);
            }
        }
        if (low_[v] != index_[v]) return;
        components_.emplace_back();                // v is a root, pop the whole component
        int w;
        do {
            w = stack_.back();
            stack_.pop_back();
            onStack_[w] = false;
            components_.back().push_back(w);
        } while (w != v);
    }

    const std::vector<std::vector<int>>& graph_;
    std::vector<int> index_, low_;
    std::vector<bool> onStack_;
    std::vector<int> stack_;
    std::vector<std::vector<int>> components_;
    int counter_ = 0;
};
```

```python
def tarjan_scc(graph):
    index, low = {}, {}
    stack, on_stack = [], set()
    components = []

    def visit(v):
        index[v] = low[v] = len(index)
        stack.append(v)
        on_stack.add(v)
        for w in graph[v]:
            if w not in index:
                visit(w)
                low[v] = min(low[v], low[w])
            elif w in on_stack:              # ignore finished components
                low[v] = min(low[v], index[w])
        if low[v] == index[v]:               # v is a root, pop the whole component
            component = []
            while True:
                w = stack.pop()
                on_stack.remove(w)
                component.append(w)
                if w == v:
                    break
            components.append(component)

    for v in graph:
        if v not in index:
            visit(v)
    return components
```

```javascript
function tarjanScc(graph) {
  const index = new Map()
  const low = new Map()
  const stack = []
  const onStack = new Set()
  const components = []

  function visit(v) {
    low.set(v, index.size)
    index.set(v, index.size)
    stack.push(v)
    onStack.add(v)
    for (const w of graph[v]) {
      if (!index.has(w)) {
        visit(w)
        low.set(v, Math.min(low.get(v), low.get(w)))
      } else if (onStack.has(w)) {           // ignore finished components
        low.set(v, Math.min(low.get(v), index.get(w)))
      }
    }
    if (low.get(v) !== index.get(v)) return
    const component = []                     // v is a root, pop the whole component
    let w
    do {
      w = stack.pop()
      onStack.delete(w)
      component.push(w)
    } while (w !== v)
    components.push(component)
  }

  for (const v of Object.keys(graph)) {
    if (!index.has(v)) visit(v)
  }
  return components
}
```

## Version without recursion

With many nodes, use a call stack `work` that you manage yourself, where each item remembers a node and the next edge to look at.

```cpp
#include <algorithm>
#include <cstddef>
#include <utility>
#include <vector>

std::vector<std::vector<int>> tarjanSccIterative(const std::vector<std::vector<int>>& graph) {
    const int n = static_cast<int>(graph.size());
    std::vector<int> index(n, -1), low(n), stack;
    std::vector<bool> onStack(n, false);
    std::vector<std::pair<int, std::size_t>> work;   // (node, next edge)
    std::vector<std::vector<int>> components;
    int counter = 0;
    auto enter = [&](int v) {
        index[v] = low[v] = counter++;
        stack.push_back(v);
        onStack[v] = true;
        work.push_back({v, 0});
    };
    for (int root = 0; root < n; ++root) {
        if (index[root] != -1) continue;
        enter(root);
        while (!work.empty()) {
            const int v = work.back().first;
            if (work.back().second < graph[v].size()) {
                const int w = graph[v][work.back().second++];
                if (index[w] == -1) enter(w);
                else if (onStack[w]) low[v] = std::min(low[v], index[w]);
                continue;
            }
            work.pop_back();                         // v is finished, pass low back to the parent
            if (!work.empty()) {
                const int parent = work.back().first;
                low[parent] = std::min(low[parent], low[v]);
            }
            if (low[v] != index[v]) continue;
            components.emplace_back();
            int w;
            do {
                w = stack.back();
                stack.pop_back();
                onStack[w] = false;
                components.back().push_back(w);
            } while (w != v);
        }
    }
    return components;
}
```

```python
def tarjan_scc_iterative(graph):
    index, low = {}, {}
    stack, on_stack = [], set()
    work, components = [], []                # work: (node, neighbors not yet looked at)

    def enter(v):
        index[v] = low[v] = len(index)
        stack.append(v)
        on_stack.add(v)
        work.append((v, iter(graph[v])))

    for root in graph:
        if root in index:
            continue
        enter(root)
        while work:
            v, neighbors = work[-1]
            w = next(neighbors, None)
            if w is not None:
                if w not in index:
                    enter(w)
                elif w in on_stack:
                    low[v] = min(low[v], index[w])
                continue
            work.pop()                       # v is finished, pass low back to the parent
            if work:
                parent = work[-1][0]
                low[parent] = min(low[parent], low[v])
            if low[v] == index[v]:
                component = []
                while True:
                    w = stack.pop()
                    on_stack.remove(w)
                    component.append(w)
                    if w == v:
                        break
                components.append(component)
    return components
```

```javascript
function tarjanSccIterative(graph) {
  const index = new Map()
  const low = new Map()
  const stack = []
  const onStack = new Set()
  const work = []                            // { v, next }: node and next edge
  const components = []

  function enter(v) {
    low.set(v, index.size)
    index.set(v, index.size)
    stack.push(v)
    onStack.add(v)
    work.push({ v, next: 0 })
  }

  for (const root of Object.keys(graph)) {
    if (index.has(root)) continue
    enter(root)
    while (work.length) {
      const frame = work[work.length - 1]
      const v = frame.v
      if (frame.next < graph[v].length) {
        const w = graph[v][frame.next++]
        if (!index.has(w)) enter(w)
        else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)))
        continue
      }
      work.pop()                             // v is finished, pass low back to the parent
      if (work.length) {
        const parent = work[work.length - 1].v
        low.set(parent, Math.min(low.get(parent), low.get(v)))
      }
      if (low.get(v) !== index.get(v)) continue
      const component = []
      let w
      do {
        w = stack.pop()
        onStack.delete(w)
        component.push(w)
      } while (w !== v)
      components.push(component)
    }
  }
  return components
}
```

## Input and output

```python
graph = {
    "A": ["B", "E"], "B": ["C", "D"], "C": ["A"],
    "D": ["E"], "E": ["D"], "F": ["A", "E"],
}
print(tarjan_scc(graph))             # [['E', 'D'], ['C', 'B', 'A'], ['F']]
print(tarjan_scc_iterative(graph))   # [['E', 'D'], ['C', 'B', 'A'], ['F']]
```

Every node must be a key of `graph`, even if it has no outgoing edges. The non-recursive Python version uses `None` to mean that all neighbors have been looked at, so a node cannot be named `None`.

## Common mistakes

1. **Not checking whether the node is still on the stack.** In the example, F → A would change F's low to 0, F would not be recognized as a root, and it would never be output.
2. **Confusing "on the component stack" with "on the current path".** A node that has already returned may still be on the component stack, and low must still be updated then.
3. **Removing a node from the component stack as soon as it returns.** Nodes are popped together, and only when a root is found.
4. **Assuming `low` is always the smallest number that can be reached.** It is only guaranteed to be enough to recognize roots. For example, take 0 → 1 → 2 → 3 together with 3 → 2 and 2 → 0: node 3 can reach 0, but `low[3]` is 2.
5. **Treating the output order as a topological order.** It is reversed, so reverse it before use.

# Beyond {#beyond level=6}

## Practical applications

- **Circular dependencies**: find modules or packages that refer to one another. A component with more than one node is a group that needs untangling.
- **Condensation**: shrink each component to one node to obtain a DAG, then apply topological sorting or [[fibonacci-dp|dynamic programming]].
- **2-SAT**: turn the conditions into an implication graph; if a variable and its negation are in the same component, there is no solution.
- **Data flow analysis**: when compilers deal with loops in a control flow graph, they can first find the strongly connected regions.

## When to use it

You need the groups of mutually reachable nodes in a directed graph, or want to remove cycles first and then work on the remaining DAG.

## When not to use it

- Undirected graphs: an ordinary [[bfs|BFS]] or [[dfs|DFS]] finds the connected components.
- You only want to know whether there is a cycle: DFS with three states is simpler.
- Edges keep being added to the graph: everything must be recomputed each time, so consider methods designed for dynamic graphs.

## Compared with similar algorithms

| | Tarjan | Kosaraju |
| --- | --- | --- |
| DFS passes | 1 | 2 |
| Needs the reversed graph | No | Yes |
| Time | $O(V + E)$ | $O(V + E)$ |
| Recognizes components by | low values | Finishing order of the first DFS |
| Component output order | Reverse topological order | Topological order (when the second pass runs on the reversed graph) |
| Difficulty | Higher | Lower |

Kosaraju's approach also appears in a paper Sharir published in 1981, so it is sometimes called the Kosaraju–Sharir algorithm.

## Variants and improvements

- **Path-based methods**: Gabow's paper of 2000 replaces low values with another stack and is also linear time.
- **Bridges and articulation points**: a similar notion of low on undirected graphs finds the edges or nodes whose removal disconnects the graph. The update rules differ, so the code in this book cannot be used as it is.

## What to read next

If the order of "entering" and "finishing" is still unfamiliar, go back to [[dfs|Depth-First Search]], especially edge types and cycle detection.
