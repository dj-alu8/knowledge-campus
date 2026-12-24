---
id: bert
slug: bert
title: "BERT：雙向語言理解"
englishTitle: "BERT: Bidirectional Language Understanding"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/language-models]
tags: ["BERT","編碼器","遮罩語言模型","預訓練","微調"]
difficulty: advanced
summary: "BERT 是只有編碼器的 Transformer。先以大量未標註的文字做克漏字預訓練，再以少量標註資料微調，就能用於分類、問答與搜尋。"
coreIdea: "遮住句子裡的幾個詞，讓模型同時看左右兩邊把它猜回來，藉此學會理解語言。"
cover: { motif: string/match, palette: mustard }
metadata:
  constraints: ["不擅長產生文字","原始版本一次最多 512 個詞元","直接取平均的句子向量品質不佳，通常需要另外訓練"]
  applications: ["文字分類","問答與資訊擷取","搜尋排序","句子向量"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: transformer, note: "由 Transformer 的編碼器組成" }
  - { type: improvement, targetId: word-embedding, note: "同一個詞在不同句子有不同向量" }
  - { type: alternative, targetId: gpt, note: "只看前文，擅長產生文字" }
  - { type: related, targetId: overfitting, note: "預訓練讓少量標註資料也夠用" }
references:
  - { title: "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding", authors: "Jacob Devlin, Ming-Wei Chang, Kenton Lee, Kristina Toutanova", year: 2019, source: "NAACL 2019, 4171–4186", url: "https://doi.org/10.18653/v1/N19-1423", verified: true }
  - { title: "RoBERTa: A Robustly Optimized BERT Pretraining Approach", authors: "Yinhan Liu et al.", year: 2019, source: "arXiv:1907.11692", url: "https://arxiv.org/abs/1907.11692", verified: true }
  - { title: "Attention Is All You Need", authors: "Ashish Vaswani et al.", year: 2017, source: "arXiv:1706.03762", url: "https://arxiv.org/abs/1706.03762", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

請填空：「我把錢存進____，順便領了一張提款卡。」

你能填出「銀行」，是因為看了**前後兩邊**。**BERT** 就是用幾十億次這樣的克漏字練習學會語言的模型。

BERT 是 Bidirectional Encoder Representations from Transformers 的縮寫，由 Google 的研究者在 2018 年提出。

## 兩個階段

| 階段 | 資料 | 目標 |
| --- | --- | --- |
| 預訓練 | 大量沒有標註的文字 | 學會語言的一般規律 |
| 微調 | 少量有標註的例子 | 學會一項任務，例如判斷評論好壞 |

預訓練只要做一次，之後許多任務都能從它開始。

## 它不是聊天模型

BERT 擅長**理解**：替整句或每個詞產生向量，再用來分類、比對或標記。要產生文字，請看 [[gpt|GPT]]。

# 建立直覺 {#intuition level=2}

## 只看一邊會怎樣？

- 只看左邊：「我想喝熱____」 可能是茶、咖啡、湯。
- 兩邊都看：「我想喝熱____，要加奶泡」 多半是咖啡。

右邊的線索常常才是關鍵。產生文字的模型必須遮住右邊，因為那是還沒寫出來的答案；而理解一段**已經寫好**的文字時，沒有理由不看。

## 同一個詞，不同的向量

[[word-embedding|詞嵌入]]給「蘋果」固定的向量。BERT 則讓每個詞與整句互相注意：

- 「**蘋果**發表新手機」→ 靠近公司。
- 「**蘋果**削皮再吃」→ 靠近水果。

# 運作原理 {#how-it-works level=3}

## 輸入的樣子

```text
[CLS] my dog is cute [SEP] he likes playing [SEP]
```

- `[CLS]` 放在最前面，它的輸出代表整段文字，用來分類。
- `[SEP]` 分隔兩個句子。

詞向量再加上位置向量與「第幾句」的向量，一起送進多層 [[transformer|Transformer]] 編碼器，不加因果遮罩。

## 任務一：遮罩語言模型

隨機選出 15% 的詞元要求模型預測。被選中的詞元：

| 機率 | 換成 | 例子：my dog is hairy |
| :-: | --- | --- |
| 80% | `[MASK]` | my dog is `[MASK]` |
| 10% | 隨機的詞 | my dog is apple |
| 10% | 不變 | my dog is hairy |

## 為什麼不全部換成 [MASK]？

真正使用時，句子裡不會有 `[MASK]`。若訓練時只在看到它時才需要思考，模型對一般的詞就可能學得馬虎。摻入隨機詞與原詞，讓它必須認真看待每個位置。

## 任務二：下一句預測

給兩個句子，判斷第二句是否真的接在第一句後面。後來的 RoBERTa 研究發現，拿掉這項任務也不會變差。

## 微調

在 `[CLS]` 的輸出後接上一層分類器，用標註資料繼續訓練**整個模型**，學習率要很小。

# 深入分析 {#deep-dive level=4}

## 模型大小

| | 層數 | 向量長度 | 注意力頭 | 參數 |
| --- | :-: | :-: | :-: | :-: |
| BERT Base | 12 | 768 | 12 | 1.1 億 |
| BERT Large | 24 | 1024 | 16 | 3.4 億 |

Large 發表時在 11 項語言任務上創下當時的最佳成績。

## 為什麼不能直接讓兩邊都看到？

若不遮住，模型在預測某個詞時，可以經由其他位置間接「看到自己」，只要抄答案就好。遮罩讓雙向與學習得以並存。

## 訓練方法比想像中重要

RoBERTa（2019）使用同樣的架構，但加大資料與批次、訓練更久、每次重新選擇遮罩，成績就明顯提高。論文的結論是：原本的 BERT **訓練得不夠**。

## 與 GPT 比較

| | BERT | GPT |
| --- | --- | --- |
| 看得到 | 左右兩邊 | 只有左邊 |
| 練習 | 克漏字 | 接下一個詞 |
| 擅長 | 分類、搜尋、標記 | 產生文字、對話 |
| 每段文字要算 | 一次 | 每產生一個詞元一次 |

# 程式實作 {#implementation level=5}

## 遮罩與雙向的好處

`mask_tokens` 實作 80／10／10 的規則，`draw` 是產生 0 到 1 亂數的函式。`fill` 以計數模擬克漏字，讓你比較看一邊與看兩邊：

```python
from collections import Counter

def mask_tokens(tokens, vocabulary, draw):
    """回傳 (輸入, 要預測的 {位置: 原詞})"""
    out, targets = list(tokens), {}
    for i, token in enumerate(tokens):
        if draw() >= 0.15:                                # 只選 15%
            continue
        targets[i] = token
        r = draw()
        if r < 0.8:
            out[i] = "[MASK]"
        elif r < 0.9:
            out[i] = vocabulary[int(draw() * len(vocabulary))]
    return out, targets

def fill(corpus, left, right=None):
    """中間最常出現的詞；right 為 None 時只看左邊"""
    seen = Counter()
    for sentence in corpus:
        words = sentence.split() + [""]
        for a, word, b in zip(words, words[1:], words[2:]):
            if a == left and right in (None, b):
                seen[word] += 1
    return seen.most_common(1)[0][0] if seen else None
```

```javascript
// 回傳 [輸入, 要預測的 {位置: 原詞}]
function maskTokens(tokens, vocabulary, draw) {
  const targets = {}
  const out = tokens.map((token, i) => {
    if (draw() >= 0.15) return token                      // 只選 15%
    targets[i] = token
    const r = draw()
    if (r < 0.8) return '[MASK]'
    return r < 0.9 ? vocabulary[Math.floor(draw() * vocabulary.length)] : token
  })
  return [out, targets]
}

// 中間最常出現的詞；沒有 right 時只看左邊
function fill(corpus, left, right = null) {
  const seen = new Map()
  for (const sentence of corpus) {
    const words = [...sentence.split(' '), '']
    for (let i = 0; i + 2 < words.length; i++) {
      if (words[i] === left && (right === null || words[i + 2] === right)) seen.set(words[i + 1], (seen.get(words[i + 1]) ?? 0) + 1)
    }
  }
  return [...seen].reduce((best, x) => (best && best[1] >= x[1] ? best : x), null)?.[0] ?? null
}
```

`fill` 只是用來說明的計數方法，不是神經網路。

## 常見錯誤

1. **對所有位置計算誤差。** 只有被選中的位置要算。
2. **微調時學習率太大。** 會破壞預訓練學到的內容。
3. **使用與預訓練不同的斷詞方式。** 編號對不上，結果毫無意義。

# 延伸學習 {#beyond level=6}

## 影響

「先在大量文字上預訓練，再針對任務微調」因 BERT 而成為標準作法。同類的編碼器至今仍常用於搜尋、分類與產生句子向量，因為它們小、快，而且一次就能算完整段文字。

## 接下來可以讀什麼？

- 只看前文的另一條路：[[gpt|GPT 與大型語言模型]]。
- 把句子換成圖片：[[vision-transformer|視覺 Transformer]]，它也沿用 `[CLS]` 的做法。
