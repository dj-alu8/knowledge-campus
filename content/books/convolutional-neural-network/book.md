---
id: convolutional-neural-network
slug: convolutional-neural-network
title: "卷積神經網路"
englishTitle: "Convolutional Neural Networks"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/deep-learning, artificial-intelligence/vision-multimodal]
tags: ["卷積","池化","影像辨識","感受野"]
difficulty: intermediate
summary: "卷積讓網路以很少的參數處理圖片：只看附近、到處共用。先找邊緣，再組合成形狀與物體。"
coreIdea: "用同一個小放大鏡掃過整張圖，在每個位置找同樣的花紋。"
cover: { motif: dp/matrix, palette: sky }
metadata:
  constraints: ["對旋轉與縮放沒有天生的抵抗力","要疊很多層才能看到整張圖","可能依賴背景或紋理而不是物體本身"]
  applications: ["影像分類與物件偵測","醫學影像","手寫辨識","聲音頻譜分析"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "卷積層是一種特殊的層" }
  - { type: related, targetId: backpropagation, note: "共用的權重把各位置的梯度相加" }
  - { type: alternative, targetId: vision-transformer, note: "把圖片切成小塊，交給 Transformer" }
  - { type: improvement, targetId: residual-network, note: "以捷徑讓網路能疊得更深" }
