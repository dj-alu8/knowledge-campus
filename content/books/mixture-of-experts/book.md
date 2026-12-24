---
id: mixture-of-experts
slug: mixture-of-experts
title: "混合專家模型"
englishTitle: "Mixture of Experts"
type: concept
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/language-models]
tags: ["MoE","路由","稀疏啟用","負載平衡"]
difficulty: advanced
summary: "把 Transformer 中的前饋層換成多個專家與一個路由器。說明如何選專家、為什麼要平衡負載，以及它省下的是運算而不是記憶體。"
coreIdea: "準備很多個專家，但每個詞元只請其中少數幾個處理，參數變多而運算量幾乎不變。"
cover: { motif: structure, palette: plum }
metadata:
  constraints: ["所有專家都要放進記憶體","路由可能集中在少數專家","訓練與分散式部署較複雜"]
  applications: ["大型語言模型","多語言翻譯"]
  implementations: [python, javascript]
relationships:
  - { type: prerequisite, targetId: transformer, note: "取代其中的前饋層" }
  - { type: related, targetId: gpt, note: "用於擴大語言模型" }
  - { type: related, targetId: decision-tree, note: "同樣先判斷再交給不同部分處理" }
references:
  - { title: "Adaptive Mixtures of Local Experts", authors: "Robert A. Jacobs, Michael I. Jordan, Steven J. Nowlan, Geoffrey E. Hinton", year: 1991, source: "Neural Computation 3(1), 79–87", url: "https://doi.org/10.1162/neco.1991.3.1.79", verified: true }
  - { title: "Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer", authors: "Noam Shazeer et al.", year: 2017, source: "arXiv:1701.06538", url: "https://arxiv.org/abs/1701.06538", verified: true }
  - { title: "Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity", authors: "William Fedus, Barret Zoph, Noam Shazeer", year: 2021, source: "arXiv:2101.03961", url: "https://arxiv.org/abs/2101.03961", verified: true }
  - { title: "Mixtral of Experts", authors: "Albert Q. Jiang et al.", year: 2024, source: "arXiv:2401.04088", url: "https://arxiv.org/abs/2401.04088", verified: true }
  - { title: "DeepSeek-V3 Technical Report", authors: "DeepSeek-AI", year: 2024, source: "arXiv:2412.19437", url: "https://arxiv.org/abs/2412.19437", verified: true }
status: published
createdAt: 2026-12-24
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

一般的神經網路，每個輸入都會用到全部的參數。**混合專家模型**（MoE）準備多個小網路，稱為**專家**，再由**路由器**為每個詞元挑選少數幾個。

```mermaid
flowchart LR
  X["詞元"] --> R["路由器"]
  R -->|0.73| A["專家 1"]
  R -->|0.27| B["專家 2"]
  R -.->|"未選"| C["專家 3"]
  R -.->|"未選"| D["專家 4"]
  A --> S["加權相加"]
  B --> S
```

## 兩個公開的例子

| 模型 | 全部參數 | 每個詞元用到 |
| --- | :-: | :-: |
| Mixtral 8x7B（2023 年底發布，2024 年論文） | 470 億 | 130 億 |
| DeepSeek-V3（2024） | 6710 億 | 370 億 |

模型能存放很多知識，執行時卻只做一部分的計算。

# 建立直覺 {#intuition level=2}

## 醫院的分診台

一家醫院有很多科別，但你不必看遍所有醫生。分診台判斷後，把你送到最相關的一兩科，再綜合他們的意見。醫院可以增設科別，而每位病人花的時間不變。

## 專家真的各有專長嗎？

「專家」這個名字容易誤會。它們不是人為指定的「數學專家」或「法文專家」，而是訓練中自然形成的分工。分工常與詞元的形式有關，例如標點或縮排，不一定對應到人能理解的主題。

## 省的是什麼？

| | 一般模型 | MoE |
| --- | --- | --- |
| 記憶體 | 全部參數 | 全部參數（一樣要放得下） |
| 每個詞元的運算 | 全部參數 | 只有被選中的部分 |

# 運作原理 {#how-it-works level=3}

## 放在哪裡？

[[transformer|Transformer]] 的每個區塊有注意力與前饋層，前饋層占了多數參數。MoE 把**前饋層**換成多個專家，注意力維持不變。

## 路由的步驟

