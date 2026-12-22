---
id: x-inactivation
summary: Each cell of a female mammal randomly shuts down one X, and its descendants keep the choice. A tortoiseshell coat is the visible evidence.
coreIdea: Each cell draws once, and all its descendants keep the result.
tags:
  - X-inactivation
  - Xist
  - epigenetics
  - mosaic
metadata:
  definition: The process by which each cell of an early female mammalian embryo largely silences one X chromosome.
  components:
    - Two X chromosomes
    - "Xist RNA: coats and silences the X that makes it"
    - "Chromatin marks: keep the silence in place"
  process:
    - Count the X chromosomes
    - Choose one at random to silence
    - Xist RNA coats that chromosome
    - Keep the choice through cell division
  outcome: A female becomes a mosaic of two cell types, and X-gene dosage is closer between the sexes.
  exceptions:
    - Some genes escape inactivation
    - XXY males also silence one X
relationships:
  x-linked-inheritance:
    note: First understand why females have two X chromosomes
  calico-tortoiseshell:
    note: Inactivation sorts orange and black into patches
  隨機過程 Random Process:
    label: Random process
    note: Each cell's choice is random and then fixed
evidence:
  - claim: Each orange or black area on a tortoiseshell cat corresponds to cells using a different X chromosome.
  - claim: Mary Lyon proposed X-inactivation in 1961, partly from the mottled coats of female mice.
  - claim: Cloning a calico gives a cat with the same pattern.
    note: The genes can match, but X-inactivation and pigment-cell spread happen anew, so the pattern differs.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A female cat has two X chromosomes, but most cells use one and silence the other.

## The point to remember

Which one is silenced is **random**. Once decided, all descendants of that cell follow suit, so the body ends up with distinct areas.

# What You Can See {#everyday level=2}

## You may have seen

A tortoiseshell mixes orange and black, and no two cats share a pattern, not even sisters from one litter.

```cat-figure
tortoiseshell | Sister A
tortoiseshell | Sister B
```

## Think of teams

Picture workers in the embryo, each holding two manuals: one says "make orange", the other "make black". Each tosses a coin, keeps one and puts the other away. Every apprentice they train uses the same manual. In the adult, orange teams and black teams hold different parts of the body.

# The Science {#science level=3}

## Four steps

```mermaid
flowchart LR
  A[Count the X chromosomes] --> B[Pick one at random]
  B --> C[Coat it with Xist RNA]
  C --> D[Compact and silence the chromatin]
  D --> E[Maintain through cell division]
```

The key is **Xist**, an RNA that makes no protein. It is produced from the X that will be silenced, spreads along that same chromosome and recruits proteins that compact the chromatin.

## Why silence one

Females have two copies of X genes and males one. Silencing one brings the sexes closer. This is **dosage compensation**.

## The link to coat colour

In an O/o female, pigment cells using the O-bearing X make orange pigment and those using o make black. The colours are not blended; two groups of cells sit side by side.

# Going Deeper {#research level=4}

## What studies found

In 1961 Mary Lyon reasoned from mouse coats that one X is inactive in female cells. Later molecular work found Xist and related machinery and confirmed that the choice is largely random in the body cells of mice and humans. The 2025 orange-gene study found matching evidence in cats: ARHGAP36 is subject to X-inactivation.

## Mosaic is not chimera

| Term | Meaning |
| --- | --- |
| Mosaic | Develops from one fertilised egg but has differing cells; true of the X in every female mammal |
| Chimera | Forms from two or more fused embryos; very rare |

## Exceptions and open questions

- Some genes **escape** and are used from both X chromosomes, and the list differs between species.
- Marsupials always silence the father's X rather than choosing at random.
- The exact timing in cat embryos, and how it relates to patch size, is unconfirmed here: we found no direct study solid enough to cite.

# Further Reading {#further-reading level=5}

## Common myths

**"A cloned calico looks the same."** The genes match, but the draw is different.

**"The silenced X disappears."** It stays in the nucleus as a dense **Barr body** and is reactivated when eggs form.

## Further questions

- Why are some tortoiseshells finely mixed and others patchy? See [[calico-tortoiseshell|How Calico and Tortoiseshell Coats Form]].
- What happens in XXY males? See [[male-calico|Why Male Calicos Are So Rare]].
