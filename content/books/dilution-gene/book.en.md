---
id: dilution-gene
summary: Grey and cream cats do not simply have less pigment. It is clumped unevenly, so the colour looks paler.
coreIdea: d/d changes how pigment is delivered and arranged, not which pigment it is.
tags:
  - MLPH
  - dilution
  - blue cats
  - cream
metadata:
  alleles:
    - "D: pigment spreads normally"
    - "d: one base missing, pigment clumps"
  inheritancePattern: Autosomal recessive
  phenotype:
    - Full colour
    - Full colour, carries d
    - Dilute
  dominance: D is fully dominant over d
  exceptions:
    - Dominant white hides dilution
relationships:
  cat-genetics-basics:
    note: A textbook case of recessive inheritance
  black-chocolate-cinnamon:
    note: Each dark colour has a dilute version
  orange-coat-genetics:
    note: Dilute orange is cream
  calico-tortoiseshell:
    note: A dilute calico is grey, cream and white
  bayes-theorem: { note: Work out from the kittens how likely a black cat is to carry grey }
evidence:
  - claim: Grey coats come from a single missing base in the MLPH gene, and a cat needs two copies to show it.
  - claim: The same dilution gene turns black into grey and orange into cream.
  - claim: Every grey cat is a Russian Blue.
    note: Grey only means two dilute alleles; many breeds and mixed cats can be grey.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A grey cat is a "diluted black" and a cream cat a "diluted orange".

## The point to remember

Dilution is recessive and shows only with **two copies of d**. Two black cats can have a grey kitten, but two grey cats do not have full-colour black ones.

# What You Can See {#everyday level=2}

## Colour pairs

| Full colour | Dilute |
| --- | --- |
| Black | Grey (called blue by breeders) |
| Chocolate | Lilac |
| Cinnamon | Fawn |
| Orange | Cream |
| Calico | Grey, cream and white |

```cat-figure
black | Black
grey | Grey (blue)
orange | Orange
cream | Cream
chocolate | Chocolate
lilac | Lilac
calico | Calico
dilute-calico | Dilute calico
```

## Think of ink

Spread many ink dots evenly over paper and it looks black. Gather the same dots into a few blobs with gaps between and from a distance it looks grey.

# The Science {#science level=3}

## The pigment delivery system

Pigment cells send melanosomes to the tips of their branches and hand them to the growing hair. Melanophilin, made by MLPH, is a **connector**: one end holds the melanosome and the other a motor protein that travels along the cell's skeleton.

```mermaid
flowchart LR
  A[Melanosome] --> B{Melanophilin working?}
  B -- yes --> C[Reaches the tips and enters hair evenly]
  B -- no --> D[Piles up centrally and enters hair in clumps]
  C --> E[Dark colour]
  D --> F[Looks paler]
```

More light is reflected through the gaps between clumps, so we see grey.

## An example

D/d with D/d gives full colour $\frac34$ and dilute $\frac14$. Among full-colour kittens, $\frac23$ carry one d that cannot be seen.

# Going Deeper {#research level=4}

## What studies found

In 2006 Ishida et al. used pedigrees to map dilution to chromosome C1 and found a single-base deletion in MLPH. It shifts the reading frame, so the protein cannot be finished properly. The dilute cats they tested all had two copies, with complete penetrance.

Mice, dogs and humans have variants in the same transport system. Similar looks from different changes are a valuable clue to what a gene does.

## Exceptions and open questions

- Grey varies in depth even among d/d cats, so other modifier genes exist.
- A grey cat with A is a blue tabby, not a solid.
- Whether grey cats differ in skin or general health is unconfirmed here: we found no evidence solid enough to cite.

# Further Reading {#further-reading level=5}

## Common myths

**"Every grey cat is an expensive breed."** The d allele is common in ordinary cats too.

**"Kittens turn grey as they grow."** Dilution is present from birth. Kitten coats do change with moulting, but D/– never becomes d/d.

## Further questions

- Where do grey calicos come from? See [[calico-tortoiseshell|How Calico and Tortoiseshell Coats Form]].
- How do several genes combine? See [[coat-gene-interactions|How Coat Genes Interact]].
