---
id: epidemic-sir
title: "How Epidemics Spread: The SIR Model"
summary: The SIR model and numerical simulation. Divide people into three groups, and two rules are enough to reproduce the rise and fall of an epidemic. This book explains what R₀ means, why an epidemic stops by itself, and what to be careful about when applying the model to the Black Death.
coreIdea: An epidemic grows according to how many people each patient infects on average. As people who have not yet had it become scarce, it slows down by itself.
tags: [SIR model, mathematical modelling, differential equations, epidemics]
metadata:
  applications: [Understanding epidemic curves, Estimating immunity thresholds, The spread of rumours and information, The spread of computer viruses]
  constraints: [Assumes that everyone is equally likely to meet everyone else, 'The curves here are illustrative simulations, not a reconstruction of any real epidemic']
relationships:
  black-death: { note: 'How it spread is still debated, which shows how much a model''s assumptions matter' }
  plague-of-justinian: { note: 'The first recorded pandemic of plague, whose impact is still disputed' }
  silk-road: { note: Epidemics follow the networks along which people and goods move }
  bfs: { note: 'Spreads outwards layer by layer on a contact network' }
  gradient-descent: { note: Also approximates a continuous change by many small steps }
  graph: { note: Edges show who can meet whom }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The SIR model divides everyone into three groups and follows how the numbers move over time:

```mermaid
flowchart LR
  S["Susceptible S: not yet infected"] -->|"infection"| I["Infected I: can pass it on"]
  I -->|"recovery or death"| R["Removed R: no longer spreads it"]
```

## What problem does it solve?

An epidemic grows slowly at first, then suddenly explodes, and finally fades. Nobody has to arrange this curve. Two rules produce it naturally.

## A simple example

Each patient infects 2 others on average ($R_0 = 2$), stays infectious for 10 days, and at the start 1 person in 10,000 is infected:

- The peak comes on day 91, with about 15% infected at the same time.
- By the end about 80% have been infected.
- About 20% are never infected at all.

## Key points

- With $R_0 > 1$ an epidemic grows. With $R_0 < 1$ it dies out.
- It fades because patients find it harder and harder to meet someone who has not had it.
- The model is for understanding patterns, not for exact prediction.

# Intuition {#intuition level=2}

## Why slow first, then fast?

One person infects 2, those infect 4, and those infect 8. The first rounds look trivial, yet after ten rounds it is 1,024 people. The speed of growth is proportional to the number of patients now, which is called **exponential growth**.

People judge exponential growth badly by instinct. The number of patients doubles at regular intervals, so by the time it is plainly visible, only a few doublings remain before the peak.

## Why does it stop?

Exponential growth cannot last, because the number of people is limited. Once half have been infected, only one of every two people a patient meets can still catch it, so half as many infections follow.

It is like a forest fire. The fire stops not because it grows weaker but because no unburnt trees are left nearby.

## How the three groups change

```line-chart
x: Days | 0 10 20 30 40 50 60 70 80 90 100 110 120 130 140 150 160 170 180 190 200
y: Share of the population (%)
Susceptible: 100 100 99.9 99.6 98.9 97.2 92.8 83.5 68.2 51.2 38.1 30.1 25.6 23.2 21.9 21.2 20.8 20.6 20.5 20.4 20.4
Infected: 0 0 0.1 0.2 0.5 1.4 3.5 7.5 12.7 15.3 13.6 9.8 6.3 3.8 2.2 1.2 0.7 0.4 0.2 0.1 0.1
Removed: 0 0 0.1 0.2 0.5 1.4 3.7 9 19.1 33.5 48.3 60.1 68.1 73 75.9 77.6 78.5 79 79.3 79.5 79.6
note: Illustrative simulation with R₀ = 2 and an infectious period of 10 days; not a real epidemic
```

For the first 40 days almost nothing seems to happen.

# How It Works {#how-it-works level=3}

## Two rules

Let $S$, $I$ and $R$ be the shares of the three groups, adding up to 1:

1. **Infection**: patients meet others every day and infect those who are susceptible. New infections are proportional to $S \times I$, with the constant $\beta$.
2. **Removal**: a fixed share $\gamma$ of patients recovers or dies each day. The average infectious period is $1/\gamma$ days.

As differential equations:

$$
\frac{dS}{dt} = -\beta S I, \qquad
\frac{dI}{dt} = \beta S I - \gamma I, \qquad
\frac{dR}{dt} = \gamma I
$$

## What is R₀?

One patient infects $\beta$ people a day for $1/\gamma$ days, so while everyone is susceptible the total is

$$
R_0 = \frac{\beta}{\gamma}
$$

## Letting a computer take small steps

