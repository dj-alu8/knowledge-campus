---
id: word-embedding
slug: word-embedding
title: "詞嵌入與 word2vec"
englishTitle: "Word Embeddings and word2vec"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/language-models, artificial-intelligence/deep-learning]
tags: ["詞向量","word2vec","餘弦相似度","負採樣"]
difficulty: intermediate
summary: "電腦無法直接比較「貓」與「狗」。詞嵌入從大量文字中學出向量，讓意思相近變成距離相近；它也是現代語言模型的第一層。"
coreIdea: "把每個詞變成一串數字，讓常出現在相似上下文的詞彼此靠近。"
cover: { motif: graph/network, palette: sky }
metadata:
  constraints: ["一個詞只有一個向量，無法分辨多義","會學到語料中的偏見","沒出現過的詞沒有向量"]
  applications: ["搜尋相似的詞或文件","作為語言模型的輸入","推薦系統中的物品向量"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: logistic-regression, note: "負採樣就是判斷真假的二元分類" }
  - { type: prerequisite, targetId: gradient-descent, note: "向量由梯度下降調整" }
  - { type: used-by, targetId: gpt, note: "語言模型的第一層就是查詞向量" }
  - { type: improvement, targetId: bert, note: "讓向量隨上下文改變" }
  - { type: related, targetId: k-nearest-neighbors, note: "找最相近的詞就是找近鄰" }
references:
  - { title: "Efficient Estimation of Word Representations in Vector Space", authors: "Tomas Mikolov, Kai Chen, Greg Corrado, Jeffrey Dean", year: 2013, source: "arXiv:1301.3781", url: "https://arxiv.org/abs/1301.3781", verified: true }
  - { title: "Distributed Representations of Words and Phrases and their Compositionality", authors: "Tomas Mikolov, Ilya Sutskever, Kai Chen, Greg Corrado, Jeffrey Dean", year: 2013, source: "arXiv:1310.4546", url: "https://arxiv.org/abs/1310.4546", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

**詞嵌入**替每個詞準備一個向量，也就是一串數字。意思或用法相近的詞，向量也相近。

以下是只有三個數字的假想例子：

| 詞 | 皇室 | 女性 | 人 |
| --- | :-: | :-: | :-: |
| 男人 | 0 | 0 | 1 |
| 女人 | 0 | 1 | 1 |
| 國王 | 1 | 0 | 1 |
| 女王 | 1 | 1 | 1 |

## 可以做加減

「國王 − 男人 + 女人」得到 $[1, 1, 1]$，正好是「女王」。

真正學出來的向量有幾百個數字，每一個都沒有這麼清楚的名稱，結果也只是「最接近」而不是剛好相等。

## 為什麼重要？

神經網路只能處理數字。把詞變成有意義的數字，是處理語言的第一步。

# 建立直覺 {#intuition level=2}

## 從朋友認識一個人

你沒聽過「枇杷」，但看到這些句子：

- 我買了一斤**枇杷**。
- 這顆**枇杷**很甜。
- **枇杷**的皮很薄。

你會猜它是一種水果，因為它和「蘋果」出現在同樣的位置。詞嵌入做的就是這件事：**只看周圍的詞，不需要字典。**

## 為什麼不直接編號？

若貓是 1、狗是 2、桌子是 3，數字會暗示狗比桌子更像貓，純屬巧合。若每個詞各占一個位置（獨熱編碼），任兩個詞的距離又都一樣，看不出誰和誰相近。

# 運作原理 {#how-it-works level=3}

## Skip-gram：由中間猜周圍

word2vec 的 Skip-gram 逐一把每個詞當作中心，猜它附近會出現哪些詞：

```mermaid
flowchart LR
  S["我 養 一隻 貓 在 家"] --> C["中心：貓"]
  C --> A["一隻"]
  C --> B["在"]
  C --> D["養"]
  C --> E["家"]
```

每個詞有兩個向量：當中心時用 $u$，當鄰居時用 $v$。內積 $u \cdot v$ 越大，代表越可能一起出現。

## 負採樣：改成判斷真假

要在幾十萬個詞中算機率太慢。負採樣只問：「這兩個詞是真的鄰居，還是隨便湊的？」

$$
P(\text{真}) = \sigma(u \cdot v)
$$

每看到一對真的鄰居，就隨機抽幾個詞當作假的，再調整向量：

- 真的 → 讓 $u$ 與 $v$ 靠近。
- 假的 → 讓它們遠離。

## 一次更新

$u = [1, 0]$、$v = [0.5, 0]$，是真的鄰居，學習率 0.1：

1. $\sigma(0.5) \approx 0.622$，離目標 1 差了 0.378。
2. $u$ 加上 $0.1 \times 0.378 \times v$，變成 $[1.019, 0]$。
3. $v$ 加上 $0.1 \times 0.378 \times u$，變成 $[0.538, 0]$。

內積從 0.5 升到約 0.548，更像鄰居了。

# 深入分析 {#deep-dive level=4}

## 用角度比較

常用**餘弦相似度**，只看方向，不看長度：

$$
\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert \, \lVert b \rVert}
$$

