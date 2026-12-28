---
id: bayes-theorem
slug: bayes-theorem
title: 貝氏定理
englishTitle: "Bayes' Theorem"
type: concept
collectionIds: [mathematics]
categoryIds: [mathematics/probability]
tags: [條件機率, 機率, 推論, 基本率]
difficulty: beginner
summary: 看到證據後，該改變多少想法？從一隻黑貓是否帶有灰色基因開始，說明先驗、證據與後驗的關係，為什麼準確的檢測仍可能大多是誤報，以及它如何通往機器學習。
coreIdea: 新的證據不會取代原本的判斷，而是依照「它在兩種情況下各有多常見」來修正判斷。
cover: { motif: math/growth, palette: plum }
metadata:
  applications: [解讀檢測結果, 遺傳機率推算, 垃圾郵件過濾, 機器學習的機率模型]
  constraints: [先驗機率必須合理，不能憑空假設, 重複使用證據時，各筆證據必須在給定假設下互相獨立]
  implementations: [cpp, python, javascript]
relationships:
  - { type: application, targetId: dilution-gene, note: 從小貓的顏色推算黑貓是否帶有灰色基因 }
  - { type: related, targetId: x-linked-inheritance, note: 知道性別之後，機率就要重新計算 }
  - { type: used-by, targetId: logistic-regression, note: 把證據加總成對數勝算，再換回機率 }
  - { type: used-by, targetId: variational-autoencoder, note: 用近似的方法求後驗分布 }
  - { type: related, targetId: bloom-filter, note: 「可能存在」有多可信，取決於原本有多少東西存在 }
  - { type: related, targetId: overfitting, note: 精確率與召回率背後是同一個道理 }
references:
  - { title: An Essay towards solving a Problem in the Doctrine of Chances, authors: Thomas Bayes, year: 1763, source: 'Philosophical Transactions of the Royal Society of London 53, 370–418', url: 'https://doi.org/10.1098/rstl.1763.0053', verified: true }
  - { title: 'How to improve Bayesian reasoning without instruction: Frequency formats', authors: 'Gerd Gigerenzer, Ulrich Hoffrage', year: 1995, source: 'Psychological Review 102(4), 684–704', url: 'https://doi.org/10.1037/0033-295X.102.4.684', verified: true }
  - { title: Interpretation by Physicians of Clinical Laboratory Results, authors: 'Ward Casscells, Arno Schoenberger, Thomas B. Graboys', year: 1978, source: 'New England Journal of Medicine 299(18), 999–1001', url: 'https://doi.org/10.1056/NEJM197811022991808', verified: true }
  - { title: 'When did Bayesian inference become “Bayesian”?', authors: Stephen E. Fienberg, year: 2006, source: 'Bayesian Analysis 1(1), 1–40', url: 'https://doi.org/10.1214/06-BA101', verified: true }
status: published
createdAt: 2026-12-28
updatedAt: 2026-12-28
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

貝氏定理告訴你：看到新的證據之後，原本的機率該變成多少。

$$
P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)}
$$

| 名稱 | 符號 | 白話 |
| --- | --- | --- |
| 先驗 | $P(H)$ | 看到證據之前，你覺得假設有多可能 |
| 可能性 | $P(E \mid H)$ | 假設成立時，有多常看到這個證據 |
| 後驗 | $P(H \mid E)$ | 看到證據之後，假設有多可能 |

## 簡單範例

某種狀況 100 人中有 1 人。檢測能找出 90% 有狀況的人，但也會把 9% 沒狀況的人誤判為陽性。你的結果是陽性，真的有狀況的機率是多少？

不是 90%，而是大約 **9%**。

## 重點摘要

- $P(E \mid H)$ 與 $P(H \mid E)$ 是兩回事，不能互換。
- 原本就很少見的事，需要很強的證據才能相信。
- 證據的力量在於**兩種情況下的差別**，而不是它本身多常出現。

# 建立直覺 {#intuition level=2}

## 用人數想，比用百分比容易

把上面的例子換成 1,000 個人：

```mermaid
flowchart TD
  A["1000 人"] --> B["有狀況：10 人"]
  A --> C["沒有狀況：990 人"]
  B --> D["陽性：9 人"]
  B --> E["陰性：1 人"]
  C --> F["陽性：約 89 人"]
  C --> G["陰性：約 901 人"]
```

陽性的人共有 $9 + 89 = 98$ 位，其中真的有狀況的只有 9 位，所以是 $9 / 98 \approx 9\%$。

沒狀況的人太多了，即使只誤判一小部分，人數也遠超過真正有狀況的人。忽略這一點稱為**基本率謬誤**。心理學研究發現，把百分比改寫成人數，能讓更多人算對。

## 貓咪版：牠帶有灰色基因嗎？

[[dilution-gene|灰色毛]]需要兩份隱性的 `d`。一隻黑貓的父母都是 `D/d`，牠自己是 `D/D` 還是 `D/d`？

