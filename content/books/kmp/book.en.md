---
id: kmp
summary: When searching a text for a pattern, a mismatch does not mean starting over. The pattern's own repeated structure tells us which position to jump to next.
coreIdea: The part that already matched is known, so where to move after a failure can be worked out in advance.
tags: [strings, string matching, prefix function, linear time]
metadata:
  complexityAssumptions: n is the length of the text and m the length of the pattern; comparing characters is O(1). The best case is looking only for the first occurrence when it is at the very start of the text; finding all positions always takes O(n + m).
  input: A text T and a pattern P
  output: The starting positions of all occurrences of P in T
  constraints: ['The unit of comparison must be consistent, for example bytes or characters']
  designParadigm: [Preprocessing, Finite automaton]
  applications: [Pattern search in streams, Analyzing string periods, Biological sequence matching]
relationships:
  big-o-notation: { note: Understand amortized analysis }
  linear-search: { note: Naive matching is one attempt at every position }
  Rabin–Karp: { note: Compares with a rolling hash; easy to extend to several patterns }
  Boyer–Moore: { note: 'Compares from right to left; in practice it can often skip large parts of the text' }
  Aho–Corasick: { note: Extends the same idea to several patterns }
---

# Quick Insight {#quick-insight level=1}

## What is it?

KMP looks for a pattern of length $m$ in a text of length $n$. On a mismatch, the reading position in the text **never moves back**; only the alignment of the pattern is adjusted.

## Why do we need it?

The naive approach starts again from the next position after a failure and may compare the same characters over and over, taking $O(nm)$ in the worst case. KMP guarantees $O(n + m)$.

## What problem does it solve?

Finding every position where the pattern occurs in the text, including overlapping occurrences.

## A simple example

Finding `abac` in `ababac`:

```diagram-array
*a* *b* *a* b a c | The first 3 characters aba match, the 4th character b ≠ c
~a~ ~b~ *a* b a c | aba begins and ends with a, so align the pattern with this a
~a~ ~b~ +a+ +b+ +a+ +c+ | Keep matching forward, found at index 2
```

## Complexity at a glance

Time $O(n + m)$; extra space $O(m)$.

# Intuition {#intuition level=2}

## An everyday analogy

You are listening to a melody, waiting for a certain phrase. Halfway through it turns out to be something else, but there is no need to rewind, because you still remember the notes you just heard. You only have to ask: could the end of what I just heard also be the beginning of the phrase?

## The obvious approach and its flaw

At every position of the text, compare the pattern character by character:

```text
T = aaaaaaaab
P = aaab
```

Each position fails only at the last character, then we shift right by a single place and compare the same `a`s again.

## Arriving at it step by step

1. When we fail at position $j$ of the pattern, we already know that the last $j$ characters read from the text are $P[0..j-1]$.
2. To shift the pattern right and keep a partial match, some **end** of $P[0..j-1]$ must equal a **beginning** of $P$.
3. This depends only on the pattern, not on the text, so it can be computed in advance.
4. To avoid missing any answer, choose the longest one, which means the smallest shift.

## The core design idea

> A failure is not back to square one: at the moment of failure we still know a lot.

## Picture it: the prefix function

$\pi[i]$ is the length of the longest "identical prefix and suffix" of $P[0..i]$ that is **not the whole segment**:

| i | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| P[i] | a | b | a | b | a | c | a |
| π[i] | 0 | 0 | 1 | 2 | 3 | 0 | 1 |

For example, $P[0..4] = $ `ababa` begins with `aba` and ends with `aba`, so $\pi[4] = 3$.

# How It Works {#how-it-works level=3}

## The steps

**Phase one: compute $\pi$.** Match the pattern against itself.

**Phase two: search.** Let $j$ be the length matched so far, and read each character $c$ of the text in turn:

1. While $j > 0$ and $P[j] \ne c$, let $j = \pi[j-1]$ and try again.
2. If $P[j] = c$, increase $j$ by 1.
3. If $j = m$, report a match and let $j = \pi[m-1]$ to keep looking for overlapping results.

