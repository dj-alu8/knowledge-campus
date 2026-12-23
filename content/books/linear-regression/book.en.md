---
id: linear-regression
summary: "The simplest predictive model: a few coefficients describe how input relates to output. It has a formula, is easy to explain, and is where machine learning begins."
coreIdea: "Find the line that makes the sum of squared vertical distances to all data points as small as possible."
tags: ["least squares","supervised learning","regression"]
metadata:
  complexityAssumptions: "One feature, using the closed-form solution"
  input: "Paired numeric data"
  output: "Slope and intercept"
  constraints: ["Describes only straight-line relationships","A few outliers can pull the result a lot","Correlation is not causation"]
  designParadigm: ["Optimization","Supervised learning"]
  applications: ["Estimating prices and sales","Analysing experimental data","A baseline for other models"]
relationships:
  gradient-descent: { note: "With many features, approach the answer step by step" }
  logistic-regression: { note: "Turns the output into a probability for classification" }
  overfitting: { note: "Too many features call for regularization" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

You have some data: hours studied and exam scores. On a scatter plot the points form a sloping band. Linear regression finds **the line that fits those points best**:

$$
\hat{y} = w x + b
$$

$w$ is the slope, how much the prediction changes when $x$ grows by 1, and $b$ is the intercept.

## What does "best" mean?

The vertical gap between a point and the line is its **residual**. Square the residuals, add them up, and choose the line with the smallest sum. This is the **method of least squares**.

## A simple example

For the data (1, 2), (2, 3), (3, 5), (4, 6) the result is $\hat{y} = 1.4x + 0.5$. At $x = 5$ it predicts 7.5.

| $x$ | $y$ | Prediction | Residual |
| :-: | :-: | :-: | :-: |
| 1 | 2 | 1.9 | 0.1 |
| 2 | 3 | 3.3 | −0.3 |
| 3 | 5 | 4.7 | 0.3 |
| 4 | 6 | 6.1 | −0.1 |

The sum of squared residuals is 0.20. Any other line gives more.

# Intuition {#intuition level=2}

## An everyday analogy

Imagine every data point tied vertically to a stiff rod with a rubber band. The more a band is stretched, the harder it pulls. Let go, and the rod settles where the total effort is smallest: that is the regression line.

Elastic energy is proportional to the **square** of the length, so this analogy matches least squares exactly.

## Why squares?

- Plain sums: positives and negatives cancel, and even a bad line may give 0.
- Absolute values: this works and resists outliers better, but has no simple formula.
- Squares: both signs count, the function is smooth, and there is a unique formula. The price is that large gaps weigh heavily: a point off by 10 counts 100 times as much as one off by 1.

# How It Works {#how-it-works level=3}

## The formula

Let $\bar{x}$ and $\bar{y}$ be the means:

$$
w = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2},
\qquad
b = \bar{y} - w \bar{x}
$$

The second equation says the line always passes through the mean point $(\bar{x}, \bar{y})$.

## Step by step

With $\bar{x} = 2.5$ and $\bar{y} = 4$:

| $x - \bar{x}$ | $y - \bar{y}$ | Product | $(x - \bar{x})^2$ |
| :-: | :-: | :-: | :-: |
| −1.5 | −2 | 3 | 2.25 |
| −0.5 | −1 | 0.5 | 0.25 |
| 0.5 | 1 | 0.5 | 0.25 |
| 1.5 | 2 | 3 | 2.25 |
| | Total | **7** | **5** |

So $w = 7 / 5 = 1.4$ and $b = 4 - 1.4 \times 2.5 = 0.5$.

## Several features

A house price may depend on size, age and floor at once. In matrix form $\hat{y} = X w$, and the best solution satisfies the **normal equations** $X^\top X w = X^\top y$.

# Deep Dive {#deep-dive level=4}

## Where does the formula come from?

We minimize $L(w, b) = \sum (y_i - w x_i - b)^2$. It is a quadratic that opens upwards, so its lowest point is where both partial derivatives are 0:

$$
\frac{\partial L}{\partial b} = -2 \sum (y_i - w x_i - b) = 0
\;\Rightarrow\; b = \bar{y} - w \bar{x}
$$

$$
\frac{\partial L}{\partial w} = -2 \sum x_i (y_i - w x_i - b) = 0
$$

Substituting $b$ into the second and rearranging gives $w$ above. The solution is unique unless all $x$ are equal.

## How good is the fit?

The **coefficient of determination** $R^2$ compares predicting with the line against always guessing the mean:

$$
R^2 = 1 - \frac{\sum (y_i - \hat{y}_i)^2}{\sum (y_i - \bar{y})^2}
$$

In the example $R^2 = 1 - 0.2 / 10 = 0.98$: the line removes 98% of the variation.

A high $R^2$ does not make the model right. The data may really follow a curve, or two things may merely change together. Always plot the residuals and look for patterns.

## What squared error means statistically

If errors are independent and normally distributed with equal spread, minimizing the sum of squares is the same as **maximizing the probability of observing this data**. That also shows when it is unsuitable: with extreme errors, or a spread that changes with $x$.

# Implementation {#implementation level=5}

## Implementing the formula

```python
def fit_line(xs, ys):
    """Return (slope, intercept)"""
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx == 0:
        raise ValueError('all x are equal, so the slope is undefined')
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    return w, my - w * mx

def r_squared(xs, ys, w, b):
    my = sum(ys) / len(ys)
    residual = sum((y - (w * x + b)) ** 2 for x, y in zip(xs, ys))
    total = sum((y - my) ** 2 for y in ys)
    return 1 - residual / total
```

```javascript
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length

// return [slope, intercept]
function fitLine(xs, ys) {
  const mx = mean(xs)
  const my = mean(ys)
  let sxy = 0
  let sxx = 0
  xs.forEach((x, i) => {
    sxy += (x - mx) * (ys[i] - my)
    sxx += (x - mx) ** 2
  })
  if (sxx === 0) throw new RangeError('all x are equal, so the slope is undefined')
  const w = sxy / sxx
  return [w, my - w * mx]
}

function rSquared(xs, ys, w, b) {
  const my = mean(ys)
  let residual = 0
  let total = 0
  xs.forEach((x, i) => {
    residual += (ys[i] - (w * x + b)) ** 2
    total += (ys[i] - my) ** 2
  })
  return 1 - residual / total
}
```

## Common mistakes

1. **Extrapolating too far.** Heights of people aged 20 to 30 say nothing about age 80.
2. **Not checking whether all $x$ are equal.** The denominator becomes 0.
3. **Including strongly related features together.** With both metres and centimetres, coefficients become unstable or unsolvable.
4. **Training and scoring on the same data.** Keep test data aside; see [[overfitting|overfitting]].

# Beyond {#beyond level=6}

## Origins

Legendre first published the method of least squares in 1805. When Gauss published it in 1809 he claimed to have used it for years, which started a dispute over priority. A 1981 paper by Stigler re-examined the evidence.

## Extensions

| Method | What changes |
| --- | --- |
| Polynomial regression | Adds $x^2$, $x^3$ as new features, solved the same way |
| Ridge regression | Penalizes large coefficients for stability |
| Lasso | Drives some coefficients to 0, in effect choosing features |
| [[logistic-regression|Logistic regression]] | Predicts a probability rather than a number |

## What to read next

With many features or very large data, solving the equations directly is too slow. Use [[gradient-descent|gradient descent]] to approach the answer step by step.