- 四種組合是 `D/D`、`D/d`、`d/D`、`d/d`，機率相同。
- 牠是黑的，所以 `d/d` 已經排除。
- 剩下三種裡有兩種帶有 `d`，機率是 $2/3$。

「牠是黑的」就是證據，它把 $1/2$ 修正成 $2/3$。

接著讓牠和灰貓（`d/d`）生小貓。帶有 `d` 時，每隻小貓有一半機率是灰的；不帶 `d` 時，小貓一定不是灰的。一連生了幾隻都不是灰的，你會越來越懷疑牠帶有 `d`：

| 不是灰的隻數 | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 帶有 `d` 的機率 | 67% | 50% | 33% | 20% | 11% | 6% |

只要出現**一隻**灰貓，機率立刻變成 100%，因為不帶 `d` 的貓不可能生出灰貓。

# 運作原理 {#how-it-works level=3}

## 三個步驟

1. **列出所有假設**，寫下各自的先驗。
2. **各自乘上可能性**：如果這個假設成立，看到這個證據的機率是多少？
3. **除以總和**，讓全部加起來等於 1。

## 逐步範例：兩隻都不是灰的小貓

| 假設 | 先驗 | 可能性 | 相乘 | 後驗 |
| --- | ---: | ---: | ---: | ---: |
| 帶有 `d` | $2/3$ | $1/4$ | $1/6$ | $1/3$ |
| 不帶 `d` | $1/3$ | $1$ | $1/3$ | $2/3$ |

相乘的總和是 $1/2$，各除以它就得到後驗。

## 先驗決定了陽性有多可信

同一種檢測，用在不同的人群，陽性的意義完全不同：

```line-chart
x log: 原本有狀況的比例（%） | 0.1 0.2 0.5 1 2 5 10 20 50
y: 陽性者真的有狀況的比例（%）
誤報率 9%: 1 2 4.8 9.2 16.9 34.5 52.6 71.4 90.9
誤報率 1%: 8.3 15.3 31.1 47.6 64.7 82.6 90.9 95.7 98.9
note: 依公式計算，假設能找出 90% 有狀況的人
```

想讓陽性更可信有兩條路：降低誤報率，或只在比較可能有狀況的人群中使用。

# 深入分析 {#deep-dive level=4}

## 從定義推導

條件機率的定義是「在 $E$ 發生的情況中，$H$ 也發生的比例」：

$$
P(H \mid E) = \frac{P(H \cap E)}{P(E)}, \qquad P(E \mid H) = \frac{P(H \cap E)}{P(H)}
$$

兩式的分子相同。由右式得到 $P(H \cap E) = P(E \mid H)P(H)$，代入左式就是貝氏定理。分母把兩種可能相加：

$$
P(E) = P(E \mid H)P(H) + P(E \mid \lnot H)P(\lnot H)
$$

## 勝算形式：證據只是一個倍數

把「成立」與「不成立」的後驗相除，分母 $P(E)$ 會消掉：

$$
\frac{P(H \mid E)}{P(\lnot H \mid E)} = \frac{P(H)}{P(\lnot H)} \times \frac{P(E \mid H)}{P(E \mid \lnot H)}
$$

最右邊稱為**可能性比**，完全代表證據的力量。檢測的例子是 $0.9 / 0.09 = 10$，勝算由 $1 : 99$ 變成 $10 : 99$，機率為 $10 / 109 \approx 9.2\%$。

| 可能性比 | 意義 |
| --- | --- |
| 大於 1 | 支持假設 |
| 等於 1 | 沒有提供任何資訊 |
| 小於 1 | 反對假設 |

## 取對數之後變成加法

$$
\log\text{後驗勝算} = \log\text{先驗勝算} + \sum_i \log\text{可能性比}_i
$$

每筆證據各加一個數字，最後再換回機率。[[logistic-regression|邏輯迴歸]]的形式正是如此：特徵乘上權重後相加得到對數勝算，再用 S 形函數換成機率。

## 證據的順序重要嗎？

若各筆證據在給定假設下互相獨立，更新的順序不影響結果，因為乘法可以交換。但如果兩筆證據其實是同一件事，例如同一篇報導被轉載十次，連乘十次就會嚴重高估。

## 成立條件與 Edge Cases

| 情況 | 會發生什麼 |
| --- | --- |
| 先驗設為 0 或 1 | 任何證據都改變不了；除非邏輯上不可能，否則不要這樣設 |
| 漏掉某個假設 | 機率會錯誤地分給其餘的假設 |
| 證據彼此相關 | 不能直接連乘 |
| $P(E) = 0$ | 模型認為不可能的事發生了，表示模型錯了 |

# 程式實作 {#implementation level=5}

## 一次更新、連續更新與對數版本

