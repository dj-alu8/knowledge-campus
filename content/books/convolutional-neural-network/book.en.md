---
id: convolutional-neural-network
summary: "Convolution lets a network handle images with few parameters: look only nearby, and share everywhere. Edges come first, then shapes and objects."
coreIdea: "Sweep one small magnifying glass over the whole image, looking for the same pattern everywhere."
tags: ["convolution","pooling","image recognition","receptive field"]
metadata:
  constraints: ["No built-in resistance to rotation or scaling","Many layers are needed to see the whole image","May rely on background or texture rather than the object"]
  applications: ["Image classification and object detection","Medical imaging","Handwriting recognition","Analysis of audio spectrograms"]
relationships:
  neural-network: { note: "A convolutional layer is a special kind of layer" }
  backpropagation: { note: "Shared weights add up the gradients of all positions" }
  vision-transformer: { note: "Cuts images into patches for a Transformer" }
  residual-network: { note: "Shortcuts allow much deeper networks" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A **convolutional layer** has a set of tiny **filters**, say 3×3. Place a filter at the top left of the image, multiply matching positions, add them up and get one number. Move right by one and repeat until the whole image is covered. The result is a **feature map**: the larger the number, the more that place looks like the pattern the filter seeks.

## A simple example

An image that is dark (0) on the left and bright (1) on the right, with a filter that seeks vertical edges from dark to bright:

| Image (all rows alike) | Filter (all rows alike) | Feature map (all rows alike) |
| :-: | :-: | :-: |
| 0 0 1 1 1 | −1 0 1 | 3 3 0 |

The feature map gives 3 where the edge is and 0 where the image is evenly bright.

The numbers in the filter are not designed by people; they are learned like any other weights.

## Overall structure

Convolution → ReLU → pooling, repeated several times, with final layers deciding the class.

# Intuition {#intuition level=2}

## An everyday analogy

To find a cat in a large street photo, you do not memorize "row 3, column 27 is an ear". You know what a pointed ear looks like and let your eyes sweep over everything. Whether the cat is left or right, the standard is the same.

## Two key ideas

- **Local connections**: judging an edge needs only nearby pixels, not the whole image.
- **Weight sharing**: a filter useful in the top left is useful in the bottom right, so one set serves the entire image.

The effect is dramatic. For a 32×32 colour image producing 16 outputs of the same size:

| Approach | Parameters |
| --- | ---: |
| Fully connected | 50,348,032 |
| 16 filters of 3×3 | **448** |

# How It Works {#how-it-works level=3}

## How large is the output?

With input side $n$, filter $k$, zero padding $p$ and stride $s$:

$$
\left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1
$$

| $n$ | $k$ | $p$ | $s$ | Output |
| :-: | :-: | :-: | :-: | :-: |
| 5 | 3 | 0 | 1 | 3 |
| 32 | 3 | 1 | 1 | 32 (unchanged) |
| 32 | 5 | 0 | 1 | 28 |
| 224 | 7 | 3 | 2 | 112 |

## Colour images and many filters

A colour image has red, green and blue channels, so a 3×3 filter is really 3×3×3 plus one bias. Sixteen filters have $16 \times (27 + 1) = 448$ parameters and give 16 feature maps, which become the input channels of the next layer.

## Pooling

2×2 **max pooling** keeps the largest of every four cells and halves the side. It reduces computation and keeps the result the same when a feature shifts slightly:

| Input | | | | Output | |
| :-: | :-: | :-: | :-: | :-: | :-: |
| **7** | 2 | 1 | 0 | 7 | 5 |
| 3 | 1 | **5** | 4 | | |
| 0 | 6 | 2 | **8** | 9 | 8 |
| **9** | 1 | 3 | 3 | | |

# Deep Dive {#deep-dive level=4}

## Receptive field: how far can it see?

One 3×3 convolution sees 3×3. Stack another and each cell of the second layer sees 3×3 of the first, which is 5×5 of the original. Three layers see 7×7.

| Approach | Receptive field | Weights per pair of channels |
| --- | :-: | :-: |
| One 7×7 | 7×7 | 49 |
| Three 3×3 | 7×7 | 27 |

Stacking small filters needs fewer parameters and adds two more nonlinear bends.

## Equivariance and invariance

Shift the image right by 2 and the feature map shifts right by 2, which is **translation equivariance** (away from borders, with stride 1). Pooling and final aggregation then make the classification **roughly invariant** to position. Rotation and scaling have no such property and are usually handled by data augmentation.

## It is really cross-correlation

Mathematical convolution first flips the filter by 180 degrees, which deep learning usually skips. Since filters are learned, flipping only rearranges them and makes no difference.

## What does it learn?

In trained networks, early layers often show edges and colours, while later ones respond to textures, partial shapes and objects. It may also learn shortcuts, such as recognizing a cow by the grass and failing when the cow is on a beach.

# Implementation {#implementation level=5}

## Convolution and pooling

```python
def convolve(image, kernel, stride=1, padding=0):
    size = len(image[0]) + 2 * padding
    blank = [[0] * size for _ in range(padding)]
    padded = blank + [[0] * padding + list(row) + [0] * padding for row in image] + blank
    k = len(kernel)
    return [[sum(kernel[i][j] * padded[r + i][c + j] for i in range(k) for j in range(k))
             for c in range(0, size - k + 1, stride)]
            for r in range(0, len(padded) - k + 1, stride)]

def max_pool(image, size=2):
    return [[max(image[r + i][c + j] for i in range(size) for j in range(size))
             for c in range(0, len(image[0]) - size + 1, size)]
            for r in range(0, len(image) - size + 1, size)]

def output_size(n, k, p=0, s=1):
    return (n + 2 * p - k) // s + 1
```

```javascript
function convolve(image, kernel, stride = 1, padding = 0) {
  const at = (r, c) => image[r - padding]?.[c - padding] ?? 0       // outside the image counts as 0
  const k = kernel.length
  const rows = outputSize(image.length, k, padding, stride)
  const cols = outputSize(image[0].length, k, padding, stride)
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    let sum = 0
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) sum += kernel[i][j] * at(r * stride + i, c * stride + j)
    }
    return sum
  }))
}

function maxPool(image, size = 2) {
  const half = (n) => Math.floor(n / size)
  return Array.from({ length: half(image.length) }, (_, r) => Array.from({ length: half(image[0].length) }, (_, c) =>
    Math.max(...image.slice(r * size, (r + 1) * size).flatMap((row) => row.slice(c * size, (c + 1) * size)))))
}

function outputSize(n, k, p = 0, s = 1) {
  return Math.floor((n + 2 * p - k) / s) + 1
}
```

## Common mistakes

1. **Getting sizes wrong.** Compute the actual feature map size before connecting to a fully connected layer.
2. **Different channel order.** Some libraries use height, width, channels; others channels, height, width.
3. **Different preprocessing in training and use.** For instance dividing pixels by 255 in only one of them.
4. **Shrinking too early.** Information about small objects vanishes in the first layers.

# Beyond {#beyond level=6}

## Milestones

- **LeNet-5** (1998): used by LeCun and others to recognize handwritten characters, it established the alternation of convolution and shrinking.
- **AlexNet** (2012): reached a top-5 error of 15.3% in the ImageNet competition, against 26.2% for second place. It used ReLU, dropout and GPUs, and set off the deep learning boom.
- Later [[residual-network|residual networks]] used shortcut connections to make networks of a hundred layers and more trainable.

## Comparison

| | Fully connected | Convolutional | [[transformer|Transformer]] |
| --- | --- | --- | --- |
| Built-in assumptions | None | Nearby pixels are related, patterns do not depend on position | Few; position must be added |
| Data needed | A great deal for images | Less | Usually more |
| Sees the whole image | In one layer | After many layers | In one layer |

## What to read next

- [[backpropagation|Backpropagation]]: how filters are learned.
- [[residual-network|Residual networks]]: how to train over a hundred layers.
- [[vision-transformer|Vision Transformers]]: doing without convolutions.
- [[overfitting|Overfitting]]: why data augmentation is used.