1. 路由器是一個矩陣，為每個專家算出分數。
2. 只留分數最高的 $k$ 個。
3. 對留下的分數做 softmax，得到權重。
4. 輸出是專家結果的加權和：$y = \sum_{i \in \text{top-}k} g_i \, E_i(x)$。

## 逐步範例

四個專家的分數是 2、1、0、−1，$k = 2$：

| 專家 | 分數 | 是否選中 | 權重 |
| :-: | :-: | :-: | :-: |
| 1 | 2 | 是 | 0.731 |
| 2 | 1 | 是 | 0.269 |
| 3 | 0 | 否 | 0 |
| 4 | −1 | 否 | 0 |

專家 3 與 4 完全不必計算。

# 深入分析 {#deep-dive level=4}

## 強者越強的問題

剛開始訓練時，某個專家碰巧稍好，就會被選得更多、學得更快，最後所有詞元都擠到它那裡，其他專家形同虛設。

常見的對策：

- **輔助損失**：分配不均時加上懲罰（Switch Transformer）。
- **調整偏差**：不加損失，而是直接提高冷門專家的分數（DeepSeek-V3）。
- **加入雜訊**：讓不同專家都有機會（2017 年的稀疏 MoE）。

## 容量與溢出

平行計算時，每個專家一次處理的數量必須固定：

$$
\text{容量} = \frac{\text{詞元數}}{\text{專家數}} \times \text{容量係數}
$$

超過容量的詞元會跳過這一層，只靠[[residual-network|殘差連接]]把原本的內容往後傳。係數太小會丟掉太多，太大則浪費。

## k 要選多少？

Switch Transformer 使用 $k = 1$，最省也最簡單；Mixtral 使用 $k = 2$。較大的 $k$ 讓輸出更平滑，但運算量也等比例增加。

# 程式實作 {#implementation level=5}

## 路由與容量

`route` 回傳被選中的專家與權重，`dispatch` 依容量分配詞元：

```python
import math

def route(scores, k):
    """回傳 [(專家, 權重)]"""
    best = sorted(range(len(scores)), key=lambda i: -scores[i])[:k]
    exps = [math.exp(scores[i] - scores[best[0]]) for i in best]
    return [(i, e / sum(exps)) for i, e in zip(best, exps)]

def forward(x, scores, experts, k):
    return sum(w * experts[i](x) for i, w in route(scores, k))   # 只執行被選中的

def dispatch(choices, experts, factor):
    """每個專家最多收 capacity 個詞元"""
    capacity = math.ceil(len(choices) / experts * factor)
    kept, dropped = [[] for _ in range(experts)], []
    for token, expert in enumerate(choices):
        (kept[expert] if len(kept[expert]) < capacity else dropped).append(token)
    return kept, dropped
```

```javascript
// 回傳 [[專家, 權重]]
function route(scores, k) {
  const best = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]).slice(0, k)
  const exps = best.map((i) => Math.exp(scores[i] - scores[best[0]]))
  const total = exps.reduce((a, b) => a + b, 0)
  return best.map((i, n) => [i, exps[n] / total])
}

function forward(x, scores, experts, k) {
  return route(scores, k).reduce((sum, [i, w]) => sum + w * experts[i](x), 0)   // 只執行被選中的
}

// 每個專家最多收 capacity 個詞元
function dispatch(choices, experts, factor) {
  const capacity = Math.ceil(choices.length / experts * factor)
  const kept = Array.from({ length: experts }, () => []), dropped = []
  choices.forEach((expert, token) => (kept[expert].length < capacity ? kept[expert] : dropped).push(token))
  return [kept, dropped]
}
```

## 常見錯誤

1. **先算完所有專家再選。** 結果相同，但完全沒有省到。
2. **softmax 之後才取前 $k$ 個，卻忘記重新正規化。** 權重總和會小於 1。
3. **用啟用的參數估計記憶體。** 要用全部參數。

# 延伸學習 {#beyond level=6}

## 由來

- 1991 年 Jacobs、Jordan、Nowlan 與 Hinton 提出由閘門網路分配任務給專家。
- 2017 年 Shazeer 等人把它用在大型語言模型，每次只啟用少數專家。
- 2021 年 Switch Transformer 簡化為每個詞元一個專家，擴大到兆級參數。

## 接下來可以讀什麼？

- [[gpt|GPT 與大型語言模型]]：規模為什麼重要。
- [[state-space-model|狀態空間模型]]：從另一個方向降低成本。
