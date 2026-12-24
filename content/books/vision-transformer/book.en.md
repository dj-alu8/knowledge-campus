---
id: vision-transformer
summary: "ViT showed that images can be classified well without convolutions, given enough training data. How patches become tokens, how it compares with CNNs, and what resolution costs."
coreIdea: "Cut an image into small squares, treat each as a word, and hand them to the same Transformer used for text."
tags: ["ViT","patches","image classification","inductive bias"]
metadata:
  constraints: ["Falls behind CNNs when data is limited","Work grows with the square of the number of patches","The original yields features at a single scale only"]
  applications: ["Image classification","The image side of image-text models","Backbone for segmentation and detection"]
relationships:
  transformer: { note: "Uses the encoder almost unchanged" }
  convolutional-neural-network: { note: "Builds in locality and translation, an advantage with little data" }
  bert: { note: "Borrows the [CLS] token" }
  clip: { note: "Serves as the image encoder" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The [[transformer|Transformer]] was made for a string of words. The idea of **ViT** is to turn an image into a string of "words" too.

```mermaid
flowchart LR
  A["Image"] --> B["Cut into patches"]
  B --> C["Flatten and project"]
  C --> D["Add positions"]
  D --> E["Transformer encoder"]
  E --> F["Class"]
```

A 224 × 224 image cut into 16 × 16 patches gives $14 \times 14 = 196$ of them. The paper is titled "An Image is Worth 16x16 Words".

## How it differs from convolution

A [[convolutional-neural-network|convolutional network]] looks at a small area at a time and widens its view layer by layer. In ViT any patch can refer to every other patch from the first layer.

## It needs enough data

Trained on 1.3 million images it does slightly worse than a ResNet of similar size; pre-trained on 14 to 300 million it matches or beats them.

# Intuition {#intuition level=2}

## A jigsaw puzzle

Cut a photo into 196 pieces and number the backs. ViT looks at all of them and works out which belong together, such as a cat's ear at the top left and its face in the middle.

The numbers matter: without them, a shuffled puzzle looks no different to the model.

## The good and bad of assumptions

A CNN believes two things from the start:

1. Neighbouring pixels are more closely related.
2. A cat is a cat whether on the left or the right.

This is called **inductive bias**. With little data such sound common sense helps a lot. ViT assumes almost nothing and must learn it from data, so it needs more examples; in return it is not bound by these assumptions.

# How It Works {#how-it-works level=3}

## From image to tokens

1. **Cut**: split an $H \times W$ image into $P \times P$ patches, $N = HW / P^2$ in all.
2. **Flatten**: each has $P^2 \times 3$ numbers, 768 when $P = 16$.
3. **Project**: multiply by one shared matrix to get vectors of fixed length.
4. Put a learnable `[class]` token in front, like the `[CLS]` of [[bert|BERT]].
5. Add a learnable **position vector** at each place.

The result goes through a standard Transformer encoder, and the output of `[class]` is used to classify.

## A worked example

A 4 × 4 image with $P = 2$:

| Patch | Content |
| :-: | --- |
| 1 | 1, 2, 5, 6 |
| 2 | 3, 4, 7, 8 |
| 3 | 9, 10, 13, 14 |
| 4 | 11, 12, 15, 16 |

The image is filled with 1 to 16, left to right and top to bottom.

## Moving to a higher resolution

With the same patch size, there are more patches:

| Image | Patches | With [class] | Attention comparisons |
| :-: | :-: | :-: | :-: |
| 224 | 196 | 197 | about 39,000 |
| 384 | 576 | 577 | about 333,000 |

The side grows 1.7 times and the comparisons about 8.6 times. The original position vectors no longer suffice, so new ones are interpolated.

# Deep Dive {#deep-dive level=4}

## Model sizes

| Model | Layers | Vector length | Attention heads | Parameters |
| --- | :-: | :-: | :-: | :-: |
| ViT-Base | 12 | 768 | 12 | 86 million |
| ViT-Large | 24 | 1024 | 16 | 307 million |
| ViT-Huge | 32 | 1280 | 16 | 632 million |

"ViT-L/16" means Large with patches 16 pixels wide. Smaller patches are finer and more expensive.

## Cutting patches is a convolution

Steps 1 to 3 equal a convolution of size $P$ with stride $P$, and many implementations are written that way. Whether there is "no convolution at all" depends on the definition; the point is that none is used afterwards.

## It learned neighbourhood by itself

Looking at the learned position vectors, the paper found that nearby patches have similar ones, with links along rows and columns too. From one-dimensional numbering the model discovered the two-dimensional structure.

## Compared with CNNs

| | CNN | ViT |
| --- | --- | --- |
| View in the first layer | Local | The whole image |
| Built-in assumptions | Locality, translation | Very few |
| With little data | Better | Worse |
| Higher resolution | Grows roughly with pixels | Grows with the square of patches |

# Implementation {#implementation level=5}

## Cutting patches

The image is a two-dimensional array (one channel), and the flattened content of each patch is returned; `tokens` gives the length fed into the model:

```python
def patches(image, size):
    height, width = len(image), len(image[0])
    if height % size or width % size:
        raise ValueError("sides must be divisible by the patch size")
    return [[image[r][c] for r in range(top, top + size) for c in range(left, left + size)]
            for top in range(0, height, size) for left in range(0, width, size)]

def tokens(side, size):
    return (side // size) ** 2 + 1                        # plus [class]
```

```javascript
function patches(image, size) {
  const height = image.length, width = image[0].length
  if (height % size || width % size) throw new Error('sides must be divisible by the patch size')
  const out = []
  for (let top = 0; top < height; top += size) {
    for (let left = 0; left < width; left += size) {
      out.push(image.slice(top, top + size).flatMap((row) => row.slice(left, left + size)))
    }
  }
  return out
}

function tokens(side, size) {
  return Math.floor(side / size) ** 2 + 1                 // plus [class]
}
```

## Common mistakes

1. **Forgetting the position vectors.** The model cannot tell where a patch is.
2. **An image side not divisible by the patch size.** Resize or crop first.
3. **Training from scratch on a small dataset.** Start from pre-trained weights and fine-tune.

# Beyond {#beyond level=6}

## Impact

One architecture for both text and images makes the two easy to combine. [[clip|CLIP]] uses it as an image encoder, and [[diffusion-model|diffusion models]] gained versions that replace convolutions with patches and a Transformer (DiT).

## What to read next

- [[clip|CLIP]]: images and text in one shared space.
- [[residual-network|Residual networks]]: the main point of comparison in the ViT paper.
