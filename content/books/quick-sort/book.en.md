---
id: quick-sort
summary: Pick a pivot, put smaller elements to its left and larger ones to its right, then repeat on both sides. Fast on average, with almost no extra space.
coreIdea: Put one element into its final position, and the two sides become two small, unrelated problems.
tags: [sorting, divide and conquer, in-place sort, randomization]
metadata:
  complexityAssumptions: The average case assumes distinct elements and a uniformly random pivot (or a randomly permuted input). The space figure is the average call stack depth; plain recursion is O(n) in the worst case, and recursing into the shorter side first guarantees O(log n).
  input: An array A of mutually comparable elements
  output: A in ascending order (modified in place)
  constraints: [The elements must have a consistent ordering, The original order of equal elements is not preserved]
  designParadigm: [Divide and conquer, Randomization]
  applications: [General-purpose sorting in memory, The main phase of Introsort, Quickselect for the k-th smallest]
relationships:
  recursion: { note: Both sides are handled recursively in the same way }
  big-o-notation: { note: Understand the difference between average and worst case }
  merge-sort: { note: 'O(n log n) in the worst case and stable, but needs extra space' }
  heap-sort: { note: O(n log n) in the worst case with only O(1) extra space }
  insertion-sort: { note: Often used for very short subranges }
  快速選擇 Quickselect: { label: Quickselect, note: 'Recurses into one side only; finds the k-th smallest in O(n) on average' }
  內省排序 Introsort: { label: Introsort, note: Switches to heap sort when the recursion gets too deep }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Quick sort is a **divide-and-conquer** sort. It picks one element as the pivot, moves everything smaller to the left and the rest to the right. The pivot is now in its final position, and the same steps are repeated on the left and right sides.

## Why do we need it?

Simple sorts such as [[bubble-sort|bubble sort]] move elements only a small step at a time and need $O(n^2)$. A single partition of quick sort can carry elements over long distances. It takes only $O(n \log n)$ on average and works directly in the original array.

## What problem does it solve?

Sorting an array in ascending order while using as little extra memory as possible.

## A simple example

Sort `[7, 2, 9, 4, 5]`, with the last element, 5, as the pivot:

```diagram-array
7 2 9 4 *5* | pivot = 5
2 4 ~9~ ~7~ *5* | Move 2 and 4, which are smaller than 5, to the front
2 4 +5+ 7 9 | Swap 5 with 9, 5 is in place
+2+ +4+ +5+ +7+ +9+ | Done after sorting both sides
```

## Complexity at a glance

- Time: average $O(n \log n)$, worst $O(n^2)$
- Space: a call stack of $O(\log n)$ on average
- Not stable: equal elements may change their relative order

# Intuition {#intuition level=2}

## An everyday analogy

A teacher wants a class to line up by height. She asks Ming to step forward and says, "Everyone shorter than Ming to the left, everyone else to the right." Ming's position is now settled and never changes again. Then each group picks someone and does the same. The two groups never need to compare with each other.

## The obvious approach and its flaw

[[selection-sort|Selection sort]] finds the minimum in each round and puts it in front. A round looks at every remaining element but settles only one position, and it **throws the other comparison results away**: the next round compares the same elements again.

## Arriving at quick sort step by step

1. **Can one round of comparisons leave more information behind?** Instead of looking for the minimum, compare one element with everyone. The result is two groups: the smaller and the larger.
2. **What does grouping gain us?** Nobody in the left group will end up after anyone in the right group. All comparisons between the groups are saved.
3. **What next?** Each group is a smaller problem of the same kind, so solve it recursively.
4. **Do we need to merge?** No. Once the left is sorted and the right is sorted, the whole array is sorted. [[merge-sort|Merge sort]] puts the work into combining; quick sort puts it into dividing.

## The core design idea

> Putting one element into its correct position also cuts the rest into two independent subproblems.

The more even the cut, the shallower the recursion. This is also its weakness: if the pivot happens to be the maximum or minimum every time, there are no two groups.

## Picture it: good and bad partitions

```mermaid
flowchart TD
  subgraph Even halves
    A[8] --> B[4]
    A --> C[3]
    B --> D[2]
    B --> E[1]
    C --> F[1]
    C --> G[1]
  end
  subgraph Only one fewer each time
    P[8] --> Q[7]
    Q --> R[6]
    R --> S[5]
    S --> T[…]
  end
```