```cpp
#include <cmath>

// 看到證據後的機率。hit：假設成立時看到證據的機率；falseAlarm：假設不成立時看到證據的機率
double posterior(double prior, double hit, double falseAlarm) {
    double both = prior * hit;
    return both / (both + (1 - prior) * falseAlarm);
}

// 連續看到 n 次相同且獨立的證據
double repeat(double prior, double hit, double falseAlarm, int n) {
    while (n-- > 0) prior = posterior(prior, hit, falseAlarm);
    return prior;
}

// 用對數勝算計算：每筆證據只是加上一個數字
double repeatLog(double prior, double hit, double falseAlarm, int n) {
    double logOdds = std::log(prior / (1 - prior)) + n * std::log(hit / falseAlarm);
    return 1 / (1 + std::exp(-logOdds));
}
```

```python
from math import exp, log


def posterior(prior, hit, false_alarm):
    """看到證據後的機率。hit：假設成立時看到證據的機率；false_alarm：假設不成立時看到證據的機率"""
    both = prior * hit
    return both / (both + (1 - prior) * false_alarm)


def repeat(prior, hit, false_alarm, n):
    """連續看到 n 次相同且獨立的證據"""
    for _ in range(n):
        prior = posterior(prior, hit, false_alarm)
    return prior


def repeat_log(prior, hit, false_alarm, n):
    """用對數勝算計算：每筆證據只是加上一個數字"""
    log_odds = log(prior / (1 - prior)) + n * log(hit / false_alarm)
    return 1 / (1 + exp(-log_odds))


print(round(posterior(0.01, 0.9, 0.09), 3))                 # 0.092
print([round(repeat(2 / 3, 0.5, 1, n), 3) for n in range(5)])   # [0.667, 0.5, 0.333, 0.2, 0.111]
```

```javascript
// 看到證據後的機率。hit：假設成立時看到證據的機率；falseAlarm：假設不成立時看到證據的機率
function posterior(prior, hit, falseAlarm) {
  const both = prior * hit
  return both / (both + (1 - prior) * falseAlarm)
}

// 連續看到 n 次相同且獨立的證據
function repeat(prior, hit, falseAlarm, n) {
  for (let i = 0; i < n; i++) prior = posterior(prior, hit, falseAlarm)
  return prior
}

// 用對數勝算計算：每筆證據只是加上一個數字
function repeatLog(prior, hit, falseAlarm, n) {
  const logOdds = Math.log(prior / (1 - prior)) + n * Math.log(hit / falseAlarm)
  return 1 / (1 + Math.exp(-logOdds))
}
```

## 輸入與輸出

| 呼叫 | 意義 | 結果（約） |
| --- | --- | ---: |
| `posterior(0.01, 0.9, 0.09)` | 一次陽性 | 0.092 |
| `repeat(0.01, 0.9, 0.09, 2)` | 兩次獨立的陽性 | 0.503 |
| `repeat(2/3, 0.5, 1, 4)` | 四隻小貓都不是灰的 | 0.111 |

## 常見錯誤

1. **把 $P(E \mid H)$ 當成 $P(H \mid E)$。** 「有狀況的人九成會驗出陽性」不等於「陽性的人九成有狀況」。
2. **忽略先驗。** 只報告檢測的準確度，沒有說明原本有多常見。
3. **把同一次檢測的結果用兩次。** 同一個樣本重驗，錯誤常常會重複，不是獨立的證據。
4. **連乘很多小機率。** 電腦會把結果捨入成 0，要改用對數相加。

# 延伸學習 {#beyond level=6}

## 真實世界的例子

- **醫學檢測**：1978 年一項調查請醫師與醫學生回答類似的題目，多數人大幅高估。實際的結果應由醫師依個人情況解讀。
- **垃圾郵件過濾**：把每個字詞當成一筆證據，依它在兩類信件中出現的比例加總。假設字詞互相獨立並不真實，但往往夠用，稱為**單純貝氏**。
- **[[bloom-filter|布隆過濾器]]**：誤報率 1% 聽起來很低。但如果 1,000 次查詢只有 1 次真的存在，回答「可能存在」時，也只有大約 9% 是真的。

## 常見迷思

**「貝氏定理是主觀的，所以不科學。」** 定理本身是條件機率的直接結果，沒有爭議。有爭議的是先驗該怎麼選。資料越多，合理的先驗之間差異通常越小。

**「檢測準確度 90%，所以陽性有 90% 的機率是真的。」** 還要看原本有多常見。

## 由來

Thomas Bayes 的論文在他過世後，由友人 Richard Price 整理，於 1763 年發表。拉普拉斯後來獨立提出更一般的形式並廣泛應用。「貝氏學派」這個名稱則到二十世紀中葉才普及。

## 接下來可以讀什麼？

- [[x-linked-inheritance|X 染色體與性聯遺傳]]：「兒子是橘貓」與「後代是橘貓」為什麼機率不同。
- [[logistic-regression|邏輯迴歸]]：讓電腦從資料學出每筆證據的份量。
- [[overfitting|過度擬合與泛化]]：在罕見事件上，準確率為什麼會騙人。
