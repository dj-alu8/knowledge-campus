---
id: bayes-theorem
title: "Bayes' Theorem"
summary: How much should evidence change your mind? Starting with whether a black cat carries the gene for grey, this book explains priors, evidence and posteriors, why an accurate test can still give mostly false alarms, and how the idea leads to machine learning.
coreIdea: New evidence does not replace what you thought before. It corrects it, according to how common the evidence is in each case.
tags: [conditional probability, probability, inference, base rate]
metadata:
  applications: [Interpreting test results, Working out genetic probabilities, Spam filtering, Probabilistic models in machine learning]
  constraints: ['The prior must be reasonable, not invented', 'When evidence is combined, the pieces must be independent given the hypothesis']
relationships:
  dilution-gene: { note: Work out from the colour of kittens whether a black cat carries grey }
  x-linked-inheritance: { note: 'Once you know the sex, the probabilities change' }
  logistic-regression: { note: 'Adds evidence up as log-odds, then turns it back into a probability' }
  variational-autoencoder: { note: Finds a posterior distribution approximately }
  bloom-filter: { note: 'How far to trust "maybe present" depends on how much was present to begin with' }
  overfitting: { note: The same reasoning lies behind precision and recall }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Bayes' theorem tells you what a probability should become after you see new evidence.

$$
P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)}
$$

| Name | Symbol | In plain words |
| --- | --- | --- |
| Prior | $P(H)$ | How likely the hypothesis seemed before the evidence |
| Likelihood | $P(E \mid H)$ | How often you would see this evidence if the hypothesis were true |
| Posterior | $P(H \mid E)$ | How likely the hypothesis is after the evidence |

## A simple example

A condition affects 1 person in 100. A test finds 90% of those who have it, but also gives a positive result to 9% of those who do not. Your result is positive. How likely is it that you have the condition?

Not 90%, but about **9%**.

## Key points

- $P(E \mid H)$ and $P(H \mid E)$ are different things and cannot be swapped.
- Something rare to begin with needs strong evidence before you believe it.
- Evidence is strong when it **differs between the two cases**, not when it is merely common.

# Intuition {#intuition level=2}

## Counting people is easier than percentages

Turn the example above into 1,000 people:

```mermaid
flowchart TD
  A["1000 people"] --> B["Have the condition: 10"]
  A --> C["Do not have it: 990"]
  B --> D["Positive: 9"]
  B --> E["Negative: 1"]
  C --> F["Positive: about 89"]
  C --> G["Negative: about 901"]
```

In all, $9 + 89 = 98$ people test positive, and only 9 of them have the condition, so the answer is $9 / 98 \approx 9\%$.

There are so many people without the condition that even a small share of errors outnumbers the real cases. Overlooking this is called the **base rate fallacy**. Psychologists have found that more people get the answer right when percentages are rewritten as counts.

## The cat version: does it carry grey?

[[dilution-gene|Grey fur]] needs two copies of the recessive `d`. Both parents of a black cat are `D/d`. Is the cat itself `D/D` or `D/d`?

- The four combinations `D/D`, `D/d`, `d/D` and `d/d` are equally likely.
- The cat is black, so `d/d` is ruled out.
- Two of the remaining three carry `d`, so the probability is $2/3$.

"It is black" is the evidence, and it corrects $1/2$ to $2/3$.

Now let the cat have kittens with a grey cat (`d/d`). If it carries `d`, each kitten is grey with probability one half. If it does not, no kitten can be grey. After several kittens that are not grey, you doubt more and more that it carries `d`:

| Kittens, none grey | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Probability of carrying `d` | 67% | 50% | 33% | 20% | 11% | 6% |

A **single** grey kitten makes the probability 100% at once, because a cat without `d` cannot have one.

# How It Works {#how-it-works level=3}

## Three steps

1. **List every hypothesis** with its prior.
2. **Multiply each by its likelihood**: if this hypothesis were true, how probable is this evidence?
3. **Divide by the total**, so that everything adds up to 1.

## Worked example: two kittens, neither grey

