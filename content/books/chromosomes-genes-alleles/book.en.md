---
id: chromosomes-genes-alleles
summary: A chromosome is a long DNA molecule, a gene is a working stretch of it, and alleles are different versions of the same stretch. Cats have 19 pairs of chromosomes.
coreIdea: Think of a chromosome as a shelf, a gene as the book in a fixed place, and alleles as different editions of that book.
tags:
  - chromosomes
  - genes
  - alleles
  - locus
metadata:
  definition: A locus is the fixed position of a gene on a chromosome; alleles are the different DNA versions found at one locus.
  keyTerms:
    - Chromosome
    - Gene
    - Locus
    - Allele
    - "Homozygous: two identical copies"
    - "Heterozygous: two different copies"
  examples:
    - D and d of the MLPH gene
    - B, b and bˡ of the TYRP1 gene
relationships:
  cat-genetics-basics:
    note: First learn how genotype differs from phenotype
  x-linked-inheritance:
    note: Genes on sex chromosomes follow different rules
  集合 Sets:
    label: Sets
    note: The alleles at a locus form a set; each cat holds two, possibly the same
evidence:
  - claim: "Domestic cats have 19 pairs of chromosomes: 18 pairs of autosomes and one pair of sex chromosomes."
  - claim: A gene can have three or more alleles across all cats, but an ordinary cat carries at most two at each autosomal locus.
  - claim: Only orange cats have the “orange gene”; other cats lack it.
    note: Every cat has the ARHGAP36 gene; orange cats carry a version with a small piece of DNA missing.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A **chromosome** is a long DNA molecule, a **gene** is a working stretch of it, and **alleles** are different versions of that stretch.

## The point to remember

Every cat has the dilution gene. What differs is whether it received the D version or the d version.

# What You Can See {#everyday level=2}

## Think of shelves

| Library | Cat cell |
| --- | --- |
| 19 matching pairs of shelves | 19 pairs of chromosomes |
| A fixed place on a shelf | Locus |
| The book in that place | Gene |
| Different editions of that book | Alleles |

Each pair has one shelf from the mother and one from the father. The two editions may match or differ.

## Why it happens

Copying DNA occasionally introduces a mistake, and a new version appears. Most changes do nothing. A few alter the structure or amount of a protein, and we see a different coat.

# The Science {#science level=3}

## From DNA to coat colour

```mermaid
flowchart LR
  A[DNA sequence] --> B[RNA]
  B --> C[Protein]
  C --> D[How pigment cells work]
  D --> E[Visible coat colour]
```

The difference between alleles can be tiny: dilute d lacks a **single** base in the MLPH gene. It can also be large: orange O lacks about five thousand bases.

## How cat chromosomes are named

Cat autosomes have a letter and a number, from A1 to F2, plus X and Y:

| Group | Chromosomes | Genes mentioned in this collection |
| --- | --- | --- |
| A | A1, A2, A3 | LVRN (A1), ASIP (A3) |
| B | B1–B4 | KIT, FGF5, DKK4 (B1) |
| C | C1, C2 | MLPH (C1) |
| D | D1–D4 | TYR (D1), TYRP1 (D4) |
| E, F | E1–E3, F1, F2 | MC1R (E2) |
| Sex chromosomes | X, Y | ARHGAP36 (X) |

## Same or different copies

- **Homozygous**: two identical copies, such as d/d.
- **Heterozygous**: two different copies, such as D/d.
- A male has one X, so he has one copy of X-linked genes. He is **hemizygous**, written O/Y.

# Going Deeper {#research level=4}

## More than two versions of one gene

TYRP1 has three common alleles: B (black), b (chocolate) and bˡ (cinnamon). A cat holds two, which gives six combinations. For $n$ alleles the count is

$$\frac{n(n+1)}{2}$$

With $n=3$ this is 6.

## Different mutations, same result

Long hair comes from at least four different FGF5 mutations. Their DNA differs, but all of them stop the gene working, so they are often written as one l. The name of an allele and the actual DNA variant are not always one to one.

## Exceptions and open questions

- A few males are XXY with 39 chromosomes. See [[male-calico|Why Male Calicos Are So Rare]].
- Locus letters such as O, D and B were chosen from appearance long before the genes were found. The orange gene was identified as ARHGAP36 only in 2025.

# Further Reading {#further-reading level=5}

## Common myths

**"Only orange cats have the orange gene."** Every cat has ARHGAP36, in different versions. "Carrying the orange gene" really means "carrying the O allele".

## Further questions

- When two versions meet, which one wins? See [[dominance-epistasis|Dominance, Recessiveness and Epistasis]].
- Why are sex chromosomes counted separately? See [[x-linked-inheritance|X-Linked Inheritance]].
