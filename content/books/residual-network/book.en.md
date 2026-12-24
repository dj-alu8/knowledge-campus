---
id: residual-network
summary: "Making a network deeper can make it harder to train. Residual connections let the input skip a few layers and be added back, so networks with over a hundred layers can be trained. Almost every deep model uses them today."
coreIdea: "A layer need not redo the whole output; it learns only how much to change its input, then adds that back."
tags: ["ResNet","residual connection","shortcut","deep networks"]
metadata:
  constraints: ["Both sides of the addition must have the same shape","Extra depth brings diminishing returns","Work still grows with the number of layers"]
  applications: ["Image classification and detection","Every Transformer block","Denoising networks in diffusion models"]
relationships:
  convolutional-neural-network: { note: "The original is built from convolution layers" }
  backpropagation: { note: "The point is how gradients get through" }
  transformer: { note: "Every sublayer has a residual connection" }
  recurrent-neural-network: { note: "LSTM also preserves information by addition" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

In theory a deeper network is more powerful. Yet experiments in 2015 found a 56-layer network did worse than a 20-layer one even on the **training data**.

The fix in a **residual network** is simple: add the input directly to the output a few layers later.

```mermaid
flowchart LR
  X["x"] --> A["Convolution"]
  A --> B["Convolution"]
  B --> P(("+"))
  X -->|"shortcut"| P
  P --> Y["F(x) + x"]
```

The layers in between need only learn $F(x)$, **the difference between input and target**, called the residual.

## Why does it help?

If some layers are not useful, setting $F(x) = 0$ makes the output equal the input, so at least nothing gets worse.

This allowed training networks with 152 layers, which won the 2015 ImageNet classification competition.

# Intuition {#intuition level=2}

## Editing a draft

Ask one person to rewrite a whole article, pass it on for another rewrite, and after 50 people little of it survives.

Instead, each person gets the draft and only **marks changes** on it. Those with no opinion pass it on untouched. After 50 people the original is still there, plus everyone's improvements.

Residual connections are the second way.

## This is not overfitting

[[overfitting|Overfitting]] means good training results and poor test results. Here even the training results get worse, so the trouble is **optimization**: a good answer exists but [[gradient-descent|gradient descent]] does not find it.

# How It Works {#how-it-works level=3}

## The residual block

$$
y = F(x) + x
$$

The original $F$ is: convolution → normalization → ReLU → convolution → normalization, with another ReLU after the addition.

## When shapes differ

Both sides of the addition must have the same size. When channels increase and the image shrinks, the shortcut uses a $1 \times 1$ convolution to adjust the shape, or simply pads with zeros.

## The bottleneck design

Versions with 50 layers or more use three convolutions to reduce work:

| Convolution | Purpose |
| --- | --- |
| $1 \times 1$ | Reduce the channels |
| $3 \times 3$ | Do the main work on fewer channels |
| $1 \times 1$ | Restore the channels |

## A worked example: gradients

If every layer has derivative 0.1, then after 10 layers:

- Without shortcuts: $0.1^{10} = 0.0000000001$.
- With shortcuts: each layer gives $1 + 0.1$, so $1.1^{10} \approx 2.59$.

The first hardly reaches the front; the second does.

# Deep Dive {#deep-dive level=4}

## Gradients get a direct route

For $L$ added blocks (ignoring the ReLU after the addition), $x_L = x_l + \sum_{i=l}^{L-1} F_i(x_i)$, so

$$
\frac{\partial E}{\partial x_l} = \frac{\partial E}{\partial x_L} \left( 1 + \frac{\partial}{\partial x_l} \sum_{i=l}^{L-1} F_i(x_i) \right)
$$

The **1** in the brackets means the error can travel back without passing through any weights, and it is unlikely to be cancelled exactly.

## The paper does not blame vanishing gradients

The authors used batch normalization and checked that gradients did not vanish, so they suspected another cause, such as extremely slow convergence. "Residual connections solve vanishing gradients" is common but oversimplified; it is more accurate to say they make networks **easier to optimize**.

## Many paths

Expanding two blocks gives $(1 + f_1)(1 + f_2) = 1 + f_1 + f_2 + f_1 f_2$, which is four paths. With $n$ blocks there are $2^n$ of various lengths, so the network behaves a little like a combination of many shallower and deeper ones.

## Deeper is not always better

The paper trained a 1202-layer network on a small dataset. Its training error was very low, yet it tested worse than the 110-layer version, which the authors attributed to overfitting.

# Implementation {#implementation level=5}

## With and without shortcuts

Each layer is $w \tanh(x)$. The function returns the output and its derivative with respect to the input:

```python
import math

def network(x, weights, shortcut):
    """Return (output, derivative of output by input)"""
    slope = 1.0
    for w in weights:
        t = math.tanh(x)
        change, local = w * t, w * (1 - t * t)
        if shortcut:
            x, slope = x + change, slope * (1 + local)    # add only the change
        else:
            x, slope = change, slope * local
    return x, slope
```

```javascript
// return [output, derivative of output by input]
function network(x, weights, shortcut) {
  let slope = 1
  for (const w of weights) {
    const t = Math.tanh(x), change = w * t, local = w * (1 - t * t)
    if (shortcut) {
      x += change                                         // add only the change
      slope *= 1 + local
    } else {
      x = change
      slope *= local
    }
  }
  return [x, slope]
}
```

With 20 layers and every weight 0.5, the derivative without shortcuts is below one millionth; with them it stays above 1.

## Common mistakes

1. **Adding despite different shapes.** Some libraries broadcast silently and give wrong results.
2. **Concatenating instead of adding.** That is a different design (DenseNet).
3. **Modifying `x` in place.** The shortcut needs the value from before the change.

# Beyond {#beyond level=6}

## Impact

"Add the input back" has become a basic part of deep learning. Every sublayer of a [[transformer|Transformer]] and the denoising networks of [[diffusion-model|diffusion models]] use residual connections.

## What to read next

- [[convolutional-neural-network|Convolutional neural networks]]: the parts inside a block.
- [[vision-transformer|Vision Transformers]]: images without convolutions.
