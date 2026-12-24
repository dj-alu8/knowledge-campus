---
id: gpt
slug: gpt
title: "GPT 與大型語言模型"
englishTitle: "GPT and Large Language Models"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/language-models, artificial-intelligence/generative-models]
tags: ["GPT","大型語言模型","自迴歸","取樣溫度","RLHF"]
difficulty: advanced
summary: "GPT 是只有解碼器的 Transformer。說明它如何訓練與產生文字、溫度與 top-k 的作用、規模法則，以及怎麼從「接話」變成能依指示回答的助理。"
coreIdea: "只做一件事：根據前面的文字猜下一個詞元，再把它接上去，重複下去。"
cover: { motif: dp/subarray, palette: plum }
metadata:
  constraints: ["可能自信地說出錯誤內容","只知道訓練資料與目前輸入的內容","訓練與執行成本高"]
  applications: ["對話助理","寫作與摘要","程式碼撰寫","翻譯"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: transformer, note: "由帶因果遮罩的 Transformer 組成" }
  - { type: related, targetId: word-embedding, note: "第一層把詞元換成向量" }
  - { type: alternative, targetId: bert, note: "同時看左右兩邊，擅長理解" }
  - { type: used-by, targetId: mixture-of-experts, note: "許多大型模型以此擴大規模" }
  - { type: alternative, targetId: state-space-model, note: "以固定大小的狀態取代注意力" }
references:
  - { title: "Language Models are Few-Shot Learners", authors: "Tom B. Brown et al.", year: 2020, source: "arXiv:2005.14165", url: "https://arxiv.org/abs/2005.14165", verified: true }
  - { title: "Scaling Laws for Neural Language Models", authors: "Jared Kaplan et al.", year: 2020, source: "arXiv:2001.08361", url: "https://arxiv.org/abs/2001.08361", verified: true }
  - { title: "Training Compute-Optimal Large Language Models", authors: "Jordan Hoffmann et al.", year: 2022, source: "arXiv:2203.15556", url: "https://arxiv.org/abs/2203.15556", verified: true }
  - { title: "Training Language Models to Follow Instructions with Human Feedback", authors: "Long Ouyang et al.", year: 2022, source: "arXiv:2203.02155", url: "https://arxiv.org/abs/2203.02155", verified: true }
  - { title: "Attention Is All You Need", authors: "Ashish Vaswani et al.", year: 2017, source: "arXiv:1706.03762", url: "https://arxiv.org/abs/1706.03762", verified: true }
visualization: { pluginId: next-token, chapterId: how-it-works }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

手機輸入法會猜你的下一個字。**GPT** 做同樣的事，只是讀過極大量的文字，而且能參考前面幾千甚至更多個詞元。

```mermaid
flowchart LR
  A["目前的文字"] --> B["GPT"]
  B --> C["每個詞元的機率"]
  C --> D["選一個"]
  D -->|"接到後面"| A
```

GPT 是 Generative Pre-trained Transformer 的縮寫。2020 年的 GPT-3 有 1750 億個參數。

## 為什麼猜下一個詞就夠了？

要猜得準，就得學會很多東西：

- 「法國的首都是」 → 需要知識。
- 「3 + 4 =」 → 需要算術。
- 「她打開冰箱，發現牛奶」 → 需要常識。

## 它怎麼知道何時停止？

有一個特殊的「結束」詞元。模型選到它，就停下來。

# 建立直覺 {#intuition level=2}

## 接龍

想像玩文字接龍，但每次只能說一個詞，而且說出口就不能改。你會根據**整段**已經說過的內容，挑一個最合適的。

GPT 產生一篇文章，就是把這個動作重複幾百次。它沒有先擬好全文，所以前面選錯，後面往往會順著錯下去。

## 溫度：保守或大膽

模型給出的是每個候選詞的機率，怎麼挑由你決定：

| 設定 | 效果 |
| --- | --- |
| 溫度接近 0 | 幾乎總是選第一名，穩定但單調 |
| 溫度 1 | 依原本的機率抽 |
| 溫度更高 | 冷門的詞更常出現，有變化但容易離題 |

## 詞元不是詞

文字先被切成**詞元**，常見的詞是一個，少見的詞會切成幾段。因此要模型數一個單字有幾個字母並不容易：它看到的是片段的編號，不是字母。

# 運作原理 {#how-it-works level=3}

## 訓練

把文字往後移一格就是答案，不需要人工標註：

| 輸入 | 貓 | 坐 | 在 |
| --- | :-: | :-: | :-: |
| 答案 | 坐 | 在 | 墊子 |

**因果遮罩**讓每個位置只能看左邊，所以一段文字的所有位置可以**同時**訓練。目標是讓正確答案的機率越高越好：

$$
L = -\frac{1}{n} \sum_{t=1}^{n} \log P(x_{t+1} \mid x_1, \dots, x_t)
$$

## 產生

1. 把目前的文字送進模型，得到每個詞元的分數 $z$。
2. 除以溫度 $T$ 後做 softmax：$p_i = \dfrac{e^{z_i / T}}{\sum_j e^{z_j / T}}$。
3. 可以先只留前 $k$ 名（top-k），避免抽到離譜的詞。
4. 抽出一個，接到後面，回到第 1 步。

分數是 2、1、0 時：

| | 第一名 | 第二名 | 第三名 |
| --- | :-: | :-: | :-: |
| $T = 1$ | 66.5% | 24.5% | 9.0% |
| $T = 0.5$ | 86.7% | 11.7% | 1.6% |
| $T = 1$，只留 2 名 | 73.1% | 26.9% | 0 |

