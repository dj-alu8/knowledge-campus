---
id: diffusion-model
slug: diffusion-model
title: "擴散模型"
englishTitle: "Diffusion Models"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/generative-models, artificial-intelligence/vision-multimodal]
tags: ["擴散模型","去噪","DDPM","潛在擴散","文字生成圖片"]
difficulty: advanced
summary: "說明加噪與去噪的過程、模型到底在預測什麼、如何用較少步驟產生，以及文字提示與潛在空間如何造就現在的圖片生成工具。"
coreIdea: "學會從圖片中去掉一點點雜訊，再從純雜訊開始反覆去除，就能得到全新的圖片。"
cover: { motif: graph/dfs, palette: sky }
metadata:
  constraints: ["需要多次計算，產生較慢","難以精確控制數量與文字等細節","可能重現訓練資料中的內容與偏見"]
  applications: ["文字生成圖片","圖片修補與放大","音訊與影片生成","分子結構設計"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "去噪由神經網路完成" }
  - { type: related, targetId: variational-autoencoder, note: "潛在擴散先以自編碼器壓縮圖片" }
  - { type: alternative, targetId: generative-adversarial-network, note: "一次就能產生，但訓練不穩定" }
  - { type: related, targetId: clip, note: "把文字變成生成的條件" }
references:
  - { title: "Denoising Diffusion Probabilistic Models", authors: "Jonathan Ho, Ajay Jain, Pieter Abbeel", year: 2020, source: "arXiv:2006.11239", url: "https://arxiv.org/abs/2006.11239", verified: true }
  - { title: "Denoising Diffusion Implicit Models", authors: "Jiaming Song, Chenlin Meng, Stefano Ermon", year: 2020, source: "arXiv:2010.02502", url: "https://arxiv.org/abs/2010.02502", verified: true }
  - { title: "High-Resolution Image Synthesis with Latent Diffusion Models", authors: "Robin Rombach et al.", year: 2021, source: "arXiv:2112.10752", url: "https://arxiv.org/abs/2112.10752", verified: true }
  - { title: "Classifier-Free Diffusion Guidance", authors: "Jonathan Ho, Tim Salimans", year: 2022, source: "arXiv:2207.12598", url: "https://arxiv.org/abs/2207.12598", verified: true }
  - { title: "Scalable Diffusion Models with Transformers", authors: "William Peebles, Saining Xie", year: 2022, source: "arXiv:2212.09748", url: "https://arxiv.org/abs/2212.09748", verified: true }
visualization: { pluginId: diffusion, chapterId: how-it-works }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

把一張照片慢慢加上雜訊，最後會變成一片雪花。**擴散模型**學的是反過來的一小步：看著有點雜訊的圖片，猜出雜訊是什麼。

```mermaid
flowchart LR
  A["圖片"] -->|"加雜訊"| B["有點雜訊"]
  B -->|"加雜訊"| C["純雜訊"]
  C -.->|"模型去噪"| B
  B -.->|"模型去噪"| A
```

學會之後，從**純雜訊**開始，反覆去除，就會浮現一張從沒存在過的圖片。

## 訓練非常單純

1. 拿一張真圖片。
2. 加上已知的隨機雜訊。
3. 請模型猜出加了什麼。
4. 猜錯多少，就修正多少。

答案是自己加上去的，所以不需要人工標註，也沒有像 [[generative-adversarial-network|GAN]] 那樣的對手，訓練很穩定。

# 建立直覺 {#intuition level=2}

## 雕刻

有人問雕刻家怎麼刻出大象，他說：「把不像大象的部分去掉就好。」擴散模型從一塊雜訊開始，每次削去一點不像圖片的部分。

## 為什麼要分很多步？

從一片雪花直接猜出整張圖片，答案太多了：可能是貓，也可能是山。硬要一次猜完，只能給出所有可能的平均，一團模糊。

分成很多步，每一步都只做小小的決定：

- 前面幾步決定大致的構圖。
- 後面幾步補上細節。

一旦前面決定是貓，後面就只要考慮貓的樣子。

# 運作原理 {#how-it-works level=3}

## 加噪可以一步到位

不必真的一步一步加。設 $\bar{\alpha}_t$ 為第 $t$ 步剩下的訊號比例，從 1 逐漸降到接近 0：

$$
x_t = \sqrt{\bar{\alpha}_t}\, x_0 + \sqrt{1 - \bar{\alpha}_t}\; \epsilon, \qquad \epsilon \sim \mathcal{N}(0, I)
$$

例如 $\bar{\alpha} = 0.64$ 時，圖片乘上 0.8，雜訊乘上 0.6。

## 訓練目標

$$
L = \mathbb{E}\, \lVert \epsilon - \epsilon_\theta(x_t, t) \rVert^2
$$

隨機選一張圖、一個 $t$、一份雜訊，讓網路 $\epsilon_\theta$ 猜雜訊。

## 去噪的一步

1. 由猜到的雜訊，反推乾淨圖片的估計：$\hat{x}_0 = \dfrac{x_t - \sqrt{1 - \bar{\alpha}_t}\, \hat{\epsilon}}{\sqrt{\bar{\alpha}_t}}$。
2. 把 $\hat{x}_0$ 與 $\hat{\epsilon}$ 重新混合成雜訊**少一點**的 $x_{t-1}$。
3. 重複到沒有雜訊。

第 2 步若不加新的隨機雜訊，就是 **DDIM**；原始的 **DDPM** 每步會再加一點。

下方的互動示範以幾個數字代替圖片。這時最佳的去噪答案可以直接算出來，不需要神經網路，但每一步的公式與真正的模型相同。

