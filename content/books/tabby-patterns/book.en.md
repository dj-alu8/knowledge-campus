---
id: tabby-patterns
summary: A tabby pattern is drafted in embryonic skin and coloured later by the hair follicles. ASIP decides whether it shows; Taqpep and DKK4 decide its shape.
coreIdea: Draft first, colour later. Every cat has a draft, visible or not.
tags:
  - tabby
  - Taqpep
  - DKK4
  - agouti
metadata:
  alleles:
    - A and a
    - Taᴹ (mackerel) and Taᵇ (blotched)
    - Ticked variants of DKK4
  inheritancePattern: Autosomal; A and Taᴹ are dominant
  phenotype:
    - Mackerel tabby
    - Blotched tabby
    - Solid (except orange hair)
  exceptions:
    - Orange hair ignores a/a
    - Spots involve modifier genes not fully identified
relationships:
  dominance-epistasis:
    note: a/a hiding the pattern is epistasis
  orange-coat-genetics:
    note: Why orange cats always show a pattern
  圖靈斑圖 Reaction–Diffusion:
    label: Reaction–diffusion
    note: A mathematical model that explains periodic stripes by two diffusing signals
evidence:
  - claim: The tabby layout is set in the embryo, before any hair colour appears.
  - claim: Blotched tabby cats and king cheetahs owe their bold markings to variants of the same gene.
  - claim: Every cat carries a tabby layout; solid cats simply do not show it.
  - claim: Tabby is a breed.
    note: Tabby is a pattern found in many breeds and mixed cats.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

Tabby is a layout drawn in advance, and hair follicles follow it when choosing dark or light.

## The point to remember

**Every cat has a tabby layout.** The faint "ghost stripes" on a black cat in sunlight are exactly that.

# What You Can See {#everyday level=2}

## Four patterns

| Pattern | Look |
| --- | --- |
| Mackerel | Thin vertical stripes, like fish bones |
| Blotched | Wide swirls, often a bullseye on the side |
| Spotted | Stripes broken into spots |
| Ticked | Almost no body stripes; each hair is banded |

```cat-figure
mackerel | Mackerel: thin stripes
blotched | Blotched: wide swirls
spotted | Spotted: broken into spots
ticked | Ticked: banded hairs, a peppered look
```

The "M" on the forehead is common to them all.

## Why we can see it

In light areas each hair has alternating light and dark bands; in dark areas the hair is mostly dark. Side by side they make stripes.

# The Science {#science level=3}

## Two stages

```mermaid
flowchart LR
  A[Embryonic skin: DKK4 and other signals mark positions] --> B[Taqpep affects pattern size]
  B --> C[Follicles remember dark or light]
  C --> D[EDN3 and other signals adjust pigment]
  D --> E[ASIP adds bands to hair in light areas]
```

1. **Layout**: before there is any hair, skin cells are already sorted into two kinds of area.
2. **Colour**: once follicles grow, the areas send different signals and make different shares of black and yellow pigment.

## Why a/a makes a cat solid

ASIP briefly switches growing hair to yellow pigment, leaving a band. With a/a that never happens, light areas turn dark as well and the stripes merge into the background.

The orange variant acts further downstream, out of reach of a/a, so orange cats always show a pattern.

# Going Deeper {#research level=4}

## What studies found

- Eizirik et al. (2010) used pedigrees to show that at least three loci are involved, with mackerel dominant over blotched and spots probably due to modifiers.
- Kaelin et al. (2012) found **Taqpep** (official symbol LVRN), which separates mackerel from blotched, and variants of the same gene in king cheetahs.
- Kaelin et al. (2021) saw DKK4 draw the pattern in embryonic skin before follicles form; Ticked cats carry DKK4 variants.

## The link to mathematics

A short-range activator with a long-range inhibitor can create regular patterns on its own, an idea Turing proposed in 1952. DKK4 is a secreted inhibitor, and the researchers consider tabby formation consistent with this kind of model.

## Exceptions and open questions

- The modifier genes behind spots are not fully known.
- The simulator covers A and Ta only, not Ticked or spots.
- The two sides of a cat rarely match exactly, so development also has a random component.

# Further Reading {#further-reading level=5}

## Common myths

**"Tabby is a breed."** It is a pattern.

**"The M on the forehead has a special meaning."** There are many legends, but it is simply part of the tabby pattern.

## Further questions

- Why are wildcats mostly tabby? See [[cat-ancestors|The Ancestors of the Domestic Cat]].
- How does orange bypass agouti? See [[orange-coat-genetics|The Genetics of Orange Coats]].
