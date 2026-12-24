---
id: transformer
slug: transformer
title: "Transformer 與注意力機制"
englishTitle: "Transformers and Attention"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/deep-learning, artificial-intelligence/language-models]
tags: ["自注意力","查詢鍵值","多頭注意力","語言模型"]
difficulty: advanced
summary: "以注意力取代逐字處理，讓序列中任何兩個位置直接溝通，也適合平行運算。它是現代大型語言模型的基礎。"
coreIdea: "每個字都去問其他所有字「你和我有多相關？」，再依相關程度把它們的資訊混合起來。"
cover: { motif: graph/bfs, palette: plum }
metadata:
  constraints: ["運算量隨長度的平方成長","本身不知道順序，必須加入位置資訊","需要大量資料與算力"]
  applications: ["機器翻譯","大型語言模型","影像與語音處理","蛋白質結構預測"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "注意力之外仍有全連接層" }
  - { type: related, targetId: word-embedding, note: "輸入是詞向量" }
  - { type: related, targetId: residual-network, note: "每個子層都有殘差連接" }
  - { type: related, targetId: backpropagation, note: "靠殘差連接讓梯度穿過很多層" }
  - { type: used-by, targetId: bert, note: "只用編碼器，擅長理解" }
  - { type: used-by, targetId: gpt, note: "只用解碼器，擅長產生文字" }
  - { type: related, targetId: hash-table, note: "查詢、鍵、值的說法可以類比查表" }
