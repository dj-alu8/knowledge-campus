---
id: logistic-regression
summary: "It is called regression but does classification. It outputs probabilities, its coefficients are easy to interpret, and it is the prototype of one neuron."
coreIdea: "Compute a score, then squeeze it into the range 0 to 1 and read it as the probability of \"yes\"."
tags: ["classification","probability","sigmoid","cross-entropy"]
metadata:
  constraints: ["The boundary can only be a line or plane","When the data separates perfectly, the weights grow without limit"]
  designParadigm: ["Supervised learning","Maximum likelihood"]
  applications: ["Spam detection","Medical risk assessment","Ad click prediction"]
relationships:
  linear-regression: { note: "The score is a linear combination" }
  gradient-descent: { note: "Must be solved step by step" }
  neural-network: { note: "Stacking many of them gives a neural network" }
  decision-tree: { note: "Classifies through a series of questions" }
  bayes-theorem: { note: Why log-odds can be added up }
---

# Quick Insight {#quick-insight level=1}

## What is it?

To predict "pass or fail", the answer is only yes or no. Plain [[linear-regression|linear regression]] might say 1.3 or −0.2, which cannot be a probability.

Logistic regression computes a score $z = wx + b$ and squeezes it between 0 and 1 with the **sigmoid** function:

$$
p = \sigma(z) = \frac{1}{1 + e^{-z}}
$$

| $z$ | −4 | −2 | 0 | 2 | 4 |
| --- | :-: | :-: | :-: | :-: | :-: |
| $\sigma(z)$ | 0.018 | 0.119 | 0.5 | 0.881 | 0.982 |

$p$ is the probability of "yes". The usual threshold is 0.5: predict yes when $p \ge 0.5$, which is exactly $z \ge 0$.

## A simple example

Six people studied 1 to 6 hours, with the results: no, no, **yes**, **no**, yes, yes. The person with 3 hours passed while the one with 4 did not, so no boundary gets everyone right. Logistic regression does not insist; it gives a smoothly rising probability, with the boundary at 3.5 hours.

# Intuition {#intuition level=2}

## An everyday analogy

A doctor keeps a mental score sheet: fever adds 2, cough adds 1, vaccination subtracts 3. The higher the total, the more likely it is flu, but nobody says "you have a 137% chance of being ill". Beyond a point the score only moves from "very likely" to "almost certain". The sigmoid translates totals into that kind of statement.

## What the coefficients mean

Probabilities do not add up nicely, but **odds** (the ratio of yes to no) do:

$$
\ln \frac{p}{1 - p} = wx + b
$$

When $x$ grows by 1, the odds are multiplied by $e^w$. With $w = 0.7$ they roughly double. This makes logistic regression especially popular in medicine and the social sciences.

# How It Works {#how-it-works level=3}

## How is quality measured?

With **cross-entropy**, also called log loss. For the true answer $y$ (0 or 1):

$$
L = -\bigl[\, y \ln p + (1 - y) \ln (1 - p) \,\bigr]
$$

| True answer | Predicted $p$ | Loss |
| :-: | :-: | :-: |
| Yes | 0.9 | 0.105 |
| Yes | 0.5 | 0.693 |
| Yes | 0.01 | 4.605 |

Being confident and badly wrong is punished heavily.

## Training

There is no formula, so use [[gradient-descent|gradient descent]]. The gradient is remarkably neat:

$$
\frac{\partial L}{\partial w} = (p - y)\, x,
\qquad
\frac{\partial L}{\partial b} = p - y
$$

That is "how much the prediction overshot" times the input. Too high pushes it down, too low pushes it up, and exactly right changes nothing.

# Deep Dive {#deep-dive level=4}

## Why is the gradient so neat?

The derivative of the sigmoid is $\sigma'(z) = p(1 - p)$. By the chain rule:

$$
\frac{\partial L}{\partial z}
= \left( -\frac{y}{p} + \frac{1 - y}{1 - p} \right) p (1 - p)
= -y(1 - p) + (1 - y) p
= p - y
$$

The denominators cancel exactly.

## Why not squared error?

- The gradient of squared error has an extra $p(1-p)$. If the prediction is 0.0001 and the answer is yes, that factor is almost 0, so a terrible mistake teaches hardly anything.
- Combined with the sigmoid, squared error is not convex. Cross-entropy is, so local minima are not a problem.

Cross-entropy is not an arbitrary choice either: multiply the probabilities of all the data and take the negative logarithm, and this is what you get. Minimizing it is **maximum likelihood estimation**.

## When the data separates perfectly

If a boundary classifies everything correctly, doubling $w$ only makes each prediction more confident and the loss lower. There is no best solution, and the weights keep growing. Regularization fixes this.

## Accuracy alone can mislead

If 1% of people have a disease, always answering "healthy" is 99% accurate. Look at both:

- **Precision**: of those labelled yes, how many really are.
- **Recall**: of those that really are, how many were caught.

The threshold need not be 0.5 either. When missing a case is costly, lower it.

# Implementation {#implementation level=5}

## Implementation with one feature

```python
import math

def sigmoid(z):
    if z >= 0:
        return 1 / (1 + math.exp(-z))
    return math.exp(z) / (1 + math.exp(z))       # avoids overflow

def log_loss(y, p):
    return -math.log(p) if y else -math.log(1 - p)

def train(xs, ys, rate=0.1, steps=5000):
    """Return (w, b)"""
    w = b = 0.0
    n = len(xs)
    for _ in range(steps):
        errors = [sigmoid(w * x + b) - y for x, y in zip(xs, ys)]   # p - y
        w, b = (w - rate * sum(e * x for e, x in zip(errors, xs)) / n,
                b - rate * sum(errors) / n)
    return w, b
```

```javascript
function sigmoid(z) {
  if (z >= 0) return 1 / (1 + Math.exp(-z))
  return Math.exp(z) / (1 + Math.exp(z))         // avoids overflow
}

const logLoss = (y, p) => (y ? -Math.log(p) : -Math.log(1 - p))

// return [w, b]
function train(xs, ys, rate = 0.1, steps = 5000) {
  let w = 0
  let b = 0
  const n = xs.length
  for (let s = 0; s < steps; s++) {
    let dw = 0
    let db = 0
    xs.forEach((x, i) => {
      const error = sigmoid(w * x + b) - ys[i]   // p - y
      dw += error * x / n
      db += error / n
    })
    w -= rate * dw
    b -= rate * db
  }
  return [w, b]
}
```

For the data of the six people, the boundary $-b / w$ is exactly 3.5.

## Common mistakes

1. **Overflow in `exp`.** When $z$ is a large negative number, $e^{-z}$ exceeds the range. The code treats the two signs separately.
2. **Taking the logarithm of 0.** Limit $p$ to a narrow safe range before computing the loss, such as $10^{-12}$ to $1 - 10^{-12}$.
3. **Trusting outputs as reliable probabilities.** If the class proportions in training differ from reality, they need calibration.

# Beyond {#beyond level=6}

## Comparison

| Method | Boundary | Interpretability |
| --- | --- | --- |
| Logistic regression | A line or plane | High: coefficients have clear meaning |
| [[decision-tree|Decision tree]] | Steps parallel to the axes | High: can be drawn as a flowchart |
| [[k-nearest-neighbors|k-nearest neighbours]] | Any shape | Explained by examples |
| [[neural-network|Neural network]] | Any shape | Low |

## More than two classes

Replace the sigmoid with **softmax**: compute one score per class and turn them into probabilities that sum to 1. The last layer of most classification networks is exactly this.

## What to read next

[[neural-network|Neural networks]]: connect many logistic regressions and the boundary can bend.
