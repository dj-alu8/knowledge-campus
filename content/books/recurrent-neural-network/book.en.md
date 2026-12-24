---
id: recurrent-neural-network
summary: "A recurrent network handles sequences of any length with one set of weights. LSTM adds gates that decide what to keep, forget and output, which fixes the short memory of plain RNNs."
coreIdea: "Read one input at a time and carry a compact summary of everything so far to the next step."
tags: ["RNN","LSTM","GRU","vanishing gradient","sequences"]
metadata:
  constraints: ["Must run in order, so it is hard to parallelize","Still forgets over very long sequences","Everything must fit into a state of fixed size"]
  applications: ["Speech recognition","Time-series forecasting","Early machine translation","Devices with limited resources"]
relationships:
  neural-network: { note: "Each step is a small neural network" }
  backpropagation: { note: "Backpropagation after unrolling over time" }
  word-embedding: { note: "The inputs are usually word vectors" }
  transformer: { note: "Replaces step-by-step processing with attention" }
  state-space-model: { note: "Also reads a sequence with a state of fixed size" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

When you read a sentence, you remember what came before. A **recurrent neural network (RNN)** does the same: after each word it updates a memory called the **state**.

```mermaid
flowchart LR
  H0["h₀"] --> A["same cell"]
  X1["x₁"] --> A
  A --> B["same cell"]
  X2["x₂"] --> B
  B --> C["same cell"]
  X3["x₃"] --> C
  C --> H3["h₃"]
```

Every step uses **the same weights**, so sentences of any length can be processed.

## A simple example

The state is updated by $h = \tanh(0.5\,h_{\text{prev}} + x)$, with inputs 1, 0, 0, 0:

| Step | Input | State |
| :-: | :-: | :-: |
| 1 | 1 | 0.762 |
| 2 | 0 | 0.363 |
| 3 | 0 | 0.180 |
| 4 | 0 | 0.090 |

The signal from the first step fades quickly. **LSTM** was designed to improve this.

# Intuition {#intuition level=2}

## Chinese whispers and a notebook

A plain RNN is like a game of whispers: each person changes the message slightly, and after ten people it is often unrecognizable.

An LSTM passes a **notebook** instead. Each person makes only three decisions:

| Gate | Decision |
| --- | --- |
| Forget gate | How much of the notebook to keep? |
| Input gate | How much new content to write? |
| Output gate | How much to read aloud now? |

If everyone chooses "keep it all, write nothing", the first person's note arrives unchanged.

# How It Works {#how-it-works level=3}

## The plain RNN

$$
h_t = \tanh(W h_{t-1} + U x_t + b)
$$

## One LSTM step

All three gates are computed from the current input and the previous output, and $\sigma$ keeps them between 0 and 1:

$$
f_t = \sigma(\cdot), \quad i_t = \sigma(\cdot), \quad o_t = \sigma(\cdot)
$$

1. Prepare the candidate content $\tilde{c}_t = \tanh(\cdot)$.
2. Update the notebook: $c_t = f_t \, c_{t-1} + i_t \, \tilde{c}_t$.
3. Output: $h_t = o_t \tanh(c_t)$.

## The key is addition

Step 2 **adds**; it does not recompute everything. When $f_t \approx 1$ and $i_t \approx 0$, $c$ hardly changes.

Let the input gate open only when $x = 1$ and test with the same 1, 0, 0, 0: $c$ stays near 1 for all four steps and the output near 0.762, with no fading.

## Training: unroll over time

Lay the steps out and you have a very deep network whose layers share weights. Then apply [[backpropagation|backpropagation]].

# Deep Dive {#deep-dive level=4}

## Why do gradients vanish or explode?

For step 1 to influence the error at step 100, the gradient must be multiplied by about 100 factors:

| Factor per step | Multiplied 100 times |
| :-: | :-: |
| 0.9 | about 0.000027 |
| 1.0 | 1 |
| 1.1 | about 13,781 |

Below 1 it **vanishes** and distant links are never learned; above 1 it **explodes** and training goes out of control. Bengio and others analysed this difficulty in 1994.

## How LSTM helps

Going back along the notebook, the factor per step is mainly $f_t$, which the model chooses and can keep near 1. This **eases** vanishing but does not remove it entirely. Exploding is usually handled by **gradient clipping**: if the gradient is too long, scale it down.

## The fixed-size bottleneck

Whether a sentence has 5 words or 500, it must be squeezed into a state of the same size. Early translation models therefore did worse on long sentences. That is why **attention** was proposed: let the model look back at the source instead of relying on the final state.

## Compared with the Transformer

| | RNN / LSTM | Transformer |
| --- | --- | --- |
| Parallel training | Must be sequential | Yes |
| Reaching distant content | Through every step | One step |
| Work as length $n$ grows | $O(n)$ | $O(n^2)$ |
| Memory to produce the next word | Fixed | Grows with length |

# Implementation {#implementation level=5}

## An RNN and an LSTM with a single number

To show the rules clearly, the state and input are single numbers. Each gate's parameters are `(input weight, previous output weight, bias)`:

```python
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

def rnn(inputs, w=0.5, u=1.0):
    h, out = 0.0, []
    for x in inputs:
        h = math.tanh(w * h + u * x)
        out.append(h)
    return out

def lstm(inputs, forget, enter, output, content):
    """Each parameter is (input weight, previous output weight, bias)"""
    c = h = 0.0
    out = []
    for x in inputs:
        z = lambda p: p[0] * x + p[1] * h + p[2]
        f, i, o = sigmoid(z(forget)), sigmoid(z(enter)), sigmoid(z(output))
        c = f * c + i * math.tanh(z(content))             # keep the old, add the new
        h = o * math.tanh(c)
        out.append(h)
    return out
```

```javascript
const sigmoid = (z) => 1 / (1 + Math.exp(-z))

function rnn(inputs, w = 0.5, u = 1) {
  let h = 0
  return inputs.map((x) => (h = Math.tanh(w * h + u * x)))
}

// each parameter is [input weight, previous output weight, bias]
function lstm(inputs, forget, enter, output, content) {
  let c = 0, h = 0
  return inputs.map((x) => {
    const z = (p) => p[0] * x + p[1] * h + p[2]
    const f = sigmoid(z(forget)), i = sigmoid(z(enter)), o = sigmoid(z(output))
    c = f * c + i * Math.tanh(z(content))                 // keep the old, add the new
    h = o * Math.tanh(c)
    return h
  })
}
```

## Common mistakes

1. **Not clearing the state for a new sequence.** Content from the previous one leaks in.
2. **Confusing $c$ and $h$.** $c$ is the notebook, while $h$ is the visible output.
3. **Forgetting to clip gradients.** A single explosion can ruin the model.
4. **Starting the forget gate's bias at 0.** Half the memory is lost from the start; a positive value is common.

# Beyond {#beyond level=6}

## Origins

- In 1990 Elman used a simple recurrent network to study structure in language.
- In 1997 Hochreiter and Schmidhuber introduced LSTM. It had no forget gate at first; Gers and others added it in a paper published in 2000.
- In 2014 Cho and others proposed a simpler unit, later called the **GRU**, with only two gates.

## Where it stands today

Most large language models now use the [[transformer|Transformer]]. Yet the advantage of "a fixed-size state updated step by step" has not gone away: [[state-space-model|state space models]] return to it while allowing parallel training.

## What to read next

- [[transformer|Transformers and attention]].
- [[residual-network|Residual networks]]: also use addition to let gradients through.
