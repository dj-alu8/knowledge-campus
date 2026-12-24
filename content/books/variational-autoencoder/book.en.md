---
id: variational-autoencoder
summary: "Starting from the plain autoencoder: why it cannot generate directly, how a VAE fixes this with probability, and its role as the compressor inside image generators."
coreIdea: "Compress data into a few numbers and restore it. A VAE keeps those numbers neatly distributed, so even randomly drawn ones restore to plausible new data."
tags: ["autoencoder","VAE","latent space","reparameterization"]
metadata:
  constraints: ["Generated images are often blurry","The latent variables may be ignored","Reconstruction and neatness must be traded off"]
  applications: ["Compressing images before generation","Anomaly detection","Low-dimensional representations"]
relationships:
  neural-network: { note: "Encoder and decoder are neural networks" }
  backpropagation: { note: "Reparameterization lets gradients through" }
  generative-adversarial-network: { note: "Sharper but unstable" }
  diffusion-model: { note: "Compresses images so generation happens in a small space" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

An **autoencoder** has two parts: an encoder compresses data into a few numbers, and a decoder restores it.

```mermaid
flowchart LR
  X["Image"] --> E["Encoder"]
  E --> Z["Latent vector"]
  Z --> D["Decoder"]
  D --> Y["Restored image"]
```

The numbers in the middle are the **latent vector**. Since not every detail fits, the network is forced to find the most important features.

## Why is a VAE needed?

To make a new image you might pick a random latent vector and decode it. But the latent space of a plain autoencoder is full of holes, and landing in one gives nonsense.

A **variational autoencoder (VAE)** requires latent vectors to be spread neatly around the origin with no holes, so any draw works. It was introduced by Kingma and Welling in 2013.

# Intuition {#intuition level=2}

## A library on a map

Place every book at a point on a map. A plain autoencoder scatters them freely: cat books in Tokyo, dog books in Paris, with ocean in between where nothing is found.

A VAE has two rules:

1. Each book occupies **a small area**, not a point. Nearby points must restore to the same book.
2. All books stay near the city centre.

The areas then touch each other, and on the way from cats to dogs you pass books that are "a bit like both".

## Two forces

| Force | Wants |
| --- | --- |
| Reconstruction | Books kept apart, so they can be told from each other |
| Neatness | Everything packed in the centre, so there are no holes |

Training finds a balance between them.

# How It Works {#how-it-works level=3}

## Encoding to an area

The encoder outputs not a point but a mean $\mu$ and variance $\sigma^2$, describing a normal distribution.

## Reparameterization

Next we draw a point from it, but "drawing at random" has no gradient. The trick is to move the randomness outside:

$$
z = \mu + \sigma \, \epsilon, \qquad \epsilon \sim \mathcal{N}(0, 1)
$$

For example, with $\mu = 1$, $\sigma = 2$ and a draw of $\epsilon = 0.5$, $z = 2$. The derivative by $\mu$ is 1 and by $\sigma$ is $\epsilon$, so gradients pass.

## The loss

$$
L = \underbrace{\lVert x - \hat{x} \rVert^2}_{\text{reconstruction}} + \underbrace{\frac{1}{2} \sum_i \left( \mu_i^2 + \sigma_i^2 - 1 - \log \sigma_i^2 \right)}_{\text{gap to a standard normal (KL)}}
$$

(The factor on the reconstruction term depends on the assumed noise and is left out here.)

A feel for the second term:

| $\mu$ | $\sigma^2$ | KL |
| :-: | :-: | :-: |
| 0 | 1 | 0 |
| 1 | 1 | 0.5 |
| 0 | 4 | 0.807 |

It is 0 only for an exact standard normal.

## Generating

Discard the encoder, draw $z$ from $\mathcal{N}(0, 1)$ and pass it to the decoder.

# Deep Dive {#deep-dive level=4}

## Where does the loss come from?

What we really want is a high probability of the data, $\log p(x)$, but that needs an integral over every possible $z$ and cannot be computed. A VAE maximizes a **lower bound** (the ELBO) instead:

$$
\log p(x) \ge \mathbb{E}_{q(z|x)}[\log p(x|z)] - \text{KL}\big(q(z|x) \,\Vert\, p(z)\big)
$$

The gap is exactly $\text{KL}(q(z|x) \Vert p(z|x))$, the distance between the encoder's guess and the true answer, which is never negative. Raising the bound also makes the encoder more accurate.

## Why is it often blurry?

If one $z$ corresponds to several plausible images, the best answer for a decoder trained with squared error is their **average**. Averaging blurs sharp edges.

## Ignored latent variables

If the decoder is strong enough to guess well alone, the model may drive the KL to 0 and not use $z$ at all, called **posterior collapse**. A common remedy is a lower KL weight early in training.

## Its role in image generation

Latent diffusion models first use an autoencoder to compress images into a much smaller latent space, run [[diffusion-model|diffusion]] there, then decode, which saves a great deal of work. To stay sharp, training uses only a very light KL along with a perceptual loss and an [[generative-adversarial-network|adversarial loss]].

# Implementation {#implementation level=5}

## The loss and sampling

Encoders usually output $\log \sigma^2$, so that any number is valid and training is more stable:

```python
import math

def sample(mean, log_variance, noise):
    return [m + math.exp(v / 2) * e for m, v, e in zip(mean, log_variance, noise)]

def kl(mean, log_variance):
    return 0.5 * sum(m * m + math.exp(v) - 1 - v for m, v in zip(mean, log_variance))

def loss(x, restored, mean, log_variance, weight=1.0):
    reconstruction = sum((a - b) ** 2 for a, b in zip(x, restored))
    return reconstruction + weight * kl(mean, log_variance)
```

```javascript
function sample(mean, logVariance, noise) {
  return mean.map((m, i) => m + Math.exp(logVariance[i] / 2) * noise[i])
}

function kl(mean, logVariance) {
  return 0.5 * mean.reduce((sum, m, i) => sum + m * m + Math.exp(logVariance[i]) - 1 - logVariance[i], 0)
}

function loss(x, restored, mean, logVariance, weight = 1) {
  const reconstruction = x.reduce((sum, a, i) => sum + (a - restored[i]) ** 2, 0)
  return reconstruction + weight * kl(mean, logVariance)
}
```

## Common mistakes

1. **Treating $\log \sigma^2$ as $\sigma$.** Halve it, then take the exponential.
2. **Still sampling at test time.** For a stable representation use $\mu$ directly.
3. **Averaging the reconstruction but summing the KL.** Their balance then changes with image size.

# Beyond {#beyond level=6}

## Not only for generation

- **Anomaly detection**: train only on normal data, and whatever restores badly may be an anomaly.
- **Representation learning**: describe data with a few numbers for comparison or clustering.

## What to read next

- [[diffusion-model|Diffusion models]]: can be seen as a VAE with many layers and a fixed encoder.
- [[generative-adversarial-network|Generative adversarial networks]].
