---
id: mixture-of-experts
summary: "Replaces the feed-forward layer of a Transformer with several experts and a router. How experts are chosen, why load must be balanced, and why it saves computation but not memory."
coreIdea: "Keep many experts but send each token to only a few of them, so parameters grow while the work per token hardly changes."
tags: ["MoE","routing","sparse activation","load balancing"]
metadata:
  constraints: ["All experts must fit in memory","Routing may favour a few experts","Training and distributed deployment are more complex"]
  applications: ["Large language models","Multilingual translation"]
relationships:
  transformer: { note: "Replaces its feed-forward layer" }
  gpt: { note: "Used to scale up language models" }
  decision-tree: { note: "Also decides first, then hands over to different parts" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

In an ordinary neural network every input uses all the parameters. A **mixture of experts (MoE)** keeps several smaller networks, called **experts**, and a **router** picks a few of them for each token.

```mermaid
flowchart LR
  X["Token"] --> R["Router"]
  R -->|0.73| A["Expert 1"]
  R -->|0.27| B["Expert 2"]
  R -.->|"not chosen"| C["Expert 3"]
  R -.->|"not chosen"| D["Expert 4"]
  A --> S["Weighted sum"]
  B --> S
```

## Two public examples

| Model | Total parameters | Used per token |
| --- | :-: | :-: |
| Mixtral 8x7B (released in late 2023, paper in 2024) | 47 billion | 13 billion |
| DeepSeek-V3 (2024) | 671 billion | 37 billion |

The model can store a lot of knowledge yet does only part of the work when it runs.

# Intuition {#intuition level=2}

## Triage at a hospital

A hospital has many departments, but you do not see every doctor. The triage desk sends you to the one or two most relevant, then combines their opinions. The hospital can add departments without each patient spending more time.

## Are the experts really specialists?

The name is misleading. Nobody assigns a "maths expert" or a "French expert"; the division of labour emerges in training. It often follows the form of tokens, such as punctuation or indentation, and need not match topics people would recognize.

## What is saved?

| | Ordinary model | MoE |
| --- | --- | --- |
| Memory | All parameters | All parameters (they must still fit) |
| Work per token | All parameters | Only the chosen part |

# How It Works {#how-it-works level=3}

## Where does it go?

Each [[transformer|Transformer]] block has attention and a feed-forward layer, and the latter holds most of the parameters. MoE replaces the **feed-forward layer** with several experts and leaves attention as it is.

## Routing step by step

1. The router is a matrix that gives every expert a score.
2. Keep only the $k$ highest scores.
3. Apply softmax to those to get weights.
4. The output is a weighted sum of expert results: $y = \sum_{i \in \text{top-}k} g_i \, E_i(x)$.

## A worked example

Four experts score 2, 1, 0 and −1, with $k = 2$:

| Expert | Score | Chosen | Weight |
| :-: | :-: | :-: | :-: |
| 1 | 2 | Yes | 0.731 |
| 2 | 1 | Yes | 0.269 |
| 3 | 0 | No | 0 |
| 4 | −1 | No | 0 |

Experts 3 and 4 need no computation at all.

# Deep Dive {#deep-dive level=4}

## The rich get richer

Early in training one expert happens to be slightly better, gets chosen more, learns faster, and in the end every token crowds onto it while the others sit idle.

Common remedies:

- **Auxiliary loss**: add a penalty when the split is uneven (Switch Transformer).
- **Adjusting a bias**: no extra loss; raise the scores of unpopular experts directly (DeepSeek-V3).
- **Adding noise**: give every expert a chance (the sparse MoE of 2017).

## Capacity and overflow

For parallel computation each expert must process a fixed number of tokens at a time:

$$
\text{capacity} = \frac{\text{tokens}}{\text{experts}} \times \text{capacity factor}
$$

Tokens beyond the capacity skip the layer, and only the [[residual-network|residual connection]] passes their content on. Too small a factor drops too many; too large a factor wastes work.

## How large should k be?

Switch Transformer uses $k = 1$, the cheapest and simplest; Mixtral uses $k = 2$. A larger $k$ makes the output smoother but increases the work in proportion.

# Implementation {#implementation level=5}

## Routing and capacity

`route` returns the chosen experts and weights; `dispatch` assigns tokens within the capacity:

```python
import math

def route(scores, k):
    """Return [(expert, weight)]"""
    best = sorted(range(len(scores)), key=lambda i: -scores[i])[:k]
    exps = [math.exp(scores[i] - scores[best[0]]) for i in best]
    return [(i, e / sum(exps)) for i, e in zip(best, exps)]

def forward(x, scores, experts, k):
    return sum(w * experts[i](x) for i, w in route(scores, k))   # run only the chosen ones

def dispatch(choices, experts, factor):
    """Each expert accepts at most capacity tokens"""
    capacity = math.ceil(len(choices) / experts * factor)
    kept, dropped = [[] for _ in range(experts)], []
    for token, expert in enumerate(choices):
        (kept[expert] if len(kept[expert]) < capacity else dropped).append(token)
    return kept, dropped
```

```javascript
// return [[expert, weight]]
function route(scores, k) {
  const best = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]).slice(0, k)
  const exps = best.map((i) => Math.exp(scores[i] - scores[best[0]]))
  const total = exps.reduce((a, b) => a + b, 0)
  return best.map((i, n) => [i, exps[n] / total])
}

function forward(x, scores, experts, k) {
  return route(scores, k).reduce((sum, [i, w]) => sum + w * experts[i](x), 0)   // run only the chosen ones
}

// each expert accepts at most capacity tokens
function dispatch(choices, experts, factor) {
  const capacity = Math.ceil(choices.length / experts * factor)
  const kept = Array.from({ length: experts }, () => []), dropped = []
  choices.forEach((expert, token) => (kept[expert].length < capacity ? kept[expert] : dropped).push(token))
  return [kept, dropped]
}
```

## Common mistakes

1. **Computing all experts and then choosing.** The result is the same but nothing is saved.
2. **Taking the top $k$ after softmax without normalizing again.** The weights sum to less than 1.
3. **Estimating memory from the active parameters.** Use the total.

# Beyond {#beyond level=6}

## Origins

- In 1991 Jacobs, Jordan, Nowlan and Hinton proposed a gating network that assigns tasks to experts.
- In 2017 Shazeer and others applied it to large language models, activating only a few experts at a time.
- In 2021 Switch Transformer simplified it to one expert per token and scaled to trillions of parameters.

## What to read next

- [[gpt|GPT and large language models]]: why scale matters.
- [[state-space-model|State space models]]: lowering cost from another direction.
