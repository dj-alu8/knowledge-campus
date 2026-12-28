---
id: a-star-search
summary: "Adds an estimate of the remaining distance to Dijkstra, steering the search towards the goal. As long as it never overestimates, the path found is still the shortest."
coreIdea: "Consider not only how far you have come but also an estimate of how far is left, and explore the smallest total first."
tags: ["heuristic","shortest path","pathfinding"]
metadata:
  complexityAssumptions: "A consistent estimate and a binary heap, with d edges on the shortest path; the best case has a perfect estimate, bounded neighbours and no ties"
  input: "A graph, a start, a goal and a function estimating the remaining distance"
  output: "A shortest path, or a report that none exists"
  constraints: ["Needs a suitable estimate","Remembers every visited node, so memory often runs out first","Edge lengths must not be negative"]
  designParadigm: ["Best-first search","Heuristic search"]
  applications: ["Pathfinding for game characters","Robot navigation","Puzzles and planning problems"]
relationships:
  dijkstra: { note: "Adds an estimate towards the goal; with an estimate of 0 it is Dijkstra" }
  graph: { note: "Finds paths in a graph" }
  binary-heap: { note: "Takes the node with the smallest estimated total" }
  bfs: { note: "What it becomes with equal steps and no estimate" }
  great-circle: { note: A common estimate when searching on a map }
---

# Quick Insight {#quick-insight level=1}

## What is it?

What is the shortest way from S to G? [[dijkstra|Dijkstra]] spreads evenly in all directions, even backwards. A* uses one more piece of information: an **estimate** of how far is left. It explores first the node with the smallest

$$
f(n) = g(n) + h(n)
$$

where $g$ is the real distance from the start and $h$ the estimated distance to the goal.

## How much does it help?

A 9×5 grid with a wall (`#`) in the middle, one cell per move:

```text
. . . . . . . . .
. . . . . # . . .
. S . . . # . G .
. . . . . # . . .
. . . . . . . . .
```

| Method | Path length | Cells expanded |
| --- | :-: | :-: |
| Dijkstra ($h = 0$) | 10 | 40 |
| A* (Manhattan distance) | 10 | **19** |

The answer is equally short with less than half the work. Remove the wall and A* expands only 7 cells while Dijkstra still needs 32. The counts depend on how ties are broken.

# Intuition {#intuition level=2}

## An everyday analogy

In an unfamiliar city you want to reach a tall tower. Dijkstra walks every street in order of distance until it bumps into the tower. A* looks up to see where the tower is and tries roads in that direction first, coming back to others only at a dead end.

The straight-line distance to the tower is the estimate. No road is shorter than a straight line, so the estimate is **sometimes too optimistic but never too pessimistic**, which is exactly why the shortest path is not missed.

## Can we use the estimate alone?

Choosing only the smallest $h$ (greedy best-first) rushes to the goal but may take a detour and miss the shortest path. Adding $g$ remembers how far you have already come.

# How It Works {#how-it-works level=3}

## Steps

```text
open ← {start}, g[start] ← 0
while open is not empty:
    n ← node in open with the smallest g + h
    if n is the goal: return the path
    remove n from open
    for each neighbor m of n:
        if g[n] + length(n, m) < g[m]:
            g[m] ← g[n] + length(n, m)
            parent[m] ← n
            add m to open
```

## A worked example

Edges: S–A 1, S–B 4, A–B 2, A–G 12, B–G 5. Estimates: $h(S) = 7$, $h(A) = 6$, $h(B) = 5$, $h(G) = 0$.

| Expand | Updates | Open ($f$) |
| :-: | --- | --- |
| S | A: $g=1$, B: $g=4$ | A 7, B 9 |
| A | B becomes $g=3$, G: $g=13$ | B 8, G 13 |
| B | G becomes $g=8$ | G 8 |
| G | Reached | |

The shortest path is S → A → B → G with length 8. Note that G first appeared with 13, and is settled only when **taken out**.

## Common estimates

| Movement | Estimate |
| --- | --- |
| Up, down, left, right | Manhattan distance $\lvert \Delta x \rvert + \lvert \Delta y \rvert$ |
| Any direction | Straight-line distance |
| Eight directions, a diagonal counts as 1 step | $\max(\lvert \Delta x \rvert, \lvert \Delta y \rvert)$ |

# Deep Dive {#deep-dive level=4}

## Why is the result guaranteed shortest?

If $h$ never overestimates the true remaining distance it is **admissible**.

Suppose the goal is taken out with length $C$ while the true shortest is $C^* < C$. Some node $n$ on the shortest path must then still be open with a correct $g(n)$. Therefore

$$
f(n) = g(n) + h(n) \le g(n) + h^*(n) = C^* < C = f(G)
$$

so $n$ should have been taken out first, a contradiction.

## Consistency: expand each node once

A stronger condition says that for every edge

$$
h(n) \le \text{length}(n, m) + h(m)
$$

This is **consistency**, similar to the triangle inequality. Then $f$ never falls along a path, and the first time a node is taken out its $g$ is already the shortest, so it is never expanded again. Manhattan and straight-line distances both qualify.

An estimate that is admissible but not consistent still gives shortest paths, but processed nodes must be allowed to reopen.

## The better the estimate, the faster

- $h = 0$: exactly Dijkstra.
- The closer $h$ is to the truth, the fewer expansions.
- If $h$ overestimates: possibly faster, but no longer guaranteed shortest.

**Weighted A*** multiplies $h$ by some $w > 1$. With an admissible $h$, the path is at most $w$ times the shortest, useful when a little length can be traded for speed.

