---
id: x-linked-inheritance
summary: "Females have two X chromosomes and males have one. Genes on the X therefore follow their own rule: a son's X always comes from his mother."
coreIdea: A father gives his X to daughters and his Y to sons, so a son's orange colour depends on his mother alone.
tags:
  - X chromosome
  - sex linkage
  - orange cats
  - sex
metadata:
  definition: When a gene lies on a sex chromosome, its inheritance depends on the sex of the offspring. This is sex linkage.
  keyTerms:
    - Sex chromosome
    - Hemizygous
    - Conditional probability
  examples:
    - The orange gene ARHGAP36 lies on the X
relationships:
  chromosomes-genes-alleles:
    note: Sex chromosomes are a kind of chromosome
  orange-coat-genetics:
    note: Orange is the easiest sex-linked trait to see in cats
  條件機率 Conditional Probability:
    label: Conditional probability
    note: Offspring odds are calculated after conditioning on sex
evidence:
  - claim: A male cat's X always comes from his mother, so an orange male got his orange from her.
  - claim: A fully orange female needs two O alleles, one from each parent.
  - claim: All orange cats are male.
    note: Females can be orange too. They need two copies of O, which is less likely, so most orange cats are male.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

Females are XX and males are XY. A father gives daughters his X and sons his Y.

## The point to remember

To know whether a son can be orange, **look only at the mother**. The father's colour has no bearing on a son's orange.

# What You Can See {#everyday level=2}

## You may have seen

- More orange males than orange females.
- Calico cats that are nearly all female.
- A black father and a calico mother with an orange son.

```cat-figure
black | Black father
calico | Calico mother
orange | Orange son
```

## Why it happens

A male has one X, so one O makes him orange. A female has two and needs O on both to be fully orange. With only one she shows both orange and black, which is tortoiseshell.

# The Science {#science level=3}

## What each parent gives

```mermaid
flowchart TD
  M[Mother XX] -- X --> D[Daughter XX]
  M -- X --> S[Son XY]
  F[Father XY] -- X --> D
  F -- Y --> S
```

Take a tortoiseshell mother O/o and a black father o/Y:

| | o (father's X) | Y |
| --- | --- | --- |
| **O** | O/o tortoiseshell daughter | O/Y orange son |
| **o** | o/o black daughter | o/Y black son |

Half of the daughters are tortoiseshell and half of the sons are orange, but no daughter is fully orange.

## State the sex, then the probability

Here the chance that a kitten is orange is 1/4, while the chance that a **son** is orange is 1/2. With sex linkage you must say which one you mean. That is why the simulator lists daughters and sons separately.

# Going Deeper {#research level=4}

## Why most orange cats are male

Suppose the share of O alleles in a randomly mating population is $q$:

- A male is orange with probability $q$.
- A female is fully orange with probability $q^2$.
- A female is tortoiseshell with probability $2q(1-q)$.

With $q=0.2$, 20% of males but only 4% of females are orange. This is a worked illustration, not a survey result; $q$ differs between regions.

## X-linked does not mean sexual

The X carries many genes unrelated to sex, coat colour among them. A male has one copy, so a faulty recessive variant has no backup. Human red-green colour blindness works the same way.

## Exceptions and open questions

- An XXY male has two X chromosomes and can be tortoiseshell or calico.
- A female has two X chromosomes but most cells use only one. See [[x-inactivation|X-Inactivation]].

# Further Reading {#further-reading level=5}

## Common myths

**"All orange cats are male."** Fully orange females need two O alleles. They are less common but perfectly normal.

**"An orange father has orange sons."** What a son gets from his father is the Y.

## Further questions

- What does O actually change? See [[orange-coat-genetics|The Genetics of Orange Coats]].
- Where do male calicos come from? See [[male-calico|Why Male Calicos Are So Rare]].