The numbers in the nodes are subproblem sizes. The depth on one side is about $\log_2 n$; on the other it is $n$.

# How It Works {#how-it-works level=3}

## The steps

1. If the range has fewer than two elements, stop.
2. Choose a pivot. Here we use the easy-to-follow **Lomuto partition**, with the last element of the range as the pivot.
3. Let `i` mark the next free slot of the "smaller than pivot" region, and let `j` scan from left to right.
4. When $A[j] < pivot$, swap it with $A[i]$ and advance $i$ by one.
5. After the scan, swap the pivot with $A[i]$. The pivot is now in place.
6. Repeat on the left and right sides of the pivot.

## A worked example: one partition

Partition `[7, 2, 9, 4, 5]` with pivot = 5:

| j | A[j] | Check | Action | Array | i |
| :-: | :-: | --- | --- | --- | :-: |
| – | – | Start | – | 7 2 9 4 **5** | 0 |
| 0 | 7 | 7 < 5? No | Stays where it is | 7 2 9 4 **5** | 0 |
| 1 | 2 | 2 < 5? Yes | Swap with A[0] | 2 7 9 4 **5** | 1 |
| 2 | 9 | 9 < 5? No | Stays where it is | 2 7 9 4 **5** | 1 |
| 3 | 4 | 4 < 5? Yes | Swap with A[1] | 2 4 9 7 **5** | 2 |
| – | – | Scan finished | Swap the pivot with A[2] | 2 4 **5** 7 9 | 2 |

The 5 ends up at index 2, which is its position in the fully sorted result.

## Pseudocode

```text
QUICKSORT(A, lo, hi)
  if lo ≥ hi
      return
  p ← PARTITION(A, lo, hi)
  QUICKSORT(A, lo, p − 1)
  QUICKSORT(A, p + 1, hi)

PARTITION(A, lo, hi)
  pivot ← A[hi]
  i ← lo
  for j ← lo to hi − 1
      if A[j] < pivot
          swap A[i], A[j]
          i ← i + 1
  swap A[i], A[hi]
  return i
```

## Try it yourself

In the visualization below, enter a sequence that is **already sorted**, such as `1, 2, 3, 4, 5, 6, 7, 8`, and watch the call stack and the number of comparisons. Compare it with a random sequence, and you will see the worst case with your own eyes.

# Deep Dive {#deep-dive level=4}

## Correctness of the partition

**Loop invariant**: each time the `for` loop is entered,

- the elements of $A[lo..i-1]$ are smaller than the pivot;
- the elements of $A[i..j-1]$ are greater than or equal to the pivot;
- $A[hi]$ is the pivot.

**Initialization**: $i = j = lo$, both regions are empty, so it holds.

**Maintenance**: if $A[j] \ge pivot$, just advance $j$, and the second region gains one valid element. If $A[j] < pivot$, the swap brings the smaller element into the first region, and the element that was at $A[i]$ (which, unless it is $A[j]$ itself, is greater than or equal to the pivot) moves to the end of the second region. Both conditions still hold.

**Termination**: when $j = hi$, every element has been classified. After swapping the pivot to position $i$, everything on its left is smaller and everything on its right is greater than or equal to it.

## Overall correctness

Use induction on the length of the range. Length 0 or 1 is clearly sorted. Assume all shorter ranges are sorted correctly. After partitioning, the pivot is in place, and the left and right ranges are shorter than the original, so by assumption they are sorted correctly. Since left side < pivot ≤ right side, the whole range is ordered.

## Deriving the time complexity

Partitioning a range of length $n$ takes $n - 1$ comparisons. If the left side has $k$ elements:

$$
T(n) = T(k) + T(n - 1 - k) + \Theta(n)
$$

**Best**: an even cut each time, $T(n) \approx 2T(n/2) + \Theta(n)$. The recursion tree has $O(\log n)$ levels costing $\Theta(n)$ each, so $\Theta(n \log n)$.

**Worst**: $k = 0$ or $k = n-1$ each time:

$$
T(n) = T(n-1) + \Theta(n) = \Theta\left(\sum_{i=1}^{n} i\right) = \Theta(n^2)
$$

When the last element is the pivot, an **already sorted array** triggers exactly this worst case.

