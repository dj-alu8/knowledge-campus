---
id: dominance-epistasis
summary: Dominance is a relationship between two versions of one gene. Epistasis is one gene hiding another. Telling them apart explains the odd cases of white and orange cats.
coreIdea: Dominance happens within one locus; epistasis happens between loci.
tags:
  - dominance
  - recessive
  - epistasis
  - alleles
metadata:
  definition: A dominant allele shows with a single copy. Epistasis means the genotype at one locus masks the effect of another.
  keyTerms:
    - Complete dominance
    - Recessive
    - Epistasis
    - Penetrance
  examples:
    - D is dominant over d
    - Dominant white masks every colour
    - Orange hair ignores a/a
relationships:
  chromosomes-genes-alleles:
    note: Requires the difference between a locus and an allele
  white-and-spotting:
    note: Dominant white is the clearest example of epistasis
  coat-gene-interactions:
    note: Puts the epistatic relationships of several loci in order
evidence:
  - claim: A dominant white cat still carries its other colour genes and passes them on as usual.
  - claim: A recessive trait needs two such alleles to appear, so it can stay hidden for generations.
  - claim: Dominant traits are more common and healthier.
    note: Dominance only says whether one copy shows. It says nothing about frequency or health; dominant white is associated with congenital deafness.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

**Dominance** compares two versions of the same gene; **epistasis** is one gene masking the effect of another.

## The point to remember

A white cat does not lack colour genes. It may carry orange, tabby and dilution, all covered by dominant white.

# What You Can See {#everyday level=2}

## You may have seen

- A black cat and a grey cat with an all-black litter: black D is dominant over grey d.
- A pure white mother with orange and black kittens: white covered the colours without deleting them.
- Orange cats nearly always show stripes, while black cats can be completely solid.

```cat-figure
white | White hides the colour beneath
orange | A kitten may be orange
black | or black
```

## Think of lights

Dominance is like two switches on one lamp: either one turns it on. Epistasis is like the main breaker: when it is off, no lamp switch matters.

# The Science {#science level=3}

## Within a locus: dominant and recessive

| Genotype | Appearance |
| --- | --- |
| D/D | Full colour |
| D/d | Full colour, carries d |
| d/d | Dilute |

One D makes enough working protein. This is the most common reason an allele is recessive: it has lost its function, and the other copy can cope.

## Between loci: epistasis

```mermaid
flowchart TD
  W{Dominant white Wᴰ?} -- yes --> X[All white, other colours hidden]
  W -- no --> O{Follicle uses O?}
  O -- yes --> R[Orange, stripes always visible]
  O -- no --> A{Has A?}
  A -- yes --> T[Black-series tabby]
  A -- no --> S[Black-series solid]
```

Each layer is visible only if the one above does not cover it.

# Going Deeper {#research level=4}

## Molecular reasons

- **Dominant white**: a KIT variant prevents pigment cells from populating the skin normally. Without pigment cells, genes that choose the pigment have nothing to act on.
- **Orange over agouti**: ASIP switches between black and orange pigment through the Mc1r receptor. The orange variant acts **downstream** of Mc1r, so the follicle makes orange pigment whether the signal above is A or a/a.

## Epistasis changes the ratios

Two white Wᴰ/w cats give white and non-white kittens at 3:1. Only the remaining quarter shows colours from the other loci, so a colour seen in neither parent can appear.

## Exceptions and open questions

- **Incomplete penetrance**: the white coat of dominant white almost always appears, but deafness and blue eyes do not. Why cats with the same genotype differ in hearing is not fully understood.
- White spotting varies continuously and is not well described as simply dominant or recessive.

# Further Reading {#further-reading level=5}

## Common myths

**"Dominant means stronger or more common."** How common an allele is depends on population history. Dominant white is dominant, yet most cats are not white.

## Further questions

- How are white coats and deafness related? See [[white-and-spotting|Dominant White and White Spotting]].
- What is the full order of coat genes? See [[coat-gene-interactions|How Coat Genes Interact]].
