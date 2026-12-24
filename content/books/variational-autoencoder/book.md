---
id: variational-autoencoder
slug: variational-autoencoder
title: "自編碼器與 VAE"
englishTitle: "Autoencoders and VAE"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/generative-models]
tags: ["自編碼器","VAE","潛在空間","重新參數化"]
difficulty: advanced
summary: "從一般自編碼器出發，說明為什麼它不能直接用來生成，VAE 如何以機率補上，以及它在圖片生成模型中扮演的壓縮角色。"
coreIdea: "把資料壓縮成幾個數字再還原；VAE 要求這些數字分布整齊，於是隨便抽一組也能還原出合理的新資料。"
cover: { motif: mst/grow, palette: sage }
metadata:
  constraints: ["產生的圖片常較模糊","潛在變數可能被忽略","重建與整齊之間必須取捨"]
  applications: ["圖片壓縮後再生成","異常偵測","資料的低維表示"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "編碼器與解碼器都是神經網路" }
  - { type: prerequisite, targetId: backpropagation, note: "重新參數化是為了讓梯度通過" }
  - { type: alternative, targetId: generative-adversarial-network, note: "較清晰但不穩定" }
  - { type: used-by, targetId: diffusion-model, note: "先壓縮圖片，再於小空間中生成" }
references:
  - { title: "Auto-Encoding Variational Bayes", authors: "Diederik P. Kingma, Max Welling", year: 2013, source: "arXiv:1312.6114", url: "https://arxiv.org/abs/1312.6114", verified: true }
  - { title: "High-Resolution Image Synthesis with Latent Diffusion Models", authors: "Robin Rombach et al.", year: 2021, source: "arXiv:2112.10752", url: "https://arxiv.org/abs/2112.10752", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**自編碼器**由兩部分組成：編碼器把資料壓縮成幾個數字，解碼器再還原回來。

```mermaid
flowchart LR
  X["圖片"] --> E["編碼器"]
  E --> Z["潛在向量"]
  Z --> D["解碼器"]
  D --> Y["還原的圖片"]
```

中間的數字稱為**潛在向量**。因為放不下所有細節，網路被迫找出最重要的特徵。

## 為什麼還需要 VAE？

若想產生新圖片，直覺是隨機挑一組潛在向量去解碼。但一般自編碼器的潛在空間到處是空洞，挑到空洞就得到雜亂的結果。

**變分自編碼器**（VAE）要求潛在向量整齊地分布在原點附近，不留空洞，隨便抽都能用。由 Kingma 與 Welling 在 2013 年提出。

# 建立直覺 {#intuition level=2}

## 地圖上的圖書館

把每本書放在地圖上的一點。一般自編碼器隨意擺放：貓的書在東京，狗的書在巴黎，中間是大海，走到海中央什麼也找不到。

VAE 有兩個規定：

1. 每本書占**一小片範圍**，而不是一個點。附近的點也要能還原出這本書。
2. 所有書都要靠近市中心。

於是範圍彼此相連，從貓走到狗的路上，會經過「有點像貓又有點像狗」的書。

## 兩股拉力

| 拉力 | 希望 |
| --- | --- |
| 重建 | 各自分開，才分得清楚 |
| 整齊 | 全部擠在中央，才沒有空洞 |

訓練就是在兩者之間取得平衡。

# 運作原理 {#how-it-works level=3}

## 編碼成一個範圍

編碼器輸出的不是一點，而是平均 $\mu$ 與變異數 $\sigma^2$，代表一個常態分布。

## 重新參數化

接著要從分布中抽一點，但「隨機抽」無法計算梯度。解法是把隨機的部分移到外面：

$$
z = \mu + \sigma \, \epsilon, \qquad \epsilon \sim \mathcal{N}(0, 1)
$$

例如 $\mu = 1$、$\sigma = 2$，抽到 $\epsilon = 0.5$，則 $z = 2$。對 $\mu$ 的導數是 1，對 $\sigma$ 是 $\epsilon$，梯度就能通過。

## 損失

$$
L = \underbrace{\lVert x - \hat{x} \rVert^2}_{\text{重建}} + \underbrace{\frac{1}{2} \sum_i \left( \mu_i^2 + \sigma_i^2 - 1 - \log \sigma_i^2 \right)}_{\text{與標準常態分布的差距（KL）}}
$$

（重建項的係數取決於假設的雜訊大小，此處省略。）

第二項的感覺：

| $\mu$ | $\sigma^2$ | KL |
| :-: | :-: | :-: |
| 0 | 1 | 0 |
| 1 | 1 | 0.5 |
| 0 | 4 | 0.807 |

只有剛好是標準常態分布時才是 0。

## 產生

丟掉編碼器，從 $\mathcal{N}(0, 1)$ 抽出 $z$，交給解碼器。

# 深入分析 {#deep-dive level=4}

## 損失從哪裡來？

我們真正想要的是讓資料的機率 $\log p(x)$ 越大越好，但要對所有可能的 $z$ 積分，算不出來。VAE 改為最大化它的**下界**（ELBO）：

$$
\log p(x) \ge \mathbb{E}_{q(z|x)}[\log p(x|z)] - \text{KL}\big(q(z|x) \,\Vert\, p(z)\big)
$$

兩者的差距正好是 $\text{KL}(q(z|x) \Vert p(z|x))$，也就是編碼器的猜測與真正答案的差距，不會是負的。提高下界，同時也讓編碼器更準。

## 為什麼常常模糊？

若一個 $z$ 對應到好幾種合理的圖片，以平方誤差訓練的解碼器，最佳答案是它們的**平均**。平均之後，銳利的邊緣就糊了。

## 潛在變數被忽略

若解碼器太強，自己就能猜得很好，模型可能乾脆讓 KL 變成 0，完全不使用 $z$，稱為**後驗崩潰**。常見的做法是訓練初期先降低 KL 的權重。

## 在圖片生成中的角色

潛在擴散模型先以自編碼器把圖片壓縮到小得多的潛在空間，再於其中執行[[diffusion-model|擴散]]，最後解碼，大幅節省運算。為了保持清晰，訓練時只加上很輕的 KL，並搭配感知損失與[[generative-adversarial-network|對抗損失]]。

# 程式實作 {#implementation level=5}

## 損失與抽樣

編碼器通常輸出 $\log \sigma^2$，這樣任何數字都合法，也比較穩定：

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

## 常見錯誤

1. **把 $\log \sigma^2$ 當成 $\sigma$。** 要先取一半再取指數。
2. **測試時仍然隨機抽樣。** 若要穩定的表示，直接使用 $\mu$。
3. **重建用平均、KL 用總和。** 兩項的比例會跟著圖片大小改變。

# 延伸學習 {#beyond level=6}

## 用途不只是生成

- **異常偵測**：只用正常資料訓練，還原得特別差的就可能是異常。
- **表示學習**：以少數幾個數字描述資料，方便比較或分群。

## 接下來可以讀什麼？

- [[diffusion-model|擴散模型]]：可以看成很多層、編碼器固定的 VAE。
- [[generative-adversarial-network|生成對抗網路]]。
