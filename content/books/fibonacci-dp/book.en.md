---
id: fibonacci-dp
summary: Meet dynamic programming through the simplest example. Saving answers you have already computed turns an exponential-time recursion into linear time.
coreIdea: Compute each subproblem only once, then look the answer up.
tags: [dynamic programming, memoization, overlapping subproblems, recursion]
metadata:
  complexityAssumptions: Counts additions, assuming each one is O(1). When n is large the numbers grow longer and the real cost is higher. The space figure is for the version that keeps only two variables; the table version is O(n).
  input: A nonnegative integer n
  output: The n-th Fibonacci number F(n), where F(0) = 0 and F(1) = 1
  constraints: [Fixed-width integers will overflow]
  designParadigm: [Dynamic programming]
  applications: [Introduction to dynamic programming, Counting problems such as climbing stairs, Linear recurrences]
relationships:
  recursion: { note: Starts from a recurrence relation }
  big-o-notation: { note: Compare exponential and linear growth }
  kadane: { note: Also keeps only the previous state }
  floyd-warshall: { note: A more advanced example of dynamic programming }
  矩陣快速冪 Matrix Exponentiation: { label: Matrix Exponentiation, note: Finds the n-th term with O(log n) multiplications }
---

# Quick Insight {#quick-insight level=1}

## What is it?

In the Fibonacci sequence each term is the sum of the two before it: 0, 1, 1, 2, 3, 5, 8, 13, … This book uses it to explain **dynamic programming**: storing the answers to subproblems to avoid computing them again.

## Why do we need it?

Writing the recursion straight from the definition takes more than 40 billion calls to compute $F(50)$; dynamic programming needs no more than 50 additions. Only a few lines of code change, but the difference is between "waiting for minutes" and "done in an instant".

## What problem does it solve?

How to avoid wasted computation when a problem breaks into smaller problems and those smaller problems **keep reappearing**.

## A simple example

```diagram-array
0 1 *1* 2 3 5 | F(2) = F(1) + F(0) = 1
0 1 1 *2* 3 5 | F(3) = F(2) + F(1) = 2
0 1 1 2 *3* 5 | F(4) = F(3) + F(2) = 3
0 1 1 2 3 *5* | F(5) = F(4) + F(3) = 5
```

## Complexity at a glance

| Approach | Time | Space |
| --- | --- | --- |
| Plain recursion | $O(\varphi^n)$, $\varphi \approx 1.618$ | $O(n)$ |
| Dynamic programming (table) | $O(n)$ | $O(n)$ |
| Dynamic programming (two variables) | $O(n)$ | $O(1)$ |

# Intuition {#intuition level=2}

## An everyday analogy

A colleague asks, "What is last month's revenue plus this month's?" and you spend an hour working it out. The next day someone else asks the same question. You don't compute it again; you look at yesterday's notes. Dynamic programming is the habit of **taking notes**.

## The obvious approach and its flaw

```text
FIB(n) = FIB(n − 1) + FIB(n − 2)
```

Look at what `FIB(5)` calls:

```mermaid
flowchart TD
  A["F(5)"] --> B["F(4)"]
  A --> C["F(3)"]
  B --> D["F(3)"]
  B --> E["F(2)"]
  C --> F["F(2)"]
  C --> G["F(1)"]
  D --> H["F(2)"]
  D --> I["F(1)"]
```

`F(3)` appears twice and `F(2)` three times. The larger $n$ gets, the worse the repetition. Yet there are only $n + 1$ **different** subproblems.

## Arriving at it step by step

1. There are only $n+1$ different answers, but we compute exponentially many times.
2. Save each answer the first time and reuse it. This is **memoization** (top-down).
3. Now look at the dependencies: $F(i)$ only needs smaller terms. So compute from small to large, and recursion is not needed at all. This is **tabulation** (bottom-up).
4. Look again: computing $F(i)$ uses only the previous two terms, and everything else can be thrown away. Keep just two variables.

## The core design idea

> Overlapping subproblems + optimal substructure (or answers that can be combined) = dynamic programming applies.

## Picture it: the dependencies form a chain

```mermaid
flowchart LR
  F0["F(0)"] --> F2["F(2)"]
  F1["F(1)"] --> F2
  F1 --> F3["F(3)"]
  F2 --> F3
  F2 --> F4["F(4)"]
  F3 --> F4
```

# How It Works {#how-it-works level=3}

## Steps for designing a dynamic program

1. **Define the state**: $dp[i]$ is the $i$-th Fibonacci number.
2. **Write the transition**: $dp[i] = dp[i-1] + dp[i-2]$.
3. **Set the base cases**: $dp[0] = 0$, $dp[1] = 1$.
4. **Decide the order**: from small to large, so the values needed are already computed.
5. **Compress the space**: keep only the states that will still be used.

## A worked example: two variables

With `a` and `b` as two neighboring terms, compute $F(6)$:

| Step | a | b | Meaning |
| :-: | :-: | :-: | --- |
| Start | 0 | 1 | F(0), F(1) |
| 1 | 1 | 1 | F(1), F(2) |
| 2 | 1 | 2 | F(2), F(3) |
| 3 | 2 | 3 | F(3), F(4) |
| 4 | 3 | 5 | F(4), F(5) |
| 5 | 5 | 8 | F(5), F(6) |
| 6 | 8 | 13 | a is F(6) = 8 |

## Pseudocode

