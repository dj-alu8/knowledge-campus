---
id: clip
slug: clip
title: "CLIP：連結圖片與文字"
englishTitle: "CLIP: Connecting Images and Text"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/vision-multimodal]
tags: ["CLIP","對比學習","多模態","零樣本分類"]
difficulty: advanced
summary: "CLIP 以 4 億組網路上的圖文配對訓練。學成之後，只要寫出類別名稱就能分類圖片，不必另外準備標註資料。"
coreIdea: "讓一張圖片與描述它的文字在同一個空間裡靠近，與其他文字遠離。"
cover: { motif: graph/network, palette: terracotta }
metadata:
  constraints: ["不擅長計數與空間關係","結果受文字寫法影響","會帶入網路資料的偏見"]
  applications: ["以文字搜尋圖片","零樣本分類","引導圖片生成","圖文模型的影像輸入"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: transformer, note: "文字編碼器是 Transformer" }
  - { type: related, targetId: vision-transformer, note: "常用的影像編碼器" }
  - { type: related, targetId: word-embedding, note: "同樣以距離表示意思相近" }
  - { type: used-by, targetId: diffusion-model, note: "把文字提示變成生成的條件" }
references:
  - { title: "Learning Transferable Visual Models From Natural Language Supervision", authors: "Alec Radford et al.", year: 2021, source: "arXiv:2103.00020", url: "https://arxiv.org/abs/2103.00020", verified: true }
  - { title: "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale", authors: "Alexey Dosovitskiy et al.", year: 2020, source: "arXiv:2010.11929", url: "https://arxiv.org/abs/2010.11929", verified: true }
  - { title: "Deep Residual Learning for Image Recognition", authors: "Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun", year: 2016, source: "CVPR 2016, 770–778", url: "https://doi.org/10.1109/CVPR.2016.90", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

傳統的影像分類只認得訓練時列出的類別。想多認一種，就得重新標註與訓練。

**CLIP**（OpenAI，2021）改用網路上現成的「圖片與說明文字」學習。它把圖片與文字都變成向量，配對的彼此靠近：

```mermaid
flowchart LR
  I["貓的照片"] --> IE["影像編碼器"]
  T["「一張貓的照片」"] --> TE["文字編碼器"]
  IE --> S["同一個向量空間"]
  TE --> S
```

## 不必訓練就能分類

要判斷一張照片是貓還是狗，只要準備兩句話：

- 「一張貓的照片」
- 「一張狗的照片」

看圖片的向量與哪一句比較近，就是答案。這稱為**零樣本分類**：模型沒有為這個任務看過任何標註的例子。

# 建立直覺 {#intuition level=2}

## 配對遊戲

桌上有 5 張照片與 5 張說明卡，請把它們配對。你不需要替照片取名字，只要判斷「哪一張卡最合適」。

CLIP 每次玩的是 32,768 張照片與 32,768 張卡。其他照片的說明自然成了錯誤選項，不必另外準備。

## 為什麼不直接讓模型寫出說明？

同一張照片可以有很多種寫法：「一隻狗」「公園裡的黃金獵犬」「我家毛小孩」。要求一字不差太難，也沒必要。只問「配不配」簡單得多，論文發現這樣學得更有效率。

# 運作原理 {#how-it-works level=3}

## 兩個編碼器

- **影像編碼器**：[[residual-network|ResNet]] 或 [[vision-transformer|ViT]]。
- **文字編碼器**：[[transformer|Transformer]]。

兩邊的輸出各自投影到相同長度，再把長度調整為 1，內積就等於餘弦相似度。

## 對比學習

一批 $N$ 組配對，計算 $N \times N$ 個相似度：

| | 文字 1 | 文字 2 | 文字 3 |
| --- | :-: | :-: | :-: |
| **圖片 1** | ✔ 要大 | 要小 | 要小 |
| **圖片 2** | 要小 | ✔ 要大 | 要小 |
| **圖片 3** | 要小 | 要小 | ✔ 要大 |

每一列是一題「哪段文字屬於這張圖？」，每一行是一題「哪張圖屬於這段文字？」。兩個方向的交叉熵取平均：

$$
L = \frac{1}{2N} \sum_{i=1}^{N} \left( -\log \frac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ij}/\tau}} - \log \frac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ji}/\tau}} \right)
$$

$\tau$ 是**溫度**，由模型自己學習，初始值為 0.07。

## 溫度的作用

兩組完美配對（自己為 1、其他為 0）：$\tau = 1$ 時損失是 0.313，$\tau = 0.07$ 時幾乎是 0。相似度只介於 −1 與 1，不放大的話，再完美的配對也會被判為不夠確定。

# 深入分析 {#deep-dive level=4}

## 零樣本的成績

最好的 CLIP 模型在 ImageNet 上不看任何訓練例子，正確率是 76.2%，與用 128 萬張標註圖片訓練的原始 ResNet-50 相當。

提示的寫法有影響。只寫「crane」可能是鶴或起重機；寫成「a photo of a crane, a type of bird」就清楚多了。

## 它學到的是關聯，不是理解

| 擅長 | 不擅長 |
| --- | --- |
| 常見物品、場景、風格 | 數有幾個 |
| 圖中明顯的文字 | 誰在左、誰在右 |
| 換了畫風的同類物品 | 醫學影像等專業領域 |

圖片裡的文字也會影響判斷：在蘋果上貼一張寫著別的東西的紙條，就可能讓它認錯。

## 批次為什麼要大？

$N$ 越大，錯誤選項越多，題目越難，學到的區別越細。代價是記憶體。另外，若一批中有兩張很像的圖，彼此的說明其實也合適，卻會被當成錯誤答案。

# 程式實作 {#implementation level=5}

## 對比損失與零樣本分類

輸入是已經算好的向量，兩邊第 $i$ 個互相配對：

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
    return (one_way(s) + one_way(list(zip(*s)))) / 2      # 圖找文、文找圖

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
  return (oneWay(s) + oneWay(columns)) / 2                // 圖找文、文找圖
}

function classify(image, texts) {
  const [row] = similarities([image], texts)
  return row.indexOf(Math.max(...row))
}
```

## 常見錯誤

1. **忘記把向量長度調整為 1。** 相似度會受長度影響。
2. **只算一個方向的損失。** 原始做法兩個方向都算。
3. **類別只寫一個單字。** 放進句子中通常比較準。

# 延伸學習 {#beyond level=6}

## 影響

CLIP 讓「用文字描述圖片」成為通用的介面。它可以搜尋圖片，也能把文字提示轉成[[diffusion-model|擴散模型]]的條件。許多能看圖的語言模型，也使用類似方法訓練的影像編碼器。

## 接下來可以讀什麼？

- [[diffusion-model|擴散模型]]：由文字產生圖片。
- [[gpt|GPT 與大型語言模型]]：由文字產生文字。
