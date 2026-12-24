---
id: generative-adversarial-network
summary: "A GAN never computes the probability of data; it learns to produce realistic samples through competition. The optimal discriminator, why modes collapse, and how it compares with diffusion models."
coreIdea: "One network forges and another detects; each pushes the other until fakes cannot be told from the real thing."
tags: ["GAN","generator","discriminator","mode collapse"]
metadata:
  constraints: ["Unstable training","May produce only a few kinds of sample","Gives no explicit probability for evaluation"]
  applications: ["Upscaling and restoring images","Style transfer","Applications that must generate in real time"]
relationships:
  neural-network: { note: "Two networks compete" }
  logistic-regression: { note: "The discriminator is a real-or-fake classifier" }
  minimax: { note: "Also a game in which one side maximizes and the other minimizes" }
  variational-autoencoder: { note: "Trains stably but tends to be blurry" }
  diffusion-model: { note: "More stable and varied, but slower to generate" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A **generative adversarial network** consists of two competing networks:

| Role | Job |
| --- | --- |
| Generator | Turn random numbers into fake images that fool its opponent |
| Discriminator | Judge whether an image is real or fake |

```mermaid
flowchart LR
  Z["Random numbers"] --> G["Generator"]
  G --> F["Fake image"]
  R["Real image"] --> D["Discriminator"]
  F --> D
  D --> P["Probability of real"]
  P -.->|"how to look more real"| G
```

The generator never sees a real image directly; it improves only through the discriminator's reactions.

## The goal

Ideally the fakes become identical to the real images and the discriminator can only guess, always answering 50%.

GANs were introduced by Goodfellow and others in 2014.

# Intuition {#intuition level=2}

## Forgers and the police

Forgers print fake money and the police learn to spot it. The better the police, the more convincing the fakes must be; the better the fakes, the closer the police must look. Both keep improving.

## The two must be evenly matched

- Police **too weak**: everything passes and the forgers have no reason to improve.
- Police **too strong**: every note is caught at once, with no hint of what was slightly better, so the forgers cannot improve.

This is why GANs are hard to train: they do not walk downhill toward a fixed goal but chase a moving opponent.

# How It Works {#how-it-works level=3}

## The objective

$$
\min_G \max_D \; \mathbb{E}_{x \sim \text{real}}[\log D(x)] + \mathbb{E}_{z}[\log(1 - D(G(z)))]
$$

$D$ wants it large and $G$ wants it small, the same kind of game as [[minimax|minimax]].

## One round of training

1. Freeze $G$, take a batch of real and a batch of fake images, and train $D$ to tell them apart.
2. Freeze $D$ and train $G$ so that $D$ judges the fakes real. The gradient passes **through** $D$ back to $G$.
3. Repeat.

## A small change in practice

At first the fakes are poor and $D(G(z)) \approx 0$, where $\log(1 - D)$ is almost flat, so $G$ learns nothing. Instead, $G$ is made to **maximize** $\log D(G(z))$.

Let $D = \sigma(s)$ with $s = -5$, meaning the discriminator is sure it is fake:

| Goal of $G$ | Size of gradient by $s$ |
| --- | :-: |
| Minimize $\log(1 - D)$ | 0.0067 |
| Maximize $\log D$ | 0.9933 |

The direction is the same but the force differs by about 148 times.

# Deep Dive {#deep-dive level=4}

## The optimal discriminator

Freeze $G$. Suppose some $x$ has probability $p$ in the real data and $q$ in the fakes. To maximize $p \log D + q \log(1 - D)$, set the derivative to 0:

$$
D^*(x) = \frac{p(x)}{p(x) + q(x)}
$$

Substituting back, the objective becomes $-\log 4 + 2\,\text{JS}(p, q)$, where JS measures how different two distributions are and reaches its minimum of 0 only when $p = q$. So under ideal conditions a GAN ends by **learning the true distribution**.

## Mode collapse

If the generator finds one kind of image that passes easily, it may produce only that. Once the discriminator catches on, it switches to another, and the two go round in circles. One reason is that the loss asks only "does this one look real?", never "is there enough variety?".

## The idea of WGAN

When the real and fake distributions do not overlap at all, the JS distance is always $\log 2$ however far apart they are, so the gradient has no direction. **Wasserstein GAN** measures instead "how much effort it takes to move one pile of earth into the shape of another". It shrinks as they get closer, which makes training more stable.

## Compared with other generative models

| | GAN | VAE | Diffusion |
| --- | --- | --- | --- |
| Generation | One pass | One pass | Many passes |
| Training | Unstable | Stable | Stable |
| Variety | May collapse | Good | Good |
| Sharpness | High | Often blurrier | High |

# Implementation {#implementation level=5}

## Checking the theory

A few discrete values stand in for images, and `p` and `q` are their probabilities in the real and fake data:

```python
import math

def best_discriminator(p, q):
    return [a / (a + b) if a + b else 0.5 for a, b in zip(p, q)]

def objective(p, q):
    """Objective value under the optimal discriminator"""
    log = lambda weight, x: weight * math.log(x) if weight else 0.0
    return sum(log(a, d) + log(b, 1 - d) for a, b, d in zip(p, q, best_discriminator(p, q)))

def generator_gradients(s):
    """Gradient size by s: minimizing log(1-D), maximizing log D"""
    d = 1 / (1 + math.exp(-s))
    return d, 1 - d
```

```javascript
const bestDiscriminator = (p, q) => p.map((a, i) => (a + q[i] ? a / (a + q[i]) : 0.5))

// objective value under the optimal discriminator
function objective(p, q) {
  const log = (weight, x) => (weight ? weight * Math.log(x) : 0)
  return bestDiscriminator(p, q).reduce((sum, d, i) => sum + log(p[i], d) + log(q[i], 1 - d), 0)
}

// gradient size by s: minimizing log(1-D), maximizing log D
function generatorGradients(s) {
  const d = 1 / (1 + Math.exp(-s))
  return [d, 1 - d]
}
```

When $p = q$ the discriminator answers 0.5 everywhere and the objective is $-\log 4 \approx -1.386$; with no overlap it is 0.

## Common mistakes

1. **Not cutting the generator's gradient while training the discriminator.** It wastes work and may change the wrong weights.
2. **Judging progress by the loss.** A GAN's loss may stay flat while samples improve; look at the samples.
3. **Looking at single images.** Mode collapse shows only when you view many at once.

# Beyond {#beyond level=6}

## Impact

GANs were once the leading way to make realistic images. General image generation has largely moved to [[diffusion-model|diffusion models]], but a GAN needs only one pass, an advantage when results must be immediate. Adversarial losses are also used to sharpen the output of other models.

Realistic fakes can be used to deceive. Check the source of images whose origin is unclear.

## What to read next

- [[variational-autoencoder|Variational autoencoders]]: another path, starting from probability.
- [[diffusion-model|Diffusion models]].
