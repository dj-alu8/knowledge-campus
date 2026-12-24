---
id: bert
summary: "BERT is an encoder-only Transformer. It is pre-trained on fill-in-the-blank tasks over large amounts of unlabelled text, then fine-tuned with a little labelled data for classification, question answering and search."
coreIdea: "Hide a few words in a sentence and let the model guess them from both sides; in doing so it learns to understand language."
tags: ["BERT","encoder","masked language model","pre-training","fine-tuning"]
metadata:
  constraints: ["Not suited to generating text","The original handles at most 512 tokens at once","Simply averaging its outputs gives weak sentence vectors, which usually need extra training"]
  applications: ["Text classification","Question answering and extraction","Search ranking","Sentence vectors"]
relationships:
  transformer: { note: "Built from the Transformer's encoder" }
  word-embedding: { note: "Gives the same word different vectors in different sentences" }
  gpt: { note: "Sees only earlier text and excels at generating" }
  overfitting: { note: "Pre-training makes little labelled data enough" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Fill in the blank: "I deposited money at the ____ and picked up a debit card."

You can answer "bank" because you read **both sides**. **BERT** is a model that learned language through billions of such exercises.

BERT stands for Bidirectional Encoder Representations from Transformers and was introduced by Google researchers in 2018.

## Two stages

| Stage | Data | Goal |
| --- | --- | --- |
| Pre-training | Lots of unlabelled text | Learn the general patterns of language |
| Fine-tuning | A few labelled examples | Learn one task, such as judging reviews |

Pre-training is done once, and many tasks can start from it.

## It is not a chat model

BERT is good at **understanding**: it produces vectors for a sentence or each word, used to classify, compare or tag. For generating text, see [[gpt|GPT]].

# Intuition {#intuition level=2}

## What if you see only one side?

- Left only: "I'd like a hot ____" could be tea, coffee or soup.
- Both sides: "I'd like a hot ____ with extra foam" is most likely coffee.

The clue on the right is often decisive. A model that generates text must hide the right side, because it is the answer not yet written. When understanding text that is **already complete**, there is no reason not to look.

## One word, different vectors

[[word-embedding|Word embeddings]] give "apple" one fixed vector. BERT lets every word attend to the whole sentence:

- "**Apple** announced a new phone" → close to companies.
- "Peel the **apple** before eating" → close to fruit.

# How It Works {#how-it-works level=3}

## What the input looks like

```text
[CLS] my dog is cute [SEP] he likes playing [SEP]
```

- `[CLS]` comes first, and its output represents the whole text for classification.
- `[SEP]` separates two sentences.

Word vectors, position vectors and a "which sentence" vector are added together and passed through layers of [[transformer|Transformer]] encoder with no causal mask.

## Task one: masked language model

Choose 15% of the tokens at random for the model to predict. Of those chosen:

| Probability | Replaced by | Example: my dog is hairy |
| :-: | --- | --- |
| 80% | `[MASK]` | my dog is `[MASK]` |
| 10% | A random word | my dog is apple |
| 10% | Unchanged | my dog is hairy |

## Why not replace them all with [MASK]?

In real use a sentence contains no `[MASK]`. If the model only had to think when it saw one, it might learn ordinary words carelessly. Mixing in random and original words forces it to take every position seriously.

## Task two: next sentence prediction

Given two sentences, decide whether the second really follows the first. The later RoBERTa study found that dropping this task does no harm.

## Fine-tuning

Add one classifier layer on the output of `[CLS]` and continue training **the whole model** on labelled data, with a very small learning rate.

# Deep Dive {#deep-dive level=4}

## Model sizes

| | Layers | Vector length | Attention heads | Parameters |
| --- | :-: | :-: | :-: | :-: |
| BERT Base | 12 | 768 | 12 | 110 million |
| BERT Large | 24 | 1024 | 16 | 340 million |

On release, Large set the best results of the time on 11 language tasks.

## Why not simply show both sides?

Without masking, a word being predicted could "see itself" indirectly through other positions, and copying the answer would be enough. Masking lets bidirectional reading and learning coexist.

## Training matters more than expected

RoBERTa (2019) used the same architecture with more data, larger batches, longer training and masks chosen afresh each time, and scored clearly higher. Its conclusion: the original BERT was **undertrained**.

## Compared with GPT

| | BERT | GPT |
| --- | --- | --- |
| Can see | Both sides | Left side only |
| Exercise | Fill in the blank | Continue with the next word |
| Good at | Classifying, searching, tagging | Generating text, conversation |
| Passes per text | One | One per generated token |

# Implementation {#implementation level=5}

## Masking, and why both sides help

`mask_tokens` implements the 80/10/10 rule, with `draw` a function returning random numbers from 0 to 1. `fill` imitates the exercise by counting, so you can compare one side with two:

```python
from collections import Counter

def mask_tokens(tokens, vocabulary, draw):
    """Return (input, {position: original} to predict)"""
    out, targets = list(tokens), {}
    for i, token in enumerate(tokens):
        if draw() >= 0.15:                                # choose only 15%
            continue
        targets[i] = token
        r = draw()
        if r < 0.8:
            out[i] = "[MASK]"
        elif r < 0.9:
            out[i] = vocabulary[int(draw() * len(vocabulary))]
    return out, targets

def fill(corpus, left, right=None):
    """Most common word in between; left side only if right is None"""
    seen = Counter()
    for sentence in corpus:
        words = sentence.split() + [""]
        for a, word, b in zip(words, words[1:], words[2:]):
            if a == left and right in (None, b):
                seen[word] += 1
    return seen.most_common(1)[0][0] if seen else None
```

```javascript
// return [input, {position: original} to predict]
function maskTokens(tokens, vocabulary, draw) {
  const targets = {}
  const out = tokens.map((token, i) => {
    if (draw() >= 0.15) return token                      // choose only 15%
    targets[i] = token
    const r = draw()
    if (r < 0.8) return '[MASK]'
    return r < 0.9 ? vocabulary[Math.floor(draw() * vocabulary.length)] : token
  })
  return [out, targets]
}

// most common word in between; left side only without right
function fill(corpus, left, right = null) {
  const seen = new Map()
  for (const sentence of corpus) {
    const words = [...sentence.split(' '), '']
    for (let i = 0; i + 2 < words.length; i++) {
      if (words[i] === left && (right === null || words[i + 2] === right)) seen.set(words[i + 1], (seen.get(words[i + 1]) ?? 0) + 1)
    }
  }
  return [...seen].reduce((best, x) => (best && best[1] >= x[1] ? best : x), null)?.[0] ?? null
}
```

`fill` is a counting method for illustration, not a neural network.

## Common mistakes

1. **Computing the loss at every position.** Only the chosen positions count.
2. **Fine-tuning with a large learning rate.** It destroys what pre-training learned.
3. **Splitting text differently from pre-training.** The token numbers no longer match and the results are meaningless.

# Beyond {#beyond level=6}

## Impact

BERT made "pre-train on lots of text, then fine-tune for the task" standard practice. Encoders of this kind are still common for search, classification and sentence vectors, because they are small, fast and process a whole text in one pass.

## What to read next

- The other path, which sees only earlier text: [[gpt|GPT and large language models]].
- Replacing sentences with images: the [[vision-transformer|Vision Transformer]], which also borrows `[CLS]`.
