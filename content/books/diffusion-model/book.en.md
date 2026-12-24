---
id: diffusion-model
summary: "How noise is added and removed, what the model actually predicts, how to generate in fewer steps, and how text prompts and latent space lead to today's image generators."
coreIdea: "Learn to remove a little noise from an image, then start from pure noise and keep removing, and a brand-new image appears."
tags: ["diffusion model","denoising","DDPM","latent diffusion","text-to-image"]
metadata:
  constraints: ["Needs many passes, so generation is slow","Hard to control details such as counts and lettering exactly","May reproduce content and biases of its training data"]
  applications: ["Text-to-image generation","Filling in and upscaling images","Audio and video generation","Designing molecules"]
relationships:
  neural-network: { note: "A neural network does the denoising" }
  variational-autoencoder: { note: "Latent diffusion first compresses images with an autoencoder" }
  generative-adversarial-network: { note: "Generates in one pass but trains unstably" }
  clip: { note: "Turns text into a condition for generation" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Add noise to a photo little by little and it ends as static. A **diffusion model** learns one small step in reverse: look at a slightly noisy image and guess what the noise is.

```mermaid
flowchart LR
  A["Image"] -->|"add noise"| B["Slightly noisy"]
  B -->|"add noise"| C["Pure noise"]
  C -.->|"model denoises"| B
  B -.->|"model denoises"| A
```

Once trained, start from **pure noise**, keep removing, and an image that never existed emerges.

## Training is very simple

1. Take a real image.
2. Add known random noise.
3. Ask the model to guess what was added.
4. Correct it by how wrong it was.

You added the answer yourself, so no labels are needed, and there is no opponent as in a [[generative-adversarial-network|GAN]], so training is stable.

# Intuition {#intuition level=2}

## Sculpting

Asked how to carve an elephant, a sculptor said: "Just remove everything that doesn't look like an elephant." A diffusion model starts from a block of noise and shaves off whatever does not look like an image.

## Why so many steps?

Guessing a whole image straight from static leaves too many answers: it could be a cat or a mountain. Forced to answer at once, the best guess is the average of all possibilities, which is a blur.

With many steps, each makes only a small decision:

- Early steps settle the rough composition.
- Later steps add detail.

Once the early steps settle on a cat, the rest need only consider cats.

# How It Works {#how-it-works level=3}

## Noise can be added in one go

There is no need to add it step by step. Let $\bar{\alpha}_t$ be the share of signal left at step $t$, falling from 1 to nearly 0:

$$
x_t = \sqrt{\bar{\alpha}_t}\, x_0 + \sqrt{1 - \bar{\alpha}_t}\; \epsilon, \qquad \epsilon \sim \mathcal{N}(0, I)
$$

For example, at $\bar{\alpha} = 0.64$ the image is multiplied by 0.8 and the noise by 0.6.

## The training goal

$$
L = \mathbb{E}\, \lVert \epsilon - \epsilon_\theta(x_t, t) \rVert^2
$$

Pick a random image, a random $t$ and random noise, and let the network $\epsilon_\theta$ guess the noise.

## One denoising step

1. From the guessed noise, work back to an estimate of the clean image: $\hat{x}_0 = \dfrac{x_t - \sqrt{1 - \bar{\alpha}_t}\, \hat{\epsilon}}{\sqrt{\bar{\alpha}_t}}$.
2. Mix $\hat{x}_0$ and $\hat{\epsilon}$ again into $x_{t-1}$, with **slightly less** noise.
3. Repeat until no noise is left.

If step 2 adds no new random noise it is **DDIM**; the original **DDPM** adds a little each time.

The interactive demo below uses a few numbers in place of images. The best denoising answer can then be computed directly, without a neural network, but every step uses the same formulas as a real model.

# Deep Dive {#deep-dive level=4}

## What does the model really learn?

Under squared error, the best $\hat{x}_0$ is **the average of every original image that could have led to $x_t$**. With much noise the average spans many images and is blurry; as noise falls, the possibilities narrow and the picture sharpens.

A model that memorized its training data perfectly would only reproduce it. New images come from the network being **less** than perfect in this sense: it learns general patterns that can be combined.

## Steps and speed

DDPM uses $T = 1000$ steps, with the noise amount rising linearly from 0.0001 to 0.02. DDIM needs no retraining and keeps quality while skipping steps, running 10 to 50 times faster in the paper.

## Generating in a small space

Working on large images directly is expensive. **Latent diffusion** compresses images with an [[variational-autoencoder|autoencoder]], denoises in the smaller space and decodes at the end. Stable Diffusion is based on this.

## How does it follow text?

The text passes through an encoder (such as the text side of [[clip|CLIP]]) to become vectors, which enter the denoising network through cross-attention.

**Classifier-free guidance** makes results follow the prompt more closely. The same network runs twice, with and without the text, and the difference is amplified:

$$
\hat{\epsilon} = \epsilon_{\text{without}} + s\,(\epsilon_{\text{with}} - \epsilon_{\text{without}})
$$

$s = 1$ is the ordinary result. A larger $s$ follows the prompt better but with less variety, and too large a value makes colours look unnatural.

## What the network looks like

Early models mostly used a U-Net with [[residual-network|residual connections]]. DiT (2022) uses a [[transformer|Transformer]] on patches instead, and found that more computation brings better quality.

# Implementation {#implementation level=5}

## Diffusion without a neural network

When the data is only a few numbers, the best $\hat{x}_0$ can be computed exactly: a weighted average of the data points, by how likely each is to have produced $x_t$.

```python
import math

def schedule(steps=1000, low=1e-4, high=0.02):
    """Share of signal left at each step"""
    left, out = 1.0, []
    for t in range(steps):
        left *= 1 - (low + (high - low) * t / (steps - 1))
        out.append(left)
    return out

def add_noise(x, noise, left):
    return math.sqrt(left) * x + math.sqrt(1 - left) * noise

def estimate(x, left, data):
    """Weighted average of all possible originals"""
    logs = [-(x - math.sqrt(left) * d) ** 2 / (2 * (1 - left)) for d in data]
    top = max(logs)
    weights = [math.exp(v - top) for v in logs]
    return sum(w * d for w, d in zip(weights, data)) / sum(weights)

def generate(x, data, steps=20):
    levels = schedule()[::1000 // steps][:steps]                  # visit only some steps (DDIM)
    for i in reversed(range(len(levels))):
        clean = estimate(x, levels[i], data)
        noise = (x - math.sqrt(levels[i]) * clean) / math.sqrt(1 - levels[i])
        x = add_noise(clean, noise, levels[i - 1]) if i else clean
    return x
```

```javascript
// share of signal left at each step
function schedule(steps = 1000, low = 1e-4, high = 0.02) {
  let left = 1
  return Array.from({ length: steps }, (_, t) => (left *= 1 - (low + (high - low) * t / (steps - 1))))
}

const addNoise = (x, noise, left) => Math.sqrt(left) * x + Math.sqrt(1 - left) * noise

// weighted average of all possible originals
function estimate(x, left, data) {
  const logs = data.map((d) => -((x - Math.sqrt(left) * d) ** 2) / (2 * (1 - left)))
  const top = Math.max(...logs), weights = logs.map((v) => Math.exp(v - top))
  return weights.reduce((sum, w, i) => sum + w * data[i], 0) / weights.reduce((a, b) => a + b, 0)
}

function generate(x, data, steps = 20) {
  const all = schedule()
  const levels = Array.from({ length: steps }, (_, i) => all[i * Math.floor(1000 / steps)])   // visit only some steps (DDIM)
  for (let i = steps - 1; i >= 0; i--) {
    const clean = estimate(x, levels[i], data)
    const noise = (x - Math.sqrt(levels[i]) * clean) / Math.sqrt(1 - levels[i])
    x = i ? addNoise(clean, noise, levels[i - 1]) : clean
  }
  return x
}
```

With data −1 and 1, starting from 0.3 leads to 1 and starting from −0.3 leads to −1.

## Common mistakes

1. **Confusing $\bar{\alpha}$ with $\alpha$.** The former is the running product.
2. **Not telling the network which step it is.** It must know how much noise there is.
3. **Not scaling images to between −1 and 1.** The proportion of noise is then wrong.

# Beyond {#beyond level=6}

## Timeline

- 2020: DDPM shows that diffusion models can produce high-quality images.
- 2020 to 2022: DDIM speeds up sampling, latent diffusion lowers the cost, and classifier-free guidance follows prompts better.
- Since then: extended to video, audio and scientific uses.

## Use with care

Generated images may contain bias, misuse someone's likeness or imitate a particular artist. When publishing, say that they were made by AI and respect the relevant laws and licences.

## What to read next

- [[clip|CLIP]]: how text and images correspond.
- [[gpt|GPT and large language models]]: another way to generate, one token at a time.
