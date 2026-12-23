---
id: binary-heap
summary: "A complete binary tree stored in an array, where no parent is larger than its children. Removing the minimum and adding a value both walk only the height of the tree."
coreIdea: "Do not sort everything; just guarantee that the smallest is always on top."
tags: ["priority queue","complete binary tree","sift up and down"]
metadata:
  complexityAssumptions: "For insertion. Removing the minimum is O(log n) and peeking is O(1). For random input the average insertion is O(1); the conservative O(log n) is shown here."
  constraints: ["Only the minimum (or maximum) is quick to reach","Finding an arbitrary element takes O(n)"]
  applications: ["Shortest paths and minimum spanning trees","Event simulation and timers","Finding the top k","Job scheduling"]
relationships:
  dynamic-array: { note: "The whole tree is stored directly in an array" }
  heap-sort: { note: "Build a heap, then repeatedly remove the extreme value to sort" }
  dijkstra: { note: "Repeatedly removes the node with the smallest distance" }
  prim: { note: "Repeatedly removes the cheapest candidate edge" }
  binary-search-tree: { note: "Use it when you need full order or arbitrary lookups" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A **priority queue** is a need: add items at any time and remove the smallest one so far. A **binary heap** is the most common way to provide it. It is a binary tree filled from top to bottom and left to right, with one rule:

> No parent is larger than its children, so the minimum is always at the top.

(Reverse the rule and you get a max-heap, which yields the largest value.)

```mermaid
flowchart TD
  A((2)) --> B((5))
  A --> C((3))
  B --> D((9))
  B --> E((7))
  C --> F((8))
```

## Why is an array enough?

The tree is filled in order, so no pointers are needed. With indices from 0, the children of node $i$ are at $2i + 1$ and $2i + 2$, and its parent is at $\lfloor (i-1)/2 \rfloor$. The picture above is simply the array `[2, 5, 3, 9, 7, 8]`.

## Complexity at a glance

| Operation | Time |
| --- | --- |
| Look at the minimum | $O(1)$ |
| Insert, remove the minimum | $O(\log n)$ |
| Build from $n$ items at once | $O(n)$ |

# Intuition {#intuition level=2}

## An everyday analogy

An emergency room does not line up all patients by severity; it only needs to know who is the most urgent next. When a new patient arrives, comparing with a few others is enough to place them.

## Just enough order

- No order at all: inserting is $O(1)$, but finding the minimum is $O(n)$.
- Fully sorted: taking the minimum is $O(1)$, but inserting is $O(n)$.
- A heap only maintains "parent not larger than child": both cost $O(\log n)$.

We do not care which of the second and third smallest comes first, and a heap skips that unnecessary work.

# How It Works {#how-it-works level=3}

## Insertion: sift up

1. Put the new item at the end of the array.
2. If it is smaller than its parent, swap them.
3. Repeat until it is not smaller than its parent or reaches the top.

## Removing the minimum: sift down

1. Remember the value at the top.
2. Move the last item to the top.
3. If it is larger than its smaller child, swap it with the **smaller child**, and repeat until it settles.

It must be the smaller child; otherwise the one that moves up would be larger than its sibling.

## A worked example

Remove the minimum from `[2, 5, 3, 9, 7, 8]`:

```diagram-array
*8* 5 3 9 7 | Take 2 and move the last item, 8, to the top
+3+ 5 *8* 9 7 | 8 is larger than its smaller child 3, so swap
3 5 8 9 7 | 8 has no children; done
```

## Building all at once

There is no need to insert one by one. Go backwards from the last position that has a child and sift each one down. The interactive demo of [[heap-sort|heap sort]] shows the full process.

# Deep Dive {#deep-dive level=4}

## Correctness

On insertion, only the new item and its parent can break the rule. **Invariant**: while sifting up, every parent-child pair is correct except possibly the current item and its parent. After a swap, the old parent moves down; it was not larger than anything in its former subtree, so everything below stays correct. When the item reaches the top or is not smaller than its parent, all pairs are correct.

## Why is building O(n)?

Intuitively, $n$ sift-downs of $O(\log n)$ each give $O(n \log n)$. But most nodes are near the bottom and can only move a short way: there are at most about $n / 2^{h+1}$ nodes of height $h$, so the total is

$$
\sum_{h \ge 0} \frac{n}{2^{h+1}} \cdot h = \frac{n}{2} \sum_{h \ge 0} \frac{h}{2^h} = \frac{n}{2} \cdot 2 = n
$$

## What if a priority changes?

Heaps are bad at finding arbitrary items. Two common answers:

- Track the array position of each item, then sift up or down after the change.
- Just push a new entry and skip the outdated one when it is popped. [[dijkstra|Dijkstra]] often uses this "lazy deletion".

# Implementation {#implementation level=5}

## A min-heap

```python
class MinHeap:
    def __init__(self, items=()):
        self._a = list(items)
        for i in range(len(self._a) // 2 - 1, -1, -1):
            self._down(i)            # build in O(n)

    def __len__(self):
        return len(self._a)

    def push(self, value):
        a, i = self._a, len(self._a)
        a.append(value)
        while i > 0 and a[i] < a[(i - 1) // 2]:
            p = (i - 1) // 2
            a[i], a[p] = a[p], a[i]
            i = p

    def pop(self):
        a = self._a
        top, last = a[0], a.pop()
        if a:
            a[0] = last
            self._down(0)
        return top

    def _down(self, i):
        a, n = self._a, len(self._a)
        while True:
            small = i
            for c in (2 * i + 1, 2 * i + 2):
                if c < n and a[c] < a[small]:
                    small = c
            if small == i:
                return
            a[i], a[small] = a[small], a[i]
            i = small
```

```javascript
class MinHeap {
  constructor(items = []) {
    this.a = [...items]
    for (let i = (this.a.length >> 1) - 1; i >= 0; i--) this.down(i)   // build in O(n)
  }
  get size() {
    return this.a.length
  }
  push(value) {
    const a = this.a
    let i = a.push(value) - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p] <= a[i]) break
      ;[a[i], a[p]] = [a[p], a[i]]
      i = p
    }
  }
  pop() {
    const a = this.a
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      this.down(0)
    }
    return top
  }
  down(i) {
    const a = this.a
    for (;;) {
      let small = i
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c] < a[small]) small = c
      if (small === i) return
      ;[a[i], a[small]] = [a[small], a[i]]
      i = small
    }
  }
}
```

## Common mistakes

1. **Not choosing the smaller child when sifting down.**
2. **Treating the array as sorted.** Only the first element is guaranteed to be the minimum.
3. **Mixing up directions.** Python's `heapq` is a min-heap, while C++ `std::priority_queue` returns the largest by default.

# Beyond {#beyond level=6}

## In practice

- [[dijkstra|Dijkstra]], [[prim|Prim]] and [[a-star-search|A*]]: repeatedly take the best candidate so far.
- **Top k**: keep a min-heap of size $k$. The time is $O(n \log k)$ and the data need not all fit in memory.
- **Merging many sorted files**: the heap holds the next record of each file.
- Timers: take the event that expires first.

## Comparison

| Structure | Insert | Take minimum | Find any key |
| --- | --- | --- | --- |
| Binary heap | $O(\log n)$ | $O(\log n)$ | $O(n)$ |
| Balanced search tree | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ |
| Unsorted array | $O(1)$ | $O(n)$ | $O(n)$ |

A balanced tree seems to win everywhere, but a heap needs no pointers, keeps data adjacent and builds in $O(n)$, so its constants are much smaller.
