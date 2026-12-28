---
id: dynamic-array
summary: "Elements sit side by side in memory, so an index jumps straight to any position. When capacity runs out, everything moves to a larger block."
coreIdea: "Double the space whenever it runs out, so that the rare big move is spread across every append."
tags: ["array","amortized analysis","contiguous memory"]
metadata:
  complexityAssumptions: "O(1) for appending is an amortized bound that requires capacity to grow by a constant factor. A single append costs O(n) in the worst case."
  constraints: ["Inserting or deleting in the middle shifts everything after it","Needs one contiguous block of memory"]
  applications: ["Python list","C++ std::vector","Java ArrayList","Storage underneath stacks and heaps"]
relationships:
  big-o-notation: { note: "Understand how amortized O(1) differs from worst-case O(n)" }
  linked-list: { note: "Inserts without shifting at a known position, but cannot jump to the i-th element" }
  stack: { note: "Its end serves as the top of a stack" }
  binary-search: { note: "Needs O(1) random access, which is exactly what arrays offer" }
  cpu-cache: { note: Why contiguous storage is so fast }
---

# Quick Insight {#quick-insight level=1}

## What is it?

An array places elements one after another in contiguous memory. Every slot has the same size, so the address of element $i$ can be computed directly: the start plus $i$ times the slot size.

A plain array has a fixed length. A **dynamic array** also tracks a capacity and moves to a larger block when full, so it feels as if it can grow forever.

## A simple example

The capacity of 4 is used up, and we append 9:

```diagram-array
3 1 4 1 | Capacity 4, full
+3+ +1+ +4+ +1+ ~_~ ~_~ ~_~ ~_~ | Move to a block of capacity 8, copying 4 items
3 1 4 1 *9* ~_~ ~_~ ~_~ | Write 9; 3 slots left
```

## Complexity at a glance

| Operation | Time |
| --- | --- |
| Read or write element $i$ | $O(1)$ |
| Append at the end | Amortized $O(1)$, worst single append $O(n)$ |
| Remove from the end | $O(1)$ (when capacity is not shrunk) |
| Insert or delete in the middle | $O(n)$ |
| Find a value in unsorted data | $O(n)$ |

# Intuition {#intuition level=2}

## An everyday analogy

You and your friends sit in one cinema row with consecutive seats, so "the fifth person" is easy to find. When one more friend arrives and the row is full, everybody moves to a longer row. Moving is tiring, but if you always pick a row **twice as long**, you rarely have to do it.

## Why not add one slot at a time?

With one extra slot each time, every append copies everything. Appending $n$ elements copies $0 + 1 + \dots + (n-1)$ items, which is $O(n^2)$ in total.

With doubling, copies happen only at sizes $1, 2, 4, 8, \dots$. Each move costs more but happens less often, and the two effects cancel out.

# How It Works {#how-it-works level=3}

## Steps of an append

1. If `size < capacity`, write to slot `size` and add 1 to `size`.
2. If it is full, allocate a new block with twice the capacity.
3. Copy the old elements in order and release the old block.
4. Write the new element.

## Insertion and deletion

To insert at position $i$, first shift everything from $i$ onward by one slot, starting from the back. Deletion does the reverse and closes the gap. The closer to the front, the more it costs.

```diagram-array
2 5 8 9 ~_~ | Insert 4 at index 1
2 ~_~ +5+ +8+ +9+ | Shift 9, 8 and 5, starting from the back
2 *4* 5 8 9 | Write 4
```

## Watching the capacity

Append 9 elements starting from capacity 1:

| Append number | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Items copied | 0 | 1 | 2 | 0 | 4 | 0 | 0 | 0 | 8 |
| Capacity | 1 | 2 | 4 | 4 | 8 | 8 | 8 | 8 | 16 |

That is 15 copies in total, fewer than $2 \times 9$.

# Deep Dive {#deep-dive level=4}

## Deriving amortized O(1)

While appending $n$ elements, copies happen only when the capacity is $1, 2, 4, \dots, 2^k$ with $2^k < n$. The total number of copies is

$$
1 + 2 + 4 + \dots + 2^k = 2^{k+1} - 1 < 2n
$$

Add one write per element and the total is below $3n$, so the average is below 3. This is **amortized analysis**: not a probabilistic average, but a guarantee on the total for any sequence of operations.

## Choosing the growth factor

Any constant factor above 1 gives amortized $O(1)$. A larger factor means fewer moves but more unused space; with doubling, up to about half of the block can sit idle.

If you also want to shrink, do not halve as soon as the array is half full. Alternating appends and removals at that boundary would trigger a move every time. A common choice is to halve only when it is one quarter full.

## Why is a sequential scan fast?

Processors load memory in small neighbouring chunks. Array elements are adjacent, so reading the first often brings the next few into the cache. That is why arrays often beat a [[linked-list|linked list]] in practice, a difference Big-O does not show.

# Implementation {#implementation level=5}

## Building it from scratch

```python
class DynamicArray:
    def __init__(self):
        self._data = [None]          # the fixed-size block underneath
        self.size = 0
        self.copies = 0              # total items copied, for observation

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self._data[i]

    def append(self, value):
        if self.size == len(self._data):
            bigger = [None] * (2 * len(self._data))
            for i in range(self.size):
                bigger[i] = self._data[i]
            self.copies += self.size
            self._data = bigger
        self._data[self.size] = value
        self.size += 1

    def insert(self, i, value):
        if not 0 <= i <= self.size:
            raise IndexError(i)
        self.append(value)           # make sure there is room first
        for k in range(self.size - 1, i, -1):
            self._data[k] = self._data[k - 1]
        self._data[i] = value

    def to_list(self):
        return self._data[:self.size]
```

```javascript
class DynamicArray {
  constructor() {
    this.data = new Array(1)         // the fixed-size block underneath
    this.size = 0
    this.copies = 0                  // total items copied, for observation
  }
  get(i) {
    if (i < 0 || i >= this.size) throw new RangeError(String(i))
    return this.data[i]
  }
  append(value) {
    if (this.size === this.data.length) {
      const bigger = new Array(2 * this.data.length)
      for (let i = 0; i < this.size; i++) bigger[i] = this.data[i]
      this.copies += this.size
      this.data = bigger
    }
    this.data[this.size++] = value
  }
  insert(i, value) {
    if (i < 0 || i > this.size) throw new RangeError(String(i))
    this.append(value)               // make sure there is room first
    for (let k = this.size - 1; k > i; k--) this.data[k] = this.data[k - 1]
    this.data[i] = value
  }
  toArray() {
    return this.data.slice(0, this.size)
  }
}
```

## Common mistakes

1. **Using an old address or iterator after growth.** The old block is gone after the move; in C++ this is undefined behaviour.
2. **Deleting while iterating.** Later elements shift forward, so the next one gets skipped.
3. **Repeatedly removing from the front.** Each removal is $O(n)$; use a [[queue|queue]] instead.

# Beyond {#beyond level=6}

## When to use it

- You need access by index, or you often walk through everything.
- Elements are mostly added and removed at the end.
- It is the default when in doubt: simple, compact and cache-friendly.

## Compared with other structures

| Structure | Element $i$ | Insert at front | Append |
| --- | --- | --- | --- |
| Dynamic array | $O(1)$ | $O(n)$ | Amortized $O(1)$ |
| Linked list | $O(n)$ | $O(1)$ | $O(1)$ (with a tail pointer) |
| Circular buffer | $O(1)$ | Amortized $O(1)$ | Amortized $O(1)$ |