```text
FIB(n)
  a ← 0;  b ← 1
  repeat n times
      (a, b) ← (b, a + b)
  return a
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Loop invariant**: after $i$ iterations, $a = F(i)$ and $b = F(i+1)$.

- **Initialization**: $i = 0$, $a = 0 = F(0)$, $b = 1 = F(1)$.
- **Maintenance**: the new $a$ is $F(i+1)$, and the new $b$ is $F(i) + F(i+1) = F(i+2)$.
- **Termination**: after $n$ iterations, $a = F(n)$.

## Why is plain recursion exponential?

Let $C(n)$ be the number of calls, with $C(0) = C(1) = 1$ and $C(n) = C(n-1) + C(n-2) + 1$. Induction shows that

$$
C(n) = 2F(n+1) - 1
$$

Since $F(n) \approx \varphi^n / \sqrt{5}$, where $\varphi = \frac{1 + \sqrt{5}}{2}$, we get $C(n) = \Theta(\varphi^n)$. For $n = 50$: $C(50) = 2 \times 20{,}365{,}011{,}074 - 1 \approx 4.07 \times 10^{10}$.

## The complexity formula for dynamic programming

$$
\text{time} = \text{number of states} \times \text{transition cost per state}
$$

Here that is $(n+1) \times O(1) = O(n)$. The formula applies to most dynamic programming problems.

## About big numbers

$F(n)$ has about $0.209n$ decimal digits. When $n$ is large, a single addition itself takes $O(n)$ bit operations, so the total bit cost is $O(n^2)$.

## Edge cases

- $n = 0$ returns 0. Some definitions start from $F(1) = F(2) = 1$, so check before using.
- A 64-bit unsigned integer holds at most $F(93)$; JavaScript's `Number` is only exact up to $F(78)$.

## Strengths and weaknesses

**Strengths**: repeated computations are reduced to one, and the space can often be compressed further.

**Weaknesses**: you need to find the right state definition; with too many states, memory becomes the bottleneck.

# Implementation {#implementation level=5}

## The two-variable version

```cpp
#include <cstdint>

// n is at most 93; beyond that it exceeds a 64-bit unsigned integer
std::uint64_t fib(unsigned n) {
    std::uint64_t a = 0, b = 1;
    for (unsigned i = 0; i < n; ++i) {
        std::uint64_t next = a + b;
        a = b;
        b = next;
    }
    return a;
}
```

```python
def fib(n):
    if n < 0:
        raise ValueError("n must be a nonnegative integer")
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b              # the right side is fully evaluated first
    return a
```

```javascript
// Uses BigInt to stay exact when n > 78
function fib(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a nonnegative integer')
  let a = 0n
  let b = 1n
  for (let i = 0; i < n; i++) [a, b] = [b, a + b]
  return a
}
```

## The memoized version

It keeps the recursive form and only adds looking up and storing.

```cpp
#include <cstdint>
#include <vector>

std::uint64_t fibMemo(unsigned n, std::vector<std::uint64_t>& memo) {
    if (n < 2) return n;
    if (memo[n] != 0) return memo[n];                  // already computed
    return memo[n] = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
}

std::uint64_t fibMemo(unsigned n) {
    std::vector<std::uint64_t> memo(n + 1, 0);
    return fibMemo(n, memo);
}
```

```python
def fib_memo(n, memo=None):
    if memo is None:
        memo = {}
    if n < 2:
        return n
    if n not in memo:                # compute only if missing
        memo[n] = fib_memo(n - 1, memo) + fib_memo(n - 2, memo)
    return memo[n]
```

```javascript
function fibMemo(n, memo = new Map()) {
  if (n < 2) return BigInt(n)
  if (!memo.has(n)) memo.set(n, fibMemo(n - 1, memo) + fibMemo(n - 2, memo))
  return memo.get(n)
}
```

## Input and output

| n | Result |
| :-: | ---: |
| 0 | 0 |
| 1 | 1 |
| 10 | 55 |
| 50 | 12586269025 |

## Common mistakes

1. **Updating the variables one after another.** `a = b; b = a + b` uses the already changed `a`; you need a temporary value.
2. **Building a table but never looking in it.** Check whether the answer exists before computing.
3. **Using a mutable object as a default argument in Python.** `memo={}` is shared between calls; use `None`.
4. **Off-by-one loop counts.** Check with $n = 0$ and $n = 1$.

# Beyond {#beyond level=6}

## Practical applications

Fibonacci itself is rarely used directly, but the same pattern is everywhere: the number of ways to climb stairs 1 or 2 steps at a time, the number of ways to tile a $2 \times n$ board with $1 \times 2$ dominoes, the [[kadane|maximum subarray]], edit distance, knapsack problems, and [[floyd-warshall|Floyd-Warshall]].

## When to use dynamic programming

Subproblems repeat, and the answer to a large problem can be assembled from the answers to small ones.

## When not to use it

- Subproblems are independent: divide and conquer is enough, for example [[merge-sort|merge sort]].
- The number of states grows exponentially.
- The locally best choice at each step has been proven correct: a greedy method is simpler.

## Comparing the two approaches

| | Memoization (top-down) | Tabulation (bottom-up) |
| --- | --- | --- |
| Form | Recursion plus a cache | Loop |
| What is computed | Only the states needed | Usually all of them |
| Stack | May be deep | Not used |
| Space compression | Hard | Easy |

## Variants and improvements

- **Matrix exponentiation**: the entries of $\begin{pmatrix}1&1\\1&0\end{pmatrix}^n$ are Fibonacci numbers, so only $O(\log n)$ matrix multiplications are needed.
- **Closed form**: $F(n) = (\varphi^n - \psi^n)/\sqrt{5}$, but floating-point error makes it suitable only for small $n$.

## What to read next

Read [[kadane|Kadane's Algorithm]] next and practice defining states and transitions yourself.
