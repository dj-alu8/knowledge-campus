---
id: neural-network
summary: "Starts from one neuron, shows why it cannot solve XOR, and why one more layer with a nonlinear function can."
coreIdea: "Many simple weighted sums with a bend in between, stacked up, can describe complicated relationships."
tags: ["perceptron","activation function","ReLU","forward pass"]
metadata:
  constraints: ["Needs a lot of data and computation","Hard to explain why it gave an answer","Can be confidently wrong on unfamiliar input"]
  applications: ["Image and speech recognition","Language models","Recommendation systems","Approximating scientific simulations"]
relationships:
  logistic-regression: { note: "One neuron is much like one logistic regression" }
  backpropagation: { note: "Computes how each weight should change" }
  convolutional-neural-network: { note: "A structure designed for images" }
  transformer: { note: "A structure designed for sequences" }
  overfitting: { note: "Many parameters call for validation and regularization" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

One **neuron** does two things:

1. Multiplies inputs by weights and adds them: $z = w_1 x_1 + w_2 x_2 + b$.
2. Passes the result through an **activation function**: $a = \phi(z)$.

Arrange many neurons in a layer and feed one layer's outputs into the next, and you have a neural network:

```mermaid
flowchart LR
  x1(("x1")) --> h1(("h1"))
  x1 --> h2(("h2"))
  x2(("x2")) --> h1
  x2 --> h2
  h1 --> y(("y"))
  h2 --> y
```

**Learning** means adjusting every $w$ and $b$ until outputs come close to the right answers.

## Common activation functions

| Name | Formula | Typically used in |
| --- | --- | --- |
| ReLU | $\max(0, z)$ | Middle layers |
| Sigmoid | $1 / (1 + e^{-z})$ | Output of one probability |
| Softmax | Scales to a sum of 1 | Output of probabilities for several classes |

The name comes from biology, but this is a mathematical model, not a simulation of the brain.

# Intuition {#intuition level=2}

## An everyday analogy

Picture a panel of judges. Those in the first row each look at one small thing: "Are there pointed ears?" "Are there whiskers?" The second row never sees the picture, only hears the first row's opinions, and judges whether it looks like a cat's face. The last judge combines everything into a verdict.

Nobody assigns what each should look for. During training each finds an angle that helps the verdict. What is actually learned is often not this easy to name.

## Why is an activation function needed?

With weighted sums alone, two layers give

$$
W_2 (W_1 x) = (W_2 W_1) x
$$

which is still a single weighted sum; a hundred layers equal one. The activation function adds a **bend** in between, and only then do layers matter.

# How It Works {#how-it-works level=3}

## One neuron cannot do XOR

XOR outputs 1 when its two inputs differ. The four cases on a plane:

| $x_1$ | $x_2$ | XOR |
| :-: | :-: | :-: |
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

One neuron can only draw one straight line, and no line separates (0,1) and (1,0) from (0,0) and (1,1).

## One more layer can

Two ReLU neurons and one output:

$$
h_1 = \max(0,\, x_1 + x_2), \quad
h_2 = \max(0,\, x_1 + x_2 - 1), \quad
y = h_1 - 2 h_2
$$

| Input | $h_1$ | $h_2$ | $y$ |
| :-: | :-: | :-: | :-: |
| 0, 0 | 0 | 0 | 0 |
| 0, 1 | 1 | 0 | 1 |
| 1, 0 | 1 | 0 | 1 |
| 1, 1 | 2 | 1 | 0 |

The middle layer rearranges the data so that the last one needs only a straight line. This is the central idea of deep learning: **transform the data layer by layer into a form that is easier to judge**.

## How many parameters?

To recognize 28×28 handwritten digits with 128 neurons in the middle and 10 output classes:

- First layer: $784 \times 128 + 128 = 100{,}480$
- Second layer: $128 \times 10 + 10 = 1{,}290$
- Total **101,770**

# Deep Dive {#deep-dive level=4}

## Why can't a line separate XOR?

Suppose some $w_1, w_2, b$ make $w_1 x_1 + w_2 x_2 + b > 0$ hold exactly when the output is 1:

$$
b \le 0, \quad w_1 + b > 0, \quad w_2 + b > 0, \quad w_1 + w_2 + b \le 0
$$

Adding the middle two gives $w_1 + w_2 + 2b > 0$, that is $w_1 + w_2 + b > -b \ge 0$, which contradicts the last one.

## How complex a function can it express?

In 1989 Cybenko proved that one middle layer with enough sigmoid neurons can approximate any continuous function on a bounded region to any accuracy. This is the **universal approximation theorem**.

It says only that such weights exist. It does not say how many neurons are needed, that training will find them, or that the result generalizes.

## Why many layers?

Some functions need few neurons in a deep network but astonishingly many in a shallow one. Depth also lets later layers reuse features learned earlier.

## Difficulties of depth

- **Vanishing gradients**: the slope of a sigmoid is at most 0.25. Multiplied over many layers it becomes almost 0 and the early layers stop learning. ReLU has slope 1 on its positive side, which eases the problem.
- **Initial values**: if all weights start at 0, neurons in a layer stay identical forever, so start from small random values.

# Implementation {#implementation level=5}

## The forward pass

Each layer is a weight matrix and a bias. The last one has no activation:

```python
def relu(z):
    return max(0, z)

def forward(layers, x):
    """layers is [(weight matrix, bias), …]"""
    for i, (weights, bias) in enumerate(layers):
        z = [sum(w * v for w, v in zip(row, x)) + b for row, b in zip(weights, bias)]
        x = z if i == len(layers) - 1 else [relu(v) for v in z]
    return x

XOR = [([[1, 1], [1, 1]], [0, -1]),    # h1, h2
       ([[1, -2]], [0])]               # y

def perceptron(data, rounds=100):
    """Return (w1, w2, b) once learned, otherwise None"""
    w1 = w2 = b = 0
    for _ in range(rounds):
        mistakes = 0
        for (x1, x2), target in data:
            error = target - (1 if w1 * x1 + w2 * x2 + b > 0 else 0)
            if error:
                mistakes += 1
                w1, w2, b = w1 + error * x1, w2 + error * x2, b + error
        if mistakes == 0:
            return w1, w2, b
    return None

def parameter_count(sizes):
    return sum(a * b + b for a, b in zip(sizes, sizes[1:]))
```

```javascript
const relu = (z) => Math.max(0, z)

// layers is [[weight matrix, bias], …]
function forward(layers, x) {
  layers.forEach(([weights, bias], i) => {
    const z = weights.map((row, r) => row.reduce((sum, w, c) => sum + w * x[c], bias[r]))
    x = i === layers.length - 1 ? z : z.map(relu)
  })
  return x
}

const XOR = [
  [[[1, 1], [1, 1]], [0, -1]],         // h1, h2
  [[[1, -2]], [0]],                    // y
]

// return [w1, w2, b] once learned, otherwise null
function perceptron(data, rounds = 100) {
  let [w1, w2, b] = [0, 0, 0]
  for (let r = 0; r < rounds; r++) {
    let mistakes = 0
    for (const [[x1, x2], target] of data) {
      const error = target - (w1 * x1 + w2 * x2 + b > 0 ? 1 : 0)
      if (!error) continue
      mistakes++
      w1 += error * x1
      w2 += error * x2
      b += error
    }
    if (mistakes === 0) return [w1, w2, b]
  }
  return null
}

const parameterCount = (sizes) => sizes.slice(1).reduce((sum, b, i) => sum + sizes[i] * b + b, 0)
```

`perceptron` is the learning rule of the 1958 perceptron: when wrong, adjust towards the right answer. When a line can separate the data, as with AND, it is certain to learn; XOR it can never learn.

## Common mistakes

1. **Forgetting the activation.** Any number of layers equals one.
2. **Unscaled inputs.** Large values make training unstable.
3. **Using ReLU on the output layer by mistake.** It cannot produce negative values.
4. **Starting all weights at 0.**

# Beyond {#beyond level=6}

## Common structures

| Structure | Suits | Key idea |
| --- | --- | --- |
| Fully connected | Tabular data, final decisions | Every input connects to every neuron |
| [[convolutional-neural-network|Convolutional]] | Images | One set of small filters sweeps the whole image |
| Recurrent | Sequences | Keeps a state from earlier steps |
| [[transformer|Transformer]] | Text and much else | Every position can refer directly to the others |

## You may not need one

With only a few hundred rows, or ordinary tabular data, a [[decision-tree|random forest]] or [[logistic-regression|logistic regression]] is often faster, easier to explain and just as good.

## What to read next

[[backpropagation|Backpropagation]]: how those weights are actually learned.
