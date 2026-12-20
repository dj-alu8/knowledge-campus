---
id: merge-sort
summary: Cut the data in half, sort each half, then merge the two ordered parts. O(n log n) is guaranteed whatever the input looks like.
coreIdea: 'Merging two sorted sequences is cheap: just keep comparing the front elements of each.'
tags: [sorting, divide and conquer, stable sort, external sorting]
metadata:
  complexityAssumptions: Array version with one temporary array of length n, without the "skip the merge when already in order" optimization.
  input: An array A of comparable elements
  output: A in ascending order, with equal elements keeping their original order
  constraints: [The array version needs O(n) extra space]
  designParadigm: [Divide and conquer]
  applications: [Stable sorting, Sorting linked lists, External sorting of data larger than memory, Counting inversions]
relationships:
  recursion: { note: Recursively sorts the left and right halves }
  big-o-notation: { note: Understand where O(n log n) comes from }
  quick-sort: { note: 'Needs less extra space, but O(n²) in the worst case' }
  heap-sort: { note: 'Needs only constant extra space, but is not stable' }
  insertion-sort: { note: Often used instead for very short subranges }
  快取區域性 Cache Locality: { label: Cache Locality, note: 'Merging reads and writes sequentially, which is cache-friendly' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Merge sort is a **divide-and-conquer** sort: cut the array in half, sort each half, then merge them into one ordered array.

## Why do we need it?

Its performance does not depend on the input. It is always $O(n \log n)$, and it is **stable**: equal elements keep their original order. If you sort by name and then by class, people in the same class are still ordered by name.

## What problem does it solve?

You need predictable sorting time, you need stability, or the data is too large to fit in memory at once.

## A simple example

Merging two sorted parts, `[2, 7]` and `[4, 5]`:

```diagram-array
*2* 7 *4* 5 | Compare 2 and 4, take 2
~2~ *7* *4* 5 | Compare 7 and 4, take 4
~2~ *7* ~4~ *5* | Compare 7 and 5, take 5
+2+ +4+ +5+ +7+ | The right side is used up, append the remaining 7
```

## Complexity at a glance

Time is always $O(n \log n)$; the array version uses $O(n)$ space; stable.

# Intuition {#intuition level=2}

## An everyday analogy

Two teachers have each sorted a pile of exam papers by seat number. To combine the piles, look only at the top paper of each, take the one with the smaller number, and repeat until one pile is gone. You never need to look at the papers underneath.

## The obvious approach and its flaw

[[insertion-sort|Insertion sort]] merges just **one** element at a time into the sorted part, moving half of the data on average, for a total of $O(n^2)$.

## Arriving at it step by step

1. Merging two sequences of very different lengths gains us little.
2. If both sides are equally long, one scan over $n$ elements merges two sequences of $n/2$.
3. Where do those two sequences of $n/2$ come from? Obtain them the same way.
4. Keep cutting until one element is left. It is naturally ordered.

## The core design idea

> Turn the hard job of "sorting" into many easy jobs of "merging".

## Picture it: take apart, then merge

```mermaid
flowchart TD
  A["7 2 5 4"] --> B["7 2"]
  A --> C["5 4"]
  B --> D["7"]
  B --> E["2"]
  C --> F["5"]
  C --> G["4"]
  D --> H["2 7"]
  E --> H
  F --> I["4 5"]
  G --> I
  H --> J["2 4 5 7"]
  I --> J
```

# How It Works {#how-it-works level=3}

## The steps

1. If the range has fewer than two elements, stop.
2. Cut in the middle and recursively sort the left and right halves.
3. Point $i$ and $j$ at the start of each half, and each time put the smaller one into the temporary array.
4. When one side runs out, append everything left on the other side.
5. Copy the temporary result back into the original array.

## A worked example: the final merge

Left half `[2, 7]`, right half `[4, 5]`:

| Step | Left remaining | Right remaining | Decision | Output |
| :-: | --- | --- | --- | --- |
| 1 | 2 7 | 4 5 | 2 ≤ 4, take left | 2 |
| 2 | 7 | 4 5 | 7 > 4, take right | 2 4 |
| 3 | 7 | 5 | 7 > 5, take right | 2 4 5 |
| 4 | 7 | (empty) | Append the left side | 2 4 5 7 |

## Pseudocode

```text
MERGE-SORT(A, lo, hi)              ▷ range [lo, hi)
  if hi − lo < 2
      return
  mid ← ⌊(lo + hi) / 2⌋
  MERGE-SORT(A, lo, mid)
  MERGE-SORT(A, mid, hi)
  MERGE(A, lo, mid, hi)

MERGE(A, lo, mid, hi)
  i ← lo;  j ← mid
  for k ← lo to hi − 1
      if j = hi or (i < mid and A[i] ≤ A[j])
          T[k] ← A[i];  i ← i + 1
      else
          T[k] ← A[j];  j ← j + 1
  copy T[lo..hi−1] to A[lo..hi−1]
```

# Deep Dive {#deep-dive level=4}

## Correctness of the merge

**Loop invariant**: at the start of each iteration, $T[lo..k-1]$ contains the $k - lo$ smallest elements of the two halves in order, and $A[i]$ and $A[j]$ are the smallest elements not yet taken from their respective halves.

Each half is ordered, so the minimum of the remaining elements must be $A[i]$ or $A[j]$. Putting the smaller one into $T[k]$ maintains the invariant. When the loop ends, $T$ contains all the elements in sorted order.

Overall correctness follows by induction on the length: both halves are shorter than the original range, so by assumption they are sorted correctly, and the merge then gives an ordered result.

## Deriving the time complexity

$$
T(n) = 2T(n/2) + cn, \qquad T(1) = c
$$

Assume $n = 2^k$ and draw the recursion tree:

| Level | Subproblems | Size of each | Merge cost of the level |
| :-: | :-: | :-: | :-: |
| 0 | 1 | $n$ | $cn$ |
| 1 | 2 | $n/2$ | $cn$ |
| 2 | 4 | $n/4$ | $cn$ |
| … | … | … | … |
| $\log_2 n$ | $n$ | 1 | $cn$ |

There are $\log_2 n + 1$ levels, each costing $cn$, so $T(n) = cn(\log_2 n + 1) = \Theta(n \log n)$. The way we cut does not depend on the data, so best, average and worst are all the same.

## A lower bound for comparison sorting

$n$ distinct elements have $n!$ permutations. When sorting by comparisons alone, the decision tree needs at least $n!$ leaves, so its height is at least $\log_2(n!) = \Omega(n \log n)$. Up to constant factors, the number of comparisons made by merge sort is optimal.

## Space complexity

The temporary array takes $O(n)$ and the call stack $O(\log n)$, for a total of $O(n)$. A linked list can be relinked directly and needs no temporary array.

## Stability

The key is to **take the left side** on ties. The condition must be $A[i] \le A[j]$; changing it to $<$ lets equal elements from the right go first, which loses stability.

## Edge cases

An empty array or a single element returns immediately. With an odd length, the halves differ by one element, which does not affect correctness.

## Strengths and weaknesses

**Strengths**: guaranteed worst-case time, stable, sequential access, easy to parallelize.

**Weaknesses**: needs extra space; for data in memory, the constant is usually larger than that of quick sort.

# Implementation {#implementation level=5}

## Top-down

```cpp
#include <algorithm>
#include <vector>

void mergeSort(std::vector<int>& a, std::vector<int>& tmp, int lo, int hi) {
    if (hi - lo < 2) return;                       // range [lo, hi)
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, tmp, lo, mid);
    mergeSort(a, tmp, mid, hi);
    int i = lo, j = mid;
    for (int k = lo; k < hi; ++k) {
        if (j == hi || (i < mid && a[i] <= a[j]))  // take left on ties: stable
            tmp[k] = a[i++];
        else
            tmp[k] = a[j++];
    }
    std::copy(tmp.begin() + lo, tmp.begin() + hi, a.begin() + lo);
}

void mergeSort(std::vector<int>& a) {
    std::vector<int> tmp(a.size());                // allocated once
    mergeSort(a, tmp, 0, static_cast<int>(a.size()));
}
```

```python
def merge_sort(a):
    """Returns a new sorted list without modifying the input."""
    if len(a) < 2:
        return a[:]
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:          # take left on ties: stable
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    return out + left[i:] + right[j:]    # one of them is always empty
```

```javascript
function mergeSort(a) {
  const tmp = new Array(a.length)                  // allocated once
  function sort(lo, hi) {                          // range [lo, hi)
    if (hi - lo < 2) return
    const mid = (lo + hi) >> 1
    sort(lo, mid)
    sort(mid, hi)
    let i = lo, j = mid
    for (let k = lo; k < hi; k++) {
      tmp[k] = j === hi || (i < mid && a[i] <= a[j]) ? a[i++] : a[j++]  // take left on ties
    }
    for (let k = lo; k < hi; k++) a[k] = tmp[k]
  }
  sort(0, a.length)
  return a
}
```

## Input and output

| Input | Output |
| --- | --- |
| `[7, 2, 5, 4]` | `[2, 4, 5, 7]` |
| `[3]` | `[3]` |
| `[]` | `[]` |

## Common mistakes

1. **Forgetting to append the rest.** When one side runs out, the other still has data.
2. **Allocating a new large array for every merge.** Share a single temporary array.
3. **Losing stability by comparing with `<`.**
4. **Using `shift()` to take the first element.** On a JavaScript array it may be $O(n)$, which slows everything down.

# Beyond {#beyond level=6}

## Practical applications

- **External sorting**: sort a large file in chunks, write them back to disk, then do a multiway merge. Only a small part of each chunk has to be in memory at a time.
- **Timsort**: Python's built-in sort is based on merging and exploits ordered runs already present in the data.
- **Counting inversions**: whenever the merge takes an element from the right, it forms an inversion with every element remaining on the left.

## When to use it

You need stability or a worst-case guarantee, you are sorting a linked list, or the data does not fit in memory.

## When not to use it

Memory is very limited, or there is very little data.

## Compared with similar algorithms

| Algorithm | Where the work happens | Worst | Extra space | Stable |
| --- | --- | --- | --- | :-: |
| Merge sort | Merging | $O(n \log n)$ | $O(n)$ | Yes |
| Quick sort | Partitioning | $O(n^2)$ | $O(\log n)$ | No |
| Heap sort | Maintaining the heap | $O(n \log n)$ | $O(1)$ | No |

## Variants and improvements

- **Bottom-up**: start from length 1 and merge pairs; no recursion needed.
- **Skipping unnecessary merges**: if $A[mid-1] \le A[mid]$, the two halves already join in order. With this check, sorted input drops to $O(n)$ (provided the copying is skipped as well).
- **Natural merge sort**: start merging from ordered runs that already exist in the data.

## What to read next

[[quick-sort|Quick Sort]] is also divide and conquer, but puts the work in the splitting phase. Comparing the two is a good way to understand design trade-offs.
