---
id: heap-sort
summary: Arrange the array into a max-heap, then repeatedly swap the maximum to the end. Achieves O(n log n) in the worst case with constant extra space.
coreIdea: Use a heap to remember earlier comparisons, so that finding the next maximum drops from O(n) to O(log n).
tags: [sorting, heap, in-place sort, priority queue]
metadata:
  complexityAssumptions: Assumes distinct elements and an iterative sift-down. If all elements are equal, nothing has to sink and the time is O(n).
  input: An array A of comparable elements
  output: A in ascending order (modified in place)
  constraints: [O(1) random access is required, The original order of equal elements is not preserved]
  designParadigm: [Selection sort, Assisted by a data structure]
  applications: [Systems that need a worst-case time guarantee, The fallback sort of Introsort, Finding the k largest]
relationships:
  二元堆積 Binary Heap: { label: Binary Heap, note: A complete binary tree stored in an array }
  big-o-notation: { note: Understand the cost of building the heap and extracting from it }
  selection-sort: { note: 'Also selects the extreme value each time, but speeds it up with a heap' }
  quick-sort: { note: 'Usually faster on average, but O(n²) in the worst case' }
  merge-sort: { note: 'Stable, but needs O(n) extra space' }
  優先佇列 Priority Queue: { label: Priority Queue, note: The most common use of a heap }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Heap sort treats the array as a complete binary tree and arranges it into a **max-heap**: no parent is smaller than its children. The maximum is therefore always at the front. Swap it to the end, repair the heap, and repeat.

## Why do we need it?

[[merge-sort|Merge sort]] has a worst-case time guarantee but needs $O(n)$ extra space; [[quick-sort|quick sort]] saves space but is $O(n^2)$ in the worst case. Heap sort gets both right.

## What problem does it solve?

Sorting where memory is limited and an occasional very slow run is unacceptable.

## A simple example

```diagram-array
*9* 5 8 1 3 | Already a max-heap, 9 is the maximum
3 5 8 1 +9+ | Swap 9 with 3 at the end, 9 is in place
*8* 5 3 1 +9+ | Repair the heap, 8 rises to the top
1 5 3 +8+ +9+ | Swap again, 8 is in place
```

## Complexity at a glance

For distinct elements, best, average and worst are all $O(n \log n)$; space $O(1)$; not stable.

# Intuition {#intuition level=2}

## An everyday analogy

After a knockout tournament has produced a champion, finding the runner-up does not require replaying everything. Only someone who lost to the champion can be second. The earlier results are still useful.

## The obvious approach and its flaw

[[selection-sort|Selection sort]] rescans all remaining elements every round. The previous round already established that A is larger than B, yet this round compares them again.

## Arriving at it step by step

1. We need a structure that stores partial comparison results and gives the maximum quickly.
2. A fully sorted array stores too much information and is too expensive to maintain.
3. A heap only guarantees that no parent is smaller than its children. That is just enough to know the maximum, and easy to repair.
4. After removing the maximum, the damage is confined to one path from root to leaf, of length $\log n$.

## The core design idea

> Choose the right data structure, and an old algorithm becomes a new one.

## Picture it: the array is a tree

```mermaid
flowchart TD
  A["[0] 9"] --> B["[1] 5"]
  A --> C["[2] 8"]
  B --> D["[3] 1"]
  B --> E["[4] 3"]
```

The children of index $i$ are $2i+1$ and $2i+2$, and its parent is $\lfloor (i-1)/2 \rfloor$. No pointers are needed.

# How It Works {#how-it-works level=3}

## The steps

1. **Build the heap**: from the last position with a child, $\lfloor n/2 \rfloor - 1$, back to the front, sift each one down.
2. **Extract**: swap the top with the last element of the heap, and decrease the heap size by 1.
3. **Repair**: sift the new top down. Repeat until one element is left.

**Sift down**: compare with the larger child, swap if smaller, and keep going down until the element is not smaller than either child.

## A worked example: building the heap

`[3, 5, 8, 1, 9]`; the last position with a child is 1:

| Position | Value | Children | Decision | Array |
| :-: | :-: | :-: | --- | --- |
| 1 | 5 | 1, 9 | 9 is the larger child and exceeds 5, swap | 3 9 8 1 5 |
| 0 | 3 | 9, 8 | Swap with 9 | 9 3 8 1 5 |
| 1 | 3 | 1, 5 | Continue down, swap with 5 | 9 5 8 1 3 |

The result, `[9, 5, 8, 1, 3]`, is the starting point of the earlier example.

## Pseudocode

