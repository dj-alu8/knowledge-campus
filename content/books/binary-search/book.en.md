---
id: binary-search
summary: In sorted data, check the middle element each time and throw away the half that cannot contain the target. A million items need at most 20 checks.
coreIdea: Use the fact that the data is sorted so that every comparison rules out half of the possibilities.
tags: [searching, sorted data, logarithmic time, loop invariant]
metadata:
  complexityAssumptions: The data supports O(1) random access and one comparison costs O(1). The space figure is for the iterative version; the recursive version needs an O(log n) call stack.
  input: An array A sorted in ascending order, and a target value
  output: The index of the target, or -1 if it is absent
  constraints: [The data must already be sorted by the comparison key, O(1) random access is required]
  designParadigm: [Decrease and conquer]
  applications: [Lookup inside database index nodes, Bisecting versions to find a bug, Binary search on the answer, lower_bound in standard libraries]
relationships:
  big-o-notation: { note: Understand what O(log n) means }
  linear-search: { note: A better fit when the data is unsorted or very small }
  對數 Logarithm: { label: Logarithm, note: The number of repeated halvings is the base-2 logarithm }
  二元搜尋樹 Binary Search Tree: { label: Binary Search Tree, note: Turns the halving idea into a structure that supports insertion and deletion }
  對答案二分 Binary Search on Answer: { label: Binary Search on Answer, note: Searching a monotonic space of answers }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Binary search finds something in **sorted** data. Instead of starting at the beginning, it looks straight at the middle. If the middle value is too small, the answer can only be in the right half; if it is too large, only in the left half. Every look discards about half of what remains.

## Why do we need it?

Scanning from start to end takes a number of steps proportional to the amount of data. A thousand times more data takes a thousand times longer. The steps of binary search grow only with how many times the data can be cut in half:

| Items | One by one (at most) | Binary search (at most) |
| ---: | ---: | ---: |
| 10 | 10 | 4 |
| 1,000 | 1,000 | 10 |
| 1,000,000 | 1,000,000 | 20 |
| 1,000,000,000 | 1,000,000,000 | 30 |

## What problem does it solve?

Given an array $A$ sorted in ascending order and a target $t$, find the position of $t$ or establish that it does not exist.

## A simple example

Find `21` in `[3, 8, 12, 17, 21, 29, 34]`:

```diagram-array
3 8 12 *17* 21 29 34 | 17 < 21, so 17 and the left half are impossible
~3~ ~8~ ~12~ ~17~ 21 *29* 34 | 29 > 21, so 29 and the right half are impossible
~3~ ~8~ ~12~ ~17~ +21+ ~29~ ~34~ | One left, and it is 21
```

Only 3 of the 7 elements were checked.

## Complexity at a glance

- Time: best $O(1)$, average and worst $O(\log n)$
- Space: $O(1)$ when written iteratively
- Preconditions: the data is sorted, and you can jump directly to any position

# Intuition {#intuition level=2}

## An everyday analogy

A friend thinks of a number from 1 to 100 and answers "too high" or "too low" after each guess. You would not start at 1; you would guess 50. Whether the answer is too high or too low, half of the numbers disappear at once.

## The obvious approach first

[[linear-search|Linear search]] compares elements one by one from the start. It is always correct and does not need sorted data. The trouble is that when we see that `A[0] = 3` is not 21, we have ruled out only **one** position.

The data is already in order, and we have not used that information at all.

## Arriving at binary search step by step

1. **What can one comparison tell us?** In a sorted array, if $A[i] < t$, then everything to the left of $i$ is also smaller than $t$. One comparison can rule out a whole stretch.
2. **Which position should we compare?** After checking position $i$, bad luck leaves us with the longer part. To make the worst case as good as possible, the two parts should be equally long.
3. **So choose the middle.** The remaining range is again a sorted array, so the same step can be repeated.
4. **When do we stop?** When we find the target, or when the range becomes empty. An empty range means every position was ruled out for a reason, so the target certainly does not exist.

## The core design idea

> It is not about jumping around. It is about keeping a promise at every step: if the target exists, it is still inside the current range.

This promise is called a **loop invariant**. Each step of the algorithm does just two things: shrink the range, and keep the promise true.

## Picture it: the decision tree

All search paths over 7 elements form a tree with three levels. Each comparison moves down one level:

```mermaid
flowchart TD
  A["A[3]"] -->|target is smaller| B["A[1]"]
  A -->|target is larger| C["A[5]"]
  B --> D["A[0]"]
  B --> E["A[2]"]
  C --> F["A[4]"]
  C --> G["A[6]"]
```

The number of levels is the maximum number of comparisons.

# How It Works {#how-it-works level=3}

## The steps

1. Set the closed range $[lo, hi] = [0, n-1]$: the positions where the target could be.
2. While $lo \le hi$ (the range is not empty), take the middle $mid = lo + \lfloor (hi - lo)/2 \rfloor$.
3. If $A[mid] = t$, return $mid$.
4. If $A[mid] < t$, set $lo = mid + 1$.
5. If $A[mid] > t$, set $hi = mid - 1$.
6. If the range becomes empty without a match, return $-1$.

