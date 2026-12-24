---
id: residual-network
slug: residual-network
title: "殘差網路 ResNet"
englishTitle: "Residual Networks (ResNet)"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/vision-multimodal, artificial-intelligence/deep-learning]
tags: ["ResNet","殘差連接","捷徑","深層網路"]
difficulty: intermediate
summary: "網路加深後反而更難訓練。殘差連接讓輸入直接跳過幾層再相加，使上百層的網路也能訓練，如今幾乎所有深層模型都採用。"
coreIdea: "每一層不必重做整個輸出，只要學「該在輸入上改變多少」，再加回去。"
cover: { motif: shortest-path/relax, palette: moss }
metadata:
  constraints: ["相加的兩邊形狀必須相同","加深的效益會遞減","運算量仍隨層數增加"]
  applications: ["影像分類與偵測","Transformer 的每個區塊","擴散模型的去噪網路"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: convolutional-neural-network, note: "原始版本由卷積層組成" }
  - { type: prerequisite, targetId: backpropagation, note: "重點在梯度如何通過" }
  - { type: used-by, targetId: transformer, note: "每個子層都有殘差連接" }
  - { type: related, targetId: recurrent-neural-network, note: "LSTM 同樣以加法保留資訊" }
references:
  - { title: "Deep Residual Learning for Image Recognition", authors: "Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun", year: 2016, source: "CVPR 2016, 770–778", url: "https://doi.org/10.1109/CVPR.2016.90", verified: true }
  - { title: "Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift", authors: "Sergey Ioffe, Christian Szegedy", year: 2015, source: "arXiv:1502.03167", url: "https://arxiv.org/abs/1502.03167", verified: true }
  - { title: "ImageNet Classification with Deep Convolutional Neural Networks", authors: "Alex Krizhevsky, Ilya Sutskever, Geoffrey E. Hinton", year: 2017, source: "Communications of the ACM 60(6), 84–90", url: "https://doi.org/10.1145/3065386", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

照理說，網路越深越強。但 2015 年的實驗發現，56 層的網路連**訓練資料**都學得比 20 層差。

**殘差網路**的解法很簡單：把輸入直接加到幾層之後的輸出上。

```mermaid
flowchart LR
  X["x"] --> A["卷積"]
  A --> B["卷積"]
  B --> P(("+"))
  X -->|"捷徑"| P
  P --> Y["F(x) + x"]
```

中間那幾層只需要學 $F(x)$，也就是**輸入與目標的差異**，稱為殘差。

## 為什麼有用？

如果某幾層派不上用場，只要讓 $F(x) = 0$，輸出就等於輸入，至少不會變差。

這個做法讓網路能訓練到 152 層，並在 2015 年的 ImageNet 影像分類競賽獲得第一名。

# 建立直覺 {#intuition level=2}

## 修改草稿

要一個人把整篇文章重寫一遍，再交給下一個人重寫，經過 50 個人之後多半已面目全非。

換個方式：每個人拿到草稿，只在上面**標註修改**。沒有意見就原封不動往下傳。50 個人之後，原稿還在，加上每個人的改進。

殘差連接就是第二種方式。

## 這不是過度擬合

[[overfitting|過度擬合]]是訓練成績好、測試成績差。這裡連訓練成績都變差，表示問題在於**難以最佳化**：好的答案存在，但[[gradient-descent|梯度下降]]找不到。

# 運作原理 {#how-it-works level=3}

## 殘差區塊

$$
y = F(x) + x
$$

原始的 $F$ 是：卷積 → 正規化 → ReLU → 卷積 → 正規化，相加之後再做一次 ReLU。

## 形狀不同時

相加的兩邊必須一樣大。當通道增加、圖片縮小時，捷徑上用 $1 \times 1$ 卷積調整形狀，或直接補零。

## 瓶頸設計

50 層以上的版本用三個卷積降低運算量：

| 卷積 | 作用 |
| --- | --- |
| $1 \times 1$ | 減少通道 |
| $3 \times 3$ | 在較少的通道上做主要運算 |
| $1 \times 1$ | 恢復通道 |

## 逐步範例：梯度

若每層的導數都是 0.1，經過 10 層：

- 沒有捷徑：$0.1^{10} = 0.0000000001$。
- 有捷徑：每層是 $1 + 0.1$，$1.1^{10} \approx 2.59$。

前者幾乎傳不到最前面，後者可以。

# 深入分析 {#deep-dive level=4}

## 梯度有一條直達的路

對 $L$ 個相加的區塊（忽略相加後的 ReLU），$x_L = x_l + \sum_{i=l}^{L-1} F_i(x_i)$，所以

$$
\frac{\partial E}{\partial x_l} = \frac{\partial E}{\partial x_L} \left( 1 + \frac{\partial}{\partial x_l} \sum_{i=l}^{L-1} F_i(x_i) \right)
$$

括號中的 **1** 表示誤差能不經任何權重直接傳回去，不容易剛好全部抵消。

## 論文說的原因不是梯度消失

原作者使用了批次正規化，並確認梯度沒有消失，因此認為退化另有原因，例如收斂極慢。「殘差連接解決梯度消失」是常見但過度簡化的說法；比較準確的是：它讓網路**更容易最佳化**。

## 很多條路徑

兩個區塊展開後是 $(1 + f_1)(1 + f_2) = 1 + f_1 + f_2 + f_1 f_2$，有四條路。$n$ 個區塊就有 $2^n$ 條，長短不一。這讓它有點像許多深淺不同的網路組合在一起。

## 不是越深越好

論文在小型資料集上訓練了 1202 層的網路，訓練誤差很低，測試結果卻不如 110 層的版本，作者認為是過度擬合。

# 程式實作 {#implementation level=5}

## 比較有無捷徑

每一層是 $w \tanh(x)$。函式同時回傳輸出與輸出對輸入的導數：

```python
import math

def network(x, weights, shortcut):
    """回傳 (輸出, 輸出對輸入的導數)"""
    slope = 1.0
    for w in weights:
        t = math.tanh(x)
        change, local = w * t, w * (1 - t * t)
        if shortcut:
            x, slope = x + change, slope * (1 + local)    # 只加上改變的部分
        else:
            x, slope = change, slope * local
    return x, slope
```

```javascript
// 回傳 [輸出, 輸出對輸入的導數]
function network(x, weights, shortcut) {
  let slope = 1
  for (const w of weights) {
    const t = Math.tanh(x), change = w * t, local = w * (1 - t * t)
    if (shortcut) {
      x += change                                         // 只加上改變的部分
      slope *= 1 + local
    } else {
      x = change
      slope *= local
    }
  }
  return [x, slope]
}
```

20 層、每個權重 0.5 時，沒有捷徑的導數小於百萬分之一，有捷徑時仍大於 1。

## 常見錯誤

1. **形狀不同仍直接相加。** 有些函式庫會自動擴展，不報錯卻算錯。
2. **把相加寫成串接。** 那是另一種設計（DenseNet）。
3. **就地修改 `x`。** 捷徑需要的是修改前的值。

# 延伸學習 {#beyond level=6}

## 影響

「加回輸入」已成為深度學習的基本零件。[[transformer|Transformer]] 的每個子層、[[diffusion-model|擴散模型]]的去噪網路，都使用殘差連接。

## 接下來可以讀什麼？

- [[convolutional-neural-network|卷積神經網路]]：區塊裡的零件。
- [[vision-transformer|視覺 Transformer]]：不用卷積處理圖片。
