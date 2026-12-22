---
id: cat-genetics-basics
summary: A kitten receives half of its genetic information from each parent. Genotype, phenotype and probability are the starting point for every coat-colour book here.
coreIdea: Genotype is what a cat carries; phenotype is what we see. The two are linked, but not one to one.
tags:
  - genetics
  - genotype
  - phenotype
  - probability
metadata:
  definition: Genetics studies how traits pass from parents to offspring and how genes shape appearance and physiology.
  keyTerms:
    - "Genotype: the combination of alleles a cat carries"
    - "Phenotype: the trait that actually appears"
    - "Gamete: a sperm or egg with half of the chromosomes"
    - "Carrier: a cat with a recessive allele that does not show"
  examples:
    - Two shorthaired cats with a longhaired kitten
    - Two black cats with a grey kitten
  limitations:
    - Most traits depend on several genes and the environment, not on one gene
relationships:
  chromosomes-genes-alleles:
    note: "Next: how chromosomes, genes and alleles relate"
  coat-gene-interactions:
    note: Applies the probability rules to several coat genes
  機率論 Probability:
    label: Probability
    note: Gametes combine as independent events, so offspring ratios are probability calculations
  笛卡兒積 Cartesian Product:
    label: Cartesian product
    note: A Punnett square is the Cartesian product of the two sets of gametes
evidence:
  - claim: In every pair of autosomes, a kitten has one chromosome from its mother and one from its father.
  - claim: The cat genome has been sequenced, and more than seventy DNA variants behind cat traits or diseases have been identified.
  - claim: A 1/4 chance means exactly one kitten in every four.
    note: "The 1/4 applies to each kitten separately: a litter of four may have none, or several."
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A kitten gets one set of genetic information from each parent, and together the two sets decide what it **can** look like.

A trait you can see, such as grey fur, is the **phenotype**. The combination behind it, such as d/d, is the **genotype**.

## The point to remember

Two cats that look the same can have different genotypes. That is how two black cats can have a grey kitten.

# What You Can See {#everyday level=2}

## You may have seen

- A litter with very different colours.
- Shorthaired parents with a longhaired kitten.
- A kitten that resembles a grandparent more than its parents.

```cat-figure
orange | Littermate: orange
tortoiseshell | Littermate: tortoiseshell
black | Littermate: black
long-tabby | Littermate: long-haired tabby
```

## Why it happens

Every kitten is a fresh draw. An egg carries half of the mother's chromosomes and a sperm half of the father's, so one pair of parents can produce many combinations.

Some alleles are **recessive**: a single copy does not show. A cat with one copy is a **carrier**. When two carriers have kittens the hidden trait can reappear, which looks like it "skipped a generation".

# The Science {#science level=3}

## From genotype to kitten

```mermaid
flowchart LR
  M[Mother D/d] --> MG[Egg: D or d]
  F[Father D/d] --> FG[Sperm: D or d]
  MG --> K[Kitten: D/D, D/d or d/d]
  FG --> K
```

Eggs and sperm form by **meiosis**. Paired alleles separate, so each gamete carries one.

## Probabilities in a grid

Lay out the gametes of both parents and you have a **Punnett square**. For the dilution gene with two D/d parents:

| | D | d |
| --- | --- | --- |
| **D** | D/D | D/d |
| **d** | D/d | d/d |

The four squares are equally likely, so the chance of d/d (grey) is $\frac{1}{2}\times\frac{1}{2}=\frac{1}{4}$.

The simulator below works through eight loci at once. Change the parents and watch the results.

# Going Deeper {#research level=4}

## Independent assortment and its limits

Genes on different chromosomes assort independently, so their probabilities multiply. The chance of d/d together with long hair (l/l) is $\frac14\times\frac14=\frac1{16}$.

Genes on the **same** chromosome may travel together. This is **linkage**, and simple multiplication is then inaccurate. The white gene KIT and the long-hair gene FGF5 both sit on chromosome B1, which is a known simplification in the simulator.

## What studies found

A long-read genome assembly published in 2020 made structural variants easier to find and led to a gene linked to dwarfism. A 2015 review listed more than seventy known DNA variants in cats, covering coat colour, hair length and inherited disease.

## Exceptions and open questions

- Traits such as size and personality depend on many genes and the environment; one grid cannot predict them.
- New mutations are rare but real.
- Some genotypes do not always show their effect. This is **incomplete penetrance**.

# Further Reading {#further-reading level=5}

## Common myths

**"1/4 means one kitten in four."** The probability applies to each kitten separately. The chance that a litter of four has no d/d kitten at all is $(3/4)^4\approx 32\%$.

## Further questions

- What exactly is an allele? See [[chromosomes-genes-alleles|Chromosomes, Genes and Alleles]].
- Why can one gene hide another? See [[dominance-epistasis|Dominance, Recessiveness and Epistasis]].
- Why are orange cats calculated differently? See [[x-linked-inheritance|X-Linked Inheritance]].
