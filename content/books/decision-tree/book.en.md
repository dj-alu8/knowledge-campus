---
id: decision-tree
summary: "Learns a series of questions from data, giving a flowchart anyone can read. One tree overfits easily; many trees voting together are strong."
coreIdea: "Like twenty questions: always ask the question that separates the answers best."
tags: ["entropy","information gain","ID3","random forest"]
metadata:
  complexityAssumptions: "n rows and m numeric features; a simple version that sorts at every level costs another factor of log n"
  input: "Labelled data with features"
  output: "A tree of questions"
  constraints: ["A single tree overfits easily","A small change in the data can produce a very different tree","Boundaries are only parallel to the axes"]
  designParadigm: ["Greedy","Divide and conquer","Supervised learning"]
  applications: ["Credit approval","Medical triage","Prediction on tabular data","Analysing feature importance"]
relationships:
  recursion: { note: "Every branch is the same problem again" }
  logistic-regression: { note: "Classifies by a weighted total" }
  overfitting: { note: "Avoided by limiting depth or pruning" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A decision tree turns prediction into a series of questions. Start at the root, follow the answers down, and the leaf gives the conclusion:

```mermaid
flowchart TD
  O{"Outlook?"}
  O -->|sunny| H{"Humidity?"}
  O -->|overcast| Y1(["Play"])
  O -->|rain| W{"Wind?"}
  H -->|high| N1(["Don't play"])
  H -->|normal| Y2(["Play"])
  W -->|strong| N2(["Don't play"])
  W -->|weak| Y3(["Play"])
```

This tree was learned automatically from 14 days of records to predict whether tennis is played, an example from Quinlan's 1986 paper.

## How does it learn?

1. Find the feature that **separates the answers best**.
2. Split the data into groups by its values.
3. Repeat in each group until all its answers agree.

## Strengths

Features need no scaling, categories and numbers mix freely, and the reasons behind each conclusion are plain to see.

# Intuition {#intuition level=2}

## An everyday analogy

In a game of guessing animals, your first question is "Can it fly?" rather than "Is it a penguin?" A good question cuts the possibilities roughly in half; a poor one hardly helps.

A decision tree scores every possible question and asks the best one first.

## How is "messiness" measured?

A group that is all "yes" is not messy at all; half yes and half no is the messiest. **Entropy** puts a number on it:

| Yes : no | Entropy (bits) |
| :-: | :-: |
| 10 : 0 | 0 |
| 9 : 1 | 0.469 |
| 5 : 5 | 1 |

A good question makes entropy drop a lot, and the drop is the **information gain**.

# How It Works {#how-it-works level=3}

## The formulas

$$
H(S) = -\sum_c p_c \log_2 p_c,
\qquad
\text{Gain}(S, A) = H(S) - \sum_v \frac{|S_v|}{|S|} H(S_v)
$$

$p_c$ is the share of class $c$, and $S_v$ is the group where feature $A$ has the value $v$.

## A worked example

Of 14 days, tennis was played on 9 and not on 5, so $H = 0.940$. Split by outlook:

| Outlook | Yes : no | Entropy |
| --- | :-: | :-: |
| Sunny | 2 : 3 | 0.971 |
| Overcast | 4 : 0 | 0 |
| Rain | 3 : 2 | 0.971 |

The weighted average is $\frac{5}{14}(0.971) + 0 + \frac{5}{14}(0.971) = 0.694$, so the gain is $0.940 - 0.694 = 0.247$ (computed from unrounded values).

Comparing the four features:

| Feature | Information gain |
| --- | :-: |
| **Outlook** | **0.247** |
| Humidity | 0.152 |
| Wind | 0.048 |
| Temperature | 0.029 |

So the first question is the outlook. Overcast days are all "yes" and become a leaf. The sunny group asks about humidity next, and the rainy one about wind.

## Numeric features

Sort by value, try the midpoint of every neighbouring pair as a threshold, such as "is the temperature below 21.5?", and take the best gain.

# Deep Dive {#deep-dive level=4}

## Greedy does not guarantee the best

Each step picks the best question for now and never goes back. Finding the smallest decision tree is NP-complete, so in practice the greedy result is accepted. XOR is the classic counterexample: each feature alone has a gain of 0, yet together they classify perfectly.

## Gain favours features with many values

If "date" is a feature, each day forms its own group, entropy falls to 0 and the gain is maximal, yet it says nothing about tomorrow. Remedies:

- **Gain ratio**: divide by the entropy of the split itself, as C4.5 does.
- Ask only two-way questions, as CART does.

## Another measure of messiness

**Gini impurity** $1 - \sum p_c^2$ needs no logarithm and usually gives results close to entropy.

## How to avoid overfitting?

An unrestricted tree memorizes every row. Common measures: limit the depth, require a minimum number of rows per leaf, or grow the full tree and then **prune** it.

## Many trees voting

- **Random forest**: each tree sees a different random sample and considers only some features at each split, then the majority decides. Their mistakes are only weakly related, so the average is far more stable.
- **Gradient boosting**: one tree after another, each correcting the errors left so far.

For tabular data both remain very strong choices.

# Implementation {#implementation level=5}

## Implementing ID3

```cpp
#include <algorithm>
#include <cmath>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

using Row = std::vector<std::string>;
using Rows = std::vector<Row>;

double entropy(const Rows& rows, int target) {
    std::map<std::string, int> count;
    for (const auto& r : rows) ++count[r[target]];
    double h = 0;
    for (const auto& [label, c] : count) {
        double p = double(c) / rows.size();
        h -= p * std::log2(p);
    }
    return h;
}

std::map<std::string, Rows> split(const Rows& rows, int feature) {
    std::map<std::string, Rows> groups;
    for (const auto& r : rows) groups[r[feature]].push_back(r);
    return groups;
}

// how much entropy drops after splitting by feature
double gain(const Rows& rows, int feature, int target) {
    double after = 0;
    for (const auto& [value, group] : split(rows, feature))
        after += double(group.size()) / rows.size() * entropy(group, target);
    return entropy(rows, target) - after;
}

struct Tree {
    int feature = -1;                 // -1 marks a leaf
    std::string label;                // the majority answer here
    std::map<std::string, std::unique_ptr<Tree>> branches;
};

std::unique_ptr<Tree> build(const Rows& rows, std::set<int> features, int target) {
    auto tree = std::make_unique<Tree>();
    std::map<std::string, int> count;
    for (const auto& r : rows) ++count[r[target]];
    tree->label = std::max_element(count.begin(), count.end(),
        [](const auto& a, const auto& b) { return a.second < b.second; })->first;
    if (count.size() == 1 || features.empty()) return tree;
    tree->feature = *std::max_element(features.begin(), features.end(),
        [&](int a, int b) { return gain(rows, a, target) < gain(rows, b, target); });
    features.erase(tree->feature);
    for (const auto& [value, group] : split(rows, tree->feature))
        tree->branches[value] = build(group, features, target);
    return tree;
}

std::string predict(const Tree* tree, const Row& row) {
    while (tree->feature >= 0) {
        auto it = tree->branches.find(row[tree->feature]);
        if (it == tree->branches.end()) break;
        tree = it->second.get();
    }
    return tree->label;
}
```

```python
import math
from collections import Counter

def entropy(labels):
    n = len(labels)
    return sum(-c / n * math.log2(c / n) for c in Counter(labels).values())

def split(rows, feature):
    groups = {}
    for row in rows:
        groups.setdefault(row[feature], []).append(row)
    return groups

def gain(rows, feature, target):
    """How much entropy drops after splitting by feature"""
    after = sum(len(g) / len(rows) * entropy([r[target] for r in g]) for g in split(rows, feature).values())
    return entropy([r[target] for r in rows]) - after

def build(rows, features, target):
    labels = [r[target] for r in rows]
    majority = Counter(labels).most_common(1)[0][0]
    if len(set(labels)) == 1 or not features:
        return majority                               # leaf
    best = max(features, key=lambda f: gain(rows, f, target))
    rest = [f for f in features if f != best]
    return {'feature': best, 'default': majority,
            'branches': {value: build(group, rest, target) for value, group in split(rows, best).items()}}

def predict(tree, row):
    while isinstance(tree, dict):
        tree = tree['branches'].get(row[tree['feature']], tree['default'])
    return tree
```

```javascript
function counts(values) {
  const result = new Map()
  for (const v of values) result.set(v, (result.get(v) ?? 0) + 1)
  return result
}

function entropy(labels) {
  let h = 0
  for (const c of counts(labels).values()) h -= c / labels.length * Math.log2(c / labels.length)
  return h
}

function split(rows, feature) {
  const groups = new Map()
  for (const row of rows) groups.set(row[feature], [...(groups.get(row[feature]) ?? []), row])
  return groups
}

// how much entropy drops after splitting by feature
function gain(rows, feature, target) {
  let after = 0
  for (const group of split(rows, feature).values()) {
    after += group.length / rows.length * entropy(group.map((r) => r[target]))
  }
  return entropy(rows.map((r) => r[target])) - after
}

function build(rows, features, target) {
  const tally = [...counts(rows.map((r) => r[target]))]
  const majority = tally.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  if (tally.length === 1 || !features.length) return majority      // leaf
  const best = features.reduce((a, b) => (gain(rows, b, target) > gain(rows, a, target) ? b : a))
  const rest = features.filter((f) => f !== best)
  const branches = new Map()
  for (const [value, group] of split(rows, best)) branches.set(value, build(group, rest, target))
  return { feature: best, default: majority, branches }
}

function predict(tree, row) {
  while (tree?.branches) tree = tree.branches.get(row[tree.feature]) ?? tree.default
  return tree
}
```

## Common mistakes

1. **No stopping rule.** When features run out but answers still differ, use the majority.
2. **Meeting an unseen value when predicting.** Here the majority answer of that node is returned.
3. **Judging by accuracy on the training data.** An unrestricted tree is almost always at 100%.

# Beyond {#beyond level=6}

## Comparison

| Method | Strength | Weakness |
| --- | --- | --- |
| Single tree | Readable and fast | Unstable, overfits easily |
| Random forest | Stable, needs little tuning | Larger, harder to explain |
| Gradient boosting | Often the most accurate on tabular data | Needs tuning and can overfit |
| [[logistic-regression|Logistic regression]] | Smooth, gives probabilities | Only straight boundaries |

## Interpret with care

That a tree asks about a feature first does not make it a **cause**. It may merely appear together with the real cause.

## What to read next

- [[overfitting|Overfitting]]: how to choose the depth.
- [[recursion|Recursion]]: the core of the tree-building code.
