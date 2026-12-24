---
id: generative-adversarial-network
slug: generative-adversarial-network
title: "生成對抗網路 GAN"
englishTitle: "Generative Adversarial Networks (GAN)"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/generative-models]
tags: ["GAN","生成器","鑑別器","模式崩潰"]
difficulty: advanced
summary: "GAN 不直接計算資料的機率，而是以對抗的方式學會產生逼真的樣本。說明最佳的鑑別器、為什麼會模式崩潰，以及與擴散模型的比較。"
coreIdea: "讓一個網路造假、一個網路抓假，兩者互相逼迫，直到假的和真的分不出來。"
cover: { motif: graph/bfs, palette: rose }
metadata:
  constraints: ["訓練不穩定","可能只產生少數幾種樣本","沒有明確的機率可以評估"]
  applications: ["影像放大與修復","風格轉換","需要即時產生的應用"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "兩個網路互相對抗" }
  - { type: prerequisite, targetId: logistic-regression, note: "鑑別器就是真假二元分類" }
  - { type: related, targetId: minimax, note: "同樣是一方最大化、一方最小化的對局" }
  - { type: alternative, targetId: variational-autoencoder, note: "訓練穩定但較模糊" }
  - { type: alternative, targetId: diffusion-model, note: "較穩定多樣，但產生較慢" }
