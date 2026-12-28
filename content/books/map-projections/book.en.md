---
id: map-projections
title: Why Every Map Lies
summary: The intuition and mathematics of flattening a sphere. A sphere cannot be flattened without distortion, so every world map has to choose what to give up. This book explains the trade-offs of three families of projection, calculates how much areas are enlarged, and uses this site's own maps as the example.
coreIdea: Maps are not drawn wrong. A sphere cannot be flattened, so every projection must choose what to preserve and what to sacrifice.
tags: [map projection, geometry, curvature, Mercator, world map]
metadata:
  applications: [Choosing a suitable world map, Judging the size of historical territories, Web maps, Navigation at sea]
  constraints: ['The whole book treats the Earth as a perfect sphere; the real Earth is slightly flattened', Area scale is measured relative to the equator]
  implementations: [cpp, python, javascript]
relationships:
  russian-empire: { note: 'At high latitudes, so it looks much larger on the map than it was' }
  mali-empire: { note: 'Close to the equator, so it is hardly enlarged at all' }
  svalbard-seed-vault: { note: 'At 78° north, one of the most enlarged places on this site''s landmark map' }
  age-of-discovery: { note: Ocean voyages needed maps on which a constant compass bearing could be followed }
  big-o-notation: { note: Another tool you can only use once you know what it ignores }
  great-circle: { note: 'The sequel: finding the path that really is shortest' }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Peel an orange and press the peel flat. It will tear, or stretch out of shape. The Earth's surface is the same: **a sphere cannot be flattened**, so a flat map of the world is always wrong somewhere.

A rule that turns positions on the sphere into positions on a plane is called a **map projection**.

## Why do we need it?

Greenland and the Democratic Republic of the Congo have about the same real area. On the familiar Mercator map, though, Greenland looks more than ten times larger. The map has not miscalculated. It chose to preserve angles and gave up on area.

```map-figure
size mercator GRL COD | Size on a Mercator map
size true GRL COD | Real size
```

## What problem does it solve?

A projection cannot remove distortion. It can only decide **where the distortion goes**:

| Family | Preserves | Sacrifices | Examples |
| --- | --- | --- | --- |
| Conformal | Local angles and shapes | Area | Mercator |
| Equal-area | Ratios of area | Shape | Gall–Peters |
| Compromise | Neither one exactly | A little of both | Robinson, Natural Earth, Miller |

## A simple example

A piece of land at 60° latitude takes up **4 times** the area on a Mercator map that the same piece would at the equator. At 72° it takes up **10.5 times** the area.

## Key points

- There is no "correct" world map, only maps that suit a purpose.
- Before reading a map, ask what it preserves.
- This site's maps use the Miller projection, a compromise, so countries at high latitudes look too large here as well.

# Intuition {#intuition level=2}

## Paper rolls into a tube but will not wrap a ball

A sheet of paper rolls easily into a tube, and when you unroll it the picture on it is unchanged. Try to wrap a ball with the same sheet and it always creases.

The difference is **how the surface bends**. A tube bends in one direction only and stays straight along its length. A sphere bends in two directions at every point. Paper can bend, but it cannot stretch or shrink, so it can do the first and not the second.

## How would an ant on the sphere find out?

Imagine an ant that can only crawl on the surface and never sees it from outside. It starts at the North Pole, holds a rope of fixed length, walks once around, and measures the circle:

- On a plane, a circle of radius 5,000 km has a circumference of 31,416 km.
- On the Earth, a rope of 5,000 km from the North Pole traces a circle of only about 28,289 km, which is 10% short.

Without ever leaving the ground, the ant knows it is not on a plane. This is the intuition behind the **Theorema Egregium** ("remarkable theorem") that Gauss proved in 1827: curvature belongs to the surface itself and can be found by measuring lengths within it. Bending without stretching changes no lengths, so it cannot change curvature either. A sphere's curvature is not zero and a plane's is, so neither can become the other without distortion.

## Start with the most obvious solution

The simplest approach is to use longitude as $x$ and latitude as $y$ and draw a grid.

The trouble is the meridians. On the Earth they draw closer together towards the pole and finally meet; on the grid they stay parallel for ever. To keep them parallel, all the land at high latitudes is **stretched sideways**. At 60° the real circle of latitude is half as long as the equator, yet it is drawn at the same length, so everything there is stretched to twice its width.