Cut each day into many small pieces and apply the rules once in each. Take $\beta = 0.2$ and $\gamma = 0.1$. To make it easy to check by hand, let one step be a whole day and suppose 10% are already infected:

| Item | Calculation | Result |
| --- | --- | ---: |
| New infections | $0.2 \times 0.9 \times 0.1$ | 0.018 |
| Removals | $0.1 \times 0.1$ | 0.010 |
| $S$ the next day | $0.9 - 0.018$ | 0.882 |
| $I$ the next day | $0.1 + 0.018 - 0.010$ | 0.108 |

This is **Euler's method**. The smaller each step, the closer the result to the true curve.

## What happens when R₀ changes?

```line-chart
x: Days | 0 10 20 30 40 50 60 70 80 90 100 110 120 130 140 150 160 170 180 190 200 210 220 230 240
y: Share infected at the same time (%)
R₀ = 1.5: 0 0 0 0 0.1 0.1 0.2 0.3 0.5 0.8 1.3 2 2.9 4 5.1 6 6.3 6.1 5.4 4.4 3.5 2.6 1.9 1.4 1
R₀ = 2: 0 0 0.1 0.2 0.5 1.4 3.5 7.5 12.7 15.3 13.6 9.8 6.3 3.8 2.2 1.2 0.7 0.4 0.2 0.1 0.1 0 0 0 0
R₀ = 3: 0 0.1 0.5 3.7 17.4 30.1 21.6 11.2 5.2 2.4 1.1 0.5 0.2 0.1 0 0 0 0 0 0 0 0 0 0 0
note: Illustrative simulations, all with an infectious period of 10 days
```

Lowering $R_0$ from 3 to 1.5 brings the peak down from 30% to about 6% and delays it by more than a hundred days. This is what "flattening the curve" means: even without ending the epidemic, it keeps everyone from being ill at once.

# Deep Dive {#deep-dive level=4}

## Where does the threshold come from?

Rewrite the change in the number infected as

$$
\frac{dI}{dt} = \gamma I\,(R_0 S - 1)
$$

Since $\gamma I$ is always positive, the sign depends entirely on $R_0 S$:

- $R_0 S > 1$: the number infected rises.
- $R_0 S = 1$: this is exactly the peak.
- $R_0 S < 1$: it falls.

## The herd immunity threshold

For an epidemic never to take off, $R_0 S < 1$ must hold from the start, so the share of people who are immune must be at least

$$
1 - \frac{1}{R_0}
$$

| $R_0$ | Threshold | Infected in total if it runs its course |
| ---: | ---: | ---: |
| 1.5 | 33% | 58% |
| 2 | 50% | 80% |
| 3 | 67% | 94% |

The right-hand column is much higher than the threshold. Reaching the threshold only **starts** the decline, and the many patients at that moment keep infecting others for a while.

## Why does someone always escape?

Divide $dS$ by $dR$ in the equations to get $dS/dR = -R_0 S$, so $S = S_0 e^{-R_0 R}$. At the end $I = 0$. Let $z$ be the share infected in total, with almost everyone susceptible at the start. Then

$$
1 - z = e^{-R_0 z}
$$

The right-hand side is always above 0, so $z$ is always below 1. An epidemic ends because it runs out of patients, not because it runs out of susceptible people.

## The assumptions of the model

| Assumption | Reality | Effect |
| --- | --- | --- |
| Everyone is equally likely to meet everyone else | People have families, schools and cities | Real epidemics often come in waves, at different times in different places |
| Infected people are infectious at once | There is often a latent period | Adding a group for it gives the SEIR model |
| Nobody is infected twice | Immunity may fade | Repeated outbreaks are possible |
| Behaviour does not change | People avoid the sick | The peak is usually lower than in the model |

# Implementation {#implementation level=5}

## Simulation and final size

`simulate` takes small steps with Euler's method. `finalSize` iterates the equation above to find $z$. The two methods are independent, so each checks the other.

```cpp
#include <cmath>
#include <vector>

struct State { double s, i, r; };   // shares of susceptible, infected and removed people

// One record per day; beta is the transmission rate, gamma the removal rate (1 / infectious period)
std::vector<State> simulate(double beta, double gamma, int days, double infected = 1e-4, int steps = 100) {
    State now{1 - infected, infected, 0};
    std::vector<State> out{now};
    const double dt = 1.0 / steps;
    for (int day = 0; day < days; ++day) {
        for (int k = 0; k < steps; ++k) {
            double caught = beta * now.s * now.i * dt, removed = gamma * now.i * dt;
            now = {now.s - caught, now.i + caught - removed, now.r + removed};
        }
        out.push_back(now);
    }
    return out;
}

// Share infected in the end: iterate z = 1 - e^(-R0 z)
double finalSize(double r0) {
    double z = 1;
    for (int k = 0; k < 10000; ++k) z = 1 - std::exp(-r0 * z);
    return z;
}
```

