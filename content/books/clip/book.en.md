---
id: clip
summary: "CLIP is trained on 400 million image-text pairs from the internet. Afterwards it can classify images from the category names alone, with no extra labelled data."
coreIdea: "Place an image close to the text that describes it in one shared space, and far from other texts."
tags: ["CLIP","contrastive learning","multimodal","zero-shot classification"]
metadata:
  constraints: ["Weak at counting and spatial relations","Results depend on how the text is phrased","Carries the biases of internet data"]
  applications: ["Searching images by text","Zero-shot classification","Guiding image generation","Image input for image-text models"]
relationships:
  transformer: { note: "The text encoder is a Transformer" }
  vision-transformer: { note: "A common image encoder" }
  word-embedding: { note: "Also expresses similar meaning as distance" }
  diffusion-model: { note: "Turns a text prompt into a condition for generation" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A traditional image classifier knows only the categories listed in training. Adding one means labelling and training again.

**CLIP** (OpenAI, 2021) learns instead from images and captions already on the internet. It turns both into vectors, with matching pairs close together:

```mermaid
flowchart LR
  I["Photo of a cat"] --> IE["Image encoder"]
  T["'a photo of a cat'"] --> TE["Text encoder"]
  IE --> S["One vector space"]
  TE --> S
```

## Classifying without training

To tell whether a photo shows a cat or a dog, prepare two sentences:

- "a photo of a cat"
- "a photo of a dog"

Whichever sentence is closer to the image's vector is the answer. This is **zero-shot classification**: the model has seen no labelled examples for the task.

# Intuition {#intuition level=2}

## A matching game

Five photos and five caption cards lie on a table, and you must pair them up. You need not name the photos, only decide which card fits best.

CLIP plays with 32,768 photos and 32,768 cards at a time. Captions of the other photos naturally serve as wrong answers, with nothing extra to prepare.

## Why not have the model write the caption?

One photo can be described in many ways: "a dog", "a golden retriever in the park", "my furry friend". Demanding the exact words is too hard and unnecessary. Asking only whether they match is far easier, and the paper found it learns more efficiently.

# How It Works {#how-it-works level=3}

## Two encoders

- **Image encoder**: a [[residual-network|ResNet]] or [[vision-transformer|ViT]].
- **Text encoder**: a [[transformer|Transformer]].

Both outputs are projected to the same length and scaled to length 1, so their dot product equals the cosine similarity.

## Contrastive learning

A batch of $N$ pairs gives $N \times N$ similarities:

| | Text 1 | Text 2 | Text 3 |
| --- | :-: | :-: | :-: |
| **Image 1** | ✔ large | small | small |
| **Image 2** | small | ✔ large | small |
| **Image 3** | small | small | ✔ large |

Each row asks "which text belongs to this image?" and each column "which image belongs to this text?". The cross-entropies of both directions are averaged:

$$
L = \frac{1}{2N} \sum_{i=1}^{N} \left( -\log \frac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ij}/\tau}} - \log \frac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ji}/\tau}} \right)
$$

$\tau$ is the **temperature**, learned by the model from an initial value of 0.07.

## What the temperature does

For two perfect pairs (1 with itself, 0 with the other), the loss is 0.313 at $\tau = 1$ and almost 0 at $\tau = 0.07$. Similarities lie only between −1 and 1, so without scaling even a perfect match looks uncertain.

# Deep Dive {#deep-dive level=4}

## Zero-shot results

Without seeing any training examples, the best CLIP model reaches 76.2% accuracy on ImageNet, matching the original ResNet-50 trained on 1.28 million labelled images.

The wording of the prompt matters. "crane" alone may be a bird or a machine; "a photo of a crane, a type of bird" is much clearer.

## It learns association, not understanding

| Good at | Weak at |
| --- | --- |
| Common objects, scenes, styles | Counting |
| Prominent text in images | Who is on the left or right |
| Familiar objects in a new art style | Specialist fields such as medical images |

Text inside an image also sways it: a note naming something else, stuck on an apple, may be enough to mislead it.

## Why such large batches?

A larger $N$ means more wrong options, harder questions and finer distinctions. The price is memory. Also, if a batch contains two similar images, each other's caption would fit too, yet it is treated as wrong.

# Implementation {#implementation level=5}

## Contrastive loss and zero-shot classification

The inputs are vectors already computed, with the $i$-th on each side forming a pair:

```python
import math

def normalize(v):
    length = math.sqrt(sum(x * x for x in v))
    return [x / length for x in v]

def similarities(images, texts):
    images, texts = [normalize(v) for v in images], [normalize(v) for v in texts]
    return [[sum(a * b for a, b in zip(i, t)) for t in texts] for i in images]

def loss(images, texts, temperature=0.07):
    s = similarities(images, texts)
    def one_way(rows):
        total = 0.0
        for i, row in enumerate(rows):
            z = [x / temperature for x in row]
            top = max(z)
            total += math.log(sum(math.exp(x - top) for x in z)) + top - z[i]
        return total / len(rows)
    return (one_way(s) + one_way(list(zip(*s)))) / 2      # image to text, text to image

def classify(image, texts):
    row = similarities([image], texts)[0]
    return row.index(max(row))
```

```javascript
const normalize = (v) => v.map((x) => x / Math.hypot(...v))

function similarities(images, texts) {
  const b = texts.map(normalize)
  return images.map(normalize).map((i) => b.map((t) => i.reduce((sum, x, k) => sum + x * t[k], 0)))
}

function loss(images, texts, temperature = 0.07) {
  const s = similarities(images, texts)
  const oneWay = (rows) => rows.reduce((total, row, i) => {
    const z = row.map((x) => x / temperature), top = Math.max(...z)
    return total + Math.log(z.reduce((sum, x) => sum + Math.exp(x - top), 0)) + top - z[i]
  }, 0) / rows.length
  const columns = s[0].map((_, j) => s.map((row) => row[j]))
  return (oneWay(s) + oneWay(columns)) / 2                // image to text, text to image
}

function classify(image, texts) {
  const [row] = similarities([image], texts)
  return row.indexOf(Math.max(...row))
}
```

## Common mistakes

1. **Forgetting to scale vectors to length 1.** Similarity then depends on length.
2. **Computing the loss in one direction only.** The original uses both.
3. **Writing a category as a single word.** Placing it in a sentence is usually more accurate.

# Beyond {#beyond level=6}

## Impact

CLIP made "describe the image in words" a general interface. It can search images and turn text prompts into conditions for [[diffusion-model|diffusion models]]. Many language models that can see also use image encoders trained in a similar way.

## What to read next

- [[diffusion-model|Diffusion models]]: from text to images.
- [[gpt|GPT and large language models]]: from text to text.
