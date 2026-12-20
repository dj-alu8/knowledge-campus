---
id: kadane
summary: Find the contiguous segment with the largest sum in a list of positive and negative numbers. One scan and two remembered numbers are enough.
coreIdea: If the sum accumulated so far is negative, carrying it along only drags down what follows, so start again from the current position.
tags: [dynamic programming, subarray, linear time, streaming]
metadata:
  complexityAssumptions: Each addition and comparison is O(1).
  input: A numeric array A with at least one element
  output: The largest sum of a nonempty contiguous subarray
  constraints: [The subarray must be contiguous, This book requires the subarray to be nonempty]
  designParadigm: [Dynamic programming]
  applications: [Largest rise in a stock price, Detecting signal segments, The brightest rectangle in an image]
relationships:
  fibonacci-dp: { note: 'First get to know states, transitions and rolling variables' }
  big-o-notation: { note: Compare how fast the three solutions grow }
  前綴和 Prefix Sum: { label: Prefix Sum, note: The maximum subarray is the largest difference of prefix sums }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Kadane's algorithm finds the **contiguous segment with the largest sum** in an array. It scans once from left to right, and at each step makes one decision: attach the current number to the previous segment, or start again here?

## Why do we need it?

Checking every segment takes at least $O(n^2)$. This method needs only $O(n)$ time and two variables, and can even handle streams too large to store.

## What problem does it solve?

The maximum subarray problem. For example: given daily profits and losses, find the consecutive period with the highest total profit.

## A simple example

```diagram-array
-2 1 -3 *4* *-1* *2* *1* -5 4 | The largest sum is 4 − 1 + 2 + 1 = 6
```

## Complexity at a glance

Time is always $O(n)$; space $O(1)$.

# Intuition {#intuition level=2}

## An everyday analogy

You pick up money along the road, and sometimes lose some. If at some point the total in your pocket is negative (you are in debt), the best thing is to forget everything before and start counting from here. If there is something left, carry it along.

## The obvious approach and its flaw

Enumerating every start and end gives $n(n+1)/2$ segments. Even when accumulating while extending, it takes $O(n^2)$. Many segments share the same end but are computed separately.

## Arriving at it step by step

1. Group all segments by where they **end**. The maximum must appear in one of the groups.
2. What is the best segment ending at position $i$? It must contain $A[i]$.
3. Before $A[i]$ there is either nothing, or a segment ending at $i-1$. If we attach one, it should of course be the one with the largest sum.
4. So we only need the answer for the previous position.

## The core design idea

> Asking for "the largest overall" is hard; asking for "the largest ending here" is easy.

## Picture it: extend or restart

| A[i] | Best before it | Extend | Restart | Choice |
| :-: | :-: | :-: | :-: | --- |
| 4 | −2 | 2 | 4 | Restart |
| −1 | 4 | 3 | −1 | Extend |

# How It Works {#how-it-works level=3}

## The steps

1. Let `current = best = A[0]`.
2. For each following element $x$, let `current = max(x, current + x)`.
3. Let `best = max(best, current)`.
4. Return `best`.

## A worked example

$A = [-2, 1, -3, 4, -1, 2, 1, -5, 4]$:

| x | current + x | current | Decision | best |
| :-: | :-: | :-: | --- | :-: |
| −2 | – | −2 | Initialize | −2 |
| 1 | −1 | 1 | Restart | 1 |
| −3 | −2 | −2 | Extend | 1 |
| 4 | 2 | 4 | Restart | 4 |
| −1 | 3 | 3 | Extend | 4 |
| 2 | 5 | 5 | Extend | 5 |
| 1 | 6 | 6 | Extend | **6** |
| −5 | 1 | 1 | Extend | 6 |
| 4 | 5 | 5 | Extend | 6 |

Note that −1 does not break the segment, because the accumulated 3 is still positive.

## Pseudocode

```text
KADANE(A)
  current ← A[0];  best ← A[0]
  for i ← 1 to length(A) − 1
      current ← max(A[i], current + A[i])
      best ← max(best, current)
  return best
```

# Deep Dive {#deep-dive level=4}

## States and transitions

Let $f(i)$ be the largest sum of a nonempty subarray ending at $i$:

$$
f(0) = A[0], \qquad f(i) = A[i] + \max(0,\; f(i-1)), \qquad \text{answer} = \max_i f(i)
$$

## Proof of correctness

A subarray ending at $i$ is either $[A[i]]$ itself, or some nonempty subarray ending at $i-1$ followed by $A[i]$. The latter has sum $s + A[i]$, which is largest when $s$ is largest, that is, $s = f(i-1)$. The larger of the two is $f(i)$. Every nonempty subarray has exactly one end, so the maximum over all $i$ is the answer. ∎

## Seen through prefix sums

