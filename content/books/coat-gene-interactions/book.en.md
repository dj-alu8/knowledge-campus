---
id: coat-gene-interactions
summary: Several loci decide a cat's look layer by layer. Learn the order and you can go from genotype to coat, and part of the way back.
coreIdea: Ask first whether white covers it, then orange or black, and only then shade and pattern.
tags:
  - epistasis
  - combinatorics
  - coat prediction
  - genotype
metadata:
  inheritancePattern: Several loci; O is X-linked, the rest autosomal
  phenotype:
    - Black calico
    - Blue blotched tabby male
  exceptions:
    - KIT and FGF5 share a chromosome and are not fully independent
    - Modifier genes shift depth and extent
relationships:
  calico-tortoiseshell:
    note: Combines sex linkage and spotting
  dilution-gene:
    note: Dilution acts on both pigments
  tabby-patterns:
    note: When a pattern shows
  black-chocolate-cinnamon:
    note: The three base shades of the black series
  colorpoint-temperature:
    note: Decides where colour appears
  long-short-hair:
    note: Length is separate from colour
  組合數學 Combinatorics:
    label: Combinatorics
    note: The product rule counts the possible genotypes
  決策樹 Decision Tree:
    label: Decision tree
    note: Reading a coat is a tree of questions
evidence:
  - claim: One appearance can come from many different genotypes.
  - claim: Even an all-white cat's hidden colour genes can be inferred from its kittens.
  - claim: Knowing how the parents look is enough to predict kittens exactly.
    note: Recessive alleles are invisible, so only probabilities can be given; DNA tests add information.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A coat is like a stack of transparencies: white on top decides whether you can see further, and then you read colour and pattern layer by layer.

## The point to remember

Read in the order **white → orange or black → shade → pattern → length** and most cats make sense.

# What You Can See {#everyday level=2}

## Practise on one cat

A shorthaired grey-and-white cat with swirls:

```cat-figure
grey-white-blotched | A grey-and-white blotched shorthair
```

1. Some white but not all → carries white spotting Wˢ.
2. No orange → o/Y if male, o/o if female.
3. Grey → black series with d/d.
4. A visible pattern → at least one A.
5. Swirls → Taᵇ/Taᵇ.
6. Short hair → at least one L; the other copy is unknown.

## Why you cannot fully work backwards

Every dominant trait hides a question mark. The dash in A/– means "the other copy is unknown".

# The Science {#science level=3}

## The reading order

```mermaid
flowchart TD
  W{Wᴰ?} -- yes --> WW[All white]
  W -- no --> O{O locus}
  O -- "O/O, O/Y" --> OR[Orange, patterned]
  O -- "O/o" --> TO[Tortoiseshell]
  O -- "o/o, o/Y" --> BL[Black series: B sets black, chocolate or cinnamon]
  OR --> D{d/d?}
  TO --> D
  BL --> D
  D --> P{Colourpoint cˢ/cˢ?}
  P --> S{Wˢ? Add white spotting}
```

A affects black-series hair only. An a/a tortoiseshell has stripes in the orange areas and none in the black.

## The product rule

The mother is O/o A/a D/d and the father o/Y A/a D/d. The chance that a daughter is a **solid dilute tortoiseshell** is

$$\frac12\,(O/o)\times\frac14\,(a/a)\times\frac14\,(d/d)=\frac1{32}$$

# Going Deeper {#research level=4}

## How many genotypes

With $n$ alleles an autosomal locus has $\frac{n(n+1)}2$ genotypes. For the simulator's eight loci:

| Locus | Alleles | Female | Male |
| --- | --- | --- | --- |
| O | 2 | 3 | 2 |
| B, W | 3 each | 6 each | 6 each |
| A, D, Ta, C, L | 2 each | 3 each | 3 each |

Females have $3\times6^2\times3^5=26{,}244$ and males $2\times6^2\times3^5=17{,}496$. Far fewer looks can be told apart, because many genotypes look the same.

## Independence is an approximation

KIT and FGF5 are both on B1. If they are close enough, some combinations of white and hair length travel together and multiplication is off. The simulator still assumes independence and says so in its notes.

## Exceptions and open questions

- Silver, smoke, Ticked, spotted and Burmese coats are not in the simulator.
- Some breeds have their own variants. Amber in Norwegian Forest cats comes from MC1R and turns black fur golden with age.
- Modifier genes affect the depth of orange and the extent of white; most are unknown.

# Further Reading {#further-reading level=5}

## Common myths

**"You can tell kittens from their parents."** Recessive alleles are invisible, so only probabilities are possible.

**"A litter has one father."** A litter can have several, which makes guessing the father from colours harder still.

## Further questions

- What if a computer follows these steps? Open the coat simulator in the Cat Academy and try to produce a dilute calico.
- Where do the probabilities come from? Go back to [[cat-genetics-basics|Cat Genetics Basics]].