下方的互動示範用一段你輸入的文字，實際走過訓練、計算機率與抽樣。它只看前一個詞，是最小的語言模型；GPT 的差別在於用 Transformer 看完整段前文。

# 深入分析 {#deep-dive level=4}

## 越大越好？規模法則

2020 年 Kaplan 等人發現，模型大小、資料量與運算量增加時，誤差會依**冪次**規律平穩下降，因此能在訓練前預估成果。

2022 年的 Chinchilla 研究進一步指出，運算量固定時，模型大小與資料量應該**同比例增加**。他們以 700 億參數、1.4 兆個詞元訓練的模型，勝過使用相同運算量的 2800 億參數模型。只追求參數多並不划算。

## 不必重新訓練也能學新任務

GPT-3 論文的重點是**少量示範**：直接在輸入中寫幾個例子，模型就能照做，權重完全沒有改變。

```text
sea otter => 海獺
cheese => 起司
mint =>
```

## 從接話到助理

只會接話的模型，看到問題時可能接出更多問題。InstructGPT（2022）的做法是：

```mermaid
flowchart TD
  A["預訓練：接下一個詞元"] --> B["以人寫的示範回答微調"]
  B --> C["人為多個回答排名次"]
  C --> D["訓練一個預測偏好的模型"]
  D --> E["以強化學習讓回答得到更高分"]
```

以人的偏好訓練稱為 **RLHF**。論文中，13 億參數的 InstructGPT 比 1750 億參數的 GPT-3 更受評分者喜愛。

## 為什麼會說錯？

訓練目標是「像真的文字」，不是「正確」。遇到不知道的事，流暢的錯誤答案仍可能得到高機率，這種現象常稱為**幻覺**。重要內容需要查證。

## 產生時的成本

每產生一個詞元，都要用到前面所有詞元的鍵與值。實作會把它們存起來（**KV 快取**），省去重算，代價是記憶體隨長度增加。

# 程式實作 {#implementation level=5}

## 最小的語言模型

這裡只用前一個詞來預測，以計數代替神經網路。機率與抽樣的部分與大型模型相同：

```python
import math

def train(text):
    """數每個詞後面接了什麼"""
    words, counts = text.split(), {}
    for a, b in zip(words, words[1:]):
        row = counts.setdefault(a, {})
        row[b] = row.get(b, 0) + 1
    return counts

def probabilities(scores, temperature=1.0, top_k=None):
    limit = sorted(scores, reverse=True)[(top_k or len(scores)) - 1]
    kept = [s if s >= limit else -math.inf for s in scores]   # top-k：其餘不可能被選到
    top = max(kept)
    exps = [math.exp((s - top) / temperature) for s in kept]
    return [e / sum(exps) for e in exps]

def generate(counts, word, length, draw=None, temperature=1.0):
    out = [word]
    while len(out) < length and out[-1] in counts:
        row = counts[out[-1]]
        p = probabilities([math.log(c) for c in row.values()], temperature)
        if draw is None:
            pick = p.index(max(p))                            # 永遠選第一名
        else:
            r, pick = draw(), 0
            while pick < len(p) - 1 and r >= p[pick]:
                r -= p[pick]
                pick += 1
        out.append(list(row)[pick])
    return " ".join(out)
```

```javascript
// 數每個詞後面接了什麼
function train(text) {
  const words = text.split(' '), counts = new Map()
  for (let i = 0; i + 1 < words.length; i++) {
    if (!counts.has(words[i])) counts.set(words[i], new Map())
    const row = counts.get(words[i])
    row.set(words[i + 1], (row.get(words[i + 1]) ?? 0) + 1)
  }
  return counts
}

function probabilities(scores, temperature = 1, topK = scores.length) {
  const limit = [...scores].sort((a, b) => b - a)[topK - 1]
  const kept = scores.map((s) => (s >= limit ? s : -Infinity))  // top-k：其餘不可能被選到
  const top = Math.max(...kept)
  const exps = kept.map((s) => Math.exp((s - top) / temperature))
  const total = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / total)
}

function generate(counts, word, length, draw = null, temperature = 1) {
  const out = [word]
  while (out.length < length && counts.has(out.at(-1))) {
    const row = counts.get(out.at(-1))
    const p = probabilities([...row.values()].map(Math.log), temperature)
    let pick = p.indexOf(Math.max(...p))                      // 永遠選第一名
    if (draw) {
      let r = draw()
      for (pick = 0; pick < p.length - 1 && r >= p[pick]; pick++) r -= p[pick]
    }
    out.push([...row.keys()][pick])
  }
  return out.join(' ')
}
```

`draw` 是產生 0 到 1 亂數的函式；不給就永遠選第一名。

## 常見錯誤

1. **溫度設為 0 還去除。** 應直接選分數最高的。
2. **先抽樣才做 top-k。** 要先刪掉候選，再重新正規化。
3. **以為溫度 0 的答案比較正確。** 只是比較固定。
4. **以為模型記得上次的對話。** 它只看得到這次的輸入。

# 延伸學習 {#beyond level=6}

## 發展

- 2017：[[transformer|Transformer]] 發表。
- 2020：GPT-3 顯示擴大規模能帶來少量示範的學習能力。
- 2022：InstructGPT 以人的回饋讓模型依指示回答；Chinchilla 重新估計大小與資料的比例。

之後各家公司陸續推出許多大型語言模型，更新很快，請以官方公布的資料為準。

## 接下來可以讀什麼？

- 用更多參數但不增加每次的運算：[[mixture-of-experts|混合專家模型]]。
- 不用注意力的做法：[[state-space-model|狀態空間模型與 Mamba]]。
- 同時處理圖片與文字：[[clip|CLIP]]。
