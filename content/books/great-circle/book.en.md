---
id: great-circle
title: The Shortest Way Around the Earth
summary: Great circles and the value of a canal. Why does a flight from London to Tokyo head north? This book derives the shortest distance on a sphere, then uses it to work out how much distance the Suez and Panama canals save.
coreIdea: The shortest path on a sphere is an arc cut by a plane through its centre, and it is usually not the straight line on a map.
tags: [great circle, spherical geometry, distance, navigation]
metadata:
  complexityAssumptions: For the distance between two points. A route through n points is O(n).
  applications: [Aviation and shipping, Finding places nearby, Estimates for path search, Estimating the length of a route]
  constraints: ['Treats the Earth as a perfect sphere, up to about 0.5% from the true distance', 'Ignores land, wind and currents']
relationships:
  map-projections: { note: Explains why a straight line on a map misleads }
  a-star-search: { note: 'Great-circle distance never overestimates, so it suits as an estimate' }
  dijkstra: { note: 'Where land is in the way, search for the shortest path on a graph of waypoints' }
  suez-canal: { note: From Europe to India without going around Africa }
  panama-canal: { note: From one coast of the United States to the other without going around South America }
  da-gama-route: { note: The way to India before the canal existed }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Stretch a string tight on a globe between two cities, and it lies along the shortest path. That path is part of a **great circle**: the circle left when a plane through the centre cuts the sphere into two equal halves.

## Why do we need it?

London and Tokyo are both at middle latitudes, so you might expect to fly due east. In fact the shortest way heads north first, over Siberia:

```map-figure
path -0.46,51.47 140.39,35.77 | London to Tokyo: the curved one is shorter
```

| Route | Distance |
| --- | ---: |
| Great circle | about 9,590 km |
| Constant compass bearing | about 11,370 km |

The one that looks like a detour is about 1,800 km shorter.

## Key points

- The equator and every meridian are great circles. Other circles of latitude are not.
- The farther apart two points are, and the higher their latitude, the more the great circle differs from the line on the map.
- The calculation takes a few trigonometric functions, in $O(1)$ time.

# Intuition {#intuition level=2}

## Why not follow a circle of latitude?

Stand 10 metres from the North Pole and head for the point 10 metres beyond it. Along the circle of latitude you walk half the way round, about 31 metres. Straight across the pole it is 20.

The closer to the pole, the smaller the circle and the tighter the bend. Following it means turning all the time.

## Why a "great" circle?

Of all the circles through two points, a larger one gives a flatter arc, closer to a straight line. The largest circle you can draw on a sphere is one centred on the centre of the sphere, so its arc is the shortest.

## Reaching the formula step by step

1. Lines from the centre to the two points form an angle $\theta$.
2. The length of the arc is the radius times the angle: $d = R\theta$.
3. So the question becomes: given two latitudes and longitudes, what is the angle?

# How It Works {#how-it-works level=3}

## The haversine formula

Let the latitudes be $\varphi_1$ and $\varphi_2$, with differences $\Delta\varphi$ in latitude and $\Delta\lambda$ in longitude:

$$
h = \sin^2\frac{\Delta\varphi}{2} + \cos\varphi_1\cos\varphi_2\sin^2\frac{\Delta\lambda}{2},
\qquad d = 2R\arcsin\sqrt{h}
$$

## Worked example: London to Tokyo

| Step | Value (approx.) |
| --- | ---: |
| $\Delta\varphi = 35.77° - 51.47°$ | $-15.70°$ |
| $\Delta\lambda = 140.39° + 0.46°$ | $140.85°$ |
| $h$ | $0.467$ |
| Angle $2\arcsin\sqrt{h}$ | $86.3°$ |
| Distance | 9,591 km |

## What if land is in the way?

A ship cannot cross Africa. Instead, choose **waypoints** at sea, connect those with open water between them, use great-circle distances as the lengths, and find the shortest path with [[dijkstra|Dijkstra]] or [[a-star-search|A*]].

What a canal does is **add one edge** to this graph:

```mermaid
flowchart TD
  A["Dover"] --> B["Gibraltar"]
  B --> C["Port Said"]
  C -->|"Suez Canal"| D["Red Sea"]
  D --> E["Mumbai"]
  A --> F["Cape of Good Hope"]
  F --> E
```

## How much does a canal save?

Adding up the great-circle distances between a dozen or so waypoints with the functions in this book:

| Voyage | Around the continent | Through the canal | Shorter by |
| --- | ---: | ---: | ---: |
| Dover to Mumbai | about 20,000 km | about 11,500 km ([[suez-canal|Suez]]) | 42% |
| New York to San Francisco | about 24,800 km | about 9,700 km ([[panama-canal|Panama]]) | 61% |