**Average (distinct elements, uniformly random pivot)**: let the elements in sorted order be $z_1 < z_2 < \dots < z_n$. $z_i$ and $z_j$ are compared if and only if, among the $j-i+1$ elements $z_i, \dots, z_j$, the first to be chosen as a pivot is $z_i$ or $z_j$. The probability is therefore $\frac{2}{j-i+1}$, and the expected number of comparisons is

$$
E[C] = \sum_{i=1}^{n-1} \sum_{j=i+1}^{n} \frac{2}{j-i+1} < 2n \sum_{k=2}^{n} \frac{1}{k} < 2n \ln n \approx 1.39\, n \log_2 n
$$

## Space complexity

Partitioning uses only constant space; the extra space comes from the call stack: $O(\log n)$ on average and $O(n)$ in the worst case. If we always **recurse into the shorter side first** and handle the longer side with a loop, each recursive range is at most half as long, which guarantees a stack depth of $O(\log n)$.

## Many duplicates

Lomuto partitioning puts every element equal to the pivot on the right side. If the whole array holds a single value, every partition is extremely uneven, and even a random pivot degrades to $\Theta(n^2)$. **Three-way partitioning** splits the elements into smaller, equal and larger regions and does not recurse into the equal part, which solves the problem.

## Strengths and weaknesses

**Strengths**: good average performance, a simple inner loop, cache-friendly sequential scans, no need to copy the whole array.

**Weaknesses**: worst case $O(n^2)$, not stable, performance depends on the choice of pivot.

# Implementation {#implementation level=5}

## Random pivot version

The visualization always uses the last element so that it is easy to follow. In real use, first swap a randomly chosen element to the end, which avoids the worst case caused by sorted input. This code also recurses into the shorter side first.

```cpp
#include <random>
#include <utility>
#include <vector>

int partitionRange(std::vector<int>& a, int lo, int hi) {
    static std::mt19937 rng(std::random_device{}());
    std::uniform_int_distribution<int> pick(lo, hi);
    std::swap(a[pick(rng)], a[hi]);      // move a random pivot to the end
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; ++j)
        if (a[j] < pivot) std::swap(a[i++], a[j]);
    std::swap(a[i], a[hi]);              // the pivot is in place
    return i;
}

void quickSort(std::vector<int>& a, int lo, int hi) {
    while (lo < hi) {
        int p = partitionRange(a, lo, hi);
        if (p - lo < hi - p) {           // recurse into the shorter side first
            quickSort(a, lo, p - 1);
            lo = p + 1;                  // handle the longer side with the loop
        } else {
            quickSort(a, p + 1, hi);
            hi = p - 1;
        }
    }
}

void quickSort(std::vector<int>& a) {
    quickSort(a, 0, static_cast<int>(a.size()) - 1);
}
```

```python
import random


def quick_sort(a):
    """Sorts in place in ascending order."""

    def partition(lo, hi):
        r = random.randint(lo, hi)        # move a random pivot to the end
        a[r], a[hi] = a[hi], a[r]
        pivot, i = a[hi], lo
        for j in range(lo, hi):
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]         # the pivot is in place
        return i

    def sort(lo, hi):
        while lo < hi:
            p = partition(lo, hi)
            if p - lo < hi - p:           # recurse into the shorter side first
                sort(lo, p - 1)
                lo = p + 1                # handle the longer side with the loop
            else:
                sort(p + 1, hi)
                hi = p - 1

    sort(0, len(a) - 1)
    return a
```

```javascript
// Sorts in place in ascending order
function quickSort(a) {
  const swap = (x, y) => { [a[x], a[y]] = [a[y], a[x]] }

  function partition(lo, hi) {
    swap(lo + Math.floor(Math.random() * (hi - lo + 1)), hi)  // move a random pivot to the end
    const pivot = a[hi]
    let i = lo
    for (let j = lo; j < hi; j++) {
      if (a[j] < pivot) swap(i++, j)
    }
    swap(i, hi)                       // the pivot is in place
    return i
  }

  function sort(lo, hi) {
    while (lo < hi) {
      const p = partition(lo, hi)
      if (p - lo < hi - p) {          // recurse into the shorter side first
        sort(lo, p - 1)
        lo = p + 1                    // handle the longer side with the loop
      } else {
        sort(p + 1, hi)
        hi = p - 1
      }
    }
  }

  sort(0, a.length - 1)
  return a
}
```

## Three-way partitioning for many duplicates