1 代表方向相同，0 代表垂直。長度往往與詞的出現次數有關，所以通常先排除。

## 為什麼類比會成立？

若「國王」與「男人」的差異，和「女王」與「女人」的差異，都表現在相似的上下文變化上，兩個差向量就會相近。這是統計上的傾向，不是保證；許多類比並不成立。

計算時還會排除題目中的三個詞，否則答案常常就是其中之一。

## 三個限制

| 限制 | 例子 |
| --- | --- |
| 一詞多義 | 「蘋果」可以是水果或公司，卻只有一個向量 |
| 不分相似與相反 | 「熱」與「冷」的上下文很像，向量也接近 |
| 偏見 | 語料中職業與性別的刻板關聯會被學進去 |

第一個限制由 [[bert|BERT]] 這類模型解決：同一個詞在不同句子中會得到不同的向量。

# 程式實作 {#implementation level=5}

## 相似度、類比與一次更新

```python
import math

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))

def analogy(vectors, a, b, c):
    """a 之於 b，如同 c 之於誰？"""
    target = [y - x + z for x, y, z in zip(vectors[a], vectors[b], vectors[c])]
    rest = [w for w in vectors if w not in (a, b, c)]     # 排除題目中的詞
    return max(rest, key=lambda w: cosine(vectors[w], target))

def update(u, v, real, rate):
    """負採樣的一步：real 是 1（真）或 0（假）"""
    error = 1 / (1 + math.exp(-dot(u, v))) - real
    return ([x - rate * error * y for x, y in zip(u, v)],
            [y - rate * error * x for x, y in zip(u, v)])
```

```javascript
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0)
const cosine = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b))

// a 之於 b，如同 c 之於誰？
function analogy(vectors, a, b, c) {
  const target = vectors[a].map((x, i) => vectors[b][i] - x + vectors[c][i])
  return Object.keys(vectors)
    .filter((w) => ![a, b, c].includes(w))                // 排除題目中的詞
    .reduce((best, w) => (cosine(vectors[w], target) > cosine(vectors[best], target) ? w : best))
}

// 負採樣的一步：real 是 1（真）或 0（假）
function update(u, v, real, rate) {
  const error = 1 / (1 + Math.exp(-dot(u, v))) - real
  return [u.map((x, i) => x - rate * error * v[i]), v.map((y, i) => y - rate * error * u[i])]
}
```

`update` 只處理一對詞。真正的訓練會對整份語料重複數十億次。

## 常見錯誤

1. **用沒有正規化的內積比較相似度。** 長的向量會占便宜。
2. **做類比時忘記排除題目中的詞。**
3. **更新 `u` 之後才用它更新 `v`。** 兩者都應該使用更新前的值。

# 延伸學習 {#beyond level=6}

## 由來

2013 年 Mikolov 等人提出 word2vec，並以簡單的結構在不到一天內處理 16 億個詞，使詞向量迅速普及。同年的第二篇論文加入負採樣。

## 現在還在用嗎？

現代語言模型不再單獨訓練詞向量，而是把它當作模型的第一層一起學，並以**詞元**（詞或詞的片段）為單位。用向量搜尋文件的做法，也是同一個想法的延伸。

## 接下來可以讀什麼？

- 處理有順序的文字：[[recurrent-neural-network|循環神經網路]]。
- 讓向量看上下文：[[transformer|Transformer]] 與 [[bert|BERT]]。
