---
id: recursion
summary: Define an answer in terms of a smaller version of the same problem. State when to stop and how to shrink the problem, and you can describe complex structures.
coreIdea: Assume the smaller problem is already solved, and focus only on what this level has to do.
tags: [recursion, call stack, mathematical induction]
metadata:
  complexityAssumptions: This is the complexity of the example, factorial, counted in multiplications, where n is the input value. In general it depends on the number and size of the subproblems and the extra work at each level.
  input: A non-negative integer n
  output: The factorial of n
  constraints: [There must be a base case, Every recursive call must get closer to the base case]
  designParadigm: [Recursion]
  applications: [Traversing trees and graphs, Divide-and-conquer algorithms, Parsing, Walking a file system]
relationships:
  呼叫堆疊 Call Stack: { label: Call Stack, note: How the computer remembers where each level is }
  merge-sort: { note: Recursively sorts the left and right halves }
  quick-sort: { note: Recursively sorts both sides of the pivot }
  dfs: { note: Recursion is the most natural way to write depth-first search }
  fibonacci-dp: { note: Shows how repeated subproblems can ruin a recursion }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Recursion is a function solving a problem by calling itself. Each call handles a **smaller** version, until it is small enough to answer directly.

## Why do we need it?

Some things are made of smaller copies of themselves: folders contain folders, comments have replies, every branch of a tree is a tree. Loops describe such structures awkwardly; recursion matches the shape of the data.

## What problem does it solve?

It turns "I don't know how many levels there are" into "I only need to handle one level".

## A simple example

$n! = n \times (n-1)!$, and $0! = 1$. So

$$
3! = 3 \times 2! = 3 \times 2 \times 1! = 3 \times 2 \times 1 \times 0! = 6
$$

## Complexity at a glance

Factorial needs $n$ multiplications, so the time is $O(n)$. There are $n+1$ calls alive at once, so the space is $O(n)$.

# Intuition {#intuition level=2}

## An everyday analogy

You are queueing at a cinema and want to know your position. You ask the person in front, "What number are you?" They don't know either, so they ask the person in front of them. The first person answers "number 1", and the answer travels back, growing by 1 each time.

Everyone does just two things: **ask the person in front**, then **add 1**. Nobody needs to see the whole queue.

## The obvious approach and its flaw

To list every file in a folder, you could write one loop, and another loop for the subfolders. But you don't know how many levels there are, and you cannot write infinitely many loops.

## Arriving at recursion step by step

1. The code that handles a subfolder is **exactly the same** as the code for the outer folder.
2. Since it is the same, simply call it again.
3. It stops naturally when there are no subfolders. That is the base case.

## The core design idea

> Trust that the smaller problems give correct answers, and only combine them into the answer for this level.

Beginners often try to trace every call in their head. In fact you only need to check two things: the base case is correct, and if the subproblems are correct then this level is correct. That is exactly mathematical induction.

## Picture it: calling and returning

```mermaid
sequenceDiagram
  participant A as fact(3)
  participant B as fact(2)
  participant C as fact(1)
  participant D as fact(0)
  A->>B: needs 2!
  B->>C: needs 1!
  C->>D: needs 0!
  D-->>C: 1
  C-->>B: 1 × 1 = 1
  B-->>A: 2 × 1 = 2
```

# How It Works {#how-it-works level=3}

## Steps of the design

1. **Define what the function means**: `fact(n)` returns $n!$. Say it in one sentence first.
2. **Base case**: which input can be answered directly? $0! = 1$.
3. **Recursive case**: how do the answers to smaller problems form the answer for this level?
4. **Check that it makes progress**: every call gets closer to the base case.

## A worked example: the call stack

Running `fact(3)`:

| Time | Call stack (top on the right) | What happens |
| :-: | --- | --- |
| 1 | fact(3) | 3 ≠ 0, wait for fact(2) |
| 2 | fact(3), fact(2) | Wait for fact(1) |
| 3 | fact(3), fact(2), fact(1) | Wait for fact(0) |
| 4 | fact(3), fact(2), fact(1), fact(0) | Base case, return 1 |
| 5 | fact(3), fact(2), fact(1) | 1 × 1, return 1 |
| 6 | fact(3), fact(2) | 2 × 1, return 2 |
| 7 | fact(3) | 3 × 2, return 6 |

Each level has its own `n`, and they do not interfere with one another.

## Pseudocode

