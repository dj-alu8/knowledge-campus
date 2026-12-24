---
id: transformer
summary: "Replaces word-by-word processing with attention, so any two positions communicate directly and computation runs in parallel. It is the foundation of modern large language models."
coreIdea: "Every word asks all the others \"how relevant are you to me?\" and blends their information accordingly."
tags: ["self-attention","query key value","multi-head attention","language model"]
metadata:
  constraints: ["Computation grows with the square of the length","It does not know order by itself and needs position information","Requires large amounts of data and computing power"]
  applications: ["Machine translation","Large language models","Image and speech processing","Protein structure prediction"]
relationships:
  neural-network: { note: "Fully connected layers remain beside the attention" }
  word-embedding: { note: "The inputs are word vectors" }
  residual-network: { note: "Every sublayer has a residual connection" }
  backpropagation: { note: "Residual connections carry gradients through many layers" }
  bert: { note: "Encoder only, good at understanding" }
  gpt: { note: "Decoder only, good at generating text" }
  hash-table: { note: "Query, key and value resemble a table lookup" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

"The **animal** didn't cross the street because **it** was too tired." To understand "it" you must connect back to "animal". **Attention** lets every word refer directly to any other word in the sentence, however far away.

A Transformer is a neural network built around attention, introduced in the 2017 paper "Attention Is All You Need".

## Each word prepares three things

| Name | Meaning |
| --- | --- |
| Query | What am I looking for? |
| Key | What kind of content am I? |
| Value | What do I offer if you attend to me? |

Compare your query with the key of every word to get relevance, then average all the values with those weights.

```mermaid
flowchart LR
  X["Input vectors"] --> Q["Q"]
  X --> K["K"]
  X --> V["V"]
  Q --> S["Dot product ÷ √d"]
  K --> S
  S --> P["softmax<br/>weights"]
  P --> O["Weighted average"]
  V --> O
```

## Why does it matter?

Earlier recurrent networks process one word at a time, which is hard to parallelize and tends to forget distant content. Attention sees everything in one step.

# Intuition {#intuition level=2}

## An everyday analogy

You walk into a conference with a question in mind (the query). Everyone wears a badge with their speciality (the key). After reading all the badges you spend 70% of your time with the most relevant person, 20% with another and the rest with everyone else, then combine what you heard (the values).

In self-attention every word is both an asker and a badge wearer.

## How does it differ from a table lookup?

In a [[hash-table|hash table]] a key must match exactly and one value comes back. Attention is a **soft lookup**: every key matches a little, and a weighted average of everything comes back. Because the weights change smoothly, it can be learned by [[gradient-descent|gradient descent]].

# How It Works {#how-it-works level=3}

## The formula

$$
\text{Attention}(Q, K, V) = \text{softmax}\!\left( \frac{Q K^\top}{\sqrt{d}} \right) V
$$

$d$ is the length of the keys, and softmax turns a row of scores into weights that sum to 1.

## A worked example

The query is $[1, 0]$ with $d = 2$:

| Key | Value | Dot product | Divided by $\sqrt{2}$ | Weight |
| :-: | :-: | :-: | :-: | :-: |
| $[1, 0]$ | 10 | 1 | 0.707 | 0.401 |
| $[0, 1]$ | 20 | 0 | 0 | 0.198 |
| $[1, 1]$ | 30 | 1 | 0.707 | 0.401 |

The result is $0.401 \times 10 + 0.198 \times 20 + 0.401 \times 30 \approx 20$.

## One Transformer block

1. **Multi-head attention**: split the vectors into parts, each learning a different relation, such as grammar in one and reference in another, then combine. In practice what each head learns is not always this clear.
2. Add the original input back (a residual connection) and normalize.
3. Apply the same small [[neural-network|neural network]] to each position separately.
4. Add back and normalize again.

Stack many blocks to get the full model.

## Language models must not peek

When predicting the next word, later answers must stay hidden. Scores for future positions are set to $-\infty$, so their weights are 0 after softmax. This is a **causal mask**.

# Deep Dive {#deep-dive level=4}

## Why divide by √d?

Suppose the components of queries and keys are independent with mean 0 and variance 1. The dot product $\sum_{i=1}^{d} q_i k_i$ then has variance $d$ and a typical size of $\sqrt{d}$. With $d = 512$ scores often exceed twenty, softmax gives almost all weight to the largest one, and gradients near 0 stop learning. Dividing by $\sqrt{d}$ keeps scores in a suitable range.

## It does not know order

Shuffle the inputs and the outputs of self-attention are merely shuffled the same way. So "dog bites man" and "man bites dog" look alike to it. **Position information** must be added to the input. The original paper used sine and cosine waves of different frequencies, and many alternatives followed.

## Cost

| | Work per layer | Parallel | Distance between any two positions |
| --- | :-: | :-: | :-: |
| Self-attention | $O(n^2 d)$ | Yes | 1 step |
| Recurrent network | $O(n d^2)$ | Must be sequential | Up to $n$ steps |

Double the length and attention needs 4 times the work. This is a main limit on text length and the reason for much research on cheaper attention.

## Are attention weights an explanation?

Be careful. They show where information is mixed in, but after many layers and heads they cannot be read directly as the reason **why** a model answered as it did.

# Implementation {#implementation level=5}

## Attention from scratch

```python
import math

def softmax(scores):
    top = max(scores)
    exps = [math.exp(s - top) for s in scores]      # subtract the maximum to avoid overflow
    return [e / sum(exps) for e in exps]

def attention(Q, K, V, causal=False):
    """Return (outputs, weights)"""
    d = len(K[0])
    outputs, all_weights = [], []
    for i, q in enumerate(Q):
        scores = [sum(a * b for a, b in zip(q, k)) / math.sqrt(d) for k in K]
        if causal:
            scores = [s if j <= i else -math.inf for j, s in enumerate(scores)]   # no peeking at the future
        weights = softmax(scores)
        outputs.append([sum(w * v[c] for w, v in zip(weights, V)) for c in range(len(V[0]))])
        all_weights.append(weights)
    return outputs, all_weights
```

```javascript
function softmax(scores) {
  const top = Math.max(...scores)
  const exps = scores.map((s) => Math.exp(s - top))  // subtract the maximum to avoid overflow
  const total = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / total)
}

// return [outputs, weights]
function attention(Q, K, V, causal = false) {
  const d = K[0].length
  const weights = Q.map((q, i) => softmax(K.map((k, j) =>
    causal && j > i ? -Infinity                      // no peeking at the future
      : k.reduce((sum, v, c) => sum + v * q[c], 0) / Math.sqrt(d))))
  const outputs = weights.map((row) => V[0].map((_, c) => row.reduce((sum, w, j) => sum + w * V[j][c], 0)))
  return [outputs, weights]
}
```

With the mask, the first position sees only itself, so its output is its own value.

## Common mistakes

1. **Softmax along the wrong direction.** For each query, the weights over all keys must sum to 1.
2. **Masking after softmax.** The remaining weights no longer sum to 1.
3. **Forgetting to mask padding tokens.**
4. **Overflow in the exponential.** Subtract the maximum first; the result is the same and safe.

# Beyond {#beyond level=6}

## Origins

In 2014 Bahdanau and others added attention to a translation model, so that while producing each word it could look back at different places in the source. It still used a [[recurrent-neural-network|recurrent network]]. The 2017 paper removed the recurrence and kept only the attention.

## Three forms

| Form | Can see | Typical use |
| --- | --- | --- |
| Encoder only, such as [[bert|BERT]] | Text on both sides | Classification, vectors for search |
| Decoder only, such as [[gpt|GPT]] | Earlier text only | Language models that generate text |
| Encoder and decoder | The whole source and the output so far | Translation |

## Fluent does not mean correct

A language model learns what kind of text usually comes next, and may write something confident but wrong. Important facts still need checking.

## What to read next

- [[backpropagation|Backpropagation]]: how these matrices are learned.
- [[gpt|GPT and large language models]]: how it generates text.
- [[vision-transformer|Vision Transformers]]: the same method applied to images.
