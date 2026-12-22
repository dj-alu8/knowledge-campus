---
id: orange-coat-genetics
summary: Orange cats owe their colour to a deletion of about 5,000 bases on the X chromosome. It switches on ARHGAP36 in pigment cells, which then make orange pigment instead of black.
coreIdea: Orange is not an extra dye. It is a pigment cell whose switch is stuck on orange.
tags:
  - orange cats
  - ARHGAP36
  - sex linkage
  - pheomelanin
metadata:
  alleles:
    - "O: about 5 kb deleted, makes orange pigment"
    - "o: the original version, keeps the black series"
  inheritancePattern: X-linked
  phenotype:
    - Orange male
    - Orange female
    - Tortoiseshell or calico female
    - Black-series male
    - Black-series female
  dominance: An O/o female shows both colours. This is not codominance but the result of each cell using one X.
  exceptions:
    - Dominant white hides orange
    - An XXY male can be O/o/Y
relationships:
  x-linked-inheritance:
    note: The orange gene is on the X
  x-inactivation:
    note: Why O/o females show both colours
  dilution-gene:
    note: Orange with d/d becomes cream
  tabby-patterns:
    note: Orange cats always show a pattern
evidence:
  - claim: Orange cats owe their colour to a deletion of about 5,000 bases in the X-linked gene ARHGAP36, shown by two teams in 2025.
  - claim: "The cat's orange mechanism is unusual: no equivalent variant is known in other mammals."
  - claim: Whether the ARHGAP36 change affects health or personality in orange cats is not established.
  - claim: Orange cats are born friendlier and sillier.
    note: No established genetic evidence shows that the orange gene sets personality; early socialisation and living conditions matter a great deal.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A small piece of DNA is missing from the X chromosome, so pigment cells make **orange pigment** instead of black.

## The point to remember

A male needs one O to be orange; a female needs two. With only one, a female is tortoiseshell or calico.

# What You Can See {#everyday level=2}

## You may have seen

- Orange cats nearly always have stripes; a truly solid one is hard to find.
- Some are closer to cream, which is orange plus dilution.
- A black father can have orange sons, because their orange comes from the mother.

```cat-figure
orange | Orange cats nearly always show stripes
cream | Add dilution and get cream
orange-white | Orange and white
```

## Why it happens

Cat hair has two pigments: **eumelanin** (black-brown) and **pheomelanin** (orange-yellow). Pigment cells in each follicle switch between them. In orange cats the switch stays on pheomelanin.

# The Science {#science level=3}

## The normal switch

The Mc1r receptor is in charge. When it is active, signalling inside the cell rises, protein kinase A (PKA) works, and the follicle makes black pigment.

## What happens in orange cats

```mermaid
flowchart TD
  A[About 5 kb deleted on the X] --> B[ARHGAP36 wrongly switched on in pigment cells]
  B --> C[Less PKA catalytic subunit]
  C --> D[Black-pigment genes turned down]
  D --> E[Follicle makes orange pigment]
```

The ARHGAP36 protein itself is intact. What is missing is a stretch inside an intron, and the gene turns on **where it should not**. This is called **ectopic expression**.

## Why the pattern always shows

The agouti gene (ASIP) acts upstream, at Mc1r, while the orange variant acts downstream. So a/a can make a black cat solid but cannot make an orange cat solid.

# Going Deeper {#research level=4}

## What studies found

Two independent studies appeared together in 2025:

| Team | Main evidence |
| --- | --- |
| Toh et al. | A 5.1 kb intronic deletion; several black-pigment genes reduced in orange skin; evidence consistent with X-inactivation |
| Kaelin et al. | The same deletion of about 5 kb; Arhgap36 expressed ectopically in pigment cells, lowering the PKA catalytic subunit |

Two groups reaching the same gene by different routes is strong support.

## Why it took a century

Geneticists inferred from pedigrees in the early twentieth century that orange sits on the X. The gene was hard to find because it was not on the list of known coat-colour genes and the variant does not change the protein sequence.

## Exceptions and open questions

- Exactly why losing this stretch turns the gene on is still being studied.
- ARHGAP36 also works in other tissues. Whether the deletion matters beyond pigment is not established.
- The "amber" of Norwegian Forest cats looks golden but comes from a different variant, in MC1R, unrelated to orange.

# Further Reading {#further-reading level=5}

## Common myths

**"Orange cats are extra friendly."** Some owners report this impression, but an impression is not genetic evidence. Because most orange cats are male, comparisons are also confounded. This book treats the claim as unproven.

## Further questions

- Where do tortoiseshell patches come from? See [[calico-tortoiseshell|How Calico and Tortoiseshell Coats Form]].
- What decides an orange cat's stripes? See [[tabby-patterns|The Genetics of Tabby Patterns]].