The waypoints were chosen for this illustration. A real voyage depends on shipping lanes, weather and the ship, but the proportions are close.

# Deep Dive {#deep-dive level=4}

## Derivation

With the origin at the centre, the unit vectors of the two points are

$$
\mathbf{u}_i = (\cos\varphi_i\cos\lambda_i,\ \cos\varphi_i\sin\lambda_i,\ \sin\varphi_i)
$$

The square of the **straight-line** distance between them, through the Earth, is

$$
\lVert\mathbf{u}_1 - \mathbf{u}_2\rVert^2 = 2 - 2\cos\theta = 4\sin^2\frac{\theta}{2}
$$

So $\sin^2(\theta/2)$ is a quarter of that square. Substituting the coordinates and simplifying gives exactly $h$, and therefore $\theta = 2\arcsin\sqrt{h}$.

## Why not use the cosine directly?

The dot product gives a shorter formula:

$$
\cos\theta = \sin\varphi_1\sin\varphi_2 + \cos\varphi_1\cos\varphi_2\cos\Delta\lambda
$$

But when two points are close, $\cos\theta$ is very near 1, and a computer keeps only so many digits, so the tiny difference is lost. For points 1 metre apart, $1 - \cos\theta$ is only about $10^{-14}$, close to the limit of double precision. The haversine formula works with the small quantity itself and avoids the problem.

## Why is a great circle always shortest?

Rotate the sphere so that the start is at the North Pole, which changes no distances. The destination is at latitude $\varphi$. Every small step of any path has a part along a meridian and a part along a circle of latitude:

$$
ds = R\sqrt{d\varphi^2 + \cos^2\varphi\,d\lambda^2} \ \ge\ R\,\lvert d\varphi\rvert
$$

Added up, the length is at least $R$ times the difference in latitude to be covered, with equality only if longitude never changes. Meridians are great circles, so nothing is shorter.

## As an estimate

[[a-star-search|A*]] requires that an estimate never exceeds the remaining distance. The great circle is a lower bound for every path on the sphere, and no real road can be shorter, so it qualifies.

## Errors and Edge Cases

| Situation | What happens |
| --- | --- |
| You need accuracy to the metre | The Earth is slightly flattened; use the ellipsoid methods of Vincenty or Karney |
| The points are exactly opposite each other | Infinitely many paths are equally short, so the midpoint is undefined |
| The points are the same | The angle is 0, and calculating a midpoint would divide by 0 |
| Crossing the 180° meridian | The formula is unaffected, but the line must be cut to draw it on a map |

# Implementation {#implementation level=5}

## Distance, points along the way and length of a route

```cpp
#include <algorithm>
#include <cmath>
#include <vector>

struct Point { double lon, lat; };                // degrees
const double R = 6371.0088;                       // mean Earth radius in km
const double RAD = std::acos(-1.0) / 180;

// Shortest distance between two points on the sphere (haversine formula)
double distance(Point a, Point b) {
    double p = std::sin((b.lat - a.lat) * RAD / 2), q = std::sin((b.lon - a.lon) * RAD / 2);
    double h = p * p + std::cos(a.lat * RAD) * std::cos(b.lat * RAD) * q * q;
    return 2 * R * std::asin(std::min(1.0, std::sqrt(h)));
}

// Point along the great circle, t from 0 to 1
Point along(Point a, Point b, double t) {
    double angle = distance(a, b) / R;
    if (angle == 0) return a;
    double u = std::sin((1 - t) * angle) / std::sin(angle), v = std::sin(t * angle) / std::sin(angle);
    double x = u * std::cos(a.lat * RAD) * std::cos(a.lon * RAD) + v * std::cos(b.lat * RAD) * std::cos(b.lon * RAD);
    double y = u * std::cos(a.lat * RAD) * std::sin(a.lon * RAD) + v * std::cos(b.lat * RAD) * std::sin(b.lon * RAD);
    double z = u * std::sin(a.lat * RAD) + v * std::sin(b.lat * RAD);
    return {std::atan2(y, x) / RAD, std::atan2(z, std::hypot(x, y)) / RAD};
}

// Total length through the points in order
double length(const std::vector<Point>& route) {
    double sum = 0;
    for (std::size_t i = 1; i < route.size(); ++i) sum += distance(route[i - 1], route[i]);
    return sum;
}
```