```python
from math import exp


def simulate(beta, gamma, days, infected=1e-4, steps=100):
    """One (susceptible, infected, removed) record per day; beta is the transmission rate, gamma the removal rate (1 / infectious period)"""
    s, i, r = 1 - infected, infected, 0.0
    out, dt = [(s, i, r)], 1 / steps
    for _ in range(days):
        for _ in range(steps):
            caught, removed = beta * s * i * dt, gamma * i * dt
            s, i, r = s - caught, i + caught - removed, r + removed
        out.append((s, i, r))
    return out


def final_size(r0):
    """Share infected in the end: iterate z = 1 - e^(-R0 z)"""
    z = 1.0
    for _ in range(10000):
        z = 1 - exp(-r0 * z)
    return z


run = simulate(0.2, 0.1, 400)
peak = max(range(len(run)), key=lambda day: run[day][1])
print(peak, round(run[peak][1], 3), round(run[-1][2], 3), round(final_size(2), 3))   # 91 0.153 0.797 0.797
```

```javascript
// One [susceptible, infected, removed] record per day; beta is the transmission rate, gamma the removal rate (1 / infectious period)
function simulate(beta, gamma, days, infected = 1e-4, steps = 100) {
  let [s, i, r] = [1 - infected, infected, 0]
  const out = [[s, i, r]]
  for (let day = 0; day < days; day++) {
    for (let k = 0; k < steps; k++) {
      const caught = (beta * s * i) / steps
      const removed = (gamma * i) / steps
      s -= caught
      i += caught - removed
      r += removed
    }
    out.push([s, i, r])
  }
  return out
}

// Share infected in the end: iterate z = 1 - e^(-R0 z)
function finalSize(r0) {
  let z = 1
  for (let k = 0; k < 10000; k++) z = 1 - Math.exp(-r0 * z)
  return z
}
```

## Input and output

| Item | Result |
| --- | ---: |
| Peak of `simulate(0.2, 0.1, 400)` | Day 91, 15.3% |
| Share removed on day 400 | 79.7% |
| `finalSize(2)` | 79.7% |
| `finalSize(0.9)` | 0% |

## Common mistakes

1. **Steps that are too large.** Shares may become negative or the peak distorted. Trust the result only if doubling the number of steps hardly changes it.
2. **Updating $S$ first and then using the new $S$ to work out infections.** All three numbers must be calculated from the old values of the same moment.
3. **Treating $R_0$ as a speed.** It is how many people are infected in total, not per day. Of two diseases with the same $R_0$, the one with the shorter infectious period spreads faster.
4. **Mixing shares with head counts.** With head counts, divide the infection term by the total population.

# Beyond {#beyond level=6}

## Case study: does the model fit the Black Death?

The [[black-death|Black Death]] reached Mediterranean ports by ship in 1347 and spread across Europe within a few years. Applying SIR directly runs into problems:

- **It spreads differently.** Plague is passed on mainly by flea bites, and only its pneumonic form spreads directly between people. SIR assumes direct infection.
- **What carried it is still debated.** The traditional view is rats and their fleas. A study in 2018 compared several models with death records of the time and found that human fleas and body lice fit the speed of the outbreaks better.
- **The data is incomplete.** Death tolls from the Middle Ages are mostly estimates.

This is what models are for: **compare the curves that different assumptions produce, and see which is closer to the records.** For the same reason, this book gives no $R_0$ for the Black Death.

The [[plague-of-justinian|Plague of Justinian]] is even less certain. Even the scale of its death toll is disputed.

## How does an epidemic cross between cities?

Cities do not mix evenly. They form a network, and an epidemic spreads along its edges, much like the layers of a [[bfs|breadth-first search]]. The [[silk-road|Silk Road]] and [[maritime-silk-road|Indian Ocean trade]] linked distant cities, and gave pathogens a way to travel too. A study of ancient DNA in 2022 traced an early strain of the Black Death to graves of 1338–1339 in what is now Kyrgyzstan.

## One model, other subjects

| Subject | Susceptible | Infected | Removed |
| --- | --- | --- | --- |
| Rumours | Have not heard it | Passing it on | Lost interest |
| Computer viruses | Vulnerable computers | Infected | Patched |
| New products | Have not heard of it | Recommending it to friends | No longer talking about it |

## What to read next

- [[black-death|The Black Death]]: see its course and consequences in the World History Museum.
- [[bfs|Breadth-first search]]: spreading layer by layer on a network.
- [[gradient-descent|Gradient descent]]: another method in which the size of each step matters.

This book explains a mathematical model. It is not medical or public health advice.
