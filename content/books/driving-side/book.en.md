---
id: driving-side
title: Left or Right? How Conventions Form
summary: The game theory of conventions. Driving on the left is as safe as driving on the right, as long as everyone picks the same side. Using this site's traffic data, this book explains why conventions are stable, when they change, and why Sweden switched sides in a single day.
coreIdea: For some choices no option is better in itself; matching everyone else is. Once everybody does it, nobody wants to change alone.
tags: [game theory, coordination game, convention, driving side]
metadata:
  applications: [Traffic rules, Technical standards and plug shapes, Language and manners, Timing a reform]
  constraints: [Reduces a country to one decision-maker that cares only about its neighbours, Leaves out the cost of changing]
relationships:
  minimax: { note: 'Games with opposed interests; here the interests agree' }
  graph: { note: Countries are vertices and land borders are edges }
  traffic-se: { note: Switched from left to right in one day in 1967 }
  traffic-gb: { note: The best-known country that keeps left }
  traffic-th: { note: Most of its land neighbours keep to the other side }
  british-empire: { note: 'Many places that keep left were once part of it, but not all' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Neither side of the road is naturally better. What matters is that **everyone picks the same one**. A situation where matching the others is all that counts is called a **coordination game**.

## The world as it is now

```map-figure
driving | The side of the road by country
```

## Why is it worth studying?

If both choices work, why does hardly any country change? And why did Sweden? The same reasoning explains the shape of plugs, the layout of keyboards and file formats.

## Key points

- Everyone on the left and everyone on the right are both stable.
- Changing alone only makes things worse, so change has to happen together.
- The present convention is not necessarily the best one. It may simply have come first.

# Intuition {#intuition level=2}

## Two people in a corridor

Two people walk towards each other, step to the same side, then both step to the other. They have no conflict of interest. Both want to pass. They just do not know which side the other will choose.

If everyone in the building is used to keeping right, the problem disappears. **The value of a convention is that you need not guess.**

## Written as a table

Say that matching sides earns 1 point and differing earns 0, for both people alike:

| | The other keeps left | The other keeps right |
| --- | :-: | :-: |
| **You keep left** | 1 | 0 |
| **You keep right** | 0 | 1 |

The top left and bottom right are both **Nash equilibria**: given what the other does, nobody wants to change alone. Game theory tells you there are two stable states, but not which one you end up in. That depends on history.

## The tipping point

Suppose a share $p$ of a crowd keeps right, and you meet one of them at random:

- Keep right, and you pass smoothly with probability $p$.
- Keep left, and you pass smoothly with probability $1 - p$.

Once more than half keep right, so should you. When you join, $p$ rises, and the next person is even more inclined to follow. The balance in the middle cannot hold: a small push slides everyone to one side.

# How It Works {#how-it-works level=3}

## When neighbours influence you

Countries are in a similar position. Where the sides differ at a border, traffic must cross over at an interchange or a signal, and trading vehicles is harder.

Treat countries as vertices and land borders as edges, and apply a simple rule:

1. Count how many neighbours keep to the other side.
2. If it is more than half, switch.
3. Repeat until nobody wants to switch.

## Worked example

Four countries: A borders B, C and D, and B borders C. A keeps left and the rest keep right:

| Step | A | B | C | D | Mismatched borders |
| --- | :-: | :-: | :-: | :-: | :-: |
| Start | left | right | right | right | 3 |
| A sees 3 neighbours keeping right and switches | right | right | right | right | 0 |

## Checking against this site's data

Combining the driving sides on this site with the land borders of its base map gives:

| Item | Count |
| --- | ---: |
| Land borders with data on both sides | 320 |
| Borders where the sides differ | 29 |
| Countries and territories that keep left | 73 |
| Of those, with no land neighbour on the map | 43 |

At more than nine in ten land borders, both sides match. Nearly six in ten of the places that keep left are islands or have no land neighbour, so they feel little pressure.

Only 9 have most of their land neighbours on the other side: [[traffic-th|Thailand]], Myanmar, Pakistan, Uganda, Kenya, Suriname and Guyana, and also Hong Kong and Macau.

## What does the model leave out?

By this rule they should switch, but in reality they have not. Myanmar is even a country that did switch. The model ignores the **cost** of changing: road signs, bus doors, habits and all the vehicles already on the road. That is exactly why conventions are hard to change.

# Deep Dive {#deep-dive level=4}

## Why does the process always stop?

**Invariant**: every time a country switches, the total number of mismatched borders falls.

Suppose a country has $k$ neighbours, $d$ of them on the other side. It switches only if $d > k/2$. Afterwards the $d$ mismatched borders match and the $k - d$ matching ones do not, so the total changes by

$$
(k - d) - d = k - 2d < 0
$$

The total is a non-negative integer and falls by at least 1 each time, so there can be no more switches than there were mismatched borders at the start. A game in which everyone looks after themselves and yet one shared quantity keeps falling is called a **potential game**.

It is certain to stop, but not to stop with the whole world on one side. A group of neighbouring countries that all keep left can stay that way for ever, as southern Africa shows.

## Where is the tipping point if one side is better?

If everyone on the left gains $a$ and everyone on the right gains $b$, keeping right pays when $pb > (1-p)a$, that is

$$
p > \frac{a}{a+b}
$$

| $a$ (left) | $b$ (right) | Keeping right needs more than |
| ---: | ---: | ---: |
| 1 | 1 | 50% |
| 1 | 3 | 25% |
| 1 | 9 | 10% |

Even if the right is 9 times better, everyone still chooses the left while fewer than one in ten keep right. The better choice may wait for ever for enough people. This is called **lock-in**.

## How do you leave an old equilibrium?

| Approach | Why it works | Example |
| --- | --- | --- |
| Everyone changes at once | Jumps straight to the other equilibrium | Sweden in 1967 |
| Make the new choice more rewarding | Lowers the tipping point | Subsidizing a new standard |
| Make the two compatible | Lowers the cost of differing | Adapters |
| Start with a small group | Passes the tipping point inside it first | A community adopting a new tool |

Traffic cannot change gradually, because it is most dangerous when only some people have switched.

# Implementation {#implementation level=5}

## The tipping point and the neighbour model

`neighbours` is an [[graph|adjacency list]], with every border written once for each of the two countries.

```cpp
#include <vector>

// Share of right-keepers above which keeping right pays; left and right are the gains when everyone agrees
double tippingPoint(double left, double right) { return left / (left + right); }

// Number of borders whose two sides differ
int conflicts(const std::vector<std::vector<int>>& neighbours, const std::vector<bool>& right) {
    int count = 0;
    for (std::size_t a = 0; a < right.size(); ++a)
        for (int b : neighbours[a]) count += a < std::size_t(b) && right[a] != right[b];
    return count;
}

// Switch to the side of most neighbours in turn until nobody wants to; return the number of switches
int settle(const std::vector<std::vector<int>>& neighbours, std::vector<bool>& right) {
    int switches = 0;
    for (bool changed = true; changed;) {
        changed = false;
        for (std::size_t a = 0; a < right.size(); ++a) {
            std::size_t differ = 0;
            for (int b : neighbours[a]) differ += right[a] != right[b];
            if (differ * 2 <= neighbours[a].size()) continue;   // keep the status quo on a tie
            right[a] = !right[a];
            changed = true;
            ++switches;
        }
    }
    return switches;
}
```

```python
def tipping_point(left, right):
    """Share of right-keepers above which keeping right pays; the arguments are the gains when everyone agrees"""
    return left / (left + right)


def conflicts(neighbours, side):
    """Number of borders whose two sides differ"""
    return sum(side[a] != side[b] for a in neighbours for b in neighbours[a]) // 2


def settle(neighbours, side):
    """Switch to the side of most neighbours in turn until nobody wants to; return (result, switches)"""
    side, switches, changed = dict(side), 0, True
    while changed:
        changed = False
        for a in neighbours:
            differ = sum(side[a] != side[b] for b in neighbours[a])
            if differ * 2 > len(neighbours[a]):   # keep the status quo on a tie
                side[a] = 'right' if side[a] == 'left' else 'left'
                switches, changed = switches + 1, True
    return side, switches


print(tipping_point(1, 1), tipping_point(1, 3))   # 0.5 0.25
```

```javascript
// Share of right-keepers above which keeping right pays; the arguments are the gains when everyone agrees
const tippingPoint = (left, right) => left / (left + right)

// Number of borders whose two sides differ
function conflicts(neighbours, side) {
  let count = 0
  for (const [a, list] of Object.entries(neighbours)) for (const b of list) if (side[a] !== side[b]) count++
  return count / 2
}

// Switch to the side of most neighbours in turn until nobody wants to; return [result, switches]
function settle(neighbours, start) {
  const side = { ...start }
  let switches = 0
  for (let changed = true; changed;) {
    changed = false
    for (const [a, list] of Object.entries(neighbours)) {
      const differ = list.filter((b) => side[a] !== side[b]).length
      if (differ * 2 <= list.length) continue   // keep the status quo on a tie
      side[a] = side[a] === 'left' ? 'right' : 'left'
      changed = true
      switches++
    }
  }
  return [side, switches]
}
```

## Input and output

| Call | Result |
| --- | --- |
| `tippingPoint(1, 1)` | 0.5 |
| `tippingPoint(1, 3)` | 0.25 |
| `conflicts` for the four countries above | 3 |
| `settle` for the four countries above | All keep right after 1 switch |

## Common mistakes

1. **Updating every country at the same time.** Two neighbours on different sides swap together and never agree, like the two people in the corridor. Taking turns guarantees that it stops.
2. **Switching on a tie.** The number of mismatches does not fall, so it may go back and forth without end.
3. **Taking the model for a prediction.** It considers only neighbours, not costs or history.

# Beyond {#beyond level=6}

## Case study: Dagen H in Sweden

Sweden used to keep left, but Norway and Finland, with which it shares land borders, kept right. About nine in ten cars in Sweden also had the steering wheel on the left, which suits driving on the right.

In a referendum in 1955, 83% voted against changing. Parliament approved the change in 1963 all the same, and after four years of preparation the whole country switched early on **3 September 1967**. About 350,000 signs had to be removed or replaced.

Accidents fell for a while, but the effect did not last: by 1969 accident rates were back at their earlier level.

| Idea from game theory | How it looked in Sweden |
| --- | --- |
| The old equilibrium is stable | 83% voted against |
| Neighbours add pressure | The countries next door keep right |
| Everyone must change together | The whole country switched in one day |
| A convention matters only within its own system | Trains in [[traffic-se|Sweden]] still keep left |

Others that switched include Argentina and Uruguay in 1945 and Iceland in 1968. Samoa went the other way in 2009, from right to left, partly so that it could import cheaper cars from Australia, New Zealand and Japan.

## Common myths

**"Every country that keeps left was a British colony."** Many were, but Japan, Thailand and Indonesia were not.

**"Keeping right is safer."** Sweden's experience does not support a lasting fall in accidents from switching. Safety depends mainly on roads, vehicles and how people drive.

**"If a convention has survived, it must be the best."** It only means that everyone uses it.

## Comparing similar games

| Game | Interests | What is hard | Example |
| --- | --- | --- | --- |
| Coordination game | Shared | Which one to choose | Driving side |
| Prisoner's dilemma | Partly opposed | Individually sensible choices leave everyone worse off | Overfishing |
| Zero-sum game | Fully opposed | Predicting the opponent | [[minimax|Board games]] |

## Keep exploring on this site

1. On the traffic atlas map, drag the year and find the country that changes colour in 1967.
2. Switch to the railway theme and see where trains and cars keep to different sides.
3. In the World History Museum, open the [[british-empire|British Empire]] and compare it with the map of driving sides above.

## What to read next

- [[graph|Graphs and their representations]]: storing who borders whom in a computer.
- [[minimax|Minimax]]: when the other player wants you to lose.
