---
id: bubble-sort
summary: Repeatedly compare two neighbors and swap them if they are in the wrong order. Each pass pushes the largest remaining element to the end.
coreIdea: If every pair of neighbors is in the right order, the whole array is sorted.
tags: [sorting, stable sort, in-place sort, teaching]
metadata:
  complexityAssumptions: The best case requires the "stop early after a pass without swaps" optimization and an already sorted input. The average case assumes a random permutation.
  input: An array A of comparable elements
  output: A in ascending order (modified in place)
  constraints: [Only needs to compare and swap neighbors]
  designParadigm: [Exchange sort]
  applications: [Teaching, Checking whether data is already sorted]
relationships:
  big-o-notation: { note: Understand the cost of nested loops }
  insertion-sort: { note: 'Just as simple and also stable, usually faster in practice' }
  selection-sort: { note: 'Far fewer swaps, but not stable' }
  逆序對 Inversion: { label: Inversion, note: The number of swaps is exactly the number of inversions }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Bubble sort compares each pair of neighbors from left to right and swaps them if the left one is larger. After one pass, the largest element has "floated" to the far right like a bubble. Repeat until there is nothing left to swap.

## Why do we need it?

It is good teaching material for sorting, swapping and loop invariants. In practice there is almost always a better choice.

## What problem does it solve?

Sorting an array in ascending order using a single action: compare two neighbors and swap them if needed.

## A simple example

The first pass over `[5, 1, 4, 2]`:

```diagram-array
*5* *1* 4 2 | 5 > 1, swap
1 *5* *4* 2 | 5 > 4, swap
1 4 *5* *2* | 5 > 2, swap
1 4 2 +5+ | 5 is in its final place
```

## Complexity at a glance

Average and worst $O(n^2)$; with early stopping, $O(n)$ when already sorted. Space $O(1)$, stable.

# Intuition {#intuition level=2}

## An everyday analogy

A line of people must be ordered by height, but each person may only compare and swap with a neighbor. Walk from the front of the line to the back, and whenever the left person is taller, ask the two to swap. The tallest person gets swapped all the way to the end.

## The obvious approach and its flaw

To put each person directly in the right place, you must first know their rank, which means looking at everyone. Bubble sort needs no global information; it only makes **local** corrections. The price is that an element moves just one place at a time.

## Arriving at it step by step

1. What does sorted mean? $A[i] \le A[i+1]$ for every $i$.
2. If a pair violates this, swap it. Each swap removes exactly one inversion.
3. During a left-to-right pass, the largest value seen so far is carried along, so it must arrive at the end.
4. The next pass no longer needs to look at the end.

## The core design idea

> Local corrections add up to global order.

## Picture it: the sorted region grows from the right

```diagram-array
5 1 4 2 | Start
1 4 2 +5+ | After pass 1
1 2 +4+ +5+ | After pass 2
+1+ +2+ +4+ +5+ | Pass 3 makes no swaps: done
```

# How It Works {#how-it-works level=3}

## The steps

1. Let `end = n − 1`, the last position of the unsorted region.
2. Compare $A[j]$ with $A[j+1]$ from left to right ($0 \le j < end$), and swap them if $A[j] > A[j+1]$.
3. If a whole pass makes no swap, stop.
4. Decrease `end` by 1 and repeat.

## A worked example

The complete run on `[5, 1, 4, 2]`:

| Pass | Compare | Decision | Array |
| :-: | :-: | --- | --- |
| 1 | 5, 1 | Swap | 1 5 4 2 |
| 1 | 5, 4 | Swap | 1 4 5 2 |
| 1 | 5, 2 | Swap | 1 4 2 **5** |
| 2 | 1, 4 | Keep | 1 4 2 **5** |
| 2 | 4, 2 | Swap | 1 2 **4 5** |
| 3 | 1, 2 | Keep | **1 2 4 5** |

## Pseudocode