Let $S_k = A[0] + \dots + A[k-1]$. Then the sum of $A[l..r]$ is $S_{r+1} - S_l$. For a fixed $r$, we just subtract the smallest $S_l$ ($l \le r$). Maintaining the minimum prefix sum while scanning gives the same answer. This also shows that it is the same problem as "buy at the lowest point, sell later".

## Deriving the complexity

Each element costs one addition and two comparisons, $\Theta(n)$. Any correct algorithm must read every element, so it cannot be faster. $f(i)$ depends only on $f(i-1)$, so one variable is enough: space $O(1)$.

## Edge cases

- **All numbers negative**: the answer is the largest of them. Initializing with 0 would wrongly return 0.
- **Empty segment allowed**: if the problem allows it, the answer becomes $\max(0, best)$.
- **Empty array**: under this book's definition there is no answer, so treat it as invalid input.
- **Several equal maximums**: with a strict greater-than, the one that ends earliest is kept.

## Strengths and weaknesses

**Strengths**: very short, linear, handles streams.

**Weaknesses**: only works for contiguous segments and addition; variations such as length limits need other methods.

# Implementation {#implementation level=5}

## Returning the segment's position too

```cpp
#include <stdexcept>
#include <vector>

struct Segment { long long sum; int start, end; };   // range [start, end]

Segment maxSubarray(const std::vector<int>& a) {
    if (a.empty()) throw std::invalid_argument("the array must not be empty");
    long long current = a[0];
    int start = 0;
    Segment best{current, 0, 0};
    for (int i = 1; i < static_cast<int>(a.size()); ++i) {
        if (current < 0) {              // the past is a burden, restart
            current = a[i];
            start = i;
        } else {
            current += a[i];
        }
        if (current > best.sum) best = {current, start, i};
    }
    return best;
}
```

```python
def max_subarray(a):
    """Returns (largest sum, start, end); end is included in the segment."""
    if not a:
        raise ValueError("the array must not be empty")
    current, start = a[0], 0
    best = (a[0], 0, 0)
    for i in range(1, len(a)):
        if current < 0:                 # the past is a burden, restart
            current, start = a[i], i
        else:
            current += a[i]
        if current > best[0]:
            best = (current, start, i)
    return best
```

```javascript
// Returns { sum, start, end }; end is included in the segment
function maxSubarray(a) {
  if (!a.length) throw new RangeError('the array must not be empty')
  let current = a[0]
  let start = 0
  let best = { sum: current, start: 0, end: 0 }
  for (let i = 1; i < a.length; i++) {
    if (current < 0) {                  // the past is a burden, restart
      current = a[i]
      start = i
    } else {
      current += a[i]
    }
    if (current > best.sum) best = { sum: current, start, end: i }
  }
  return best
}
```

## Input and output

| Input | Sum | Segment |
| --- | :-: | --- |
| `[-2, 1, -3, 4, -1, 2, 1, -5, 4]` | 6 | Index 3 to 6 |
| `[-3, -1, -2]` | −1 | Index 1 to 1 |
| `[5]` | 5 | Index 0 to 0 |

## Common mistakes

1. **Initializing `best` to 0.** Gives the wrong answer when all numbers are negative.
2. **Restarting only when the element is negative.** What matters is whether the **accumulated sum** is negative, not the current element.
3. **Updating in the wrong order.** Update `current` first, then compare with `best`.
4. **Confusing it with the maximum "subsequence".** A subsequence need not be contiguous, so you would simply add up all the positive numbers.

# Beyond {#beyond level=6}

## Practical applications

- **Maximum profit from a single trade**: run the algorithm on the daily price differences.
- **Maximum sum rectangle in two dimensions**: fix the top and bottom boundaries, sum each column between them, then run it. An $R \times C$ matrix takes $O(R^2 C)$.
- Detecting high-scoring segments in gene sequences.

## When to use it

Finding the largest (or smallest) sum of a contiguous segment, especially when the data can be scanned only once.

## When not to use it

- The segment length has upper or lower limits: use prefix sums with a monotonic queue.
- Different ranges are queried repeatedly: use a segment tree.

## Comparing the solutions

| Solution | Time | Space |
| --- | --- | --- |
| Enumerate and re-sum | $O(n^3)$ | $O(1)$ |
| Enumerate and accumulate | $O(n^2)$ | $O(1)$ |
| Divide and conquer | $O(n \log n)$ | $O(\log n)$ |
| Kadane | $O(n)$ | $O(1)$ |

## Variants and improvements

- **Circular arrays**: the answer is the larger of the ordinary maximum and "total − minimum subarray"; the case where all numbers are negative needs separate handling.
- **Maximum product subarray**: multiplying by a negative number flips the sign, so track both the maximum and the minimum.

## What to read next

[[fibonacci-dp|Fibonacci with Dynamic Programming]] uses a simpler example to show the same trick of keeping only the states you need.
