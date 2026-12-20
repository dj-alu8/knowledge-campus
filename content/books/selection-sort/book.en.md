---
id: selection-sort
summary: Each round picks the smallest value from the unsorted part and puts it in front. The number of comparisons is fixed, but at most n − 1 swaps are needed.
coreIdea: The smallest belongs first, the smallest of the rest belongs second, and so on.
tags: [sorting, in-place sort, minimal swaps]
metadata:
  complexityAssumptions: The number of comparisons does not depend on the input order; it is always n(n−1)/2.
  input: An array A of comparable elements
  output: A in ascending order (modified in place)
  constraints: [The elements must have a consistent ordering]
  designParadigm: [Selection sort, Greedy]
  applications: [Storage media where writing is expensive, Needing only the k smallest elements, Teaching]
relationships:
  big-o-notation: { note: Count the comparisons of a nested loop }
  heap-sort: { note: 'Uses a heap to speed up finding the extreme value, down to O(n log n)' }
  insertion-sort: { note: Much faster on nearly sorted data }
  bubble-sort: { note: 'Stable, but makes more swaps' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Selection sort divides the array into a sorted and an unsorted region. Each round finds the minimum of the unsorted region and swaps it with the first element of that region.

## Why do we need it?

It makes very few swaps, at most $n-1$. That property is valuable when **writing** is much more expensive than reading.

## What problem does it solve?

Sorting an array in ascending order with the fewest swaps.

## A simple example

```diagram-array
29 10 *4* 13 | The minimum is 4, swap with 29
+4+ *10* 29 13 | The minimum of the rest is 10, already in place
+4+ +10+ 29 *13* | The minimum of the rest is 13, swap with 29
+4+ +10+ +13+ +29+ | The last one is in place automatically
```

## Complexity at a glance

$O(n^2)$ comparisons for any input; at most $n-1$ swaps; space $O(1)$; the usual swapping version is not stable.

# Intuition {#intuition level=2}

## An everyday analogy

When tidying a bookshelf, you scan all the books, pull out the one with the lowest number and put it on the far left. Then you scan the rest and pull out the next one. Each book is moved only once, but your eyes keep scanning over and over.

## The obvious approach and its flaw

The simplest way is to create a new array and repeatedly move the minimum into it. That takes $O(n)$ extra space. Swapping with the first element of the unsorted region instead does the job in place.

## Arriving at it step by step

1. The first position of the result should hold the overall minimum.
2. Once it is found and placed, that position never changes again.
3. What remains is the same problem with one element fewer.

## The core design idea

> Decide "who belongs in this position", not "where does this element belong".

The latter is the way [[insertion-sort|insertion sort]] thinks.

## Picture it: the boundary between two regions

| Round | Sorted | Unsorted | Selected |
| :-: | --- | --- | :-: |
| 1 | (empty) | 29 10 4 13 | 4 |
| 2 | 4 | 10 29 13 | 10 |
| 3 | 4 10 | 29 13 | 13 |
| Done | 4 10 13 29 | (empty) | – |

# How It Works {#how-it-works level=3}

## The steps

1. Let $i$ run from 0 to $n-2$.
2. Assume the minimum is at $i$, scan to the right, and update `min` whenever a smaller value appears.
3. Swap $A[i]$ with $A[min]$.

## A worked example

The first round on `[29, 10, 4, 13]`:

| j | A[j] | Current minimum | Decision |
| :-: | :-: | :-: | --- |
| 1 | 10 | 29 | 10 is smaller, min = 1 |
| 2 | 4 | 10 | 4 is smaller, min = 2 |
| 3 | 13 | 4 | No update |
| – | – | 4 | Swap A[0] and A[2] |

## Pseudocode

```text
SELECTION-SORT(A)
  for i ← 0 to length(A) − 2
      min ← i
      for j ← i + 1 to length(A) − 1
          if A[j] < A[min]
              min ← j
      if min ≠ i
          swap A[i], A[min]
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Outer invariant**: before round $i$, $A[0..i-1]$ is sorted, and none of its elements is larger than any element of $A[i..n-1]$.

- **Initialization**: the sorted region is empty, so it holds.
- **Maintenance**: the minimum of the rest is placed at $A[i]$. It is not smaller than the elements before it and not larger than the remaining ones, so the property extends to $A[0..i]$.
- **Termination**: when $i = n-1$, one element is left, and it is not smaller than any before it. The whole array is sorted.

## Deriving the time complexity

$$
\sum_{i=0}^{n-2} (n-1-i) = \frac{n(n-1)}{2} = \Theta(n^2)
$$

Even on sorted input no comparison can be skipped, because you must look at everything to confirm which is smallest. Best, average and worst are therefore the same.

There are at most $n-1$ swaps, at most one per round.

## Why is it not stable?

The first round on `[2a, 2b, 1]` swaps `2a` with `1`, giving `[1, 2b, 2a]`: the two 2s have changed order. Inserting and shifting the others instead would keep it stable, but would give up the advantage of few swaps.

## Edge cases

An empty array or a single element never enters the loop. When all elements are equal, there are no swaps.

## Strengths and weaknesses

**Strengths**: fewest swaps, predictable running time, in place.

**Weaknesses**: cannot exploit existing order, not stable, always a quadratic number of comparisons.

# Implementation {#implementation level=5}

## Basic version

```cpp
#include <cstddef>
#include <utility>
#include <vector>

void selectionSort(std::vector<int>& a) {
    for (std::size_t i = 0; i + 1 < a.size(); ++i) {   // avoids underflow of size() - 1
        std::size_t min = i;
        for (std::size_t j = i + 1; j < a.size(); ++j)
            if (a[j] < a[min]) min = j;                // only remember the position, don't swap yet
        if (min != i) std::swap(a[i], a[min]);
    }
}
```

```python
def selection_sort(a):
    for i in range(len(a) - 1):
        smallest = i
        for j in range(i + 1, len(a)):
            if a[j] < a[smallest]:
                smallest = j               # only remember the position, don't swap yet
        if smallest != i:
            a[i], a[smallest] = a[smallest], a[i]
    return a
```

```javascript
function selectionSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let min = i
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[min]) min = j           // only remember the position, don't swap yet
    }
    if (min !== i) [a[i], a[min]] = [a[min], a[i]]
  }
  return a
}
```

## Input and output

| Input | Output | Swaps |
| --- | --- | :-: |
| `[29, 10, 4, 13]` | `[4, 10, 13, 29]` | 2 |
| `[1, 2, 3]` | `[1, 2, 3]` | 0 |

## Common mistakes

1. **Swapping as soon as something smaller is found.** The result is still correct, but the "fewest swaps" advantage is lost.
2. **Storing the minimum value instead of its position.** When it is time to swap, you don't know where it is.
3. **Writing `a.size() - 1` in C++.** For an empty container, the unsigned integer becomes a huge value.
4. **Assuming it is stable.**

# Beyond {#beyond level=6}

## Practical applications

Media where writes are limited or expensive, and cases where only the $k$ smallest are needed (run $k$ rounds, $O(nk)$).

## When to use it

There is little data, and swapping costs far more than comparing.

## When not to use it

There is a lot of data, the data is nearly sorted, or stability is required.

## Compared with similar algorithms

| Algorithm | Comparisons | Moves | Exploits existing order | Stable |
| --- | --- | --- | :-: | :-: |
| Selection sort | Always $n(n-1)/2$ | $O(n)$ | No | No |
| Insertion sort | $O(n)$ to $O(n^2)$ | $O(n)$ to $O(n^2)$ | Yes | Yes |
| Heap sort | $O(n \log n)$ | $O(n \log n)$ | No | No |

## Variants and improvements

- **Double selection**: find the minimum and the maximum in the same round. Fewer rounds, same complexity.
- **Heap sort**: selection sort is slow because it searches for the extreme value from scratch each time. Storing the comparison results in a heap reduces each search to $O(\log n)$.

## What to read next

Read [[heap-sort|Heap Sort]] to see what happens when the same idea of selection meets the right data structure.