references:
  - { title: "Generative Adversarial Networks", authors: "Ian J. Goodfellow et al.", year: 2014, source: "arXiv:1406.2661", url: "https://arxiv.org/abs/1406.2661", verified: true }
  - { title: "Wasserstein GAN", authors: "Martin Arjovsky, Soumith Chintala, Léon Bottou", year: 2017, source: "arXiv:1701.07875", url: "https://arxiv.org/abs/1701.07875", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**生成對抗網路**由兩個互相競爭的網路組成：

| 角色 | 工作 |
| --- | --- |
| 生成器 | 把隨機數字變成假圖片，想騙過對手 |
| 鑑別器 | 判斷圖片是真的還是假的 |

```mermaid
flowchart LR
  Z["隨機數字"] --> G["生成器"]
  G --> F["假圖片"]
  R["真圖片"] --> D["鑑別器"]
  F --> D
  D --> P["真的機率"]
  P -.->|"怎樣才更像"| G
```

生成器從來沒有直接看過真圖片，只靠鑑別器的反應改進。

## 目標

最理想的結局是：假圖片與真圖片完全一樣，鑑別器只能亂猜，永遠回答 50%。

GAN 由 Goodfellow 等人在 2014 年提出。

# 建立直覺 {#intuition level=2}

## 偽鈔與警察

偽鈔集團印假鈔，警察學著辨認。警察越厲害，集團就得印得越像；假鈔越像，警察就得看得越細。雙方不斷進步。

## 兩邊要勢均力敵

- 警察**太弱**：什麼都放行，集團沒有進步的理由。
- 警察**太強**：每一張都立刻識破，而且說不出哪裡稍微好一點，集團無從改進。

這就是 GAN 難以訓練的原因：它不是朝一個固定目標走下坡，而是在追一個會動的對手。

# 運作原理 {#how-it-works level=3}

## 目標函數

$$
\min_G \max_D \; \mathbb{E}_{x \sim \text{真}}[\log D(x)] + \mathbb{E}_{z}[\log(1 - D(G(z)))]
$$

$D$ 想讓它變大，$G$ 想讓它變小，與 [[minimax|Minimax]] 的對局相同。

## 一輪訓練

1. 固定 $G$，拿一批真圖與一批假圖，訓練 $D$ 分辨。
2. 固定 $D$，訓練 $G$，讓 $D$ 把假圖判為真。梯度會**穿過** $D$ 傳回 $G$。
3. 重複。

## 實務上的小改動

一開始假圖很差，$D(G(z)) \approx 0$，此時 $\log(1 - D)$ 幾乎是平的，$G$ 學不到東西。所以改成讓 $G$ **最大化** $\log D(G(z))$。

令 $D = \sigma(s)$，假設 $s = -5$，也就是鑑別器很確定是假的：

| $G$ 的目標 | 對 $s$ 的梯度大小 |
| --- | :-: |
| 最小化 $\log(1 - D)$ | 0.0067 |
| 最大化 $\log D$ | 0.9933 |

方向相同，力道差了約 148 倍。

# 深入分析 {#deep-dive level=4}

## 最佳的鑑別器

固定 $G$，某個 $x$ 在真資料的機率是 $p$，在假資料是 $q$。要最大化 $p \log D + q \log(1 - D)$，令導數為 0：

$$
D^*(x) = \frac{p(x)}{p(x) + q(x)}
$$

代回去，目標變成 $-\log 4 + 2\,\text{JS}(p, q)$，其中 JS 是衡量兩個分布差異的距離，最小值 0 只在 $p = q$ 時發生。所以在理想條件下，GAN 的終點就是**學到真實的分布**。

## 模式崩潰

若生成器發現某一種圖片特別容易過關，可能就只產生那一種。鑑別器學會識破後，它又換成另一種，兩邊繞圈子。原因之一是損失只問「這一張像不像」，沒有問「夠不夠多樣」。

## WGAN 的想法

若真假兩個分布完全不重疊，JS 距離永遠是 $\log 2$，不論相距多遠都一樣，梯度也就沒有方向。**Wasserstein GAN** 改用「把一堆土搬成另一堆要花多少力氣」來衡量，越近數值越小，訓練較穩定。

## 與其他生成模型比較

| | GAN | VAE | 擴散模型 |
| --- | --- | --- | --- |
| 產生速度 | 一次 | 一次 | 多次 |
| 訓練 | 不穩定 | 穩定 | 穩定 |
| 多樣性 | 可能崩潰 | 好 | 好 |
| 清晰度 | 高 | 常較模糊 | 高 |

# 程式實作 {#implementation level=5}

## 驗證理論

以幾個離散的值代替圖片，`p` 與 `q` 是各值在真假資料中的機率：

```python
import math

def best_discriminator(p, q):
    return [a / (a + b) if a + b else 0.5 for a, b in zip(p, q)]

def objective(p, q):
    """使用最佳鑑別器時的目標值"""
    log = lambda weight, x: weight * math.log(x) if weight else 0.0
    return sum(log(a, d) + log(b, 1 - d) for a, b, d in zip(p, q, best_discriminator(p, q)))

def generator_gradients(s):
    """對 s 的梯度大小：最小化 log(1-D) 與最大化 log D"""
    d = 1 / (1 + math.exp(-s))
    return d, 1 - d
```

```javascript
const bestDiscriminator = (p, q) => p.map((a, i) => (a + q[i] ? a / (a + q[i]) : 0.5))

// 使用最佳鑑別器時的目標值
function objective(p, q) {
  const log = (weight, x) => (weight ? weight * Math.log(x) : 0)
  return bestDiscriminator(p, q).reduce((sum, d, i) => sum + log(p[i], d) + log(q[i], 1 - d), 0)
}

// 對 s 的梯度大小：最小化 log(1-D) 與最大化 log D
function generatorGradients(s) {
  const d = 1 / (1 + Math.exp(-s))
  return [d, 1 - d]
}
```

$p = q$ 時，鑑別器處處回答 0.5，目標值是 $-\log 4 \approx -1.386$；完全不重疊時是 0。

## 常見錯誤

1. **訓練鑑別器時沒有切斷生成器的梯度。** 會浪費計算，也可能改到不該改的權重。
2. **看損失判斷進度。** GAN 的損失不下降不代表沒有進步，要看樣本。
3. **只看單張圖片。** 要一次看很多張，才會發現模式崩潰。

# 延伸學習 {#beyond level=6}

## 影響

GAN 曾是產生逼真圖片的主要方法。近年通用的圖片生成多改用[[diffusion-model|擴散模型]]，但 GAN 只需計算一次，在需要即時結果的場合仍有優勢；對抗損失也常用來讓其他模型的結果更清晰。

逼真的假圖片也可能被用來欺騙。看到來源不明的影像，應查證出處。

## 接下來可以讀什麼？

- [[variational-autoencoder|變分自編碼器]]：以機率出發的另一條路。
- [[diffusion-model|擴散模型]]。
