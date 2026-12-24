---
id: gpt
summary: "GPT is a decoder-only Transformer. How it is trained and generates text, what temperature and top-k do, scaling laws, and how a text continuer becomes an assistant that follows instructions."
coreIdea: "It does one thing: guess the next token from the text so far, append it, and repeat."
tags: ["GPT","large language model","autoregressive","sampling temperature","RLHF"]
metadata:
  constraints: ["May state wrong things confidently","Knows only its training data and the current input","Expensive to train and run"]
  applications: ["Conversational assistants","Writing and summarizing","Writing code","Translation"]
relationships:
  transformer: { note: "Built from Transformers with a causal mask" }
  word-embedding: { note: "The first layer turns tokens into vectors" }
  bert: { note: "Reads both sides and excels at understanding" }
  mixture-of-experts: { note: "Many large models grow this way" }
  state-space-model: { note: "Replaces attention with a state of fixed size" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A phone keyboard guesses your next word. **GPT** does the same, but it has read an enormous amount of text and can refer back to thousands of tokens or more.

```mermaid
flowchart LR
  A["Text so far"] --> B["GPT"]
  B --> C["Probability of each token"]
  C --> D["Pick one"]
  D -->|"append"| A
```

GPT stands for Generative Pre-trained Transformer. GPT-3, from 2020, has 175 billion parameters.

## Why is guessing the next word enough?

To guess well it must learn a great deal:

- "The capital of France is" → needs knowledge.
- "3 + 4 =" → needs arithmetic.
- "She opened the fridge and found the milk" → needs common sense.

## How does it know when to stop?

There is a special "end" token. When the model picks it, it stops.

# Intuition {#intuition level=2}

## A word chain

Imagine a game in which you say one word at a time and cannot take it back. You choose the best one given **everything** said so far.

GPT writes an article by repeating this hundreds of times. It has no full draft in advance, so an early wrong choice often leads the rest astray.

## Temperature: cautious or bold

The model gives a probability for each candidate; how to pick is up to you:

| Setting | Effect |
| --- | --- |
| Temperature near 0 | Almost always the top choice: stable but dull |
| Temperature 1 | Draw from the original probabilities |
| Higher temperature | Rare words appear more often: varied but prone to wander |

## Tokens are not words

Text is first cut into **tokens**: a common word is one token, a rare word several. That is why counting the letters in a word is hard for the model: it sees numbered pieces, not letters.

# How It Works {#how-it-works level=3}

## Training

Shift the text by one place and you have the answers; no manual labels are needed:

| Input | the | cat | sat |
| --- | :-: | :-: | :-: |
| Answer | cat | sat | on |

A **causal mask** lets each position see only its left, so every position in a text can be trained **at the same time**. The goal is a high probability for the correct answer:

$$
L = -\frac{1}{n} \sum_{t=1}^{n} \log P(x_{t+1} \mid x_1, \dots, x_t)
$$

## Generating

1. Feed the text so far into the model to get a score $z$ for every token.
2. Divide by the temperature $T$ and apply softmax: $p_i = \dfrac{e^{z_i / T}}{\sum_j e^{z_j / T}}$.
3. Optionally keep only the top $k$ (top-k), to avoid drawing absurd words.
4. Draw one, append it and return to step 1.

With scores 2, 1 and 0:

| | First | Second | Third |
| --- | :-: | :-: | :-: |
| $T = 1$ | 66.5% | 24.5% | 9.0% |
| $T = 0.5$ | 86.7% | 11.7% | 1.6% |
| $T = 1$, top 2 only | 73.1% | 26.9% | 0 |

The interactive demo below takes a text you enter through training, probabilities and sampling. It looks only at the previous word, the smallest possible language model; GPT differs in reading all the earlier text with a Transformer.

# Deep Dive {#deep-dive level=4}

## Is bigger better? Scaling laws

In 2020 Kaplan and others found that as model size, data and computation grow, the error falls smoothly along a **power law**, so results can be estimated before training.

In 2022 the Chinchilla study went further: with a fixed amount of computation, model size and data should **grow in equal proportion**. Their 70-billion-parameter model, trained on 1.4 trillion tokens, beat a 280-billion-parameter model that used the same computation. Chasing parameters alone is a poor bargain.

## New tasks without retraining

The main point of the GPT-3 paper is **few-shot prompting**: write a few examples in the input and the model follows them, with no change to its weights.

```text
sea otter => loutre de mer
cheese => fromage
mint =>
```

## From continuing text to assisting

A model that only continues text may answer a question with more questions. InstructGPT (2022) proceeds as follows:

```mermaid
flowchart TD
  A["Pre-training: next token"] --> B["Fine-tune on answers written by people"]
  B --> C["People rank several answers"]
  C --> D["Train a model that predicts the preference"]
  D --> E["Use reinforcement learning to score higher"]
```

Training on human preferences is called **RLHF**. In the paper, raters preferred the 1.3-billion-parameter InstructGPT to the 175-billion-parameter GPT-3.

## Why does it get things wrong?

The training goal is "like real text", not "correct". For things it does not know, a fluent wrong answer can still receive a high probability, often called a **hallucination**. Important content needs checking.

## The cost of generating

Each new token needs the keys and values of all earlier tokens. Implementations store them (a **KV cache**) to avoid recomputing, at the price of memory that grows with length.

# Implementation {#implementation level=5}

## The smallest language model

Here only the previous word is used for prediction, with counting in place of a neural network. The probability and sampling parts are the same as in large models:

```python
import math

def train(text):
    """Count what follows each word"""
    words, counts = text.split(), {}
    for a, b in zip(words, words[1:]):
        row = counts.setdefault(a, {})
        row[b] = row.get(b, 0) + 1
    return counts

def probabilities(scores, temperature=1.0, top_k=None):
    limit = sorted(scores, reverse=True)[(top_k or len(scores)) - 1]
    kept = [s if s >= limit else -math.inf for s in scores]   # top-k: the rest cannot be chosen
    top = max(kept)
    exps = [math.exp((s - top) / temperature) for s in kept]
    return [e / sum(exps) for e in exps]

def generate(counts, word, length, draw=None, temperature=1.0):
    out = [word]
    while len(out) < length and out[-1] in counts:
        row = counts[out[-1]]
        p = probabilities([math.log(c) for c in row.values()], temperature)
        if draw is None:
            pick = p.index(max(p))                            # always the top choice
        else:
            r, pick = draw(), 0
            while pick < len(p) - 1 and r >= p[pick]:
                r -= p[pick]
                pick += 1
        out.append(list(row)[pick])
    return " ".join(out)
```

```javascript
// count what follows each word
function train(text) {
  const words = text.split(' '), counts = new Map()
  for (let i = 0; i + 1 < words.length; i++) {
    if (!counts.has(words[i])) counts.set(words[i], new Map())
    const row = counts.get(words[i])
    row.set(words[i + 1], (row.get(words[i + 1]) ?? 0) + 1)
  }
  return counts
}

function probabilities(scores, temperature = 1, topK = scores.length) {
  const limit = [...scores].sort((a, b) => b - a)[topK - 1]
  const kept = scores.map((s) => (s >= limit ? s : -Infinity))  // top-k: the rest cannot be chosen
  const top = Math.max(...kept)
  const exps = kept.map((s) => Math.exp((s - top) / temperature))
  const total = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / total)
}

function generate(counts, word, length, draw = null, temperature = 1) {
  const out = [word]
  while (out.length < length && counts.has(out.at(-1))) {
    const row = counts.get(out.at(-1))
    const p = probabilities([...row.values()].map(Math.log), temperature)
    let pick = p.indexOf(Math.max(...p))                      // always the top choice
    if (draw) {
      let r = draw()
      for (pick = 0; pick < p.length - 1 && r >= p[pick]; pick++) r -= p[pick]
    }
    out.push([...row.keys()][pick])
  }
  return out.join(' ')
}
```

`draw` is a function returning random numbers from 0 to 1; without it the top choice always wins.

## Common mistakes

1. **Dividing by a temperature of 0.** Pick the highest score directly instead.
2. **Applying top-k after sampling.** Remove candidates first, then normalize again.
3. **Believing temperature 0 is more accurate.** It is only more repeatable.
4. **Believing the model remembers the last conversation.** It sees only the current input.

# Beyond {#beyond level=6}

## Timeline

- 2017: the [[transformer|Transformer]] is published.
- 2020: GPT-3 shows that scale brings learning from a few examples.
- 2022: InstructGPT uses human feedback to make models follow instructions, and Chinchilla re-estimates the balance of size and data.

Many large language models from various companies have followed. They change quickly, so rely on official information.

## What to read next

- More parameters without more work per step: [[mixture-of-experts|mixture of experts]].
- An approach without attention: [[state-space-model|state space models and Mamba]].
- Images and text together: [[clip|CLIP]].
