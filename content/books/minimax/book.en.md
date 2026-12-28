---
id: minimax
summary: "The foundation of game-playing programs. Alpha-beta pruning skips moves that cannot affect the result, giving exactly the same answer while looking deeper."
coreIdea: "Assume the opponent always plays the best move, then choose what is best for you among what remains."
tags: ["game tree","zero-sum game","pruning","chess"]
metadata:
  complexityAssumptions: "b moves per turn and depth d; the best case is alpha-beta trying the best move first, and the average column lists minimax without pruning"
  input: "A game tree, or a position with rules for moves"
  output: "The outcome when both play best, and the best move"
  constraints: ["Suits two-player, zero-sum games with open information","Complex games cannot be searched to the end, so positions must be estimated"]
  designParadigm: ["Recursion","Exhaustive search","Branch and bound"]
  applications: ["Tic-tac-toe and chess programs","Decision analysis under opposition"]
relationships:
  recursion: { note: "Each level is the same problem with the roles swapped" }
  dfs: { note: "Visits the game tree depth first" }
  a-star-search: { note: "Search without an opponent" }
  driving-side: { note: A game in which the interests agree }
---

# Quick Insight {#quick-insight level=1}

## What is it?

When playing chess you think: "if I go there, how will they answer?" Minimax turns this into rules:

- **My** turn (MAX): choose the move with the **largest** score.
- The **opponent's** turn (MIN): assume they choose the **smallest**.

## A simple example

I have three moves, the opponent has three replies to each, and the numbers are my final score:

```mermaid
flowchart TD
  R["MAX = 3"] --> A["A: MIN = 3"]
  R --> B["B: MIN = 2"]
  R --> C["C: MIN = 2"]
  A --> a1["3"]
  A --> a2["12"]
  A --> a3["8"]
  B --> b1["2"]
  B -.-> b2["4"]
  B -.-> b3["6"]
  C --> c1["14"]
  C --> c2["5"]
  C --> c3["2"]
```

- Move A: the opponent picks 3.
- Move B: the opponent picks 2.
- Move C: the opponent picks 2.

So play A, for a result of **3**. There is a 6 under B and a 14 under C, but the opponent will not let you have them.

## Pruning

Looking at B, the very first reply gives 2, already worse than the 3 from A. The remaining 4 and 6 need not be examined, since the opponent can hold B to 2 or less.

# Intuition {#intuition level=2}

## An everyday analogy

You share cake with your little brother: you choose a plate, and he picks one slice from it for you. You know he will give you the smallest. So do not look at the biggest slice on each plate; look at **the smallest on each** and take the plate where that is largest.

If the first slice on the second plate is already smaller than the smallest on the first, there is no need to look further. That is pruning.

## What if the opponent makes mistakes?

Minimax guarantees the result in the **worst case**. If the opponent does not play best, you do equally well or better. If you know the opponent's weaknesses, a risky move might gain more, but minimax does not consider that.

# How It Works {#how-it-works level=3}

## Alpha and beta

The search carries two numbers:

- $\alpha$: the score MAX can get **at least**.
- $\beta$: the score MIN can hold it to **at most**.

As soon as $\alpha \ge \beta$, this branch will never be chosen by both sides, so stop at once.

```text
search(node, α, β, maximizing):
    if node is a leaf: return its score
    if maximizing:
        for each child:
            α ← max(α, search(child, α, β, false))
            if α ≥ β: break
        return α
    else:
        for each child:
            β ← min(β, search(child, α, β, true))
            if α ≥ β: break
        return β
```

## A worked example

| Branch | Leaves examined | Result | $\alpha$ |
| :-: | --- | :-: | :-: |
| A | 3, 12, 8 | 3 | 3 |
| B | 2, then 4 and 6 are pruned | ≤ 2 | 3 |
| C | 14, 5, 2 | 2 | 3 |

Only 7 of 9 leaves are examined and the answer is still 3. Had C shown its 2 first, one leaf would have been enough, so **the order of moves matters**.

# Deep Dive {#deep-dive level=4}

## Why does pruning not change the answer?

At a MIN node the result can only shrink. Once it is $\le \alpha$, MAX already has a choice at least as good higher up, so whatever the remaining children hold, MAX has no reason to enter. The same goes for MAX nodes. The value at the root is therefore unchanged.

## How much is saved?

Knuth and Moore showed in 1975 that for a uniform tree with $b$ moves and depth $d$, always trying the best move first examines only