| Hypothesis | Prior | Likelihood | Product | Posterior |
| --- | ---: | ---: | ---: | ---: |
| Carries `d` | $2/3$ | $1/4$ | $1/6$ | $1/3$ |
| Does not carry `d` | $1/3$ | $1$ | $1/3$ | $2/3$ |

The products add up to $1/2$. Divide each by it and you have the posteriors.

## The prior decides how far to trust a positive

The same test means something quite different in different groups of people:

```line-chart
x log: Share with the condition beforehand (%) | 0.1 0.2 0.5 1 2 5 10 20 50
y: Share of positives who have the condition (%)
False alarms 9%: 1 2 4.8 9.2 16.9 34.5 52.6 71.4 90.9
False alarms 1%: 8.3 15.3 31.1 47.6 64.7 82.6 90.9 95.7 98.9
note: Calculated from the formula, assuming the test finds 90% of those with the condition
```

There are two ways to make a positive more trustworthy: lower the false alarm rate, or use the test only where the condition is more likely.

# Deep Dive {#deep-dive level=4}

## Deriving it from the definition

Conditional probability is defined as the share of the cases with $E$ in which $H$ also holds:

$$
P(H \mid E) = \frac{P(H \cap E)}{P(E)}, \qquad P(E \mid H) = \frac{P(H \cap E)}{P(H)}
$$

The numerators are the same. The right-hand equation gives $P(H \cap E) = P(E \mid H)P(H)$; put it into the left-hand one and you have Bayes' theorem. The denominator adds up both possibilities:

$$
P(E) = P(E \mid H)P(H) + P(E \mid \lnot H)P(\lnot H)
$$

## The odds form: evidence is just a multiplier

Divide the posterior for "true" by the posterior for "false" and $P(E)$ cancels:

$$
\frac{P(H \mid E)}{P(\lnot H \mid E)} = \frac{P(H)}{P(\lnot H)} \times \frac{P(E \mid H)}{P(E \mid \lnot H)}
$$

The last factor is the **likelihood ratio**, and it captures the strength of the evidence completely. In the test example it is $0.9 / 0.09 = 10$. The odds go from $1 : 99$ to $10 : 99$, a probability of $10 / 109 \approx 9.2\%$.

| Likelihood ratio | Meaning |
| --- | --- |
| Above 1 | Supports the hypothesis |
| Equal to 1 | Gives no information at all |
| Below 1 | Counts against the hypothesis |

## With logarithms it becomes addition

$$
\log\text{posterior odds} = \log\text{prior odds} + \sum_i \log\text{likelihood ratio}_i
$$

Each piece of evidence adds a number, and the total is turned back into a probability at the end. [[logistic-regression|Logistic regression]] has exactly this form: features times weights add up to log-odds, and an S-shaped function turns them into a probability.

## Does the order of evidence matter?

If the pieces are independent given the hypothesis, the order of updating makes no difference, because multiplication can be reordered. But if two pieces are really the same thing, such as one news story reprinted ten times, multiplying ten times overstates it badly.

## Conditions and Edge Cases

| Situation | What happens |
| --- | --- |
| A prior of 0 or 1 | No evidence can change it; avoid this unless something is logically impossible |
| A hypothesis is missing | Its probability is wrongly given to the others |
| Pieces of evidence are related | They cannot simply be multiplied |
| $P(E) = 0$ | Something the model calls impossible has happened, so the model is wrong |

# Implementation {#implementation level=5}

## One update, repeated updates and a logarithmic version

```cpp
#include <cmath>

// Probability after seeing the evidence. hit: chance of the evidence if the hypothesis is true; falseAlarm: if it is false
double posterior(double prior, double hit, double falseAlarm) {
    double both = prior * hit;
    return both / (both + (1 - prior) * falseAlarm);
}

// The same independent evidence seen n times
double repeat(double prior, double hit, double falseAlarm, int n) {
    while (n-- > 0) prior = posterior(prior, hit, falseAlarm);
    return prior;
}

// The same with log-odds: each piece of evidence just adds a number
double repeatLog(double prior, double hit, double falseAlarm, int n) {
    double logOdds = std::log(prior / (1 - prior)) + n * std::log(hit / falseAlarm);
    return 1 / (1 + std::exp(-logOdds));
}
```

