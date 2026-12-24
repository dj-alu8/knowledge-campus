---
id: vision-transformer
slug: vision-transformer
title: "視覺 Transformer"
englishTitle: "Vision Transformer (ViT)"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/vision-multimodal]
tags: ["ViT","圖塊","影像分類","歸納偏置"]
difficulty: advanced
summary: "ViT 證明不用卷積也能做好影像分類，前提是有足夠多的訓練資料。說明圖塊如何變成詞元、與 CNN 的取捨，以及解析度的成本。"
coreIdea: "把圖片切成小方塊，每一塊當成一個詞，直接交給處理文字的 Transformer。"
cover: { motif: dp/matrix, palette: sky }
metadata:
  constraints: ["資料不夠多時不如 CNN","圖塊變多時運算量以平方成長","原始版本只輸出單一尺度的特徵"]
  applications: ["影像分類","圖文模型的影像部分","影像切割與偵測的骨幹"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: transformer, note: "編碼器幾乎原封不動" }
  - { type: alternative, targetId: convolutional-neural-network, note: "內建鄰近與平移的假設，資料少時較有利" }
  - { type: related, targetId: bert, note: "沿用 [CLS] 詞元的做法" }
  - { type: used-by, targetId: clip, note: "作為影像編碼器" }
references:
  - { title: "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale", authors: "Alexey Dosovitskiy et al.", year: 2020, source: "arXiv:2010.11929", url: "https://arxiv.org/abs/2010.11929", verified: true }
  - { title: "Attention Is All You Need", authors: "Ashish Vaswani et al.", year: 2017, source: "arXiv:1706.03762", url: "https://arxiv.org/abs/1706.03762", verified: true }
  - { title: "Deep Residual Learning for Image Recognition", authors: "Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun", year: 2016, source: "CVPR 2016, 770–778", url: "https://doi.org/10.1109/CVPR.2016.90", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

[[transformer|Transformer]] 原本用來處理一串詞。**ViT** 的想法是：把圖片也變成一串「詞」。

```mermaid
flowchart LR
  A["圖片"] --> B["切成圖塊"]
  B --> C["攤平並投影"]
  C --> D["加上位置"]
  D --> E["Transformer 編碼器"]
  E --> F["類別"]
```

一張 224 × 224 的圖片，切成 16 × 16 的圖塊，共 $14 \times 14 = 196$ 塊。論文的標題就叫《一張圖片等於 16×16 個詞》。

## 與卷積的差別

[[convolutional-neural-network|卷積神經網路]]一次只看一小塊，一層一層擴大視野。ViT 從第一層起，任何一塊都能直接參考其他所有塊。

## 前提是資料夠多

以 130 萬張圖片訓練時，它比同等大小的 ResNet 略差；以 1400 萬到 3 億張預訓練後，則能追上或超越。

# 建立直覺 {#intuition level=2}

## 拼圖

把照片剪成 196 片拼圖，背面寫上編號。ViT 看著所有的片，自己找出哪些片彼此相關，例如左上的貓耳與中間的貓臉。

編號很重要：沒有它，打亂的拼圖對模型來說毫無差別。

## 先入為主的好處與壞處

CNN 一開始就相信兩件事：

1. 相鄰的像素比較有關係。
2. 貓在左邊或右邊都是貓。

這叫做**歸納偏置**。資料少時，這些正確的常識很有幫助。ViT 幾乎不預設，要從資料中自己學會，所以需要更多例子；但也因此不受這些假設限制。

# 運作原理 {#how-it-works level=3}

## 從圖片到詞元

1. **切塊**：$H \times W$ 的圖片切成 $P \times P$ 的圖塊，共 $N = HW / P^2$ 塊。
2. **攤平**：每塊有 $P^2 \times 3$ 個數字，$P = 16$ 時是 768 個。
3. **投影**：乘上同一個矩陣，變成固定長度的向量。
4. 最前面加上一個可學習的 `[class]` 詞元，和 [[bert|BERT]] 的 `[CLS]` 相同。
5. 每個位置加上可學習的**位置向量**。

接著送進標準的 Transformer 編碼器，最後以 `[class]` 的輸出分類。

## 逐步範例

4 × 4 的圖片，$P = 2$：

| 圖塊 | 內容 |
| :-: | --- |
| 1 | 1, 2, 5, 6 |
| 2 | 3, 4, 7, 8 |
| 3 | 9, 10, 13, 14 |
| 4 | 11, 12, 15, 16 |

圖片由左至右、由上而下填入 1 到 16。

## 換成更高的解析度

圖塊大小不變，數量就會增加：

| 圖片 | 圖塊數 | 加上 [class] | 注意力的比較次數 |
| :-: | :-: | :-: | :-: |
| 224 | 196 | 197 | 約 3.9 萬 |
| 384 | 576 | 577 | 約 33 萬 |

邊長變 1.7 倍，比較次數約為 8.6 倍。原本的位置向量不夠用，要以內插產生新的。

# 深入分析 {#deep-dive level=4}

## 模型大小

| 模型 | 層數 | 向量長度 | 注意力頭 | 參數 |
| --- | :-: | :-: | :-: | :-: |
| ViT-Base | 12 | 768 | 12 | 8600 萬 |
| ViT-Large | 24 | 1024 | 16 | 3.07 億 |
| ViT-Huge | 32 | 1280 | 16 | 6.32 億 |

「ViT-L/16」表示 Large，圖塊邊長 16。圖塊越小越精細，也越貴。

## 切塊其實就是卷積

第 1 到 3 步等於一個大小 $P$、步幅 $P$ 的卷積，許多實作也確實這樣寫。所以「完全沒有卷積」要看怎麼定義；重點在於之後不再使用卷積。

## 它自己學會了鄰近

論文檢視學到的位置向量，發現相鄰圖塊的向量比較相似，同一列與同一行也有關聯。模型從一維的編號中，自己找出了二維的結構。

## 與 CNN 比較

| | CNN | ViT |
| --- | --- | --- |
| 第一層的視野 | 局部 | 整張圖 |
| 內建假設 | 鄰近、平移 | 很少 |
| 資料少時 | 較好 | 較差 |
| 解析度提高 | 大致隨像素數成長 | 隨圖塊數的平方成長 |

# 程式實作 {#implementation level=5}

## 切塊

圖片是二維陣列（單一通道），回傳每塊攤平後的內容；`tokens` 計算送進模型的長度：

```python
def patches(image, size):
    height, width = len(image), len(image[0])
    if height % size or width % size:
        raise ValueError("邊長必須能被圖塊整除")
    return [[image[r][c] for r in range(top, top + size) for c in range(left, left + size)]
            for top in range(0, height, size) for left in range(0, width, size)]

def tokens(side, size):
    return (side // size) ** 2 + 1                        # 加上 [class]
```

```javascript
function patches(image, size) {
  const height = image.length, width = image[0].length
  if (height % size || width % size) throw new Error('邊長必須能被圖塊整除')
  const out = []
  for (let top = 0; top < height; top += size) {
    for (let left = 0; left < width; left += size) {
      out.push(image.slice(top, top + size).flatMap((row) => row.slice(left, left + size)))
    }
  }
  return out
}

function tokens(side, size) {
  return Math.floor(side / size) ** 2 + 1                 // 加上 [class]
}
```

## 常見錯誤

1. **忘記加位置向量。** 模型分不出圖塊的位置。
2. **圖片邊長不能被圖塊整除。** 要先縮放或裁切。
3. **在小資料集上從頭訓練。** 應使用預訓練的權重再微調。

# 延伸學習 {#beyond level=6}

## 影響

同一種架構能同時處理文字與圖片，讓兩者容易結合。[[clip|CLIP]] 用它當影像編碼器；[[diffusion-model|擴散模型]]也出現了以圖塊與 Transformer 取代卷積的版本（DiT）。

## 接下來可以讀什麼？

- [[clip|CLIP]]：讓圖片與文字共用同一個空間。
- [[residual-network|殘差網路]]：ViT 論文主要的比較對象。