## Reaching Mercator step by step

1. **The map is already stretched sideways.** At latitude $\varphi$ the horizontal stretch is $1/\cos\varphi$. That is the price of drawing meridians as parallel lines.
2. **So shapes are squashed.** A round lake at 60° becomes an ellipse twice as wide as it is tall.
3. **Then stretch vertically by the same factor.** The lake is round again and angles are correct. This is the Mercator projection.
4. **The price is area.** Twice as wide and twice as tall means 4 times the area.
5. **Choose differently.** If you instead **shrink** vertically by that factor, areas come out right but shapes are squashed even more. This is the idea behind an equal-area projection.

## The core design idea

> The horizontal stretch cannot be avoided, so the only choice is vertical: stretch to match and you keep shape, compress to compensate and you keep area. You cannot have both.

## Picturing it: distortion ellipses

Draw many small circles of equal size on the Earth and see what the projection turns them into. The French mathematician Tissot described distortion this way in the nineteenth century, so the results are called Tissot's ellipses, or Tissot's indicatrix:

- **Still circles, but of different sizes**: a conformal projection.
- **All the same area, but some are squashed**: an equal-area projection.
- **Size and shape both change a little**: a compromise projection.

```map-figure
mercator | Mercator: still circles, but larger towards the poles
gall-peters | Gall–Peters: equal areas, but stretched or squashed
miller | Miller (used on this site): a little of both, still too large at high latitudes
natural-earth | Natural Earth: curved meridians and rounded corners
```

# How It Works {#how-it-works level=3}

## Three cylindrical projections that differ only vertically

