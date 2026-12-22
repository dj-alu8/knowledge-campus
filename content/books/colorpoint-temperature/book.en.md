---
id: colorpoint-temperature
summary: A Siamese has a dark face, ears, feet and tail because its pigment enzyme is heat-sensitive and works only in cooler places.
coreIdea: A colourpoint coat is a map of the cat's skin temperature.
tags:
  - colourpoint
  - Siamese
  - tyrosinase
  - temperature-sensitive
metadata:
  alleles:
    - "C: normal enzyme"
    - "cˢ: Siamese, temperature-sensitive"
    - "cᵇ: Burmese, partly temperature-sensitive"
  inheritancePattern: Autosomal recessive
  phenotype:
    - Fully coloured
    - Colourpoint with blue eyes
    - Sepia brown, darker at the ends
    - In between (mink)
  dominance: C is dominant; cᵇ with cˢ looks intermediate
  exceptions:
    - Age, body temperature and surroundings change the depth
relationships:
  dominance-epistasis:
    note: Needs two recessive alleles
  white-and-spotting:
    note: Two different reasons for pale fur
  酵素動力學 Enzyme Kinetics:
    label: Enzyme kinetics
    note: Temperature changing enzyme activity is the underlying principle
evidence:
  - claim: A Siamese has dark ears, face, feet and tail because those parts are cooler and let the pigment enzyme work.
  - claim: Colourpoint kittens are born almost white because the womb is evenly warm.
  - claim: Only Siamese cats are colourpoint.
    note: Many breeds and mixed cats are colourpoint if they have two copies of cˢ.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A colourpoint cat has a **pigment enzyme that dislikes heat**: warm areas stay pale and cool areas take on colour.

## The point to remember

Ears, face, feet and tail are far from the body's core and cooler, so they are darkest.

# What You Can See {#everyday level=2}

## You may have seen

- Newborn Siamese kittens are almost white, and the points darken over weeks.
- The same cat's body darkens with age.
- After shaving or surgery the hair grows back darker, then returns to normal with a later moult.

## Why it happens

Hair colour is fixed **while the hair is growing**. Shaved skin loses insulation and cools, so the new hair comes in darker.

```cat-figure
colorpoint | Seal point: the coolest parts are darkest
blue-point | Blue point: with dilution added
```

# The Science {#science level=3}

## Enzyme and temperature

Tyrosinase (TYR) carries out the first step of pigment production. Without it neither black nor orange pigment is made.

The cˢ version changes one amino acid, making the enzyme unstable near core body temperature.

```mermaid
flowchart TD
  A[Follicle with cˢ/cˢ] --> B{Skin temperature}
  B -- warmer: trunk --> C[Enzyme inactive] --> D[Pale]
  B -- cooler: ears, face, feet, tail --> E[Enzyme works] --> F[Dark]
```

## Which colour appears on the points

| Other genes | Point colour |
| --- | --- |
| B/– D/– | Seal (black-brown) |
| b/b D/– | Chocolate |
| B/– d/d | Blue |
| O/Y or O/O | Red, often striped |

Colourpoint decides only **where** colour appears. Other genes still decide **which** colour.

## Where blue eyes come from

The iris lies in the warm interior and lacks pigment, and scattered light makes it look blue. As with the sky, short wavelengths scatter more; there is no blue pigment in the eye.

# Going Deeper {#research level=4}

## What studies found

In 2005 Lyons et al. and Schmidt-Küntzel et al. separately found the Siamese and Burmese variants of TYR. The papers number the Siamese change differently (G302R and G301R) but describe the same kind of change; both write the Burmese one as G227W.

In 1991 King et al. found another temperature-sensitive tyrosinase in a person with oculocutaneous albinism, whose activity disappeared above 35–37 °C. The patient's hair was coloured on the cooler limbs, and the authors compared it directly with Siamese cats.

## Exceptions and open questions

- We found no citable activity curve for the cat enzyme, so no exact threshold is given.
- Fever, bandages or cold surroundings may change new hair, but individuals vary widely.
- Albino alleles, with no enzyme activity at all, are a separate case and not in the simulator.

# Further Reading {#further-reading level=5}

## Common myths

**"Keep a Siamese cool and it will look nicer."** Please don't. The coat changes naturally with age, and chilling only makes a cat uncomfortable.

**"Colourpoint cats are always pedigreed."** Two copies of cˢ are enough.

## Further questions

- Do white cats work the same way? No: see [[white-and-spotting|Dominant White and White Spotting]].
- How do the other colours combine? See [[coat-gene-interactions|How Coat Genes Interact]].
