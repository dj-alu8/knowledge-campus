---
id: k-nearest-neighbors
summary: "There is no training: keep all the data and let the k closest points vote at prediction time. Simple and effective, but slow to predict and weak in high dimensions."
coreIdea: "To find out what something new is, look at what its closest neighbours are."
tags: ["classification","distance","curse of dimensionality"]
metadata:
  complexityAssumptions: "Computing every distance, with n points, d features and constant k"
  input: "Labelled points, a new point and k"
  output: "The predicted class"
  constraints: ["Every prediction compares against all data","Features must be scaled","Distances lose meaning in high dimensions"]
  designParadigm: ["Instance-based learning","Supervised learning"]
  applications: ["Recommending similar items","Image similarity search","Filling in missing values","A simple classification baseline"]
relationships:
  k-means: { note: "A similar name, but that is clustering without labels" }
  overfitting: { note: "Too small a k overfits" }
  binary-heap: { note: "Finding the k smallest needs no full sort" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

To decide which class a new point belongs to:

1. Compute its **distance** to every known example.
2. Take the $k$ closest.
3. Let them vote; the class with the most votes is the answer.

To predict a number instead, take their average.

## A simple example

Identify an animal from weight (kg) and body length (cm), with $k = 3$ and the new animal at (5, 45):

| Animal | Weight | Length | Distance |
| --- | :-: | :-: | :-: |
| Cat | 4 | 46 | **1.41** |
| Cat | 5 | 48 | **3.00** |
| Dog | 8 | 50 | **5.83** |
| Cat | 3 | 38 | 7.28 |
| Dog | 20 | 70 | 29.15 |

The nearest three are cat, cat and dog, so the answer is cat.

## What is special?

There is no training step. It only stores the data and does the computing when asked to predict, so it is called **lazy learning**.

# Intuition {#intuition level=2}

## An everyday analogy

You have just moved and want a good restaurant. You ask neighbours nearby rather than study statistics for the whole city. One person may have odd taste; five are more reliable; asking the entire city gives only the city's average, which says nothing about your street.

$k$ is how many people you ask.

## The effect of k

| $k$ | Result |
| --- | --- |
| 1 | Every example owns its territory, mislabelled ones included, and the boundary is ragged |
| Moderate | Smooth, ignoring individual errors |
| All points | Always answers with the most common class |

For two classes an odd number is common, to avoid ties.

# How It Works {#how-it-works level=3}

## How is distance computed?

Most often the Euclidean distance:

$$
d(a, b) = \sqrt{\sum_j (a_j - b_j)^2}
$$

For comparison the square root can be skipped; the order is the same. For text or vectors, cosine similarity is common, which looks at direction and not at length.

## A worked example

For the new point (5, 45):

| Data | Computation | Distance |
| --- | --- | :-: |
| Cat (4, 46) | $\sqrt{1 + 1}$ | 1.41 |
| Cat (5, 48) | $\sqrt{0 + 9}$ | 3.00 |
| Dog (8, 50) | $\sqrt{9 + 25}$ | 5.83 |
| Cat (3, 38) | $\sqrt{4 + 49}$ | 7.28 |
| Dog (20, 70) | $\sqrt{225 + 625}$ | 29.15 |

## Always scale the features

If length were in millimetres, the numbers would be 450, 460 and so on. Differences in length would drown out weight as if it did not exist. A common fix is to subtract the mean of each feature and divide by its standard deviation.

# Deep Dive {#deep-dive level=4}

## How good is it?

In 1967 Cover and Hart proved that as the data grows without limit, the error rate of the nearest neighbour ($k = 1$) is at most twice the theoretical best, the Bayes error $R^*$. For two classes the bound is

$$
R \le 2 R^* (1 - R^*)
$$

That is a strong guarantee for such a simple method. It is a property **in the limit**, though, and need not hold for finite data.

## The curse of dimensionality

Suppose data is spread evenly in a $d$-dimensional unit cube. How long must the side of a smaller cube be to enclose 10% of it? The answer is $0.1^{1/d}$:

| Dimensions | Side |
| :-: | :-: |
| 1 | 0.10 |
| 2 | 0.32 |
| 10 | 0.79 |
| 100 | 0.98 |

In 10 dimensions, finding the "nearby" 10% means spanning almost 80% of every direction, which is hardly near. Real data is rarely spread evenly and often concentrates on lower-dimensional structure, so things are not always this bad.

## How to speed it up?

- **k-d trees**: partition space to rule out regions. Very effective in low dimensions, but degrade to comparing everything in high ones.
- **Approximate nearest neighbours**: accept occasionally missing the closest one in exchange for great speed; the mainstream choice for large vector search.

# Implementation {#implementation level=5}

## Implementation

```cpp
#include <algorithm>
#include <map>
#include <string>
#include <vector>

struct Point { std::vector<double> at; std::string label; };

// no square root is needed for comparing
double squared(const std::vector<double>& a, const std::vector<double>& b) {
    double sum = 0;
    for (size_t i = 0; i < a.size(); ++i) sum += (a[i] - b[i]) * (a[i] - b[i]);
    return sum;
}

std::string classify(std::vector<Point> points, const std::vector<double>& query, size_t k) {
    k = std::min(k, points.size());
    // sort out only the k nearest
    std::partial_sort(points.begin(), points.begin() + k, points.end(),
        [&](const Point& a, const Point& b) { return squared(a.at, query) < squared(b.at, query); });
    std::map<std::string, int> votes;
    for (size_t i = 0; i < k; ++i) ++votes[points[i].label];
    std::string best;
    for (size_t i = 0; i < k; ++i)    // on a tie, the class seen nearer wins
        if (best.empty() || votes[points[i].label] > votes[best]) best = points[i].label;
    return best;
}
```

```python
import math
from collections import Counter

def nearest(points, query, k):
    """points is a list of (coordinates, label)"""
    return sorted(points, key=lambda p: math.dist(p[0], query))[:k]

def classify(points, query, k):
    votes = Counter(label for _, label in nearest(points, query, k))
    return votes.most_common(1)[0][0]       # on a tie, the class seen nearer wins
```

```javascript
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))

// points is an array of [coordinates, label]
function nearest(points, query, k) {
  return points
    .map(([at, label]) => ({ label, d: distance(at, query) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k)
}

function classify(points, query, k) {
  const votes = new Map()
  for (const { label } of nearest(points, query, k)) votes.set(label, (votes.get(label) ?? 0) + 1)
  return [...votes].reduce((a, b) => (b[1] > a[1] ? b : a))[0]   // on a tie, the class seen nearer wins
}
```

The Python and JavaScript versions sort everything, which is shortest to write; the C++ version sorts out only the nearest $k$. With a lot of data, a [[binary-heap|heap]] of size $k$ lowers $O(n \log n)$ to $O(n \log k)$.

## Common mistakes

1. **Forgetting to scale.**
2. **Computing the mean and deviation from all data before splitting off the test set.** Information leaks from the test data. Use the training data only.
3. **Choosing $k$ on the test data.** Use validation data or cross-validation; see [[overfitting|overfitting]].
4. **Very uneven classes.** The large class wins votes naturally; weighting by distance helps.

# Beyond {#beyond level=6}

## Comparison

| | k-nearest neighbours | [[logistic-regression|Logistic regression]] | [[k-means|K-means]] |
| --- | --- | --- | --- |
| Needs labels | Yes | Yes | No |
| Training | Almost none | Needed | Needed |
| Prediction | Slow | Very fast | Fast |
| Boundary | Any shape | Straight | Regions with straight edges |

## When is it suitable?

- With little data and few dimensions, for a quick baseline.
- When reasons are wanted, you can show the similar examples themselves.
- Search systems that turn text or images into vectors and look for similar content are nearest neighbour at heart.