# Implementation {#implementation level=5}

## Grid maps

```cpp
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

// return {shortest length, cells expanded}; the length is -1 if unreachable
std::pair<int, int> grid_search(const std::vector<std::string>& grid, bool use_estimate = true) {
    const int rows = int(grid.size()), cols = int(grid[0].size());
    int start = 0, goal = 0;
    for (int p = 0; p < rows * cols; ++p) {
        if (grid[p / cols][p % cols] == 'S') start = p;
        if (grid[p / cols][p % cols] == 'G') goal = p;
    }
    auto h = [&](int p) {
        return use_estimate ? std::abs(p / cols - goal / cols) + std::abs(p % cols - goal % cols) : 0;
    };

    std::vector<int> g(rows * cols, INT_MAX);
    std::vector<bool> closed(rows * cols, false);
    using Entry = std::tuple<int, int, int>;       // (f, h, cell): on ties, the smaller h first
    std::priority_queue<Entry, std::vector<Entry>, std::greater<>> open;
    g[start] = 0;
    open.emplace(h(start), h(start), start);
    int expanded = 0;
    while (!open.empty()) {
        const int p = std::get<2>(open.top());
        open.pop();
        if (closed[p]) continue;
        closed[p] = true;
        ++expanded;
        if (p == goal) return {g[p], expanded};    // settled only when taken out
        const int r = p / cols, c = p % cols;
        for (auto [nr, nc] : {std::pair{r - 1, c}, {r + 1, c}, {r, c - 1}, {r, c + 1}}) {
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] == '#') continue;
            const int q = nr * cols + nc;
            if (g[p] + 1 >= g[q]) continue;
            g[q] = g[p] + 1;
            open.emplace(g[q] + h(q), h(q), q);
        }
    }
    return {-1, expanded};
}
```

```python
import heapq

def grid_search(grid, use_estimate=True):
    """Return (shortest length, cells expanded); the length is None if unreachable"""
    rows, cols = len(grid), len(grid[0])
    find = lambda mark: next((r, row.index(mark)) for r, row in enumerate(grid) if mark in row)
    start, goal = find('S'), find('G')

    def h(p):
        return abs(p[0] - goal[0]) + abs(p[1] - goal[1]) if use_estimate else 0

    g, closed = {start: 0}, set()
    heap = [(h(start), h(start), start)]       # on ties, the smaller h first
    while heap:
        _, _, p = heapq.heappop(heap)
        if p in closed:
            continue
        closed.add(p)
        if p == goal:                          # settled only when taken out
            return g[p], len(closed)
        r, c = p
        for q in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= q[0] < rows and 0 <= q[1] < cols and grid[q[0]][q[1]] != '#' and g[p] + 1 < g.get(q, float('inf')):
                g[q] = g[p] + 1
                heapq.heappush(heap, (g[q] + h(q), h(q), q))
    return None, len(closed)
```

```javascript
// return [shortest length, cells expanded]; the length is null if unreachable
function gridSearch(grid, useEstimate = true) {
  const cols = grid[0].length
  const cells = [...grid.join('')]
  const start = cells.indexOf('S')
  const goal = cells.indexOf('G')
  const row = (p) => Math.floor(p / cols)
  const h = (p) => (useEstimate ? Math.abs(row(p) - row(goal)) + Math.abs(p % cols - goal % cols) : 0)

  const g = new Map([[start, 0]])
  const open = new Set([start])
  let expanded = 0
  while (open.size) {
    // smallest f first; on ties, the smaller h
    const p = [...open].reduce((a, b) => (g.get(b) + h(b) - g.get(a) - h(a) || h(b) - h(a) || b - a) < 0 ? b : a)
    open.delete(p)
    expanded++
    if (p === goal) return [g.get(p), expanded]   // settled only when taken out
    const neighbors = [p - cols, p + cols, p % cols ? p - 1 : -1, (p + 1) % cols ? p + 1 : -1]
    for (const q of neighbors) {
      if (q < 0 || q >= cells.length || cells[q] === '#') continue
      if (g.get(p) + 1 >= (g.get(q) ?? Infinity)) continue
      g.set(q, g.get(p) + 1)
      open.add(q)
    }
  }
  return [null, expanded]
}
```

It returns the path length and the number of cells expanded. With `use_estimate` false it is Dijkstra, for comparison. The JavaScript version searches linearly instead of using a heap to stay short; large maps should use a [[binary-heap|binary heap]].

## Common mistakes

1. **Stopping as soon as the goal is seen.** Wait until it is **taken out**, or the path may not be the shortest.
2. **An estimate that does not match the movement.** Manhattan distance overestimates when diagonal moves are allowed.
3. **Inconsistent units.** Edges in seconds, estimates in metres.
4. **Breaking ties carelessly.** Open maps have many ties; preferring the smaller $h$ saves many expansions.

# Beyond {#beyond level=6}

## Origins

Published by Hart, Nilsson and Raphael in 1968, from navigation research for the robot Shakey at the Stanford Research Institute.

## Comparison

| Method | Guaranteed shortest | Uses an estimate | Suits |
| --- | :-: | :-: | --- |
| [[bfs|BFS]] | With equal steps | No | Unweighted graphs |
| [[dijkstra|Dijkstra]] | Yes | No | Distances to all nodes |
| Greedy best-first | No | Yes | Speed only |
| **A*** | If the estimate never overestimates | Yes | A single goal |
| IDA* | If the estimate never overestimates | Yes | Very little memory |

## What to read next

- [[minimax|Minimax]]: search with an opponent.
- [[graph|Graph]]: how the thing being searched is represented.
