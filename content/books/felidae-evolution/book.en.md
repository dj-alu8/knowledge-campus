---
id: felidae-evolution
summary: Modern cats divided into eight lineages within about eleven million years. Lions and house cats belong to one tree.
coreIdea: House cats and lions are distant cousins, not ancestor and descendant.
tags:
  - Felidae
  - phylogenetic tree
  - lineage
  - hybridisation
metadata:
  classification: Animalia, Chordata, Mammalia, Carnivora, Felidae
  distribution: Wild cats are native to every continent except Australia and Antarctica
  timeline:
    - "Less than 11 million years ago: living cats begin to diverge"
    - "Afterwards: at least ten migrations between continents"
    - "About 5.9 million years ago: ancestors of the puma and lynx lineages probably reach the Americas over the Bering land bridge (estimate from a 2016 study)"
  characteristics:
    - Teeth highly specialised for meat
    - Retractable claws in most species
    - Ambush and short pursuit
  conservationStatus: Varies by species; many are threatened by habitat loss and poaching. See the IUCN Red List for current status
relationships:
  cat-ancestors:
    note: The wildcat within the domestic cat lineage
  cat-tongue:
    note: Loss of the sweet-taste gene is shared with other cats
  cat-domestication:
    note: The story of the last ten thousand years
  recursion:
    note: Each branch of a tree is itself a tree
  樹狀結構 Tree Structure:
    label: Tree Structure
    note: A phylogeny is a rooted tree whose nodes are common ancestors
evidence:
  - claim: Living cats fall into eight lineages.
    note: From a 2006 genetic study; the dates of the splits have error ranges.
  - claim: The ancestors of modern cats moved between continents many times.
    note: The study inferred at least ten migrations, based on fossil calibration and models.
  - claim: Sabre-toothed cats are the ancestors of tigers.
    note: Sabre-tooths belong to a separate, extinct branch; tigers are in the genus Panthera.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

Living cats share an ancestor and split into eight lineages within about eleven million years.

## The point to remember

Evolution is a **branching tree**, not a line leading from small cats to lions.

# What You Can See {#everyday level=2}

## You may have seen

- House cats and lions both crouching, stalking and pouncing.
- A tiger rubbing with its cheeks.
- A cheetah, so fast and so unlike the other large cats.

## Why it happens

Most similarities come from a shared ancestor. Differences built up as each lineage lived in its own conditions.

| Animal | Lineage |
| --- | --- |
| Lion, tiger, leopard, snow leopard | Panthera |
| Cheetah, puma | Puma |
| Lynx | Lynx |
| Leopard cat, fishing cat | Leopard cat |
| House cat, wildcat, sand cat | Domestic cat |

# The Science {#science level=3}

## Reading the tree

```mermaid
flowchart TD
  R[Common ancestor of living cats] --> P[Panthera lineage]
  R --> N1[Other cats]
  N1 --> C[Caracal lineage]
  N1 --> O[Ocelot lineage]
  N1 --> B[Bay cat lineage]
  N1 --> L[Lynx lineage]
  N1 --> U[Puma lineage]
  N1 --> N2[More recent common ancestor]
  N2 --> A[Leopard cat lineage]
  N2 --> F[Domestic cat lineage]
```

This is a simplified tree. The Panthera lineage split off first, and the leopard cat and domestic cat lineages are closest to each other. The lineages in between are drawn side by side because studies disagree about their order, the bay cat lineage most of all. Many branches from one node often mean "order not settled".

Three rules for reading:

1. A **node** is a common ancestor, not a living species.
2. How related two species are depends on how recent their **last common ancestor** is.
3. Left and right mean nothing. The branches of any node can be swapped.

## The link to data structures

A phylogeny is a **rooted tree**. Finding the last common ancestor of two species is the LCA problem in data structures. Each branch is itself a tree, which suits [[recursion|recursion]].

# Going Deeper {#research level=4}

## What studies found

Johnson et al. (2006) analysed DNA from across the family and calibrated time with fossils:

- Living cats split rapidly into eight lineages within about eleven million years.
- At least ten migrations between continents took place, some perhaps when sea levels were low and land bridges exposed.

Because the splits came quickly, few DNA differences separate the branches and their order is hard to settle.

## When the tree becomes a network

Li et al. (2016) compared more of the genome and found that different stretches of DNA draw different trees, one reason being **ancient hybridisation**. Species that had separated still exchanged genes occasionally. A simple tree sometimes falls short, and cross-links are needed.

## Exceptions and open questions

- Dates are estimates and change with fossils and models.
- The number of species depends on taxonomic opinion; about forty is usual.
- The cheetah's claws retract only partly, a reminder that "typical features" have exceptions.

# Further Reading {#further-reading level=5}

## Common myths

**"House cats are the most primitive cats."** Their lineage is in fact one of the later ones to split off. And every living species has evolved for the same length of time; none is "more primitive".

**"The black panther is a species."** It is a dark form of the leopard or jaguar.

## Further questions

- Who in the domestic cat lineage is your pet's ancestor? See [[cat-ancestors|The Ancestors of Domestic Cats]].
- Without fossil calibration, could we still know the order of the splits? How much about time?
