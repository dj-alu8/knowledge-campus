---
id: overfitting
summary: "Too simple a model misses the pattern; too complex a one learns the noise as well. Judge with validation data, and improve with regularization, more data or early stopping."
coreIdea: "Memorizing the answers to practice questions is not learning; only unseen questions can tell."
tags: ["generalization","cross-validation","regularization","bias and variance"]
metadata:
  constraints: ["Test data loses its objectivity when used repeatedly","If future data is distributed differently, validation misleads too"]
  applications: ["Choosing models and hyperparameters","Judging whether predictions can be trusted","Deciding whether to collect more data"]
relationships:
  linear-regression: { note: "Polynomial degree is the most visual example" }
  decision-tree: { note: "Controlled by depth and pruning" }
  k-nearest-neighbors: { note: "Controlled by the size of k" }
  neural-network: { note: "Uses dropout and early stopping" }
  bayes-theorem: { note: "Why precision is so low when an event is rare" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The goal of machine learning is not to do well on data it **has seen** but on data it **has not**. That ability is **generalization**.

- **Underfitting**: the model is too simple and predicts even the training data poorly.
- **Overfitting**: almost everything in training is right, but new data goes badly wrong.

## A simple example

Six points lie roughly on $y = x$ with small errors:

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| $y$ | 0.2 | 0.8 | 2.3 | 2.7 | 4.2 | 4.9 |

Two models predict $x = 6$, where the true pattern gives 6:

| Model | Training error | Prediction at $x = 6$ |
| --- | :-: | :-: |
| Straight line | Very small | 5.93 |
| Degree-5 polynomial | **0** | **−9.5** |

The degree-5 polynomial passes through every point and looks perfect, but what it learned is the errors.

# Intuition {#intuition level=2}

## An everyday analogy

Two people prepare for an exam. One memorizes the answers to past papers: full marks on those, lost when a number changes. The other understands the ideas: an occasional slip on past papers, but new questions are fine.

Looking only at past-paper scores, you would pick the wrong person.

## Three data sets, three purposes

| Data | Purpose | Like |
| --- | --- | --- |
| Training | Learn the parameters | Textbook exercises |
| Validation | Choose models and settings | Mock exam |
| Test | Evaluate once at the end | The real exam |

Test data can be used only once. If you look at the score and go back to adjust, it has become another mock exam.

# How It Works {#how-it-works level=3}

## Learning curves

As a model grows more complex, or trains longer:

| Model complexity | Training error | Validation error | State |
| --- | :-: | :-: | --- |
| Too low | High | High | Underfitting |
| Moderate | Low | **Lowest** | Just right |
| Too high | Near 0 | Rising | Overfitting |

The place where validation error turns from falling to rising is where to stop.

Here is a simulation. The true pattern is a sine curve with added noise, only 20 points are used for training, and the degree of the polynomial varies.

```line-chart
x: Polynomial degree | 0 1 2 3 4 5 6 7 8 9 10 11 12
y: Mean squared error
Training error: 0.561 0.256 0.252 0.056 0.052 0.045 0.042 0.038 0.035 0.031 0.028 0.025 0.021
Validation error: 0.594 0.237 0.241 0.078 0.081 0.08 0.084 0.088 0.093 0.1 0.11 0.138 0.203
note: Average of 500 simulations; the noise alone has a squared error of about 0.06
```

Training error keeps falling and never warns you to stop. Validation error is lowest at degrees 3 to 5, then climbs slowly. At degree 12 it is more than twice the minimum.

## Cross-validation

With little data, a single validation split depends heavily on luck. **k-fold cross-validation** lets every example serve once as validation:

1. Split the data into $k$ parts.
2. Validate on one part and train on the rest, $k$ times in total.
3. Average the errors.

With leave-one-out validation ($k = 6$) on the six points above, the line has a mean squared error of about 0.09, while the polynomial through the other five points reaches about 24. No new data is needed to see who is memorizing.

## How to reduce overfitting?

- **More data**: usually the most effective.
- **A simpler model**: fewer parameters or limited depth.
- **Regularization**: add a penalty for large coefficients to the error.
- **Early stopping**: stop when validation error no longer falls.
- **Dropout**: randomly switch off some neurons while training a network so they do not rely on each other too much.
- **Data augmentation**: flip or crop images to create reasonable variations.

## Why does accuracy mislead?

Suppose 100 of 10,000 transactions are fraud. A model that always answers "not fraud" is **99%** accurate, yet it catches none.

When classes differ greatly in size, split the results into four cells, the **confusion matrix**:

| | Model says fraud | Model says not fraud |
| --- | --- | --- |
| **Really fraud** | Caught (TP) | Missed (FN) |
| **Not fraud** | False alarm (FP) | Correctly passed (TN) |

Two questions follow:

- **Precision**: of those the model flagged, how many are real? $\dfrac{TP}{TP + FP}$
- **Recall**: of the real ones, how many were caught? $\dfrac{TP}{TP + FN}$

A model usually gives a score, and you decide how high it must be to count as fraud. Different thresholds give different results (assumed numbers for illustration):

| Threshold | Caught | False alarms | Precision | Recall | $F_1$ | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 90 | 900 | 9.1% | 90% | 0.17 | 90.9% |
| Middle | 70 | 70 | 50% | 70% | 0.58 | 99.0% |
| High | 40 | 4 | 90.9% | 40% | 0.56 | 99.4% |

At the low threshold only 1 alarm in 11 is real. The model is not especially bad. There are simply so many normal transactions, which is the effect of the [[bayes-theorem|base rate]].

$F_1$ is the harmonic mean of the two and is high only when both are. Which threshold to choose depends on **which mistake costs more**: missing a cancer and doing one extra check are not the same.

# Deep Dive {#deep-dive level=4}

## Bias and variance

Suppose the truth is $y = f(x) + \varepsilon$ with noise of variance $\sigma^2$. Imagine training once on each of many different training sets. The expected squared error at a point splits into three parts:

$$
\mathbb{E}\bigl[(y - \hat{f}(x))^2\bigr]
= \underbrace{\bigl(\mathbb{E}[\hat{f}(x)] - f(x)\bigr)^2}_{\text{bias}^2}
+ \underbrace{\mathbb{E}\bigl[(\hat{f}(x) - \mathbb{E}[\hat{f}(x)])^2\bigr]}_{\text{variance}}
+ \sigma^2
$$

- **Bias**: how far off the predictions are on average. Too simple a model has high bias.
- **Variance**: how much predictions change with another data set. Too complex a model has high variance.
- $\sigma^2$: no model can remove it.

One often falls as the other rises. The goal is the smallest sum, not a zero in one part.

## Do many parameters always overfit?

No. Modern neural networks often have more parameters than training examples and still generalize. In some cases, once a model is large enough to memorize the data completely, the test error falls again, which is called **double descent**. The reasons are an active research topic. So the judge is always validation data, not the number of parameters.

## What else matters when classes are imbalanced?

- **Keep the proportions when splitting.** A random validation set might contain no fraud at all.
- **Resample only after splitting.** If you copy the rare class first, the same example lands on both sides, which is data leakage.
- **Look at the precision–recall curve.** The ROC curve divides false alarms by the number of normal examples. When there are very many of those, even a flood of false alarms barely moves it.

## The form of regularization

$$
\text{loss} = \text{error} + \lambda \sum_j w_j^2
$$

The larger $\lambda$ is, the smaller the coefficients and the smoother the model. Choose $\lambda$ with validation data.

| Method | What it does | Effect | Suits |
| --- | --- | --- | --- |
| L2 (ridge) | Penalizes squared coefficients | All shrink, but few become 0 | A sensible default |
| L1 (lasso) | Penalizes absolute coefficients | Some become exactly 0 | Picking a few out of many features |
| Early stopping | Limits training time | Coefficients have no time to grow | Models trained step by step |
| Dropout | Switches off random neurons | No reliance on single neurons | Larger neural networks |
| Data augmentation | Creates reasonable variations | Like having more data | Images and sound |

L1 makes coefficients exactly 0 because its penalty pushes towards 0 equally hard however small they are. The push of L2 weakens as they shrink.

# Implementation {#implementation level=5}

## Comparing two models

`interpolate` is the polynomial through every point (Lagrange interpolation) and `line` is the [[linear-regression|least squares line]]:

```python
def line(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return lambda x: my + w * (x - mx)

def interpolate(xs, ys):
    """The polynomial through every point"""
    def predict(x):
        total = 0
        for i, xi in enumerate(xs):
            term = ys[i]
            for j, xj in enumerate(xs):
                if i != j:
                    term *= (x - xj) / (xi - xj)
            total += term
        return total
    return predict

def cross_validate(fit, xs, ys, k):
    """Mean squared error by k-fold cross-validation"""
    total = 0
    for fold in range(k):
        train = [i for i in range(len(xs)) if i % k != fold]
        model = fit([xs[i] for i in train], [ys[i] for i in train])
        total += sum((model(xs[i]) - ys[i]) ** 2 for i in range(fold, len(xs), k))
    return total / len(xs)

def score(tp, fp, fn):
    """Return (precision, recall, F1)"""
    precision = tp / (tp + fp) if tp + fp else 0
    recall = tp / (tp + fn) if tp + fn else 0
    both = precision + recall
    return precision, recall, 2 * precision * recall / both if both else 0
```

```javascript
function line(xs, ys) {
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length
  const mx = mean(xs)
  const my = mean(ys)
  const sxy = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0)
  const sxx = xs.reduce((sum, x) => sum + (x - mx) ** 2, 0)
  return (x) => my + sxy / sxx * (x - mx)
}

// the polynomial through every point
function interpolate(xs, ys) {
  return (x) => xs.reduce((total, xi, i) =>
    total + xs.reduce((term, xj, j) => (i === j ? term : term * (x - xj) / (xi - xj)), ys[i]), 0)
}

// mean squared error by k-fold cross-validation
function crossValidate(fit, xs, ys, k) {
  let total = 0
  for (let fold = 0; fold < k; fold++) {
    const keep = (_, i) => i % k !== fold
    const model = fit(xs.filter(keep), ys.filter(keep))
    for (let i = fold; i < xs.length; i += k) total += (model(xs[i]) - ys[i]) ** 2
  }
  return total / xs.length
}

// return [precision, recall, F1]
function score(tp, fp, fn) {
  const precision = tp + fp ? tp / (tp + fp) : 0
  const recall = tp + fn ? tp / (tp + fn) : 0
  const both = precision + recall
  return [precision, recall, both ? 2 * precision * recall / both : 0]
}
```

`score(70, 70, 30)` gives a precision of 0.5, a recall of 0.7 and an $F_1$ of about 0.58, the "middle" row above.

## Common mistakes

1. **Data leakage.** Scaling or choosing features on all the data before splitting makes validation scores unrealistically good.
2. **The same person in both training and test data.** Several images of one patient, for instance, belong together on one side.
3. **Splitting time series at random.** That predicts the past from the future. Train on earlier data and validate on later.
4. **Trying a hundred settings and reporting only the best validation score.** Part of it is luck.
5. **Looking only at accuracy when classes are imbalanced.** First work out the accuracy of "always guess the larger class", then see by how much the model beats it.

# Beyond {#beyond level=6}

## A diagnosis table

| Training error | Validation error | Likely cause | Try first |
| :-: | :-: | --- | --- |
| High | High | Underfitting | A more complex model, better features |
| Low | High | Overfitting | More data, regularization |
| Low | Low | Good | Confirm once on the test data |
| High | Low | Unusual | Check the split or look for leakage |

## Not only machines do it

Finding a "perfect" investment rule from ten years of prices, or deriving laws of success from a few success stories, is overfitting too.

## What to read next

- [[decision-tree|Decision tree]]: the model where overfitting is easiest to see.
- [[neural-network|Neural network]]: many parameters, so validation matters especially.
