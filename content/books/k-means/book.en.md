---
id: k-means
summary: "Splits data into k groups without labels. The error never rises from round to round, so it always stops, though not necessarily at the best result."
coreIdea: "Repeat two things: give each point to its closest centre, then move each centre to the middle of its group."
tags: ["clustering","unsupervised learning","centroid"]
metadata:
  complexityAssumptions: "n points, d dimensions, k groups and t rounds; the best case stabilizes in one round"
  input: "Data points and the number of groups k"
  output: "The group of each point and k centres"
  constraints: ["k must be chosen first","The result depends on the starting centres","Poor with groups of very different size or irregular shape"]
  designParadigm: ["Iterative improvement","Unsupervised learning"]
  applications: ["Customer segmentation","Reducing image colours","Vector quantization","First exploration of large data"]
relationships:
  k-nearest-neighbors: { note: "A similar name, but that is classification with labels" }
  gradient-descent: { note: "Also improves step by step and may stop at a local optimum" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Given a set of points without labels, split them into $k$ groups so that points in one group are close together. K-means works like this:

1. Place $k$ centres.
2. **Assign**: give each point to its closest centre.
3. **Update**: move each centre to the average position of its group.
4. Repeat 2 and 3 until no point changes group.

## A simple example

The numbers 1, 2, 3, 10, 11, 12 on a line with $k = 2$, starting with centres at 1 and 2:

| Round | Centres | Group 1 | Group 2 | New centres |
| :-: | --- | --- | --- | --- |
| 1 | 1, 2 | 1 | 2, 3, 10, 11, 12 | 1, 7.6 |
| 2 | 1, 7.6 | 1, 2, 3 | 10, 11, 12 | 2, 11 |
| 3 | 2, 11 | 1, 2, 3 | 10, 11, 12 | no change |

Even from a poor start, three rounds separate them cleanly.

## What is being minimized?

The **sum of squared distances** from each point to its centre. In the example it ends at $1 + 0 + 1 + 1 + 0 + 1 = 4$.

# Intuition {#intuition level=2}

## An everyday analogy

A city needs three post offices. Pick any three spots and let residents go to the nearest. Then see where each office's customers live and move the office to their middle. After the move, some people have a different nearest office, so reassign and move again. After a few rounds nobody needs to move.

## Why the average?

If you want the smallest **sum of squared distances** to everyone, the best place is exactly the average. To minimize plain distances on a line, the best place is the median instead; that is a different method called k-medians.

# How It Works {#how-it-works level=3}

## Steps

```text
centers ← k initial centers
repeat:
    for each point: group ← nearest center
    for each group: center ← mean of its points
until no group changes
```

## The start matters

Four points at the corners of a rectangle: (0, 0), (0, 1), (4, 0), (4, 1), with $k = 2$:

| Starting centres | Result | Sum of squares |
| --- | --- | :-: |
| (0, 0), (4, 0) | Left and right groups | **1** |
| (2, 0), (2, 1) | Top and bottom groups | 16 |

The second start never changes at all, and stays forever at an answer 16 times worse.

## A better start: k-means++

1. Choose the first centre at random.
2. For each further centre, points far from the existing ones are more likely to be chosen, in proportion to the squared distance.

Combine this with several runs and keep the one with the smallest error; that is common practice.

# Deep Dive {#deep-dive level=4}

## Why does it always stop?

Let $J$ be the sum of squared distances:

- **Assign**: each point moves to a closer centre, so $J$ does not rise.
- **Update**: the mean minimizes the sum of squares of its group, so $J$ does not rise either.

There are finitely many ways to split $n$ points into $k$ groups, and $J$ never increases (with a fixed rule for ties), so it cannot loop forever.

## Why is the mean best?

For points $x_1, \dots, x_m$ with mean $\mu$ and any position $c$:

$$
\sum_i \lVert x_i - c \rVert^2 = \sum_i \lVert x_i - \mu \rVert^2 + m \lVert \mu - c \rVert^2
$$

The second term on the right is 0 when $c = \mu$, so the mean gives the minimum.

## The true optimum is hard

Even for two groups, finding the global best in general dimension is NP-hard. K-means is a fast approximation, not an exact solution. The worst-case number of rounds can be very large, though in practice it usually converges quickly.

## How to choose k?

More groups always lower $J$, down to 0 at $k = n$, so the smallest $J$ is no guide.

- **Elbow method**: plot $J$ against $k$ and look for where the drop suddenly slows. The bend is often unclear.
- **Silhouette**: compare each point's distance to its own group and to the nearest other one.
- Most important: are the groups useful for your problem?

K-means always returns $k$ groups, even if the data has none.

# Implementation {#implementation level=5}

## Implementation

The caller supplies the starting centres so that results are reproducible:

```cpp
#include <vector>

using Point = std::vector<double>;

double squared(const Point& a, const Point& b) {
    double sum = 0;
    for (size_t i = 0; i < a.size(); ++i) sum += (a[i] - b[i]) * (a[i] - b[i]);
    return sum;
}

struct Result { std::vector<int> groups; std::vector<Point> centers; double error; };

Result k_means(const std::vector<Point>& points, std::vector<Point> centers, int max_rounds = 100) {
    std::vector<int> groups(points.size(), -1);
    for (int round = 0; round < max_rounds; ++round) {
        bool changed = false;
        for (size_t i = 0; i < points.size(); ++i) {
            int best = 0;
            for (size_t c = 1; c < centers.size(); ++c)
                if (squared(points[i], centers[c]) < squared(points[i], centers[best])) best = int(c);
            if (groups[i] != best) { groups[i] = best; changed = true; }
        }
        if (!changed) break;                  // no point changed group
        for (size_t c = 0; c < centers.size(); ++c) {
            Point sum(centers[c].size(), 0);
            int members = 0;
            for (size_t i = 0; i < points.size(); ++i) {
                if (groups[i] != int(c)) continue;
                ++members;
                for (size_t d = 0; d < sum.size(); ++d) sum[d] += points[i][d];
            }
            if (members == 0) continue;       // an empty group keeps its centre
            for (double& v : sum) v /= members;
            centers[c] = sum;
        }
    }
    double error = 0;
    for (size_t i = 0; i < points.size(); ++i) error += squared(points[i], centers[groups[i]]);
    return {groups, centers, error};
}
```

```python
import math

def k_means(points, centers, max_rounds=100):
    """Return (group of each point, centres, sum of squares)"""
    groups = None
    for _ in range(max_rounds):
        new = [min(range(len(centers)), key=lambda c: math.dist(p, centers[c])) for p in points]
        if new == groups:
            break                             # no point changed group
        groups = new
        for c in range(len(centers)):
            members = [p for p, g in zip(points, groups) if g == c]
            if members:                       # an empty group keeps its centre
                centers = centers[:c] + [tuple(sum(v) / len(members) for v in zip(*members))] + centers[c + 1:]
    return groups, centers, sum(math.dist(p, centers[g]) ** 2 for p, g in zip(points, groups))
```

```javascript
const squared = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0)

// return [group of each point, centres, sum of squares]
function kMeans(points, centers, maxRounds = 100) {
  centers = centers.map((c) => [...c])
  let groups = []
  for (let round = 0; round < maxRounds; round++) {
    const next = points.map((p) => centers.reduce((best, c, i) => (squared(p, c) < squared(p, centers[best]) ? i : best), 0))
    if (next.every((g, i) => g === groups[i])) break   // no point changed group
    groups = next
    centers = centers.map((center, c) => {
      const members = points.filter((_, i) => groups[i] === c)
      if (!members.length) return center               // an empty group keeps its centre
      return center.map((_, d) => members.reduce((sum, p) => sum + p[d], 0) / members.length)
    })
  }
  return [groups, centers, points.reduce((sum, p, i) => sum + squared(p, centers[groups[i]]), 0)]
}
```

## Common mistakes

1. **Unscaled features.** As with [[k-nearest-neighbors|k-nearest neighbours]], features with large ranges dominate.
2. **A group becomes empty.** The mean divides by 0. Here the old centre is kept; another choice is to move it to the point furthest from its centre.
3. **Trusting a single run.**
4. **Reading meaning into group numbers.** They depend on the starting centres and may differ each time.

# Beyond {#beyond level=6}

## Origins

Lloyd wrote the method down at Bell Labs in 1957 for quantizing signals, but it was formally published only in 1982. It is therefore also called Lloyd's algorithm.

## Comparison

| Method | Needs k | Group shape | Character |
| --- | :-: | --- | --- |
| K-means | Yes | Round, similar sizes | Fast, suits large data |
| Gaussian mixture | Yes | Elliptical | Gives a probability for each group |
| Hierarchical clustering | No | Depends on the definition | Gives a full tree of relations, slower |
| DBSCAN | No | Any | Marks outliers, needs density settings |

## Reducing image colours

Treat each pixel's RGB as a point in three dimensions, form 16 groups and replace pixels by their centre. The image now has only 16 colours, exactly the original purpose of quantization.