## A worked example

$P = $ `abac`, $\pi = [0, 0, 1, 0]$; $T = $ `ababac`:

| i | T[i] | j before | What happens | j after |
| :-: | :-: | :-: | --- | :-: |
| 0 | a | 0 | Match | 1 |
| 1 | b | 1 | Match | 2 |
| 2 | a | 2 | Match | 3 |
| 3 | b | 3 | P[3] = c does not match, j = π[2] = 1; P[1] = b matches | 2 |
| 4 | a | 2 | Match | 3 |
| 5 | c | 3 | Match, j = 4 = m, start is 5 − 4 + 1 = 2 | π[3] = 0 |

Each character of the text is read only once.

## Pseudocode

```text
PREFIX-FUNCTION(P)
  π[0] ← 0;  j ← 0
  for i ← 1 to m − 1
      while j > 0 and P[j] ≠ P[i]
          j ← π[j − 1]
      if P[j] = P[i]
          j ← j + 1
      π[i] ← j
  return π

KMP(T, P)
  π ← PREFIX-FUNCTION(P);  j ← 0
  for i ← 0 to n − 1
      while j > 0 and P[j] ≠ T[i]
          j ← π[j − 1]
      if P[j] = T[i]
          j ← j + 1
      if j = m
          report i − m + 1
          j ← π[j − 1]
```

# Deep Dive {#deep-dive level=4}

## Proof of correctness

**Invariant**: after processing $T[i]$ (and before reporting), $j$ is the largest length such that $P[0..j-1]$ equals a suffix of $T[0..i]$.

Before processing $T[i]$, let the length be $j$. If the new longest length is $k + 1$, then $P[0..k-1]$ must be a suffix of $T[0..i-1]$ and $P[k] = T[i]$. The values of $k$ that satisfy the first condition are exactly $j, \pi[j-1], \pi[\pi[j-1]-1], \dots, 0$, the lengths of the identical prefixes and suffixes of $P[0..j-1]$ from longest to shortest. The algorithm tries them in that order, so the first one with $P[k] = T[i]$ is the largest. No answer is missed.

When $j = m$ the whole pattern matches. Switching to $\pi[m-1]$ keeps the next longest possibility, so overlapping occurrences are found as well.

## Time complexity: amortized analysis

The inner `while` looks as if it might run many times, but watch $j$:

- Each character of the text increases $j$ by at most 1, so by at most $n$ in total.
- Each run of the `while` body decreases $j$ by at least 1.
- $j$ never goes below 0, so the total number of decreases cannot exceed the total increase, at most $n$.

The search is therefore $O(n)$. In the same way, computing $\pi$ is $O(m)$.

## Space complexity

Only $\pi$ is stored, $O(m)$. The text can be streamed one character at a time and need not be kept.

## Edge cases

- Empty pattern: conventions differ, so define the behavior first. The code in this book returns an empty result.
- Pattern longer than the text: naturally there are no results.
- Pattern `aaa` and text `aaaa`: positions 0 and 1 are found.

## Strengths and weaknesses

**Strengths**: linear worst-case time, never backs up in the text, suits streams.

**Weaknesses**: in ordinary text mismatches usually happen early, and its constants and branches mean it is not necessarily faster than the standard library.

# Implementation {#implementation level=5}

## Full implementation

```cpp
#include <string>
#include <vector>

std::vector<int> prefixFunction(const std::string& p) {
    std::vector<int> pi(p.size(), 0);
    int j = 0;
    for (std::size_t i = 1; i < p.size(); ++i) {
        while (j > 0 && p[j] != p[i]) j = pi[j - 1];
        if (p[j] == p[i]) ++j;
        pi[i] = j;
    }
    return pi;
}

// Compares bytes and returns all starting positions
std::vector<int> kmp(const std::string& text, const std::string& p) {
    std::vector<int> found;
    if (p.empty()) return found;
    std::vector<int> pi = prefixFunction(p);
    int j = 0, m = static_cast<int>(p.size());
    for (int i = 0; i < static_cast<int>(text.size()); ++i) {
        while (j > 0 && p[j] != text[i]) j = pi[j - 1];  // the text position i never moves back
        if (p[j] == text[i]) ++j;
        if (j == m) {
            found.push_back(i - m + 1);
            j = pi[j - 1];                               // allow overlaps
        }
    }
    return found;
}
```

