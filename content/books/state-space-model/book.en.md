---
id: state-space-model
summary: "The work of a state space model grows only linearly with length. How a continuous system becomes a step-by-step update, why it can train in parallel, and the selectivity that Mamba adds."
coreIdea: "Read along with a state of fixed size, and let each input decide how much to write and how much to forget."
tags: ["SSM","Mamba","S4","linear time","selectivity"]
metadata:
  constraints: ["The state has a fixed size and cannot keep all earlier text word for word","Weaker than attention when exact look-back is needed","Tools are less mature than for Transformers"]
  applications: ["Very long sequences","Audio and genomic sequences","Language models that mix it with attention"]
relationships:
  recurrent-neural-network: { note: "Also updates a fixed-size state step by step" }
  transformer: { note: "Connects any two positions directly with attention" }
  convolutional-neural-network: { note: "Can be written as one very long convolution for training" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Attention in a [[transformer|Transformer]] compares every pair, so doubling the length means 4 times the work. A **state space model (SSM)** reads straight through and keeps only a **state** of fixed size, so doubling the length merely doubles the work.

**Mamba** (2023) is the best-known example; it lets the model choose what to remember based on content.

## A simple example

At each step the state is halved and half the input is added. With inputs 1, 0, 0:

| Step | Input | State |
| :-: | :-: | :-: |
| 1 | 1 | 0.5 |
| 2 | 0 | 0.25 |
| 3 | 0 | 0.125 |

This resembles a [[recurrent-neural-network|recurrent network]], but the update is **linear**, with no tanh in between. That is what allows parallel training.

# Intuition {#intuition level=2}

## A leaking bucket

A bucket has a small hole, so water slowly drains. Each time you pour some in, the level rises. The level roughly tells you how much was poured recently, and older pours matter less.

With many buckets leaking at different speeds, you can remember recent detail and long trends at once.

## Mamba adds a control

If the bucket treats every word alike, fillers such as "um" and "well" dilute the point. Mamba lets each input control **the elapsed time $\Delta$**:

| $\Delta$ | Meaning |
| --- | --- |
| Near 0 | Time hardly moves: nothing leaks or enters, so this input is **skipped** |
| Very large | The old water drains away: a **reset**, keeping only the new input |

# How It Works {#how-it-works level=3}

## From continuous to step by step

The system is described by a differential equation:

$$
h'(t) = A\,h(t) + B\,x(t), \qquad y(t) = C\,h(t)
$$

Assuming the input stays constant during each interval $\Delta$, it converts exactly to a step-by-step update:

$$
h_t = \bar{A}\,h_{t-1} + \bar{B}\,x_t, \qquad \bar{A} = e^{\Delta A}, \quad \bar{B} = A^{-1}(\bar{A} - I)B
$$

$A$ is negative, so $\bar{A}$ lies between 0 and 1: the leak rate of the bucket.

## A worked example

$A = -1$, $B = C = 1$ and $\Delta = \ln 2 \approx 0.693$:

- $\bar{A} = e^{-0.693} = 0.5$
- $\bar{B} = (0.5 - 1) / (-1) = 0.5$

This is the example from the first chapter.

## Selectivity

Mamba computes $\Delta$, $B$ and $C$ from the current input. If the first input is an important 5, $\Delta$ is large; if the next two are noise with value 9, $\Delta = 0$ and the state stays at 5, 5, 5.

# Deep Dive {#deep-dive level=4}

## Why can it train in parallel?

With fixed coefficients, unroll the recurrence:

$$
y_t = \sum_{k=0}^{t} C \bar{A}^{k} \bar{B}\, x_{t-k}
$$

This is a convolution as long as the sequence, computable with the fast Fourier transform, as S4 does.

Mamba's coefficients change with the input, so a fixed convolution no longer works. Yet linear updates can still use a **parallel scan**: two steps merge into one step of the same form.

$$
\bar{A}_2(\bar{A}_1 h + b_1) + b_2 = (\bar{A}_2\bar{A}_1)\,h + (\bar{A}_2 b_1 + b_2)
$$

Merging is associative, so it can proceed in groups like a knockout tournament. A plain RNN has a tanh in between and lacks this property.

## Three methods compared

| | Training | Work for length $n$ | Memory when generating | Exact look-back |
| --- | :-: | :-: | :-: | :-: |
| RNN | Sequential | $O(n)$ | Fixed | Weak |
| Transformer | Parallel | $O(n^2)$ | Grows with length | Strong |
| Mamba | Parallel | $O(n)$ | Fixed | Weaker |

## Not so different after all

The Mamba-2 paper shows that certain SSMs are mathematically equivalent to a form of linear attention and uses this to design a faster version. In practice some models alternate the two kinds of layer to benefit from both.

# Implementation {#implementation level=5}

## Step by step, convolution and merging

The state is a single number. `scan` runs step by step, and each step may have its own $\Delta$; `convolve` is the equivalent form for fixed coefficients; `merge` is the combination used in a parallel scan:

```python
import math

def discretize(a, b, delta):
    keep = math.exp(delta * a)                            # how much is kept
    return keep, (keep - 1) / a * b                       # how much is written

def scan(inputs, deltas, a=-1.0, b=1.0, c=1.0):
    h, out = 0.0, []
    for x, delta in zip(inputs, deltas):
        keep, write = discretize(a, b, delta)
        h = keep * h + write * x
        out.append(c * h)
    return out

def convolve(inputs, delta, a=-1.0, b=1.0, c=1.0):
    keep, write = discretize(a, b, delta)
    kernel = [c * keep ** k * write for k in range(len(inputs))]
    return [sum(kernel[k] * inputs[t - k] for k in range(t + 1)) for t in range(len(inputs))]

def merge(first, second):
    """Combine two steps h → a·h + b into one"""
    return second[0] * first[0], second[0] * first[1] + second[1]
```

```javascript
function discretize(a, b, delta) {
  const keep = Math.exp(delta * a)                        // how much is kept
  return [keep, (keep - 1) / a * b]                       // how much is written
}

function scan(inputs, deltas, a = -1, b = 1, c = 1) {
  let h = 0
  return inputs.map((x, t) => {
    const [keep, write] = discretize(a, b, deltas[t])
    h = keep * h + write * x
    return c * h
  })
}

function convolve(inputs, delta, a = -1, b = 1, c = 1) {
  const [keep, write] = discretize(a, b, delta)
  const kernel = inputs.map((_, k) => c * keep ** k * write)
  return inputs.map((_, t) => kernel.slice(0, t + 1).reduce((sum, w, k) => sum + w * inputs[t - k], 0))
}

// combine two steps h → a·h + b into one
function merge(first, second) {
  return [second[0] * first[0], second[0] * first[1] + second[1]]
}
```

## Common mistakes

1. **A positive $A$.** The state explodes over time.
2. **Assuming linear means weak.** There are still nonlinear functions between layers.
3. **Computing Mamba as a convolution.** That holds only for fixed coefficients.

# Beyond {#beyond level=6}

## Origins

The state space description comes from control theory. S4 in 2021 made it effective on very long sequences. Mamba in 2023 added selectivity, and in its paper a language model with 3 billion parameters matched Transformers twice its size. Mamba-2 in 2024 explained the relation to attention.

These models are still developing quickly, and whether they can replace Transformers at the largest scale remains open.

## What to read next

- [[recurrent-neural-network|Recurrent networks and LSTM]]: their gates resemble the selectivity here.
- [[transformer|Transformers and attention]].