## A worked example

Find `23` in `[2, 5, 8, 12, 16, 23, 38, 56, 72, 91]`:

| Step | lo | hi | mid | A[mid] | Decision | Why |
| :-: | :-: | :-: | :-: | :-: | --- | --- |
| 1 | 0 | 9 | 4 | 16 | 16 < 23, go right | Nothing at indices 0 to 4 exceeds 16 |
| 2 | 5 | 9 | 7 | 56 | 56 > 23, go left | Nothing at indices 7 to 9 is below 56 |
| 3 | 5 | 6 | 5 | 23 | Equal | Found, return 5 |

## What happens when the target is missing?

Look for `20` in the same array. The first two steps are the same, then we check `A[5] = 23 > 20`, so `hi = 4` while `lo = 5`. `lo > hi` means the range is empty: every position has been ruled out.

## Pseudocode

```text
BINARY-SEARCH(A, t)
  lo ← 0
  hi ← length(A) − 1
  while lo ≤ hi
      mid ← lo + ⌊(hi − lo) / 2⌋
      if A[mid] = t
          return mid
      else if A[mid] < t
          lo ← mid + 1
      else
          hi ← mid − 1
  return −1
```

## Try it yourself

The interactive visualization below really runs the algorithm. Search for a number that is **not** there and watch `lo` and `hi` cross. Then try the first and last elements.

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Loop invariant**: whenever the loop condition is checked, if $t$ occurs in $A$, then some position of $t$ lies within $[lo, hi]$.

- **Initialization**: $[0, n-1]$ is the whole array, so it clearly holds.
- **Maintenance**: suppose $A[mid] < t$. Because the array is ascending, every $i \le mid$ satisfies $A[i] \le A[mid] < t$, so none of them is the answer. Setting $lo$ to $mid + 1$ removes only impossible positions, and the invariant still holds. The case $A[mid] > t$ is symmetric.
- **Termination**: if we return $mid$, then $A[mid] = t$ and the answer is right. If we leave the loop because $lo > hi$, the range is empty, so by the invariant $t$ does not exist and returning $-1$ is right.

**Does it always stop?** Inside the loop $lo \le mid \le hi$, so both `lo = mid + 1` and `hi = mid − 1` shrink the length $hi - lo + 1$ by at least 1. The length is a non-negative integer and cannot decrease forever.

## Deriving the time complexity

Let the range have length $m$. After one comparison, at most $\lfloor m/2 \rfloor$ positions remain. Let $T(n)$ be the worst-case number of iterations:

$$
T(n) = T\left(\left\lfloor \tfrac{n}{2} \right\rfloor\right) + 1, \qquad T(0) = 0
$$

After $k$ iterations the remaining length is at most $\lfloor n / 2^k \rfloor$. It becomes 0 once $2^k > n$, therefore

$$
T(n) = \lfloor \log_2 n \rfloor + 1 = O(\log n)
$$

For $n = 10^6$ this gives $\lfloor 19.93 \rfloor + 1 = 20$ iterations.

- **Best** $O(1)$: the first middle element is the target.
- **Average** $O(\log n)$: about half of the nodes of the decision tree are on the lowest level, so the average depth is only about 1 less than the maximum.
- **Worst** $O(\log n)$: the target is on the lowest level, or does not exist.

## Can we go faster?

Not if comparisons are the only source of information. A comparison-based search is a binary decision tree that must distinguish $n$ positions, so it has at least $n$ nodes and at least $\lfloor \log_2 n \rfloor + 1$ levels. Binary search meets this lower bound exactly.

## Space complexity

The iterative version uses only three integers, so $O(1)$ space. The recursive version uses one stack frame per level, at most $O(\log n)$ of them.

## Preconditions and edge cases

| Situation | What happens |
| --- | --- |
| Empty array | `hi = -1`, the loop never runs, returns -1 |
| Single element | `lo = hi = 0`, one check |
| Duplicates | Finds one of them, but **not necessarily** the first |
| Unsorted data | No error, but it may miss an element that exists |
| Linked list | Walking to the middle takes $O(n)$, so the advantage is lost |

## Strengths and weaknesses

**Strengths**: grows extremely slowly, needs no extra space, and suits repeated queries.

**Weaknesses**: the data must be sorted and kept sorted; inserting into an ordinary array takes $O(n)$ moves; jumping around is less cache-friendly than a linear scan, so it is not necessarily faster on very small data.

# Implementation {#implementation level=5}

## Basic version

```cpp
#include <vector>

// Returns the index of target, or -1 if absent. a must be sorted in ascending order.
int binarySearch(const std::vector<int>& a, int target) {
    int lo = 0;
    int hi = static_cast<int>(a.size()) - 1;   // closed range [lo, hi]
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;          // avoids overflow of lo + hi
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;     // left half (including mid) is too small
        else hi = mid - 1;                     // right half (including mid) is too large
    }
    return -1;                                 // empty range: not found
}
```