```python
from math import asin, atan2, cos, degrees, hypot, radians, sin, sqrt

R = 6371.0088   # mean Earth radius in km


def distance(a, b):
    """Shortest distance on the sphere (haversine formula); points are (longitude, latitude)"""
    (lon1, lat1), (lon2, lat2) = [(radians(x), radians(y)) for x, y in (a, b)]
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return 2 * R * asin(min(1, sqrt(h)))


def along(a, b, t):
    """Point along the great circle, t from 0 to 1"""
    angle = distance(a, b) / R
    if angle == 0:
        return a
    u, v = sin((1 - t) * angle) / sin(angle), sin(t * angle) / sin(angle)
    (lon1, lat1), (lon2, lat2) = [(radians(x), radians(y)) for x, y in (a, b)]
    x = u * cos(lat1) * cos(lon1) + v * cos(lat2) * cos(lon2)
    y = u * cos(lat1) * sin(lon1) + v * cos(lat2) * sin(lon2)
    z = u * sin(lat1) + v * sin(lat2)
    return degrees(atan2(y, x)), degrees(atan2(z, hypot(x, y)))


def length(route):
    """Total length through the points in order"""
    return sum(distance(a, b) for a, b in zip(route, route[1:]))


london, tokyo = (-0.46, 51.47), (140.39, 35.77)
print(round(distance(london, tokyo)))   # 9591
```

```javascript
const R = 6371.0088   // mean Earth radius in km
const RAD = Math.PI / 180

// Shortest distance on the sphere (haversine formula); points are [longitude, latitude]
function distance([lon1, lat1], [lon2, lat2]) {
  const h = Math.sin((lat2 - lat1) * RAD / 2) ** 2
    + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin((lon2 - lon1) * RAD / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

// Point along the great circle, t from 0 to 1
function along(a, b, t) {
  const angle = distance(a, b) / R
  if (angle === 0) return a
  const u = Math.sin((1 - t) * angle) / Math.sin(angle)
  const v = Math.sin(t * angle) / Math.sin(angle)
  const vector = ([lon, lat]) => [
    Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)]
  const end = vector(b)
  const [x, y, z] = vector(a).map((value, i) => u * value + v * end[i])
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD]
}

// Total length through the points in order
const length = (route) => route.slice(1).reduce((sum, point, i) => sum + distance(route[i], point), 0)
```

## Input and output

| Call | Result (approx.) |
| --- | ---: |
| `distance` from London to Tokyo | 9,591 km |
| `along` from London to Tokyo with `t = 0.5` | 90.2° E, 69.5° N |
| Two points at 60° N, 180 degrees of longitude apart | 6,672 km |

The halfway point is at 69.5° north, farther north than either end.

## Common mistakes

1. **Swapping longitude and latitude.** Some systems put latitude first and others longitude. Always check.
2. **Forgetting to convert degrees to radians.**
3. **Applying the Pythagorean theorem to latitude and longitude.** The length of one degree of longitude changes with latitude. At 60° north it is half of what it is at the equator.
4. **Not limiting $\sqrt{h}$ to 1.** Rounding may push it slightly above 1, and then the inverse sine fails.

# Beyond {#beyond level=6}

## Why do aircraft not always follow it?

A great circle is only the shortest distance. A real route also depends on winds at altitude, airspace restrictions, airports and places for an emergency landing. With a tailwind, a slightly longer way can be faster and use less fuel.

## Why did early ships not follow it?

Along a great circle the compass bearing keeps changing. Before satellite positioning, holding a constant bearing was more reliable, which is why the [[map-projections|Mercator map]] was popular. Sailing ships also had to follow the wind: the [[manila-galleon-route|Manila galleons]] headed north on the way back to the Americas to find the westerlies.

## Keep exploring on this site

1. In the World History Museum, open [[da-gama-route|the route of Vasco da Gama]]. It had to go around the Cape of Good Hope. Only the [[opening-of-suez-canal|opening of the Suez Canal]], more than three centuries later, changed that.
2. Open the [[magellan-route|voyage of Magellan and Elcano around the world]]. The great-circle distances between the stops marked on this site add up to about 58,600 km, nearly half as long again as the equator.
3. On the landmark map, compare the [[suez-canal|Suez Canal]] with the [[panama-canal|Panama Canal]]. One has no locks; the other lifts ships about 26 metres.

## Comparing similar methods

| Method | Shape of the Earth | Accuracy | Speed |
| --- | --- | --- | --- |
| Pythagorean theorem | Flat | Only for very small areas | Fastest |
| Haversine | Sphere | Error up to about 0.5% | Fast |
| Vincenty | Ellipsoid | Better than a centimetre, but may not converge for nearly opposite points | Slower |
| Karney | Ellipsoid | Close to the limit of floating point, for any two points | Slower |

## What to read next

- [[map-projections|Why Every Map Lies]]: why straight lines become curves.
- [[a-star-search|A* search]]: turning distance into a guide for searching.