$$
b^{\lceil d/2 \rceil} + b^{\lfloor d/2 \rfloor} - 1
$$

leaves. With $b = 35$ and $d = 4$, that is 2,449 instead of 1,500,625. In other words the same time looks about **twice as deep**. In the worst order nothing is pruned at all.

## What if the end is out of reach?

In 1950 Shannon estimated about $10^{120}$ possible chess games, far too many to examine. The approach he proposed is still used: stop at some depth and estimate the position with an **evaluation function**, for example from material and placement.

Stopping in the middle of an exchange misjudges badly, such as right after capturing a piece that will be recaptured next move. Real programs therefore look a few moves further in sharp positions, which is called **quiescence search**.

# Implementation {#implementation level=5}

## Implementation

Nested lists stand for the game tree and numbers are leaves. The return value includes how many leaves were examined:

```cpp
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>

struct Node {
    int score = 0;                     // used by leaves only
    std::vector<Node> children;
};

int minimax(const Node& node, bool maximizing = true) {
    if (node.children.empty()) return node.score;
    int best = maximizing ? INT_MIN : INT_MAX;
    for (const auto& child : node.children) {
        int score = minimax(child, !maximizing);
        best = maximizing ? std::max(best, score) : std::min(best, score);
    }
    return best;
}

// return {score, leaves examined}
std::pair<int, int> alpha_beta(const Node& node, int alpha = INT_MIN, int beta = INT_MAX, bool maximizing = true) {
    if (node.children.empty()) return {node.score, 1};
    int seen = 0;
    for (const auto& child : node.children) {
        auto [score, count] = alpha_beta(child, alpha, beta, !maximizing);
        seen += count;
        if (maximizing) alpha = std::max(alpha, score);
        else beta = std::min(beta, score);
        if (alpha >= beta) break;      // the two sides will never both choose this
    }
    return {maximizing ? alpha : beta, seen};
}
```

```python
def minimax(node, maximizing=True):
    if not isinstance(node, list):
        return node
    scores = [minimax(child, not maximizing) for child in node]
    return max(scores) if maximizing else min(scores)

def alpha_beta(node, alpha=float('-inf'), beta=float('inf'), maximizing=True):
    """Return (score, leaves examined)"""
    if not isinstance(node, list):
        return node, 1
    seen = 0
    for child in node:
        score, count = alpha_beta(child, alpha, beta, not maximizing)
        seen += count
        if maximizing:
            alpha = max(alpha, score)
        else:
            beta = min(beta, score)
        if alpha >= beta:
            break                      # the two sides will never both choose this
    return (alpha if maximizing else beta), seen
```

```javascript
function minimax(node, maximizing = true) {
  if (!Array.isArray(node)) return node
  const scores = node.map((child) => minimax(child, !maximizing))
  return maximizing ? Math.max(...scores) : Math.min(...scores)
}

// return [score, leaves examined]
function alphaBeta(node, alpha = -Infinity, beta = Infinity, maximizing = true) {
  if (!Array.isArray(node)) return [node, 1]
  let seen = 0
  for (const child of node) {
    const [score, count] = alphaBeta(child, alpha, beta, !maximizing)
    seen += count
    if (maximizing) alpha = Math.max(alpha, score)
    else beta = Math.min(beta, score)
    if (alpha >= beta) break           // the two sides will never both choose this
  }
  return [maximizing ? alpha : beta, seen]
}
```

## Common mistakes

1. **Inconsistent point of view.** All scores must be from the same player's side.
2. **Passing the bounds wrongly.** Write plain minimax first, then confirm on many random trees that both agree.
3. **Ignoring how soon a win comes.** Score quicker wins slightly higher, or the program may keep postponing the winning move.
4. **Storing a pruned value as exact.** It is only an upper or lower bound.

# Beyond {#beyond level=6}

## Comparison

| Method | Needs an evaluation function | Suits |
| --- | :-: | --- |
| Minimax | If it cannot reach the end | Tiny games such as tic-tac-toe |
| Alpha-beta | If it cannot reach the end | Games with a moderate number of moves, such as chess |
| Expectimax | If it cannot reach the end | Games with chance, such as dice |
| Monte Carlo tree search | Not necessarily | Many moves and hard evaluation, such as Go |

## The verdict on tic-tac-toe

Search tic-tac-toe completely and, with best play on both sides, it is always a **draw**.

## What to read next

- [[a-star-search|A* search]]: search without an opponent.
- [[neural-network|Neural networks]]: used by modern game programs to evaluate positions.