references:
  - { title: "Gradient-Based Learning Applied to Document Recognition", authors: "Y. LeCun, L. Bottou, Y. Bengio, P. Haffner", year: 1998, source: "Proceedings of the IEEE 86(11), 2278–2324", url: "https://doi.org/10.1109/5.726791", verified: true }
  - { title: "ImageNet Classification with Deep Convolutional Neural Networks", authors: "Alex Krizhevsky, Ilya Sutskever, Geoffrey E. Hinton", year: 2017, source: "Communications of the ACM 60(6), 84–90", url: "https://doi.org/10.1145/3065386", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**卷積層**有一組很小的**濾鏡**（例如 3×3）。把濾鏡放在圖片左上角，對應位置相乘再加總，得到一個數字；往右移一格再算一次，直到掃完整張圖。結果稱為**特徵圖**，數值越大代表那裡越像濾鏡要找的花紋。

## 簡單範例

圖片左邊暗（0）、右邊亮（1），濾鏡專門找「左暗右亮」的垂直邊緣：

| 圖片（每列相同） | 濾鏡（每列相同） | 特徵圖（每列相同） |
| :-: | :-: | :-: |
| 0 0 1 1 1 | −1 0 1 | 3 3 0 |

特徵圖在有邊緣的地方得到 3，在均勻明亮的地方得到 0。

濾鏡的數值不是人設計的，而是像其他權重一樣學出來的。

## 整體結構

卷積 → ReLU → 池化，重複幾次後，由最後的層判斷類別。

# 建立直覺 {#intuition level=2}

## 生活化比喻

要在一大張街景裡找貓，你不會背下「第 3 列第 27 行是貓耳朵」。你心裡有「尖尖的耳朵長什麼樣」，然後眼睛掃過每個地方。貓在左邊或右邊，用的是同一個標準。

## 兩個關鍵想法

- **局部連接**：判斷邊緣只需要看附近的像素，不必看整張圖。
- **權重共用**：左上角有用的濾鏡，右下角也有用，因此全圖共用一組。

效果很驚人。32×32 的彩色圖片，要產生 16 張同樣大小的輸出：

| 做法 | 參數 |
| --- | ---: |
| 全連接 | 50,348,032 |
| 16 個 3×3 濾鏡 | **448** |

# 運作原理 {#how-it-works level=3}

## 輸出有多大？

輸入邊長 $n$、濾鏡 $k$、四周補零 $p$、每次移動 $s$ 格：

$$
\left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1
$$

| $n$ | $k$ | $p$ | $s$ | 輸出 |
| :-: | :-: | :-: | :-: | :-: |
| 5 | 3 | 0 | 1 | 3 |
| 32 | 3 | 1 | 1 | 32（大小不變） |
| 32 | 5 | 0 | 1 | 28 |
| 224 | 7 | 3 | 2 | 112 |

## 彩色圖片與多個濾鏡

彩色圖片有紅、綠、藍三個通道，一個 3×3 濾鏡其實是 3×3×3，加上一個偏差。16 個濾鏡共有 $16 \times (27 + 1) = 448$ 個參數，產生 16 張特徵圖，成為下一層的輸入通道。

## 池化

2×2 **最大池化**把每四格留下最大的一格，邊長減半。它減少計算量，也讓特徵稍微移動時結果不變：

| 輸入 | | | | 輸出 | |
| :-: | :-: | :-: | :-: | :-: | :-: |
| **7** | 2 | 1 | 0 | 7 | 5 |
| 3 | 1 | **5** | 4 | | |
| 0 | 6 | 2 | **8** | 9 | 8 |
| **9** | 1 | 3 | 3 | | |

# 深入分析 {#deep-dive level=4}

## 感受野：看得多遠？

一個 3×3 卷積只看到 3×3。再疊一層，第二層的每一格看到第一層的 3×3，也就是原圖的 5×5。疊三層是 7×7。

| 做法 | 感受野 | 每組通道的權重 |
| --- | :-: | :-: |
| 一個 7×7 | 7×7 | 49 |
| 三個 3×3 | 7×7 | 27 |

用小濾鏡疊多層，參數較少，中間還多了兩次非線性轉折。

## 等變與不變

圖片向右移 2 格，特徵圖也跟著向右移 2 格，這稱為**平移等變**（邊界除外，步伐為 1 時）。池化與最後的彙整，則讓分類結果對位置**大致不變**。旋轉與縮放沒有這種性質，通常靠資料增強補足。

## 其實是互相關

數學上的卷積要先把濾鏡翻轉 180 度，深度學習中多半省略。因為濾鏡是學出來的，翻不翻只是換個排列，結果沒有差別。

## 學到了什麼？

觀察訓練好的網路，前面的層常出現邊緣與顏色，較後面的層對紋理、局部形狀與物體有反應。但它也可能學到捷徑，例如以草地判斷「牛」，一到沙灘上就認不出來。

# 程式實作 {#implementation level=5}

## 卷積與池化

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
  const at = (r, c) => image[r - padding]?.[c - padding] ?? 0       // 圖片外視為 0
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

## 常見錯誤

1. **大小算錯。** 卷積層接到全連接層時，要先算出特徵圖的實際大小。
2. **通道順序不同。** 有的函式庫是「高、寬、通道」，有的是「通道、高、寬」。
3. **訓練與使用時的前處理不同。** 例如一邊把像素除以 255，另一邊沒有。
4. **太早縮小。** 小物體的資訊在前幾層就消失了。

# 延伸學習 {#beyond level=6}

## 里程碑

- **LeNet-5**（1998）：LeCun 等人用於辨識手寫字元，確立了卷積與縮小交替的結構。
- **AlexNet**（2012）：在 ImageNet 競賽中前五名錯誤率為 15.3%，第二名是 26.2%。它使用 ReLU、dropout 與 GPU，帶動了深度學習的熱潮。
- 之後的[[residual-network|殘差網路]]以捷徑連接，讓上百層的網路也能訓練。

## 比較

| | 全連接 | 卷積 | [[transformer|Transformer]] |
| --- | --- | --- | --- |
| 內建的假設 | 沒有 | 附近的像素相關、位置不影響花紋 | 很少，需另加位置資訊 |
| 資料需求 | 圖片任務上很大 | 較少 | 通常較多 |
| 看到整張圖 | 一層 | 需要疊很多層 | 一層 |

## 接下來可以讀什麼？

- [[backpropagation|反向傳播]]：濾鏡怎麼學出來。
- [[residual-network|殘差網路]]：如何訓練上百層。
- [[vision-transformer|視覺 Transformer]]：不用卷積的做法。
- [[overfitting|過度擬合]]：為什麼要做資料增強。
