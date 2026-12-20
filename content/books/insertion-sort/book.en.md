---
id: insertion-sort
summary: Like arranging a hand of cards, take one new element at a time and insert it into the part that is already sorted. Very fast when there is little data or it is almost sorted.
coreIdea: The front is already in order, so a new element only has to move left until it sits right after the first element not larger than it.
tags: [sorting, stable sort, in-place sort, online algorithm]
metadata:
  complexityAssumptions: More precisely, the time is O(n + d), where d is the number of inversions. The average case assumes a random permutation.
  input: An array A of comparable elements
  output: A in ascending order (modified in place)
  constraints: [The elements must have a consistent ordering]
  designParadigm: [Incremental approach]
  applications: [Very small arrays, Nearly sorted data, Small ranges inside hybrid sorts]
relationships:
  big-o-notation: { note: Tell the best case from the worst case }
  selection-sort: { note: 'Fewer moves, but cannot exploit existing order' }
  bubble-sort: { note: Also a stable quadratic sort }
  quick-sort: { note: Often used for very short subranges }
  希爾排序 Shell Sort: { label: Shell Sort, note: 'Inserts with a large gap first, then shrinks the gap' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Insertion sort processes elements from left to right. When an element is processed, the part before it is already sorted, so it only has to be inserted in the right position.

## Why do we need it?

The worst case is $O(n^2)$, but its overhead is tiny, and the closer the data is to sorted, the faster it gets. Many standard library sorts switch to it for small ranges.

## What problem does it solve?

Sorting short or nearly ordered data with little code and constant space.

## A simple example

```diagram-array
+5+ *2* 4 1 | Take 2, insert it before 5
+2+ +5+ *4* 1 | Take 4, insert it between 2 and 5
+2+ +4+ +5+ *1* | Take 1, insert it at the front
+1+ +2+ +4+ +5+ | Done
```

## Complexity at a glance

Best $O(n)$, average and worst $O(n^2)$; space $O(1)$; stable.

# Intuition {#intuition level=2}

## An everyday analogy

When playing cards, your hand is already in order. You draw a new card and look from right to left, shifting every larger card to the right until you find its place and slide it in.

## The obvious approach and its flaw

Sorting everything again whenever a new element arrives wastes the fact that the front is already in order. Insertion sort preserves that fact.

## Arriving at it step by step

1. A single element is already sorted.
2. Given a sorted part and one more element, we only need to find the insertion point.
3. Everything left of the insertion point is not larger than the element, and everything right of it is larger. Because the front is ordered, scanning from right to left can stop at the first element that is not larger.
4. Repeat until there are no new elements.

## The core design idea

> Maintain a finished part, and extend it by one each time.

## Picture it: shifting instead of swapping

Inserting 4 into `[2, 5, 8]`:

```diagram-array
2 5 8 *4* | First save 4 in key
2 5 *8* ~8~ | 8 > 4, shift 8 right
2 *5* ~5~ 8 | 5 > 4, shift 5 right
2 +4+ 5 8 | 2 ≤ 4, put key into the empty slot
```

The gray cell is an empty slot waiting to be overwritten.

# How It Works {#how-it-works level=3}

## The steps

1. Start at $i = 1$ with $key = A[i]$.
2. Let $j = i - 1$. While $j \ge 0$ and $A[j] > key$, shift $A[j]$ one place to the right and decrease $j$ by 1.
3. Put $key$ into $A[j+1]$.
4. Increase $i$ by 1 and repeat to the end.

## A worked example

Sorting `[5, 2, 4, 1]`:

| i | key | Shifted elements | Why it stopped | Result |
| :-: | :-: | --- | --- | --- |
| 1 | 2 | 5 | Reached the start | **2 5** 4 1 |
| 2 | 4 | 5 | 2 ≤ 4 | **2 4 5** 1 |
| 3 | 1 | 5, 4, 2 | Reached the start | **1 2 4 5** |

## Pseudocode

```text
INSERTION-SORT(A)
  for i ← 1 to length(A) − 1
      key ← A[i]
      j ← i − 1
      while j ≥ 0 and A[j] > key
          A[j + 1] ← A[j]
          j ← j − 1
      A[j + 1] ← key
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Loop invariant**: at the start of each outer iteration, $A[0..i-1]$ contains the original first $i$ elements in sorted order.

- **Initialization**: $i = 1$, there is only one element.
- **Maintenance**: the inner loop shifts the elements larger than $key$ to the right, keeping their order. When it stops, the elements on the left are not larger than $key$ and those on the right are larger, so after placing $key$, $A[0..i]$ is sorted.
- **Termination**: $i = n$, the whole array is sorted.

## Deriving the time complexity

Let $d$ be the number of inversions. Each shift in the inner loop removes exactly one inversion, so the total number of shifts is $d$ and the total time is

$$
T(n) = \Theta(n + d)
$$

- **Best**: already sorted, $d = 0$, $\Theta(n)$.
- **Worst**: completely reversed, $d = n(n-1)/2$, $\Theta(n^2)$.
- **Average**: for a random permutation the expected $d$ is $n(n-1)/4$, $\Theta(n^2)$.

This also makes "almost sorted" precise: if every element is at most $k$ places from its correct position, the time is $O(nk)$.

## Does binary insertion help?

Finding the insertion point with [[binary-search|binary search]] reduces the comparisons to $O(n \log n)$, but the moves are still $O(n^2)$. It pays off only when comparisons are especially expensive.

## Edge cases

An empty array or a single element never enters the loop. With a strict `>`, equal elements never pass each other, so the sort is **stable**.

## Strengths and weaknesses

**Strengths**: stable, in place, adaptive, can sort data while receiving it.

**Weaknesses**: slow on reversed data or large random data.

# Implementation {#implementation level=5}

## Basic version

```cpp
#include <cstddef>
#include <vector>

void insertionSort(std::vector<int>& a) {
    for (std::size_t i = 1; i < a.size(); ++i) {
        int key = a[i];
        std::size_t j = i;
        while (j > 0 && a[j - 1] > key) {   // > keeps it stable
            a[j] = a[j - 1];                // shift right to open a slot
            --j;
        }
        a[j] = key;
    }
}
```

```python
def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:        # > keeps it stable
            a[j + 1] = a[j]                 # shift right to open a slot
            j -= 1
        a[j + 1] = key
    return a
```

```javascript
function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const key = a[i]
    let j = i - 1
    while (j >= 0 && a[j] > key) {          // > keeps it stable
      a[j + 1] = a[j]                       // shift right to open a slot
      j--
    }
    a[j + 1] = key
  }
  return a
}
```

## Input and output

| Input | Output | Shifts |
| --- | --- | :-: |
| `[5, 2, 4, 1]` | `[1, 2, 4, 5]` | 5 |
| `[1, 2, 3, 4]` | `[1, 2, 3, 4]` | 0 |

## Common mistakes

1. **Not saving `key` first.** Shifting overwrites it.
2. **Writing the conditions in the wrong order.** Reading `a[j]` before checking `j >= 0` goes out of bounds.
3. **Putting it back one place off.** The loop stops at `j`; the empty slot is `j + 1`.

# Beyond {#beyond level=6}

## Practical applications

- Hybrid sorting: [[quick-sort|quick sort]] and [[merge-sort|merge sort]] switch to insertion sort when a subrange is short.
- Timsort uses insertion sort to build short ordered runs, then merges them.
- A leaderboard that keeps receiving one new entry at a time.

## When to use it

There are only a few dozen items, the data is nearly sorted, or you need a short and stable implementation.

## When not to use it

Large amounts of random or reversed data.

## Compared with similar algorithms

| Algorithm | Way of thinking | When nearly sorted | Stable |
| --- | --- | --- | :-: |
| Insertion sort | Where does this element belong? | Close to $O(n)$ | Yes |
| Selection sort | Who belongs in this position? | Still $O(n^2)$ | No |
| Bubble sort | Are these two neighbors in order? | Depends on where the small elements are | Yes |

## Variants and improvements

Shell sort first sorts elements that are far apart, so that small elements move forward quickly, and finishes with an ordinary insertion sort. Its complexity depends on the chosen gap sequence.

## What to read next

[[merge-sort|Merge Sort]] extends the "already sorted part" from one element to half of the data.