references:
  - { title: "Attention Is All You Need", authors: "Ashish Vaswani et al.", year: 2017, source: "arXiv:1706.03762", url: "https://arxiv.org/abs/1706.03762", verified: true }
  - { title: "Neural Machine Translation by Jointly Learning to Align and Translate", authors: "Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio", year: 2014, source: "arXiv:1409.0473", url: "https://arxiv.org/abs/1409.0473", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

「**動物**沒有過馬路，因為**牠**太累了。」要理解「牠」，必須連回「動物」。**注意力**讓每個字直接參考句子中的任何一個字，不論距離多遠。

Transformer 是以注意力為核心的神經網路，出自 2017 年的論文《Attention Is All You Need》。

## 每個字準備三樣東西

| 名稱 | 意思 |
| --- | --- |
| 查詢 Query | 我在找什麼？ |
| 鍵 Key | 我是什麼樣的內容？ |
| 值 Value | 若你注意我，我會提供什麼？ |

用自己的查詢和每個字的鍵比對，得到相關程度，再依此把所有字的值加權平均。

```mermaid
flowchart LR
  X["輸入向量"] --> Q["Q"]
  X --> K["K"]
  X --> V["V"]
  Q --> S["內積 ÷ √d"]
  K --> S
  S --> P["softmax<br/>權重"]
  P --> O["加權平均"]
  V --> O
```

## 為什麼重要？

先前的循環網路要一個字一個字處理，既難以平行，也容易忘記很前面的內容。注意力一步就能看到全部。

# 建立直覺 {#intuition level=2}

## 生活化比喻

你走進一場研討會，心裡有個問題（查詢）。每個人胸前掛著名牌，寫著自己的專長（鍵）。你看過所有名牌後，花 70% 的時間和最相關的人談、20% 和另一位談，剩下的分給其他人，最後把聽到的內容（值）綜合起來。

在自注意力中，每個字同時是提問者，也是掛著名牌的人。

## 和查表有什麼不同？

[[hash-table|雜湊表]]的鍵必須完全相符，只取回一個值。注意力是**柔軟的查表**：每個鍵都符合一點點，取回的是全部的加權平均。因為權重連續變化，所以能用[[gradient-descent|梯度下降]]學習。

# 運作原理 {#how-it-works level=3}

## 公式

$$
\text{Attention}(Q, K, V) = \text{softmax}\!\left( \frac{Q K^\top}{\sqrt{d}} \right) V
$$

$d$ 是鍵的長度，softmax 把一列分數變成總和為 1 的權重。

## 逐步範例

查詢是 $[1, 0]$，$d = 2$：

| 鍵 | 值 | 內積 | 除以 $\sqrt{2}$ | 權重 |
| :-: | :-: | :-: | :-: | :-: |
| $[1, 0]$ | 10 | 1 | 0.707 | 0.401 |
| $[0, 1]$ | 20 | 0 | 0 | 0.198 |
| $[1, 1]$ | 30 | 1 | 0.707 | 0.401 |

結果是 $0.401 \times 10 + 0.198 \times 20 + 0.401 \times 30 \approx 20$。

## 一個 Transformer 區塊

1. **多頭注意力**：把向量分成幾份，各自學不同的關係，例如一個看文法、一個看指代，最後合併。實際上各頭學到什麼不一定這麼分明。
2. 加回原本的輸入（殘差連接），再做正規化。
3. 對每個位置各自套用同一個小型[[neural-network|神經網路]]。
4. 再加回並正規化。

把很多個區塊疊起來，就是完整的模型。

## 語言模型不能偷看

預測下一個字時，不能看到後面的答案。做法是把未來位置的分數設為 $-\infty$，softmax 之後權重就是 0，稱為**因果遮罩**。

# 深入分析 {#deep-dive level=4}

## 為什麼要除以 √d？

假設查詢與鍵的每個分量互相獨立、平均為 0、變異數為 1，內積 $\sum_{i=1}^{d} q_i k_i$ 的變異數就是 $d$，典型大小約為 $\sqrt{d}$。$d = 512$ 時分數常達二十幾，softmax 會幾乎把全部權重給最大的那個，梯度接近 0 而學不動。除以 $\sqrt{d}$ 讓分數維持在合適的大小。

## 它不知道順序

打亂輸入的順序，自注意力的輸出只會跟著打亂，內容不變。所以「狗咬人」與「人咬狗」對它是一樣的。必須把**位置資訊**加進輸入，原論文使用不同頻率的正弦與餘弦波，後來也有許多其他做法。

## 成本

| | 每層運算 | 可否平行 | 任兩個位置的距離 |
| --- | :-: | :-: | :-: |
| 自注意力 | $O(n^2 d)$ | 可以 | 1 步 |
| 循環網路 | $O(n d^2)$ | 必須依序 | 最多 $n$ 步 |

長度加倍，注意力的運算量變成 4 倍。這是限制文章長度的主因之一，也因此有許多減少成本的研究。

## 注意力權重能當作解釋嗎？

要謹慎。權重顯示資訊從哪裡混合進來，但經過許多層與多個頭之後，不能直接當成模型「為什麼」這樣回答的理由。

# 程式實作 {#implementation level=5}

## 從零寫出注意力

```python
import math

def softmax(scores):
    top = max(scores)
    exps = [math.exp(s - top) for s in scores]      # 減去最大值以避免溢位
    return [e / sum(exps) for e in exps]

def attention(Q, K, V, causal=False):
    """回傳 (輸出, 權重)"""
    d = len(K[0])
    outputs, all_weights = [], []
    for i, q in enumerate(Q):
        scores = [sum(a * b for a, b in zip(q, k)) / math.sqrt(d) for k in K]
        if causal:
            scores = [s if j <= i else -math.inf for j, s in enumerate(scores)]   # 不能看未來
        weights = softmax(scores)
        outputs.append([sum(w * v[c] for w, v in zip(weights, V)) for c in range(len(V[0]))])
        all_weights.append(weights)
    return outputs, all_weights
```

```javascript
function softmax(scores) {
  const top = Math.max(...scores)
  const exps = scores.map((s) => Math.exp(s - top))  // 減去最大值以避免溢位
  const total = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / total)
}

// 回傳 [輸出, 權重]
function attention(Q, K, V, causal = false) {
  const d = K[0].length
  const weights = Q.map((q, i) => softmax(K.map((k, j) =>
    causal && j > i ? -Infinity                      // 不能看未來
      : k.reduce((sum, v, c) => sum + v * q[c], 0) / Math.sqrt(d))))
  const outputs = weights.map((row) => V[0].map((_, c) => row.reduce((sum, w, j) => sum + w * V[j][c], 0)))
  return [outputs, weights]
}
```

加上遮罩後，第一個位置只能看自己，因此輸出就是自己的值。

## 常見錯誤

1. **softmax 做在錯誤的方向。** 每個查詢對所有鍵的權重總和要是 1。
2. **在 softmax 之後才遮罩。** 剩下的權重加起來不再是 1。
3. **忘記遮住補齊用的空白字元。**
4. **指數溢位。** 先減去最大值，結果不變但安全。

# 延伸學習 {#beyond level=6}

## 由來

2014 年 Bahdanau 等人在翻譯模型中加入注意力，讓輸出每個字時能回頭看原文的不同位置，當時仍搭配[[recurrent-neural-network|循環神經網路]]。2017 年的論文拿掉循環，只留下注意力。

## 三種形式

| 形式 | 能看到 | 典型用途 |
| --- | --- | --- |
| 只有編碼器，例如 [[bert|BERT]] | 前後文 | 分類、搜尋用的向量 |
| 只有解碼器，例如 [[gpt|GPT]] | 只有前文 | 產生文字的語言模型 |
| 編碼器加解碼器 | 全部原文與已輸出的部分 | 翻譯 |

## 流暢不等於正確

語言模型學的是「什麼樣的文字常接在後面」，可能寫出語氣肯定卻錯誤的內容。重要的事實仍需要查證。

## 接下來可以讀什麼？

- [[backpropagation|反向傳播]]：這些矩陣怎麼學出來。
- [[gpt|GPT 與大型語言模型]]：如何用它產生文字。
- [[vision-transformer|視覺 Transformer]]：把同樣的方法用在圖片上。