# 深入分析 {#deep-dive level=4}

## 模型到底學到什麼？

在平方誤差下，最佳的 $\hat{x}_0$ 是**看到 $x_t$ 之後，所有可能原圖的平均**。雜訊很多時，平均橫跨許多圖片，所以模糊；雜訊變少後，可能性縮小，畫面就清楚了。

若模型完美記住訓練資料，只會重現原圖。能產生新圖片，靠的是網路**沒有**那麼完美，而是學到可以組合的一般規律。

## 步數與速度

DDPM 使用 $T = 1000$ 步，雜訊量由 0.0001 線性增加到 0.02。DDIM 不需要重新訓練，跳著走也能維持品質，論文中快了 10 到 50 倍。

## 在小空間裡生成

直接處理大圖片很貴。**潛在擴散**先用[[variational-autoencoder|自編碼器]]把圖片壓縮，在較小的空間中去噪，最後解碼還原。Stable Diffusion 就是以此為基礎。

## 如何聽從文字？

文字先經過編碼器（例如 [[clip|CLIP]] 的文字部分）變成向量，再以交叉注意力送進去噪網路。

**無分類器引導**讓結果更貼近提示。同一個網路算兩次，一次有文字、一次沒有，再把差異放大：

$$
\hat{\epsilon} = \epsilon_{\text{無}} + s\,(\epsilon_{\text{有}} - \epsilon_{\text{無}})
$$

$s = 1$ 是一般結果；$s$ 越大越符合提示，但變化較少，過大時顏色會不自然。

## 網路的樣子

早期多用帶有[[residual-network|殘差連接]]的 U-Net。DiT（2022）改用 [[transformer|Transformer]] 處理圖塊，並發現運算量越大、品質越好。

# 程式實作 {#implementation level=5}

## 不用神經網路的擴散

資料只有幾個數字時，最佳的 $\hat{x}_0$ 可以精確計算：每個資料點依「多可能產生 $x_t$」加權平均。

```python
import math

def schedule(steps=1000, low=1e-4, high=0.02):
    """每一步剩下的訊號比例"""
    left, out = 1.0, []
    for t in range(steps):
        left *= 1 - (low + (high - low) * t / (steps - 1))
        out.append(left)
    return out

def add_noise(x, noise, left):
    return math.sqrt(left) * x + math.sqrt(1 - left) * noise

def estimate(x, left, data):
    """所有可能原值的加權平均"""
    logs = [-(x - math.sqrt(left) * d) ** 2 / (2 * (1 - left)) for d in data]
    top = max(logs)
    weights = [math.exp(v - top) for v in logs]
    return sum(w * d for w, d in zip(weights, data)) / sum(weights)

def generate(x, data, steps=20):
    levels = schedule()[::1000 // steps][:steps]                  # 只走其中幾步（DDIM）
    for i in reversed(range(len(levels))):
        clean = estimate(x, levels[i], data)
        noise = (x - math.sqrt(levels[i]) * clean) / math.sqrt(1 - levels[i])
        x = add_noise(clean, noise, levels[i - 1]) if i else clean
    return x
```

```javascript
// 每一步剩下的訊號比例
function schedule(steps = 1000, low = 1e-4, high = 0.02) {
  let left = 1
  return Array.from({ length: steps }, (_, t) => (left *= 1 - (low + (high - low) * t / (steps - 1))))
}

const addNoise = (x, noise, left) => Math.sqrt(left) * x + Math.sqrt(1 - left) * noise

// 所有可能原值的加權平均
function estimate(x, left, data) {
  const logs = data.map((d) => -((x - Math.sqrt(left) * d) ** 2) / (2 * (1 - left)))
  const top = Math.max(...logs), weights = logs.map((v) => Math.exp(v - top))
  return weights.reduce((sum, w, i) => sum + w * data[i], 0) / weights.reduce((a, b) => a + b, 0)
}

function generate(x, data, steps = 20) {
  const all = schedule()
  const levels = Array.from({ length: steps }, (_, i) => all[i * Math.floor(1000 / steps)])   // 只走其中幾步（DDIM）
  for (let i = steps - 1; i >= 0; i--) {
    const clean = estimate(x, levels[i], data)
    const noise = (x - Math.sqrt(levels[i]) * clean) / Math.sqrt(1 - levels[i])
    x = i ? addNoise(clean, noise, levels[i - 1]) : clean
  }
  return x
}
```

資料是 −1 與 1 時，從 0.3 開始會走到 1，從 −0.3 開始會走到 −1。

## 常見錯誤

1. **把 $\bar{\alpha}$ 當成 $\alpha$。** 前者是連乘的結果。
2. **忘記告訴網路現在是第幾步。** 它需要知道雜訊有多少。
3. **圖片沒有縮放到 −1 與 1 之間。** 雜訊的比例會不對。

# 延伸學習 {#beyond level=6}

## 發展

- 2020：DDPM 顯示擴散模型能產生高品質圖片。
- 2020 至 2022：DDIM 加快速度，潛在擴散降低成本，無分類器引導改善對提示的遵循。
- 之後擴展到影片、音訊與科學應用。

## 使用時要留意

產生的圖片可能包含偏見、侵害他人肖像或模仿特定作者。公開使用時應說明是由 AI 產生，並遵守相關法規與授權。

## 接下來可以讀什麼？

- [[clip|CLIP]]：文字與圖片如何對應。
- [[gpt|GPT 與大型語言模型]]：一次產生一個詞元的另一種生成方式。