```text
BUBBLE-SORT(A)
  for end ← length(A) − 1 down to 1
      swapped ← false
      for j ← 0 to end − 1
          if A[j] > A[j + 1]
              swap A[j], A[j + 1]
              swapped ← true
      if not swapped
          return
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Inner invariant**: after checking index $j$, $A[j+1]$ is the maximum of $A[0..j+1]$. So at the end of a pass, $A[end]$ is the maximum of $A[0..end]$.

**Outer invariant**: before each pass, $A[end+1..n-1]$ holds the largest elements of the whole array, in sorted order.

Each pass puts the remaining maximum at `end`, which maintains the outer invariant. At the end only one element is left, and it must be the minimum. If we stop early, then every $A[j] \le A[j+1]$, so the array is sorted too.

## Deriving the time complexity

Comparisons in the worst case:

$$
\sum_{end=1}^{n-1} end = \frac{n(n-1)}{2} = \Theta(n^2)
$$

**Number of swaps = number of inversions.** One swap of neighbors removes exactly one inversion. In a random permutation, any two distinct elements are inverted with probability one half, so the expected number of swaps is

$$
\frac{1}{2} \cdot \frac{n(n-1)}{2} = \frac{n(n-1)}{4}
$$

This also shows that no sorting method that swaps only **neighbors** can beat $\Theta(n^2)$ on average.

**Best**: on sorted input, the first pass makes $n-1$ comparisons and no swaps, $O(n)$.

## Turtles and rabbits

A large element on the left reaches the end in one pass (a rabbit); a small element on the right moves left only one place per pass (a turtle). For example, `[2, 3, 4, 5, 1]` is almost sorted but still needs all 4 passes, because the 1 advances only one place per pass.

## Preconditions and edge cases

An empty array or a single element never enters the loop. With a strict `>`, equal elements are not swapped, so the sort is **stable**.

## Strengths and weaknesses

**Strengths**: easy to understand, stable, in place, detects sorted input.

**Weaknesses**: many swaps; usually slower even than other $O(n^2)$ sorts.

# Implementation {#implementation level=5}

## With early stopping

```cpp
#include <utility>
#include <vector>

void bubbleSort(std::vector<int>& a) {
    for (int end = static_cast<int>(a.size()) - 1; end > 0; --end) {
        bool swapped = false;
        for (int j = 0; j < end; ++j) {
            if (a[j] > a[j + 1]) {         // > rather than >= keeps it stable
                std::swap(a[j], a[j + 1]);
                swapped = true;
            }
        }
        if (!swapped) return;              // no swaps in this pass: sorted
    }
}
```

```python
def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for j in range(end):
            if a[j] > a[j + 1]:            # > rather than >= keeps it stable
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:                    # no swaps in this pass: sorted
            break
    return a
```

```javascript
function bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false
    for (let j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {               // > rather than >= keeps it stable
        [a[j], a[j + 1]] = [a[j + 1], a[j]]
        swapped = true
      }
    }
    if (!swapped) break                    // no swaps in this pass: sorted
  }
  return a
}
```

## Input and output

| Input | Output |
| --- | --- |
| `[5, 1, 4, 2]` | `[1, 2, 4, 5]` |
| `[1, 2, 3]` | `[1, 2, 3]` (a single pass) |

## Common mistakes

1. **Running the inner loop to `j <= end`.** `a[j + 1]` goes out of bounds.
2. **Comparing with `>=`.** Equal elements are swapped too, which loses stability and prevents early stopping whenever there are duplicates.
3. **Forgetting to reset `swapped` at the start of each pass.** Early stopping no longer works.

# Beyond {#beyond level=6}

## Practical applications

Mainly teaching. When you only need to confirm that data is sorted, its first pass is precisely that check.

## When to use it

When learning about swaps, invariants and complexity analysis, or when there is very little data and short code matters most.

## When not to use it

Whenever performance matters. Use [[insertion-sort|insertion sort]] for small data and your language's built-in sort for large data.

## Compared with similar algorithms

| Algorithm | Best | Average | Swaps | Stable |
| --- | --- | --- | --- | :-: |
| Bubble sort | $O(n)$ | $O(n^2)$ | $O(n^2)$ | Yes |
| Selection sort | $O(n^2)$ | $O(n^2)$ | $O(n)$ | No |
| Insertion sort | $O(n)$ | $O(n^2)$ | $O(n^2)$ moves | Yes |

## Variants and improvements

- **Cocktail shaker sort**: scans back and forth, which helps with turtles. The worst case is still $O(n^2)$.
- **Comb sort**: compares elements that are far apart first, then gradually shrinks the gap.
- **Remembering the last swap position**: the next pass only has to go that far.

## What to read next

Compare [[selection-sort|Selection Sort]] and [[insertion-sort|Insertion Sort]], then read [[quick-sort|Quick Sort]] to see how long-distance swaps break through $O(n^2)$.