```python
def binary_search(a, target):
    """Returns the index of target, or -1 if absent. a must be sorted in ascending order."""
    lo, hi = 0, len(a) - 1            # closed range [lo, hi]
    while lo <= hi:
        mid = (lo + hi) // 2          # Python integers never overflow
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1              # left half (including mid) is too small
        else:
            hi = mid - 1              # right half (including mid) is too large
    return -1                         # empty range: not found
```

```javascript
// Returns the index of target, or -1 if absent. a must be sorted in ascending order.
function binarySearch(a, target) {
  let lo = 0
  let hi = a.length - 1                          // closed range [lo, hi]
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)   // must be an integer
    if (a[mid] === target) return mid
    if (a[mid] < target) lo = mid + 1            // left half (including mid) is too small
    else hi = mid - 1                            // right half (including mid) is too large
  }
  return -1                                      // empty range: not found
}
```

## A useful variant: the first position not less than the target

In practice `lower_bound` is used more often. It handles duplicates and also tells you where an element should be inserted. Note that it uses a **half-open** range $[lo, hi)$, so the condition and the updates change accordingly.

```cpp
#include <vector>

// Returns the first index with a[i] >= target, or a.size() if all are smaller
int lowerBound(const std::vector<int>& a, int target) {
    int lo = 0, hi = static_cast<int>(a.size());
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid;                 // mid may still be the answer, keep it
    }
    return lo;
}
```

```python
def lower_bound(a, target):
    """Returns the first index with a[i] >= target, or len(a) if all are smaller."""
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid                  # mid may still be the answer, keep it
    return lo
```

```javascript
// Returns the first index with a[i] >= target, or a.length if all are smaller
function lowerBound(a, target) {
  let lo = 0
  let hi = a.length
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (a[mid] < target) lo = mid + 1
    else hi = mid                      // mid may still be the answer, keep it
  }
  return lo
}
```

## Input and output

| Call | Result |
| --- | --- |
| `binarySearch([2, 5, 8, 12, 16], 12)` | `3` |
| `binarySearch([2, 5, 8, 12, 16], 7)` | `-1` |
| `binarySearch([], 1)` | `-1` |
| `lowerBound([1, 3, 3, 3, 9], 3)` | `1` |
| `lowerBound([1, 3, 3, 3, 9], 4)` | `4` |

## Common mistakes

1. **Integer overflow in `mid = (lo + hi) / 2`.** With fixed-width integers, `lo + hi` can exceed the limit. Use `lo + (hi - lo) / 2`.
2. **Forgetting `+1` or `-1`.** With a closed range, writing `lo = mid` may stop shrinking the range when two elements remain, causing an infinite loop.
3. **Mixing the two range conventions.** `hi = n - 1` goes with `lo <= hi` and `hi = mid - 1`; `hi = n` goes with `lo < hi` and `hi = mid`.
4. **Using `lo < hi` in the closed-range version.** It skips the last remaining element.
5. **Assuming it finds the first duplicate.** Use `lowerBound` when you need a boundary.

# Beyond {#beyond level=6}

## Practical applications

- **Standard libraries**: `std::lower_bound` in C++, `bisect` in Python, `Arrays.binarySearch` in Java.
- **`git bisect`**: finds the first bad version in a series of commits. "Good → bad" is an ordered sequence.
- **Database indexes**: keys inside a B-tree node are sorted, so binary search can decide which child to visit.
- **Binary search on the answer**: to find the smallest feasible $x$, where every value above a feasible $x$ is also feasible, bisect the range of answers.

## When to use it

- The data is sorted, or will be sorted once and queried many times.
- Any position can be accessed quickly.
- The problem is monotonic: there is a boundary with all "no" on one side and all "yes" on the other.

## When not to use it

- The data is unsorted and queried only once. Sorting takes $O(n \log n)$; a direct scan takes only $O(n)$.
- Insertions and deletions are frequent: consider a balanced search tree.
- You only need to know whether something exists, without order or range queries: a hash table with average $O(1)$ fits better.

## Compared with similar algorithms

| Method | Time | Needs sorting | Best suited for |
| --- | --- | :-: | --- |
| Linear search | $O(n)$ | No | Small or unsorted data, single queries |
| Binary search | $O(\log n)$ | Yes | Static data, many queries |
| Interpolation search | Average $O(\log \log n)$ for uniform data, worst $O(n)$ | Yes | Evenly distributed values |
| Exponential search | $O(\log i)$, where $i$ is the target position | Yes | Unknown length, or a target near the start |
| Hash table | Average $O(1)$ | No | Only asking whether something exists |

## Variants and improvements

- `lower_bound` and `upper_bound`: their difference is the number of occurrences of a value.
- Searching a rotated sorted array: at least one half is always ordered, so first determine which one.
- Bisecting real numbers: run a fixed number of iterations, or stop when the range is smaller than the tolerance.

## What to read next

The prerequisite is [[big-o-notation|Big-O Notation]]. To learn how to obtain sorted data, read [[merge-sort|Merge Sort]] and [[quick-sort|Quick Sort]].