```text
FACT(n)
  if n = 0
      return 1
  return n × FACT(n − 1)
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

Prove $fact(n) = n!$ by induction.

- **Base**: $fact(0) = 1 = 0!$.
- **Induction**: assume $fact(n-1) = (n-1)!$. Then $fact(n) = n \times (n-1)! = n!$.

**It stops**: the argument is a non-negative integer and decreases by 1 each time, so it must reach 0.

## Recurrences

Writing the running time as an equation lets us derive the complexity:

| Recurrence | Result | Example |
| --- | --- | --- |
| $T(n) = T(n-1) + O(1)$ | $O(n)$ | Factorial |
| $T(n) = T(n-1) + O(n)$ | $O(n^2)$ | Worst case of quick sort |
| $T(n) = T(n/2) + O(1)$ | $O(\log n)$ | Binary search |
| $T(n) = 2T(n/2) + O(n)$ | $O(n \log n)$ | Merge sort |
| $T(n) = 2T(n-1) + O(1)$ | $O(2^n)$ | Enumerating all subsets |

## Space complexity

Space depends on the **maximum depth**, not on the total number of calls. Enumerating subsets makes on the order of $2^n$ calls, but at most $O(n)$ levels exist at the same time.

## Tail recursion

If the recursive call is the last action of a function, the same stack frame could in theory be reused. Whether that happens depends on the language and the compiler: CPython does not optimize tail calls, C++ does not guarantee it, and most JavaScript engines do not implement it. Do not rely on it to avoid stack overflow.

## Strengths and weaknesses

**Strengths**: matches recursively structured data, short code, easy to prove by induction.

**Weaknesses**: function call overhead, depth limited by the stack, and a lot of waste if subproblems repeat.

# Implementation {#implementation level=5}

## Factorial

```cpp
#include <cstdint>

// n can be at most 20; anything larger overflows a 64-bit integer
std::uint64_t factorial(unsigned n) {
    if (n == 0) return 1;            // base case
    return n * factorial(n - 1);     // shrink the problem
}
```

```python
def factorial(n):
    if n < 0:
        raise ValueError("n must be a non-negative integer")
    if n == 0:                       # base case
        return 1
    return n * factorial(n - 1)      # shrink the problem
```

```javascript
// When n exceeds 18, the result is beyond the integers Number can represent exactly
function factorial(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a non-negative integer')
  if (n === 0) return 1              // base case
  return n * factorial(n - 1)        // shrink the problem
}
```

## A better showcase: the sum of a nested list

There is no need to know in advance how many levels there are.

```cpp
#include <vector>

struct Node {
    int value = 0;
    std::vector<Node> children;
};

int sumTree(const Node& node) {
    int total = node.value;
    for (const Node& child : node.children) total += sumTree(child);
    return total;                    // with no children the loop does not run: that is the base case
}
```

```python
def deep_sum(items):
    total = 0
    for x in items:
        total += deep_sum(x) if isinstance(x, list) else x
    return total                     # without nested lists there are no further calls
```

```javascript
function deepSum(items) {
  let total = 0
  for (const x of items) total += Array.isArray(x) ? deepSum(x) : x
  return total                       // without nested arrays there are no further calls
}
```

## Input and output

| Call | Result |
| --- | --- |
| `factorial(0)` | `1` |
| `factorial(5)` | `120` |
| `deep_sum([1, [2, [3, 4]], 5])` | `15` |

## Common mistakes

1. **Forgetting the base case**, or having a condition that is never met. For example, checking only `n == 0` and passing a negative number.
2. **Not shrinking the problem.** Calling `f(n)` from within `f(n)`.
3. **Forgetting to use the return value.** The subproblem is called, but its result is neither returned nor accumulated.
4. **Sharing mutable data between levels.** When backtracking, levels corrupt one another unless the state is restored.
5. **Going too deep.** Python's default recursion limit is about 1000.

# Beyond {#beyond level=6}

## Practical applications

Walking file systems and the DOM, parsing JSON and programming languages, handling comment threads, divide-and-conquer algorithms, and backtracking search.

## When to use it

- The data itself is tree-shaped or nested.
- The problem splits into smaller problems of the same kind.
- The depth is under control, for example halving each time.

## When not to use it

- Simple linear repetition: a loop is simpler and uses no stack.
- The depth may be proportional to a large input: use a loop with your own stack.
- Subproblems repeat a lot: add memoization, or use [[fibonacci-dp|dynamic programming]].

## Compared with similar concepts

| Method | Characteristics |
| --- | --- |
| Loop | State lives in variables; the stack does not grow |
| Recursion | State lives in the stack frame of each level |
| Divide and conquer | Recursively splits into **independent** subproblems, then combines them |
| Dynamic programming | Subproblems **repeat**, so their answers are stored |

## What to read next

[[merge-sort|Merge Sort]] shows how recursion can improve efficiency, [[dfs|Depth-First Search]] shows how recursion walks a structure, and [[fibonacci-dp|Fibonacci with Dynamic Programming]] shows when to stop using plain recursion.