```cpp
#include <utility>
#include <vector>

// The range is [lo, hi]. Afterwards: smaller | equal | larger
void quickSort3(std::vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[lo + (hi - lo) / 2];
    int lt = lo, i = lo, gt = hi;
    while (i <= gt) {
        if (a[i] < pivot) std::swap(a[lt++], a[i++]);
        else if (a[i] > pivot) std::swap(a[i], a[gt--]);  // the swapped-in element is unchecked, so i stays
        else ++i;
    }
    quickSort3(a, lo, lt - 1);
    quickSort3(a, gt + 1, hi);
}
```

```python
def quick_sort_3way(a, lo=0, hi=None):
    """After partitioning: smaller | equal | larger"""
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return a
    pivot = a[(lo + hi) // 2]
    lt, i, gt = lo, lo, hi
    while i <= gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            a[i], a[gt] = a[gt], a[i]     # the swapped-in element is unchecked, so i stays
            gt -= 1
        else:
            i += 1
    quick_sort_3way(a, lo, lt - 1)
    quick_sort_3way(a, gt + 1, hi)
    return a
```

```javascript
// After partitioning: smaller | equal | larger
function quickSort3(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a
  const pivot = a[lo + Math.floor((hi - lo) / 2)]
  let lt = lo, i = lo, gt = hi
  while (i <= gt) {
    if (a[i] < pivot) { [a[lt], a[i]] = [a[i], a[lt]]; lt++; i++ }
    else if (a[i] > pivot) { [a[i], a[gt]] = [a[gt], a[i]]; gt-- }  // the swapped-in element is unchecked, so i stays
    else i++
  }
  quickSort3(a, lo, lt - 1)
  quickSort3(a, gt + 1, hi)
  return a
}
```

## Input and output

| Input | Output |
| --- | --- |
| `[7, 2, 9, 4, 5]` | `[2, 4, 5, 7, 9]` |
| `[3, 3, 3]` | `[3, 3, 3]` |
| `[]` | `[]` |

## Common mistakes

1. **Including the pivot in the recursion.** Calling `sort(lo, p)` may leave the range at the same size forever. With Lomuto partitioning, use `p - 1` and `p + 1`.
2. **Mixing Hoare partitioning with Lomuto's recursion ranges.** The common Hoare version returns a position that is not guaranteed to be the pivot's final position, so the ranges should be `[lo, p]` and `[p+1, hi]`.
3. **Always choosing the first or last element.** Sorted input is common in practice and causes $O(n^2)$ time and a very deep stack.
4. **Assuming a random pivot solves duplicates.** Many equal elements call for three-way partitioning, or Hoare partitioning that also swaps on equality.

# Beyond {#beyond level=6}

## Practical applications

- **Introsort**: mostly quick sort, switching to [[heap-sort|heap sort]] when the recursion depth passes a threshold, which guarantees $O(n \log n)$ in the worst case. `std::sort` in many C++ standard libraries uses this idea.
- **Quickselect**: to find the median or the $k$-th smallest, recurse only into the side containing the answer, $O(n)$ on average.
- **Switching for small ranges**: use [[insertion-sort|insertion sort]] when a subrange is short, to reduce recursion overhead.

## When to use it

- The data is in memory and supports random access.
- Average speed matters, and extra memory is limited.
- The original order of equal elements does not need to be kept.

## When not to use it

- You need a **stable** sort: consider merge sort.
- The worst-case time must be guaranteed: consider heap sort, merge sort or Introsort.
- The input may be crafted maliciously and the pivot choice is predictable.
- The data is on disk or in a linked list: merge sort fits better.

## Compared with similar algorithms

| Algorithm | Average | Worst | Extra space | Stable |
| --- | --- | --- | --- | :-: |
| Quick sort | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ | No |
| Merge sort | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | Yes |
| Heap sort | $O(n \log n)$ | $O(n \log n)$ | $O(1)$ | No |
| Insertion sort | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Yes |

## Variants and improvements

- **Median of three**: use the median of the first, middle and last elements as the pivot. Uneven partitions become less likely, but the worst case is not eliminated.
- **Hoare partition**: two pointers move inward from both ends, usually with fewer swaps than Lomuto.
- **Dual-pivot quick sort**: splits into three regions with two pivots. Java has used this kind of approach for sorting arrays of primitive types.

## What to read next

The prerequisite is [[recursion|Recursion]]. Next, read [[merge-sort|Merge Sort]] and compare why, although both are divide and conquer, one puts its work into combining and the other into dividing.