```python
def prefix_function(p):
    pi, j = [0] * len(p), 0
    for i in range(1, len(p)):
        while j > 0 and p[j] != p[i]:
            j = pi[j - 1]
        if p[j] == p[i]:
            j += 1
        pi[i] = j
    return pi


def kmp(text, p):
    """Returns all starting positions, including overlapping ones."""
    if not p:
        return []
    pi, j, found = prefix_function(p), 0, []
    for i, c in enumerate(text):             # the text position i never moves back
        while j > 0 and p[j] != c:
            j = pi[j - 1]
        if p[j] == c:
            j += 1
        if j == len(p):
            found.append(i - len(p) + 1)
            j = pi[j - 1]                    # allow overlaps
    return found
```

```javascript
function prefixFunction(p) {
  const pi = Array(p.length).fill(0)
  for (let i = 1, j = 0; i < p.length; i++) {
    while (j > 0 && p[j] !== p[i]) j = pi[j - 1]
    if (p[j] === p[i]) j++
    pi[i] = j
  }
  return pi
}

// Returns all starting positions, including overlapping ones
function kmp(text, p) {
  if (!p) return []
  const pi = prefixFunction(p)
  const found = []
  for (let i = 0, j = 0; i < text.length; i++) {   // the text position i never moves back
    while (j > 0 && p[j] !== text[i]) j = pi[j - 1]
    if (p[j] === text[i]) j++
    if (j === p.length) {
      found.push(i - j + 1)
      j = pi[j - 1]                                // allow overlaps
    }
  }
  return found
}
```

## Input and output

| Call | Result |
| --- | --- |
| `prefixFunction("ababaca")` | `[0, 0, 1, 2, 3, 0, 1]` |
| `kmp("ababac", "abac")` | `[2]` |
| `kmp("aaaa", "aaa")` | `[0, 1]` |
| `kmp("abc", "d")` | `[]` |

## Common mistakes

1. **Setting `j = π[j]` on failure.** The matched length is $j$, so look up $\pi[j-1]$.
2. **Using `if` instead of `while`.** After falling back once it may still not match, so you must keep falling back.
3. **Setting `j = 0` after a match.** Overlapping results are missed.
4. **Starting from $i = 0$ when computing $\pi$.** A whole string does not count as its own prefix and suffix.

# Beyond {#beyond level=6}

## Practical applications

Detecting fixed markers in network streams, searching highly repetitive sequences (such as DNA), and computing the smallest period of a string.

## When to use it

You need a worst-case guarantee, the text can be read only once, or the pattern has a lot of repeated structure.

## When not to use it

For ordinary text search, use what your language provides. For several patterns, use Aho–Corasick. When errors must be tolerated, use methods based on edit distance.

## Compared with similar algorithms

| Algorithm | Preprocessing | Worst-case search | Notable for |
| --- | --- | --- | --- |
| Naive matching | None | $O(nm)$ | Simplest |
| KMP | $O(m)$ | $O(n)$ | Never backs up in the text |
| Rabin–Karp | $O(m)$ | $O(nm)$ | Linear on average, can look for several patterns at once |
| Z algorithm | $O(m)$ | $O(n)$ | Described by prefix match lengths, a closely related idea |

## Variants and improvements

- **String period**: if $m - \pi[m-1]$ divides $m$, it is the length of the string's smallest repeating unit.
- **Full automaton**: precompute the transition for every state and every character, so each character takes exactly one lookup. The price is space proportional to the size of the alphabet.

## What to read next

If the argument "total increase bounds total decrease" feels unfamiliar, go back to amortized analysis in [[big-o-notation|Big-O Notation]].
