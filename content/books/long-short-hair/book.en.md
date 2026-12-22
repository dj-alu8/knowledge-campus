---
id: long-short-hair
summary: Long hair is recessive. FGF5 normally tells hair to stop growing; without it, hair grows for longer.
coreIdea: Long hair does not grow faster; it stops later.
tags:
  - FGF5
  - long hair
  - recessive
  - hair cycle
metadata:
  alleles:
    - "L: short hair"
    - "l: non-working versions, at least four mutations"
  inheritancePattern: Autosomal recessive
  phenotype:
    - Short hair
    - Short hair, carries long
    - Long hair
  dominance: L is dominant over l
  exceptions:
    - Two different l mutations together still give long hair
    - Curly coats and hairlessness come from other genes
relationships:
  cat-genetics-basics:
    note: Long hair is an everyday recessive trait
  coat-gene-interactions:
    note: Length and colour can be calculated together
evidence:
  - claim: Long hair is recessive, so two shorthaired cats can have a longhaired kitten.
  - claim: Long hair in cats comes from at least four different mutations in the FGF5 gene.
  - claim: Longhaired cats overheat and should be shaved in summer.
    note: Fur also insulates against heat and sun, and most cats need no shaving. Grooming, ventilation and water matter more; see a vet or groomer about severe mats.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

FGF5 is the hair's "stop growing" signal. When the signal fails, hair keeps growing.

## The point to remember

Long hair needs **two copies of l**. Two longhaired parents normally have only longhaired kittens, while two shorthaired parents may still have one.

# What You Can See {#everyday level=2}

## You may have seen

- One fluffy kitten in an otherwise shorthaired litter.
- Extra length on the tail, neck and hind legs of a longhaired cat.
- The same cat looking much fuller in winter than in summer.

```cat-figure
tabby | Short: at least one L
long-tabby | Long: l/l
```

## Why it happens

Each hair has its own cycle: growth, transition, rest and shedding. Longhaired cats have a longer growth phase. Seasonal moulting is a separate system influenced by daylight.

# The Science {#science level=3}

## The hair cycle

```mermaid
flowchart LR
  A[Growth: anagen] -->|FGF5: time to stop| B[Regression: catagen]
  B --> C[Rest: telogen]
  C --> D[Shed and replaced]
  D --> A
```

FGF5 rises late in the growth phase and pushes the follicle into regression. Cats with l/l lack working FGF5, so follicles stop later.

## An example

| Parents | Chance of long hair |
| --- | --- |
| L/L × any | 0 |
| L/l × L/l | 1/4 |
| L/l × l/l | 1/2 |
| l/l × l/l | 1 |

## Working backwards

A shorthaired cat that has ever had a longhaired kitten must be L/l. It is a neat case of inferring genotype from phenotype.

# Going Deeper {#research level=4}

## What studies found

In 2007 Kehler et al. found four FGF5 mutations spread over different breeds. Cats with two **different** mutations are longhaired too, because both copies fail. They are called **compound heterozygotes**. Drögemüller et al. reached a consistent conclusion independently the same year.

FGF5 also affects hair length in mice, dogs and others, one of the few appearance genes with a similar role across many mammals.

## Exceptions and open questions

- The difference between semi-long and long hair is not down to FGF5 alone; the modifiers are not fully known.
- Hairless and curly coats change hair structure rather than switching length.
- The simulator merges all mutations into one l and assumes L and KIT are independent. They actually share a chromosome.

# Further Reading {#further-reading level=5}

## Common myths

**"Shaved hair grows back longer."** Shaving does not change the follicle's genes.

**"Shorthaired cats don't shed."** They do; the hairs are just shorter.

## Care notes

Long coats mat easily and need regular combing. See a veterinarian about sudden heavy hair loss, bald patches, red or swollen skin, or a cat that has stopped grooming.

## Further questions

- How does a cat comb itself? See [[cat-tongue|The Structure of the Cat's Tongue]].
- How are length and colour calculated together? See [[coat-gene-interactions|How Coat Genes Interact]].
