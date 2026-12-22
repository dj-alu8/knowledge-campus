---
id: calico-tortoiseshell
summary: Tortoiseshell takes one O and one o, sorted into orange and black by X-inactivation. Calico is tortoiseshell plus white spotting.
coreIdea: Calico = both versions of the orange gene + X-inactivation + white spotting.
tags:
  - calico
  - tortoiseshell
  - white spotting
  - X-inactivation
metadata:
  locus: Orange (O) and White (W)
  chromosome: X and B1
  alleles:
    - O and o
    - Wˢ and w
  inheritancePattern: X-linked, plus autosomal white spotting
  phenotype:
    - Tortoiseshell
    - Calico
    - Calico, usually with more white
  exceptions:
    - A male needs an extra X or another rare event
relationships:
  x-inactivation:
    note: Patches come from random inactivation
  orange-coat-genetics:
    note: The two colours come from O and o
  white-and-spotting:
    note: White spotting turns tortoiseshell into calico
  dilution-gene:
    note: Adding d/d gives a dilute calico in grey and cream
  male-calico:
    note: Why male calicos are rare
evidence:
  - claim: A calico cat is a tortoiseshell cat with white spotting.
  - claim: A calico's pattern comes from random events during development, so each one is unique.
  - claim: The more white there is, the larger and cleaner the orange and black patches tend to be.
    note: Consistent with fewer pigment cells each spreading further, though real coats vary widely.
  - claim: Calico is a breed.
    note: Calico is a coat colour found in many breeds and in mixed cats.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A female with both O and o has orange areas and black areas: that is **tortoiseshell**. Add white spotting and she is **calico**.

## The point to remember

The distribution is random, so no two calicos have exactly the same coat.

# What You Can See {#everyday level=2}

## Side by side

| Look | Orange gene | White spotting |
| --- | --- | --- |
| Tortoiseshell | O/o | None, or very little |
| Calico | O/o | Yes |
| Dilute calico | O/o with d/d | Yes; colours are grey and cream |

```cat-figure
tortoiseshell | Tortoiseshell
calico | Calico
dilute-calico | Dilute calico
```

Orange areas often show stripes while black areas may be solid, because the agouti gene has no say over orange hair.

## Why torties are fine-grained and calicos patchy

With little white the two colours tend to interweave finely. With a lot of white the patches are often large and clear. The next section explains a likely reason.

# The Science {#science level=3}

## Three ingredients

```mermaid
flowchart TD
  A[O/o: two X chromosomes with different versions] --> B[Random X-inactivation]
  B --> C[Orange cell groups]
  B --> D[Black cell groups]
  C --> E[Tortoiseshell]
  D --> E
  E -->|plus white spotting Wˢ| F[Calico]
```

## The journey of pigment cells

Precursors of pigment cells leave the neural crest along the embryo's back, dividing as they migrate to the hair follicles.

- **Without white spotting** there are many cells, the two kinds mix thoroughly and the colours interweave.
- **With white spotting** fewer cells arrive, each can spread over a larger area, and places they never reach stay white.

## Working out the odds

A tortoiseshell mother O/o and a black father o/Y are both Wˢ/w. The chance that a daughter is calico is

$$P(O/o)\times P(\text{at least one }W^s)=\frac12\times\frac34=\frac38$$

You can check this in the simulator.

# Going Deeper {#research level=4}

## What studies found

In 2025 Toh et al. compared skin of different colours from calico cats. Orange areas had higher ARHGAP36 activity and lower activity of black-pigment genes, which supports "one cat, two kinds of cells".

White spotting comes from an endogenous retroviral sequence inserted in the KIT gene. It is on a different chromosome from O and is inherited separately.

## Exceptions and open questions

- The link between patch size and white is a general tendency, not a rule for every cat.
- You cannot tell by eye whether a cat has one or two copies of white spotting.
- With a lot of white, the orange or black may shrink to a speck or vanish, so an O/o cat can look like a single colour with white.
- In some tortoiseshells one colour covers so little that the cat is mistaken for black or orange.

# Further Reading {#further-reading level=5}

## Common myths

**"Calico is a breed."** It is a combination of colours.

**"Calicos have a fiery temper."** This is an impression. No mechanism linking coat colour to personality has been established.

## Further questions

- How can a male calico exist? See [[male-calico|Why Male Calicos Are So Rare]].
- Where does the white come from? See [[white-and-spotting|Dominant White and White Spotting]].
