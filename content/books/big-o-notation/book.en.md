---
id: big-o-notation
summary: A language for describing how cost grows as data grows. It ignores hardware and constants, so we can compare approaches before writing any code.
coreIdea: Do not ask how many seconds a program takes. Ask how many times more work there is when the data doubles.
tags: [complexity, asymptotic analysis, mathematics]
metadata:
  applications: [Comparing algorithms, Estimating how much data can be handled, Finding performance bottlenecks]
  constraints: [Describes growth only for sufficiently large inputs, You must first state which operation is being counted]
relationships:
  binary-search: { note: The classic example of O(log n) }
  merge-sort: { note: The classic example of O(n log n) }
  對數 Logarithm: { label: Logarithm, note: Understand how often something can be halved }
  效能工程 Performance Engineering: { label: Performance Engineering, note: 'Beyond complexity, constants and cache effects must be measured' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Big-O describes an **upper bound** on how cost grows with the amount of data $n$. $O(n)$ means growth no faster than some fixed multiple of $n$; $O(n^2)$ means no faster than some fixed multiple of $n^2$.

## Why do we need it?

"My program takes 0.3 seconds" depends on the computer, the language and the data. Big-O removes those factors and keeps only what belongs to the method itself: the shape of the growth.

## What problem does it solve?

Deciding whether an approach will survive future scale while the data is still small, or even before the program is written.

## A simple example

Assuming $10^8$ basic operations per second, the approximate times are:

| Growth | $n = 1{,}000$ | $n = 1{,}000{,}000$ |
| --- | --- | --- |
| $O(\log n)$ | under 1 microsecond | under 1 microsecond |
| $O(n)$ | 0.01 ms | 10 ms |
| $O(n \log n)$ | 0.1 ms | 0.2 s |
| $O(n^2)$ | 10 ms | about 2.8 hours |

## Complexity at a glance

From slowest to fastest growth: $O(1) < O(\log n) < O(n) < O(n \log n) < O(n^2) < O(2^n) < O(n!)$

# Intuition {#intuition level=2}

## An everyday analogy

To send 1 GB from Taipei to Kaohsiung, you could use the network or ride over with a hard drive. With little data the network is faster. Past a certain amount the drive wins, because the riding time hardly depends on how much data it holds. The network is $O(n)$; delivering the drive is close to $O(1)$. An approach with a large constant can still win once there is enough data.

## The obvious approach and its flaw

Timing the program directly is useful but has three limits: the result changes on another computer, it only covers the data sizes you **tested**, and the program has to be written first.

## Arriving at Big-O step by step

1. Count basic operations instead of seconds. Say a program needs $3n^2 + 5n + 20$ of them.
2. At $n = 1000$, the three terms are 3,000,000, 5,000 and 20. The last two barely matter.
3. The coefficient 3 changes with the language and the way we count, and does not affect the **shape** of the growth: when $n$ doubles, the cost roughly quadruples.
4. So we keep only $n^2$.

## The core design idea

> When the data is large enough, the fastest-growing term decides everything.

## Picture it: what happens to the cost when the data doubles?

| Complexity | $n \to 2n$ |
| --- | --- |
| $O(1)$ | Unchanged |
| $O(\log n)$ | A fixed amount more |
| $O(n)$ | 2 times |
| $O(n \log n)$ | A little more than 2 times |
| $O(n^2)$ | 4 times |
| $O(n^3)$ | 8 times |
| $O(2^n)$ | The square of the original |

# How It Works {#how-it-works level=3}

## Steps of an analysis

1. Define what $n$ is. Graph problems often need two variables, $V$ and $E$.
2. Choose the basic operation to count, such as comparisons.
3. Write down the number of operations. Consecutive steps add; nested steps multiply.
4. Keep the fastest-growing term and drop the coefficient.
5. State whether it is the best, average or worst case.

## A worked example

```text
for i ← 0 to n − 1            outer loop: n times
    for j ← i + 1 to n − 1    round i: n − 1 − i times
        compare A[i], A[j]
```

The total number of comparisons is not $n \times n$ but

$$
(n-1) + (n-2) + \dots + 1 + 0 = \frac{n(n-1)}{2} = \frac{1}{2}n^2 - \frac{1}{2}n = O(n^2)
$$

## Complexity of common structures

| Structure | Complexity | Reason |
| --- | --- | --- |
| One pass | $O(n)$ | Once per element |
| Halving the problem each time | $O(\log n)$ | It can be halved only about $\log_2 n$ times |
| One pass with a halving search each time | $O(n \log n)$ | Multiply |
| Two loops, one after the other | $O(n + m)$ | Add, not multiply |
| All subsets | $O(2^n)$ | Each element is in or out |

# Deep Dive {#deep-dive level=4}

## Formal definition

$f(n) = O(g(n))$ means that there are positive constants $c$ and $n_0$ such that

$$
0 \le f(n) \le c \cdot g(n) \quad \text{for all } n \ge n_0
$$

## An example proof

Show that $3n^2 + 5n + 20 = O(n^2)$. When $n \ge 1$, $5n \le 5n^2$ and $20 \le 20n^2$, so

$$
3n^2 + 5n + 20 \le 28n^2
$$

Taking $c = 28$ and $n_0 = 1$ satisfies the definition. The constants need not be the smallest possible; they only have to exist.

## Big-O, Big-Ω and Big-Θ

| Symbol | Meaning | Think of it as |
| --- | --- | --- |
| $O(g)$ | Grows no faster than $g$ | ≤ |
| $\Omega(g)$ | Grows at least as fast as $g$ | ≥ |
| $\Theta(g)$ | Upper and lower bounds match | = |

Strictly speaking, linear search "is" also $O(n^2)$, because an upper bound does not have to be tight. In practice, people who say Big-O usually mean the tightest known upper bound.

## An upper bound is not the worst case

"Upper bound" and "worst case" are two different things. First choose a case, which gives you a function; then describe that function with $O$, $\Omega$ or $\Theta$. For example, the best case of [[insertion-sort|insertion sort]] is $\Theta(n)$ and its worst case is $\Theta(n^2)$.

## Why is the base of the logarithm omitted?

The change-of-base formula $\log_a n = \log_b n / \log_b a$ shows that different bases differ only by a constant factor, so they are the same in Big-O. The base of an exponential cannot be dropped, though: $3^n / 2^n = 1.5^n$ grows without bound.

## Amortized analysis

A dynamic array occasionally has to move all of its elements, so a single `push` is $O(n)$ in the worst case. But if the capacity doubles each time, the total moved over $n$ pushes is less than $1 + 2 + 4 + \dots < 2n$, which averages to $O(1)$ each. This is called **amortized** $O(1)$, and it does not depend on any assumption about probability.

## Limitations

- Constants are hidden. $100n$ is slower than $n^2$ when $n < 100$.
- Caches, branch prediction, disks and networks are not described.
- When the input is small, the trend may not be informative.

# Implementation {#implementation level=5}

## Counting operations yourself

Rather than trusting a table, count directly. The functions below return the number of operations of each pattern.

```cpp
#include <cstdint>

std::int64_t linearSteps(std::int64_t n) {
    std::int64_t steps = 0;
    for (std::int64_t i = 0; i < n; ++i) ++steps;
    return steps;                                  // n
}

std::int64_t pairSteps(std::int64_t n) {
    std::int64_t steps = 0;
    for (std::int64_t i = 0; i < n; ++i)
        for (std::int64_t j = i + 1; j < n; ++j) ++steps;
    return steps;                                  // n(n-1)/2
}

std::int64_t halvingSteps(std::int64_t n) {
    std::int64_t steps = 0;
    for (; n > 0; n /= 2) ++steps;
    return steps;                                  // floor(log2 n) + 1
}
```

```python
def linear_steps(n):
    steps = 0
    for _ in range(n):
        steps += 1
    return steps                      # n


def pair_steps(n):
    steps = 0
    for i in range(n):
        for _ in range(i + 1, n):
            steps += 1
    return steps                      # n(n-1)/2


def halving_steps(n):
    steps = 0
    while n > 0:
        n //= 2
        steps += 1
    return steps                      # floor(log2 n) + 1
```

```javascript
function linearSteps(n) {
  let steps = 0
  for (let i = 0; i < n; i++) steps++
  return steps                        // n
}

function pairSteps(n) {
  let steps = 0
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) steps++
  }
  return steps                        // n(n-1)/2
}

function halvingSteps(n) {
  let steps = 0
  for (; n > 0; n = Math.floor(n / 2)) steps++
  return steps                        // floor(log2 n) + 1
}
```

## Input and output

| n | One pass | All pairs | Repeated halving |
| ---: | ---: | ---: | ---: |
| 8 | 8 | 28 | 4 |
| 1,000 | 1,000 | 499,500 | 10 |

## Common mistakes

1. **Ignoring the cost of function calls.** Calling `includes` or `in` on an array inside a loop may cost $O(n)$ each time, making the whole thing $O(n^2)$.
2. **Seeing two loops and saying $O(n^2)$.** Loops in sequence add. For nested loops, look at how many times the inner one really runs.
3. **Calling every variable $n$.** When two inputs have different lengths, write $O(n + m)$ or $O(nm)$.
4. **Ignoring string concatenation.** Building a new string repeatedly in a loop can add up to $O(n^2)$ copying.

# Beyond {#beyond level=6}

## Practical applications

A rough estimate, at about $10^8$ simple operations per second, of the size that can be handled in one second:

| Complexity | Approximate $n$ |
| --- | ---: |
| $O(n!)$ | 11 |
| $O(2^n)$ | 26 |
| $O(n^3)$ | 450 |
| $O(n^2)$ | 10,000 |
| $O(n \log n)$ | 4,000,000 |
| $O(n)$ | 100,000,000 |

These are orders of magnitude only; real results still have to be measured.

## When to use it

Choosing algorithms, predicting growth, and ruling out infeasible designs early.

## When it is not enough on its own

When two approaches have the same complexity, or the amount of data is fixed and small, measure with a profiling tool.

## Compared with similar concepts

| Method | The question it answers |
| --- | --- |
| Asymptotic analysis | How does the cost grow with scale? |
| Benchmarking | How long does it take on this machine with this data? |
| Profiling | Which part of the program takes the time? |

## What to read next

Comparing the $O(n)$ of [[linear-search|linear search]] with the $O(\log n)$ of [[binary-search|binary search]] is the quickest way to build intuition.