In all three projections below, the horizontal coordinate is proportional to longitude. They differ only in how latitude becomes the vertical coordinate $y$ (with the Earth's radius set to 1):

| Projection | Vertical coordinate | Vertical scale |
| --- | --- | --- |
| Mercator | $\ln\tan(\pi/4 + \varphi/2)$ | $1/\cos\varphi$ |
| Gall–Peters | $\sqrt{2}\,\sin\varphi$ | $\sqrt{2}\cos\varphi$ |
| Miller | $1.25\ln\tan(\pi/4 + 0.4\varphi)$ | $1/\cos(0.8\varphi)$ |

The horizontal scale of Mercator and Miller is $1/\cos\varphi$. Gall–Peters shrinks the horizontal coordinate by a factor of $\sqrt{2}$ throughout, giving $1/(\sqrt{2}\cos\varphi)$.

## Conformal: Mercator

Gerardus Mercator published it in 1569 to help navigators. Because angles are correct, a course of constant compass bearing (a rhumb line) is a straight line on the map and can be drawn with a ruler.

**Good for**: navigation, and maps of small areas such as streets. **Bad for**: comparing the sizes of countries.

## Equal-area: Gall–Peters

James Gall presented it in 1855, and Arno Peters presented it again in 1973 and promoted it widely. The ratio between any two areas is correct, but shapes are undistorted only at 45° north and south. Near the equator, land is pulled tall and narrow; at high latitudes it is pressed wide and flat.

**Good for**: comparing areas, and mapping population or farmland. **Bad for**: recognising shapes.

## Compromise: Robinson, Natural Earth and Miller

A compromise projection gives up on being exactly right about anything, so that no single distortion becomes too severe:

- **Robinson**: designed by Arthur H. Robinson in 1963. Its meridians are curved and the poles are drawn as lines. The National Geographic Society used it for world maps from 1988 to 1998.
- **Natural Earth projection**: designed by Tom Patterson and introduced in 2008. It looks similar to Robinson, with rounder corners.
- **Miller**: presented by O. M. Miller in 1942. Multiply the latitude by 0.8, apply Mercator, then enlarge the result by 1.25, so that high latitudes swell less. Its meridians are still straight and the whole map is a rectangle.

**Good for**: seeing the whole world on a wall. **Bad for**: measuring anything.

> **Easily confused**: Natural Earth is also the name of a free map data set. This site's coastlines and terrain come from that data, but the maps are not drawn in the Natural Earth projection.

## Worked example: what happens to one circle

Place a small circle at different latitudes and look at its horizontal scale × vertical scale on the map:

| Latitude | Mercator | Gall–Peters | Miller |
| ---: | --- | --- | --- |
| 0° | 1.00 × 1.00 | 0.71 × 1.41 | 1.00 × 1.00 |
| 45° | 1.41 × 1.41 | 1.00 × 1.00 | 1.41 × 1.24 |
| 60° | 2.00 × 2.00 | 1.41 × 0.71 | 2.00 × 1.49 |
| 72° | 3.24 × 3.24 | 2.29 × 0.44 | 3.24 × 1.87 |

Mercator's two numbers are always equal, so shape is kept. Gall–Peters' two numbers always multiply to 1, so area is kept. Miller satisfies neither, but on each count it does better than the worst case.

## Which one should you choose?

```mermaid
flowchart TD
  A["What is the map for?"] -->|"Directions, streets"| B["Conformal: Mercator"]
  A -->|"Comparing areas, distributions"| C["Equal-area: Gall–Peters, Equal Earth"]
  A -->|"Seeing the whole world"| D["Compromise: Robinson, Natural Earth, Miller"]
```

# Deep Dive {#deep-dive level=4}

## Calculating the area scale

Take a very small rectangle at latitude $\varphi$. Its east–west and north–south sides are $\cos\varphi\,d\lambda$ and $d\varphi$. In a cylindrical projection with horizontal coordinate $x = \lambda$, it becomes $d\lambda$ by $y'(\varphi)\,d\varphi$ on the map. Dividing gives the area scale:

$$
S(\varphi) = \frac{y'(\varphi)}{\cos\varphi}
$$

**Mercator**: require the vertical scale $y'$ to equal the horizontal scale $\sec\varphi = 1/\cos\varphi$. Integrating gives $y = \ln\tan(\pi/4 + \varphi/2)$, so

$$
S_{\text{Mercator}}(\varphi) = \sec^2\varphi
$$

Substitute $\varphi = 60°$: $\cos 60° = 1/2$, so the scale is 4.

**Miller**: let $u = 0.8\varphi$, so $y = 1.25\ln\tan(\pi/4 + u/2)$. When you differentiate with respect to $\varphi$, the $1.25$ cancels the inner $0.8$ exactly and $y' = \sec(0.8\varphi)$, so

$$
S_{\text{Miller}}(\varphi) = \sec\varphi\,\sec(0.8\varphi)
$$

| Latitude | Mercator | Miller (this site) |
| ---: | ---: | ---: |
| 0° | 1.00 | 1.00 |
| 30° | 1.33 | 1.26 |
| 45° | 2.00 | 1.75 |
| 60° | 4.00 | 2.99 |
| 72° | 10.47 | 6.04 |
| 80° | 33.16 | 13.14 |

At the poles Mercator's scale is infinite, which is why it can never show them.

## Why not conformal and equal-area at once?

At any point, let the scales along the two axes of Tissot's ellipse be $a$ and $b$.

1. Conformal means a small circle stays a circle, so $a = b$.
2. Equal-area means area is unchanged, so $ab = 1$.
3. If both hold, then $a = b = 1$, and lengths are unchanged in every direction.
4. If that were true everywhere, the map would be a correspondence that changes no lengths. By the Theorema Egregium, the curvatures would have to match.
5. But a sphere of radius $R$ has curvature $1/R^2$ and a plane has curvature $0$. That is a contradiction.

So it is not that nobody has found such a map yet. Such a map **cannot exist**.

## What to watch for on this site's maps

The World History Museum and the landmark map share one base map. It uses the Miller projection and shows 84° north to 58° south, so Antarctica does not appear. The effect of that choice is a rectangular picture that pans and zooms easily, with vertical meridians and less swelling at high latitudes than Mercator. The price is that neither areas nor angles are correct.

Here is the calculation on this site's own boundary data, dividing each state's area on the map by its real area:

| Territory (year of data) | Real area (million km²) | Enlargement on this site | If drawn in Mercator |
| --- | ---: | ---: | ---: |
| [[russian-empire|Russian Empire]] (1880) | 22.2 | 3.0× | 4.2× |
| [[mongol-empire|Mongol Empire]] (1280) | 27.4 | 1.8× | 2.1× |
| [[ottoman-empire|Ottoman Empire]] (1550) | 3.3 | 1.4× | 1.5× |
| [[mali-empire|Mali Empire]] (1350) | 1.0 | 1.1× | 1.1× |

The real areas are calculated from the data set's simplified boundaries, so they differ somewhat from published figures. Keep four things in mind when you read the map:

1. **Do not compare states at different latitudes by eye.** In 1880 the Russian Empire was really about 2.6 times the size of the Empire of Brazil. On this site's map it looks 7.6 times larger.
2. **Places at the same latitude can be compared safely.** In a cylindrical projection the scale depends only on latitude, so east–west position makes no difference.
3. **Northward expansion looks more spectacular.** When a boundary moves north, the map gains more area than the state did. Expansion towards the equator does the opposite.
4. **A straight line is not the shortest route.** Between two points at 60° north and 180 degrees of longitude apart, following the parallel takes about 10,008 km, while crossing the North Pole takes only about 6,672 km. The museum joins the main stops of a route with straight lines, which do not represent the actual track.

The same effect shows on the landmark map. The [[svalbard-seed-vault|Svalbard Global Seed Vault]] lies at 78° north, and the islands around it are enlarged about 10.7 times.

## Conditions and Edge Cases

| Situation | What happens |
| --- | --- |
| Latitude of exactly 90° | Mercator's $y$ tends to infinity; a program must limit the latitude first |
| Crossing the 180° meridian | One piece of land may be split into left and right halves; cut it before calculating |
| A very small area | Latitude hardly changes, the scale is the same throughout, and relative sizes can be trusted |
| Precise measurement | A perfect sphere is not accurate enough; use formulas for an ellipsoid |

# Implementation {#implementation level=5}

## Area scale

Write the formulas first, then check them by numerical differentiation. `numericScale` needs only the projection and knows nothing about the formula, so it can catch a mistake in the derivation.

```cpp
#include <cmath>
#include <functional>

const double PI = std::acos(-1.0);
double rad(double deg) { return deg * PI / 180; }

// Projections: latitude in degrees → vertical coordinate, Earth radius 1
double mercatorY(double lat) { return std::log(std::tan(PI / 4 + rad(lat) / 2)); }
double millerY(double lat) { return 1.25 * std::log(std::tan(PI / 4 + 0.4 * rad(lat))); }

// Area scale formulas; 1 at the equator
double mercatorScale(double lat) { return 1 / std::pow(std::cos(rad(lat)), 2); }
double millerScale(double lat) { return 1 / (std::cos(rad(lat)) * std::cos(0.8 * rad(lat))); }

// Check: measure the vertical scale, then multiply by the horizontal scale
double numericScale(const std::function<double(double)>& y, double lat) {
    const double h = 1e-4;                                       // degrees
    double vertical = (y(lat + h) - y(lat - h)) / rad(2 * h);    // central difference
    return vertical / std::cos(rad(lat));
}
```

```python
from math import cos, log, pi, radians, tan


# Projections: latitude in degrees → vertical coordinate, Earth radius 1
def mercator_y(lat):
    return log(tan(pi / 4 + radians(lat) / 2))


def miller_y(lat):
    return 1.25 * log(tan(pi / 4 + 0.4 * radians(lat)))


# Area scale formulas; 1 at the equator
def mercator_scale(lat):
    return 1 / cos(radians(lat)) ** 2


def miller_scale(lat):
    return 1 / (cos(radians(lat)) * cos(0.8 * radians(lat)))


# Check: measure the vertical scale, then multiply by the horizontal scale
def numeric_scale(y, lat, h=1e-4):
    vertical = (y(lat + h) - y(lat - h)) / radians(2 * h)   # central difference
    return vertical / cos(radians(lat))


for lat in (0, 45, 60, 72, 80):
    print(lat, round(mercator_scale(lat), 2), round(miller_scale(lat), 2))
```

```javascript
const rad = (deg) => (deg * Math.PI) / 180

// Projections: latitude in degrees → vertical coordinate, Earth radius 1
const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))
const millerY = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad(lat)))

// Area scale formulas; 1 at the equator
const mercatorScale = (lat) => 1 / Math.cos(rad(lat)) ** 2
const millerScale = (lat) => 1 / (Math.cos(rad(lat)) * Math.cos(0.8 * rad(lat)))

// Check: measure the vertical scale, then multiply by the horizontal scale
function numericScale(y, lat, h = 1e-4) {
  const vertical = (y(lat + h) - y(lat - h)) / rad(2 * h)   // central difference
  return vertical / Math.cos(rad(lat))
}
```

The Python version prints:

```text
0 1.0 1.0
45 2.0 1.75
60 4.0 2.99
72 10.47 6.04
80 33.16 13.14
```

## Input and output

| Call | Result (approx.) |
| --- | ---: |
| `mercatorScale(60)` | 4.00 |
| `numericScale(mercatorY, 60)` | 4.00 |
| `millerScale(60)` | 2.99 |
| `numericScale(millerY, 60)` | 2.99 |
| `mercatorScale(78.24)` | 24.07 |
| `millerScale(78.24)` | 10.66 |

The last two rows use the latitude of the Svalbard seed vault. South and north give the same result, because the cosine function is symmetric.

## Common mistakes

1. **Forgetting to convert degrees to radians.** Trigonometric functions expect radians. Passing 60 directly raises no error, only absurd numbers.
2. **Counting one direction only.** $1/\cos\varphi$ is a scale of length. Area needs both directions, which for Mercator means squaring it.
3. **Using one point's scale for a whole country.** The scale changes with latitude, so a large country must be integrated over its boundary, not evaluated at its centre.
4. **Not limiting the latitude.** Near 90 degrees the result explodes or becomes infinite.
5. **Calculating distance from projected coordinates.** Distance must be calculated on the sphere, not measured along a straight line on the map.

# Beyond {#beyond level=6}

## Practical uses

- **Web maps**: most online street maps use a variant of Mercator called Web Mercator. Once you zoom in to a street, correct angles and north always pointing up matter more than correct areas. It is usually cut off near 85.05 degrees north and south, because that makes the whole world map exactly square and easy to divide into tiles.
- **Statistical maps**: when colour shows population density or farmland, use an equal-area projection. Otherwise colours at high latitudes take over the picture.
- **Historical maps**: look at the latitude first, then talk about size.

## Common myths

**"The Peters projection is the correct map."** Its area ratios are correct, but its shapes are clearly distorted. Its point that Mercator is a poor choice for a world wall map is right, yet it is a trade-off too, not a map without distortion.

**"Mercator was made to make Europe look bigger."** It was designed for navigation. Swelling at high latitudes is an unavoidable result of preserving angles, and high southern latitudes swell just as much. Whether decades of use on classroom walls created a bias is a separate question, and one worth discussing.

**"A globe solves the problem."** A globe does have no projection distortion, but you can see only half of it at a time, and it is awkward to measure and carry.

## Comparing similar projections

| Projection | Conformal | Equal-area | Meridians | Suited to |
| --- | :-: | :-: | --- | --- |
| Mercator | Yes | No | Straight | Navigation, streets |
| Gall–Peters | No | Yes | Straight | Comparing areas |
| Equal Earth | No | Yes | Curved | Equal area with a natural look |
| Robinson, Natural Earth | No | No | Curved | World wall maps |
| Miller | No | No | Straight | Rectangular world maps |

## Keep exploring on this site

Take the idea "the higher the latitude, the bigger the exaggeration" to the other halls:

1. In the World History Museum, compare the [[russian-empire|Russian Empire]] with the [[mali-empire|Mali Empire]]. Estimate by eye first, then check the table above.
2. See how [[magellan-route|Magellan's voyage around the world]] and the [[manila-galleon-route|Manila galleon route]] break at the edge of the map. The voyages were not interrupted; the map simply has to be cut along some meridian.
3. On the landmark map, move from the [[galapagos-islands|Galápagos Islands]] near the equator to the [[svalbard-seed-vault|Svalbard Global Seed Vault]] and notice how the scale changes.

## What to read next

The sequel is [[great-circle|The Shortest Way Around the Earth]]: if straight lines mislead, how do you find the route that really is shortest?

To see why navigators needed a map like this, read [[age-of-discovery|the Age of Discovery]]. For the mathematics, Snyder's manual in the references gives complete formulas for many projections.