```text
HEAPSORT(A)
  n ← length(A)
  for i ← ⌊n / 2⌋ − 1 down to 0
      SIFT-DOWN(A, i, n)
  for end ← n − 1 down to 1
      swap A[0], A[end]
      SIFT-DOWN(A, 0, end)

SIFT-DOWN(A, i, size)
  while 2i + 1 < size
      child ← 2i + 1
      if child + 1 < size and A[child + 1] > A[child]
          child ← child + 1
      if A[i] ≥ A[child]
          return
      swap A[i], A[child]
      i ← child
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Invariant while building**: before position $i$ is processed, every node with an index greater than $i$ is the root of a valid heap. So when we sift down, both subtrees are already heaps, and afterwards $i$ is the root of a heap too. At the end, index 0 is the root of the whole tree.

**Invariant while sorting**: at the start of each round, $A[0..end]$ is a max-heap, and $A[end+1..n-1]$ is sorted with none of its elements smaller than any element in the heap. After the swap, the heap's maximum is at $A[end]$, and the invariant extends by one place.

## Why does building the heap take O(n)?

At first sight there are $n$ sift-downs of $O(\log n)$ each, but most nodes are near the bottom and can sink only a short distance. At most $\lceil n/2^{h+1} \rceil$ nodes have height $h$, so the total cost is

$$
\sum_{h=0}^{\lfloor \log_2 n \rfloor} \left\lceil \frac{n}{2^{h+1}} \right\rceil O(h) = O\left(n \sum_{h=0}^{\infty} \frac{h}{2^h}\right) = O(2n) = O(n)
$$

## Total time

Building takes $O(n)$, plus $n-1$ extractions of $O(\log n)$ each, for a total of $O(n \log n)$.

## Space complexity

Everything happens in the original array. With an iterative sift-down, only $O(1)$ is needed.

## Why is it not stable?

Elements are swapped over long distances. For example, `[2a, 2b]` is already a valid heap; extracting moves `2a` to the end, giving `[2b, 2a]`.

## Edge cases

For an empty array or a single element, neither loop runs. When there is only one child, you must check whether the right child exists first.

## Strengths and weaknesses

**Strengths**: guaranteed worst-case time, in place, no recursion.

**Weaknesses**: parents and children are far apart in the array, so cache hit rates are poor; usually slower in practice than a well-tuned quick sort; not stable.

# Implementation {#implementation level=5}

## In-place version

```cpp
#include <utility>
#include <vector>

void siftDown(std::vector<int>& a, int i, int size) {
    while (2 * i + 1 < size) {
        int child = 2 * i + 1;
        if (child + 1 < size && a[child + 1] > a[child]) ++child;  // the larger child
        if (a[i] >= a[child]) return;
        std::swap(a[i], a[child]);
        i = child;
    }
}

void heapSort(std::vector<int>& a) {
    int n = static_cast<int>(a.size());
    for (int i = n / 2 - 1; i >= 0; --i) siftDown(a, i, n);        // build the heap
    for (int end = n - 1; end > 0; --end) {
        std::swap(a[0], a[end]);                                   // move the maximum to the end
        siftDown(a, 0, end);                                       // the heap shrinks by one
    }
}
```

```python
def heap_sort(a):
    def sift_down(i, size):
        while (child := 2 * i + 1) < size:
            if child + 1 < size and a[child + 1] > a[child]:
                child += 1                       # the larger child
            if a[i] >= a[child]:
                return
            a[i], a[child] = a[child], a[i]
            i = child

    n = len(a)
    for i in range(n // 2 - 1, -1, -1):          # build the heap
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]              # move the maximum to the end
        sift_down(0, end)                        # the heap shrinks by one
    return a
```

```javascript
function heapSort(a) {
  const swap = (x, y) => { [a[x], a[y]] = [a[y], a[x]] }

  function siftDown(i, size) {
    while (2 * i + 1 < size) {
      let child = 2 * i + 1
      if (child + 1 < size && a[child + 1] > a[child]) child++   // the larger child
      if (a[i] >= a[child]) return
      swap(i, child)
      i = child
    }
  }

  const n = a.length
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(i, n)  // build the heap
  for (let end = n - 1; end > 0; end--) {
    swap(0, end)                                                 // move the maximum to the end
    siftDown(0, end)                                             // the heap shrinks by one
  }
  return a
}
```

## Input and output

| Input | Output |
| --- | --- |
| `[3, 5, 8, 1, 9]` | `[1, 3, 5, 8, 9]` |
| `[2, 2]` | `[2, 2]` |
| `[]` | `[]` |

## Common mistakes

1. **Building the heap from front to back.** Sifting down requires the subtrees to be heaps already, so you must go from back to front.
2. **Using the full length when repairing.** Maximums that are already in place get pulled back into the heap.
3. **Comparing only with the left child.** You must swap with the **larger** child.
4. **Using a min-heap to sort in ascending order.** The in-place version needs a max-heap.

# Beyond {#beyond level=6}

## Practical applications

- The fallback of **Introsort**: when quick sort recurses too deeply, it switches to heap sort.
- **The k largest**: maintain a **min**-heap of size $k$, in $O(n \log k)$ time. Well suited to streams.
- **Priority queues**: both [[dijkstra|Dijkstra]] and [[prim|Prim]] depend on heaps.

## When to use it

Memory is limited and the worst-case time must be guaranteed.

## When not to use it

You need stability, or simply want the best average speed.

## Compared with similar algorithms

| Algorithm | How it finds the extreme value | Time | Space |
| --- | --- | --- | --- |
| Selection sort | Rescans every time | $O(n^2)$ | $O(1)$ |
| Heap sort | Heap | $O(n \log n)$ | $O(1)$ |

## Variants and improvements

- **Bottom-up heap sort**: follow the larger children down to the bottom, then go back up to find the position, which reduces comparisons.
- **d-ary heap**: each node has $d$ children. The tree is shallower, but each level needs more comparisons.

## What to read next

Compare it with [[selection-sort|Selection Sort]], then read [[dijkstra|Dijkstra]] to see how heaps are used in graph algorithms.
