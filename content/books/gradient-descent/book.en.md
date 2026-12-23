---
id: gradient-descent
summary: "The method behind training almost every neural network: compute how the error slopes with each parameter and nudge it the other way."
coreIdea: "Not knowing where the lowest point is, take a small step in the steepest downhill direction, again and again."
tags: ["optimization","learning rate","stochastic gradient descent","Adam"]
metadata:
  constraints: ["On non-convex functions it may stop somewhere that is not the best","The learning rate needs tuning"]
  applications: ["Training neural networks","Large-scale linear and logistic regression","General continuous optimization"]
relationships:
  linear-regression: { note: "Has a direct formula, good for comparison" }
  backpropagation: { note: "Computes the gradients of a neural network" }
  logistic-regression: { note: "Has no formula, so it must be approached step by step" }
  overfitting: { note: "Training too long can also overfit" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Many problems can be written as "find the parameters that make some function smallest". The **gradient** tells us which direction rises fastest from where we are. Take a small step the **opposite** way and the function goes down. Repeat many times and you approach a low point.

$$
\theta \leftarrow \theta - \eta \, \nabla L(\theta)
$$

$\eta$ is the **learning rate**, which sets the size of each step.

## A simple example

Minimize $f(x) = (x - 3)^2$, whose slope is $2(x - 3)$. Start at $x = 0$ with $\eta = 0.1$:

| Step | $x$ | Slope | Next $x$ |
| :-: | :-: | :-: | :-: |
| 0 | 0 | −6 | 0.6 |
| 1 | 0.6 | −4.8 | 1.08 |
| 2 | 1.08 | −3.84 | 1.464 |

The closer to 3, the gentler the slope, so the steps shrink by themselves.

# Intuition {#intuition level=2}

## An everyday analogy

You are on a mountain in thick fog and want to reach the valley, but can see only your feet. Feel which direction is steepest, step down, and feel again.

- Steps too small: night falls and you are still halfway.
- Steps too large: you leap over the valley and land higher on the other side, moving further away each time.
- A small hollow: everything around goes up, so you think you have arrived, though a deeper valley lies next door.

## Why not compute the answer directly?

[[linear-regression|Linear regression]] has a formula, but most models do not. A neural network may have hundreds of millions of parameters and a complicated shape, so all we can do is walk downhill from where we are.

# How It Works {#how-it-works level=3}

## The full procedure

1. Choose a start, usually small random values.
2. Compute the slope of the current error with respect to every parameter.
3. Subtract learning rate × slope from each parameter, all **at the same time**.
4. Repeat until the error no longer falls noticeably.

## How much data per step?

| Version | Used per step | Character |
| --- | --- | --- |
| Batch | All data | Accurate direction, but each step is expensive |
| Stochastic (SGD) | 1 example | Very quick, with a wobbly path |
| Mini-batch | For example 32 or 256 | A compromise that also suits GPUs; the most common |

The gradient from a small batch equals the true gradient on average, just with noise. Many quick, roughly right steps beat one slow, exact one.

## The effect of the learning rate

For the same $f(x) = (x - 3)^2$, each step multiplies the distance by $1 - 2\eta$:

| $\eta$ | Factor per step | Result |
| :-: | :-: | --- |
| 0.1 | 0.8 | Approaches steadily |
| 0.5 | 0 | Arrives in one step |
| 0.9 | −0.8 | Swings from side to side, still approaches |
| 1.0 | −1 | Jumps between 0 and 6 forever |
| 1.1 | −1.2 | Moves further and further away |

# Deep Dive {#deep-dive level=4}

## Why does the opposite direction always go down?

In a small neighbourhood a function looks like a plane:

$$
L(\theta + \delta) \approx L(\theta) + \nabla L(\theta) \cdot \delta
$$

For a fixed length, the dot product is smallest when $\delta$ points **opposite** to the gradient. With $\delta = -\eta \nabla L$,

$$
L(\theta - \eta \nabla L) \approx L(\theta) - \eta \, \lVert \nabla L \rVert^2
$$

If the gradient is not 0 and $\eta$ is small enough, the value must fall. With large steps the approximation breaks down and the value may rise.

## Can it get stuck?

- On a **convex** function (a single bowl), a suitable learning rate leads to the global minimum. Linear and logistic regression belong here.
- Neural networks are not convex: it may stop at a local minimum, a saddle point or a plateau. In practice good solutions are often found, but there is no general guarantee.

## Long narrow valleys

If one direction is steep and another flat, the gradient points mostly sideways and the path bounces between the walls. Remedies:

- **Feature scaling**: give inputs similar ranges, which makes the valley rounder.
- **Momentum**: accumulate past directions, so sideways swings cancel and forward motion builds up.
- **Adam**: adjust the step of each parameter by the size of its past gradients.

## When does the stochastic version converge?

In 1951 Robbins and Monro proved that for a class of stochastic approximation problems, steps with $\sum \eta_t = \infty$ and $\sum \eta_t^2 < \infty$ converge, for example $\eta_t = 1/t$. The intuition: steps must add up to enough to reach anywhere, yet shrink fast enough to quiet the noise.

# Implementation {#implementation level=5}

## The general version, and fitting a line

```python
def descend(gradient, start, rate, steps):
    """gradient takes a list of parameters and returns slopes of the same length"""
    theta = list(start)
    for _ in range(steps):
        slopes = gradient(theta)      # compute everything first
        theta = [t - rate * s for t, s in zip(theta, slopes)]
    return theta

def fit_line(xs, ys, rate=0.05, steps=2000):
    n = len(xs)
    def gradient(theta):
        w, b = theta
        errors = [w * x + b - y for x, y in zip(xs, ys)]
        return [2 / n * sum(e * x for e, x in zip(errors, xs)), 2 / n * sum(errors)]
    return descend(gradient, [0, 0], rate, steps)
```

```javascript
// gradient takes an array of parameters and returns slopes of the same length
function descend(gradient, start, rate, steps) {
  let theta = [...start]
  for (let i = 0; i < steps; i++) {
    const slopes = gradient(theta)    // compute everything first
    theta = theta.map((t, k) => t - rate * slopes[k])
  }
  return theta
}

function fitLine(xs, ys, rate = 0.05, steps = 2000) {
  const n = xs.length
  return descend(([w, b]) => {
    let dw = 0
    let db = 0
    xs.forEach((x, i) => {
      const error = w * x + b - ys[i]
      dw += 2 / n * error * x
      db += 2 / n * error
    })
    return [dw, db]
  }, [0, 0], rate, steps)
}
```

`fit_line` gives the same answer as the formula on the same data (slope 1.4, intercept 0.5).

## Common mistakes

1. **The wrong sign.** Adding makes the error grow.
2. **Updating parameters one by one.** Changing $w$ and then using the new $w$ for the gradient of $b$ is no longer gradient descent. Compute everything first, then update.
3. **Unscaled features.** When size and income differ by a factor of thousands, hardly any learning rate works.
4. **The error becomes `NaN`.** The learning rate is usually too large.

A derived gradient can be checked numerically: $\frac{L(\theta + \epsilon) - L(\theta - \epsilon)}{2 \epsilon}$ should be almost the same.

# Beyond {#beyond level=6}

## Comparison

| Method | Strength | Weakness |
| --- | --- | --- |
| Closed-form solution | Exact, nothing to tune | Exists for few models, slow with many features |
| Gradient descent | Widely applicable | Needs a learning rate and many steps |
| Newton's method | Very few steps | Needs second derivatives, too costly with many parameters |
| Adam | Usually needs little tuning | Final test results are sometimes worse than carefully tuned SGD |

## What to read next

- [[backpropagation|Backpropagation]]: computing gradients of hundreds of millions of parameters efficiently.
- [[logistic-regression|Logistic regression]]: a simple model without a formula.
- [[overfitting|Overfitting]]: a low training error does not make a good model.
