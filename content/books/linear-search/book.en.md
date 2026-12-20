---
id: linear-search
summary: Check elements one by one from the first until the target is found or everything has been seen. It needs no preconditions and can always be used.
coreIdea: Without any information about order, the only way to be sure the target is absent is to look at every element.
tags: [searching, unsorted data, fundamentals]
metadata:
  complexityAssumptions: One comparison costs O(1). The average case assumes that the target exists and is equally likely to be at any position.
  input: A sequence A in any order, and a target value
  output: The index of the first match, or -1 if there is none
  constraints: [No sorting required, No random access required]
  designParadigm: [Exhaustive search]
  applications: [Small lists, Streaming data, Searching by a custom condition]
relationships:
  big-o-notation: { note: Understand the meaning of O(n) }
  binary-search: { note: Much faster when the data is already sorted }
  雜湊表 Hash Table: { label: Hash Table, note: Trades extra space for average O(1) lookups }
  快取區域性 Cache Locality: { label: Cache Locality, note: Explains why scanning small data sequentially is fast }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Linear search compares each element from start to end and stops when it finds a match.

## Why do we need it?

Much data is unsorted and queried only once. Sorting it just for one query would be slower. Linear search requires no preparation.

## What problem does it solve?

Finding the first element in data of **any order** that equals a target or satisfies a condition.

## A simple example

Find `9` in `[7, 3, 9, 4]`:

```diagram-array
*7* 3 9 4 | 7 ≠ 9
~7~ *3* 9 4 | 3 ≠ 9
~7~ ~3~ +9+ 4 | Found at index 2
```

## Complexity at a glance

Best $O(1)$, average and worst $O(n)$; extra space $O(1)$.

# Intuition {#intuition level=2}

## An everyday analogy

You do not know which pocket your keys are in, so you feel each one in turn. Nothing tells you where they are more likely to be, so no order is smarter than another.

## The obvious approach and its limit

Linear search is itself the most obvious approach. What deserves thought is its limit: each comparison rules out only **one** position. With no order to exploit, knowing that $A[0] \ne t$ says nothing about the other positions.

## Arriving at it step by step

1. The target could be anywhere, so every position must be a candidate.
2. If we skip a position and answer "not there", the answer may be wrong.
3. So we have to look at all of them. The only optimization available is to **stop on a match**.

## The core design idea

> Assume as little as possible to be applicable as widely as possible.

## Picture it: one fewer each time

| Checked | Candidates left ($n = 8$) | With binary search |
| :-: | :-: | :-: |
| 0 | 8 | 8 |
| 1 | 7 | at most 4 |
| 2 | 6 | at most 2 |
| 3 | 5 | at most 1 |

# How It Works {#how-it-works level=3}

## The steps

1. Start at index 0.
2. If the current element equals the target, return the index.
3. Otherwise move to the next one.
4. If everything has been seen without a match, return −1.

## A worked example

Find `8` in `[4, 8, 8, 1]`:

| i | A[i] | Check | Decision |
| :-: | :-: | --- | --- |
| 0 | 4 | Not equal | Continue; position 0 is ruled out |
| 1 | 8 | Equal | Return 1 at once; the later 8 is never checked |

Looking for `5` would check all four elements and finally return −1.

## Pseudocode

```text
LINEAR-SEARCH(A, t)
  for i ← 0 to length(A) − 1
      if A[i] = t
          return i
  return −1
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Loop invariant**: before index $i$ is checked, nothing in $A[0..i-1]$ equals $t$.

- **Initialization**: $i = 0$, there are no earlier elements, so it holds.
- **Maintenance**: we continue only if $A[i] \ne t$, so nothing in $A[0..i]$ equals $t$.
- **Termination**: on an early return, $i$ is the **first** match; after seeing everything, the array does not contain $t$.

## Deriving the time complexity

- **Best**: the target is first, 1 comparison.
- **Worst**: the target is last or absent, $n$ comparisons.
- **Average**: when the target exists and every position is equally likely,

$$
E = \sum_{i=1}^{n} i \cdot \frac{1}{n} = \frac{n+1}{2} = \Theta(n)
$$

## Why can't it be faster?

On unsorted data, any correct algorithm must look at every element in the worst case. If it skipped a position, the target could be placed exactly there and the algorithm would answer wrongly. The lower bound is therefore $\Omega(n)$, and linear search is already optimal.

## Edge cases

- Empty sequence: returns −1 immediately.
- Duplicates: returns the first one.
- The floating-point value `NaN`: it is not equal to itself, so `==` never finds it.

## Strengths and weaknesses

**Strengths**: no preconditions, works on linked lists and streams, sequential access is cache-friendly, and any condition can be used.

**Weaknesses**: too slow for large data with frequent queries.

# Implementation {#implementation level=5}

## Basic version

```cpp
#include <cstddef>
#include <vector>

// Returns the index of the first match, or -1 if there is none
int linearSearch(const std::vector<int>& a, int target) {
    for (std::size_t i = 0; i < a.size(); ++i)
        if (a[i] == target) return static_cast<int>(i);   // stop on a match
    return -1;
}
```

```python
def linear_search(a, target):
    """Returns the index of the first match, or -1 if there is none."""
    for i, value in enumerate(a):
        if value == target:
            return i                  # stop on a match
    return -1
```

```javascript
// Returns the index of the first match, or -1 if there is none
function linearSearch(a, target) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) return i     // stop on a match
  }
  return -1
}
```

In practice you can use the standard library: `std::find` in C++, `list.index` in Python (raises an exception when nothing is found) and `indexOf` in JavaScript.

## Input and output

| Call | Result |
| --- | --- |
| `linearSearch([7, 3, 9, 4], 9)` | `2` |
| `linearSearch([4, 8, 8, 1], 8)` | `1` |
| `linearSearch([], 1)` | `-1` |

## Common mistakes

1. **Returning "not found" inside the loop.** One mismatch does not mean no match; wait until the loop has ended.
2. **Calling linear search repeatedly inside a loop.** Looking up $m$ targets one at a time costs $O(nm)$; build a hash set first.
3. **Treating the return value as a boolean.** Index `0` is falsy in Python and JavaScript, while `-1` is truthy.

# Beyond {#beyond level=6}

## Practical applications

Settings lists, menu items, logs without an index, streams that can only be read from the start, and full table scans in databases.

## When to use it

- There is little data, or only one query.
- The data is unsorted, and the condition cannot be expressed as a key.

## When not to use it

- The data is sorted: use [[binary-search|binary search]].
- There are many repeated queries: sort first, or build a hash table.

## Compared with similar algorithms

| Method | Preparation | One query | Best suited for |
| --- | --- | --- | --- |
| Linear search | None | $O(n)$ | A few queries |
| Binary search | Sorting, $O(n \log n)$ | $O(\log n)$ | Static data, many queries |
| Hash table | Building, average $O(n)$ | Average $O(1)$ | Equality lookups only |

## Variants and improvements

- **Sentinel**: place the target at the end to avoid a bounds check on every step. The complexity is the same; only the constant shrinks.
- **Self-organizing list**: move an element forward once it is found. Useful when a few items are queried often.

## What to read next

Read [[binary-search|Binary Search]] and see how much difference the single fact "it is sorted" makes.