```python
from math import exp, log


def posterior(prior, hit, false_alarm):
    """Probability after seeing the evidence. hit: chance of the evidence if the hypothesis is true; false_alarm: if it is false"""
    both = prior * hit
    return both / (both + (1 - prior) * false_alarm)


def repeat(prior, hit, false_alarm, n):
    """The same independent evidence seen n times"""
    for _ in range(n):
        prior = posterior(prior, hit, false_alarm)
    return prior


def repeat_log(prior, hit, false_alarm, n):
    """The same with log-odds: each piece of evidence just adds a number"""
    log_odds = log(prior / (1 - prior)) + n * log(hit / false_alarm)
    return 1 / (1 + exp(-log_odds))


print(round(posterior(0.01, 0.9, 0.09), 3))                 # 0.092
print([round(repeat(2 / 3, 0.5, 1, n), 3) for n in range(5)])   # [0.667, 0.5, 0.333, 0.2, 0.111]
```

```javascript
// Probability after seeing the evidence. hit: chance of the evidence if the hypothesis is true; falseAlarm: if it is false
function posterior(prior, hit, falseAlarm) {
  const both = prior * hit
  return both / (both + (1 - prior) * falseAlarm)
}

// The same independent evidence seen n times
function repeat(prior, hit, falseAlarm, n) {
  for (let i = 0; i < n; i++) prior = posterior(prior, hit, falseAlarm)
  return prior
}

// The same with log-odds: each piece of evidence just adds a number
function repeatLog(prior, hit, falseAlarm, n) {
  const logOdds = Math.log(prior / (1 - prior)) + n * Math.log(hit / falseAlarm)
  return 1 / (1 + Math.exp(-logOdds))
}
```

## Input and output

| Call | Meaning | Result (approx.) |
| --- | --- | ---: |
| `posterior(0.01, 0.9, 0.09)` | One positive | 0.092 |
| `repeat(0.01, 0.9, 0.09, 2)` | Two independent positives | 0.503 |
| `repeat(2/3, 0.5, 1, 4)` | Four kittens, none grey | 0.111 |

## Common mistakes

1. **Taking $P(E \mid H)$ for $P(H \mid E)$.** "Nine in ten people with the condition test positive" does not mean "nine in ten positives have the condition".
2. **Ignoring the prior.** Reporting how accurate a test is without saying how common the condition is.
3. **Using the result of one test twice.** Testing the same sample again often repeats the same error, so it is not independent evidence.
4. **Multiplying many small probabilities.** The computer rounds the result to 0. Add logarithms instead.

# Beyond {#beyond level=6}

## Real-world examples

- **Medical tests**: a survey in 1978 put a similar question to doctors and medical students, and most of them gave far too high a figure. Real results should be interpreted by a doctor for the person concerned.
- **Spam filtering**: treat each word as a piece of evidence and add up how its share differs between the two kinds of mail. Words are not really independent, but the assumption often works well enough. This is called **naive Bayes**.
- **[[bloom-filter|Bloom filters]]**: a false positive rate of 1% sounds low. But if only 1 lookup in 1,000 is for something really present, then only about 9% of the "maybe present" answers are true.

## Common myths

**"Bayes' theorem is subjective, so it is not scientific."** The theorem follows directly from conditional probability and is not in dispute. What people argue about is how to choose the prior. With more data, the differences between reasonable priors usually shrink.

**"The test is 90% accurate, so a positive is 90% likely to be true."** That also depends on how common the condition is.

## Origins

The essay by Thomas Bayes was edited after his death by his friend Richard Price and published in 1763. Laplace later arrived independently at a more general form and applied it widely. The name "Bayesian" became common only around the middle of the twentieth century.

## What to read next

- [[x-linked-inheritance|X chromosomes and sex-linked inheritance]]: why "a son is orange" and "a kitten is orange" have different probabilities.
- [[logistic-regression|Logistic regression]]: let a computer learn the weight of each piece of evidence from data.
- [[overfitting|Overfitting and generalization]]: why accuracy misleads when an event is rare.
