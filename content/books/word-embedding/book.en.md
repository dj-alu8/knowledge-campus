---
id: word-embedding
summary: "A computer cannot compare \"cat\" and \"dog\" directly. Word embeddings learn vectors from large amounts of text so that similar meaning becomes small distance. They are also the first layer of modern language models."
coreIdea: "Turn each word into a list of numbers so that words used in similar contexts end up close together."
tags: ["word vectors","word2vec","cosine similarity","negative sampling"]
metadata:
  constraints: ["One vector per word, so several meanings are merged","Learns the biases of its text","Unseen words have no vector"]
  applications: ["Finding similar words or documents","Input to language models","Item vectors in recommendation systems"]
relationships:
  logistic-regression: { note: "Negative sampling is a true-or-false classification" }
  gradient-descent: { note: "The vectors are adjusted by gradient descent" }
  gpt: { note: "The first layer of a language model looks up vectors" }
  bert: { note: "Makes the vector depend on context" }
  k-nearest-neighbors: { note: "Finding similar words is a nearest-neighbour search" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A **word embedding** gives each word a vector, that is, a list of numbers. Words with similar meaning or use have similar vectors.

Here is an imaginary example with only three numbers:

| Word | Royal | Female | Person |
| --- | :-: | :-: | :-: |
| man | 0 | 0 | 1 |
| woman | 0 | 1 | 1 |
| king | 1 | 0 | 1 |
| queen | 1 | 1 | 1 |

## You can add and subtract

"king − man + woman" gives $[1, 1, 1]$, which is exactly "queen".

Real learned vectors have hundreds of numbers, none with such a clear name, and the result is only the closest match, not an exact one.

## Why does it matter?

Neural networks handle only numbers. Turning words into meaningful numbers is the first step in processing language.

# Intuition {#intuition level=2}

## Knowing someone by their company

You have never heard of a "loquat", but you read:

- I bought a pound of **loquats**.
- This **loquat** is very sweet.
- **Loquats** have thin skin.

You guess it is a fruit, because it appears in the same places as "apple". Word embeddings do exactly this: **they look only at neighbouring words and need no dictionary.**

## Why not just number the words?

If cat is 1, dog is 2 and table is 3, the numbers suggest by pure accident that a dog is more like a cat than a table is. If each word gets its own position (one-hot encoding), every pair is equally far apart, so nothing looks similar to anything.

# How It Works {#how-it-works level=3}

## Skip-gram: guess the neighbours from the middle

The skip-gram model of word2vec takes each word in turn as the centre and guesses which words appear near it:

```mermaid
flowchart LR
  S["I keep a cat at home"] --> C["Centre: cat"]
  C --> A["a"]
  C --> B["at"]
  C --> D["keep"]
  C --> E["home"]
```

Each word has two vectors: $u$ when it is the centre and $v$ when it is a neighbour. A larger dot product $u \cdot v$ means they are more likely to appear together.

## Negative sampling: ask true or false instead

Computing probabilities over hundreds of thousands of words is slow. Negative sampling asks only: "are these two real neighbours, or a random pair?"

$$
P(\text{real}) = \sigma(u \cdot v)
$$

For each real pair, draw a few random words as fakes, then adjust:

- Real → move $u$ and $v$ closer.
- Fake → move them apart.

## One update

$u = [1, 0]$ and $v = [0.5, 0]$ are real neighbours, with learning rate 0.1:

1. $\sigma(0.5) \approx 0.622$, which is 0.378 short of the target 1.
2. Add $0.1 \times 0.378 \times v$ to $u$, giving $[1.019, 0]$.
3. Add $0.1 \times 0.378 \times u$ to $v$, giving $[0.538, 0]$.

The dot product rises from 0.5 to about 0.548: they look more like neighbours.

# Deep Dive {#deep-dive level=4}

## Compare by angle

**Cosine similarity** looks at direction and ignores length:

$$
\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert \, \lVert b \rVert}
$$

1 means the same direction and 0 means perpendicular. Length is often tied to how frequent a word is, so it is usually left out.

## Why do analogies work?

If the difference between "king" and "man" shows up as the same change of context as that between "queen" and "woman", the two difference vectors are similar. This is a statistical tendency, not a guarantee, and many analogies fail.

The three words in the question are also excluded from the answers; otherwise the result is often one of them.

## Three limits

| Limit | Example |
| --- | --- |
| Several meanings | "Apple" may be a fruit or a company but has one vector |
| Similar versus opposite | "Hot" and "cold" have similar contexts, so similar vectors |
| Bias | Stereotyped links between jobs and gender in the text are learned too |

Models such as [[bert|BERT]] address the first limit: the same word gets a different vector in each sentence.

# Implementation {#implementation level=5}

## Similarity, analogy and one update

```python
import math

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))

def analogy(vectors, a, b, c):
    """a is to b as c is to whom?"""
    target = [y - x + z for x, y, z in zip(vectors[a], vectors[b], vectors[c])]
    rest = [w for w in vectors if w not in (a, b, c)]     # exclude the question words
    return max(rest, key=lambda w: cosine(vectors[w], target))

def update(u, v, real, rate):
    """One negative-sampling step: real is 1 or 0"""
    error = 1 / (1 + math.exp(-dot(u, v))) - real
    return ([x - rate * error * y for x, y in zip(u, v)],
            [y - rate * error * x for x, y in zip(u, v)])
```

```javascript
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0)
const cosine = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b))

// a is to b as c is to whom?
function analogy(vectors, a, b, c) {
  const target = vectors[a].map((x, i) => vectors[b][i] - x + vectors[c][i])
  return Object.keys(vectors)
    .filter((w) => ![a, b, c].includes(w))                // exclude the question words
    .reduce((best, w) => (cosine(vectors[w], target) > cosine(vectors[best], target) ? w : best))
}

// one negative-sampling step: real is 1 or 0
function update(u, v, real, rate) {
  const error = 1 / (1 + Math.exp(-dot(u, v))) - real
  return [u.map((x, i) => x - rate * error * v[i]), v.map((y, i) => y - rate * error * u[i])]
}
```

`update` handles a single pair. Real training repeats this billions of times over a whole text collection.

## Common mistakes

1. **Comparing with unnormalized dot products.** Long vectors gain an advantage.
2. **Forgetting to exclude the question words in an analogy.**
3. **Updating `u` and then using it to update `v`.** Both should use the values from before the update.

# Beyond {#beyond level=6}

## Origins

In 2013 Mikolov and others introduced word2vec. Its simple structure processed 1.6 billion words in less than a day, which made word vectors popular quickly. A second paper that year added negative sampling.

## Is it still used?

Modern language models no longer train word vectors separately. They learn them as the first layer, for **tokens** (words or pieces of words). Searching documents by vector extends the same idea.

## What to read next

- Handling text in order: [[recurrent-neural-network|recurrent neural networks]].
- Vectors that look at context: [[transformer|Transformers]] and [[bert|BERT]].
