---
id: decision-tree
slug: decision-tree
title: "決策樹"
englishTitle: "Decision Tree"
type: algorithm
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/machine-learning]
tags: ["熵","資訊增益","ID3","隨機森林"]
difficulty: beginner
summary: "從資料自動學出一連串的提問，結果可以畫成流程圖，人人看得懂。單獨一棵容易過度擬合，許多棵一起投票則很強。"
coreIdea: "像二十個問題的遊戲：每次都問最能把答案分清楚的那一題。"
cover: { motif: structure, palette: moss }
metadata:
  timeComplexity: { best: "O(mn log n)", average: "O(mn log n)", worst: "O(mn²)" }
  spaceComplexity: "O(n)"
  complexityAssumptions: "n 筆資料、m 個數值特徵，每層重新排序的簡單實作為再多一個 log n"
  input: "有標籤的資料與其特徵"
  output: "一棵由問題組成的樹"
  constraints: ["單獨一棵容易過度擬合","資料稍有變動，整棵樹可能完全不同","分界只能與座標軸平行"]
  designParadigm: ["貪婪","分而治之","監督式學習"]
  applications: ["信用審核","醫療分流","表格資料預測","特徵重要性分析"]
  implementations: [cpp, python, javascript]
relationships:
  - { type: prerequisite, targetId: recursion, note: "每個分支都是同樣的子問題" }
  - { type: alternative, targetId: logistic-regression, note: "以加權總分分類" }
  - { type: related, targetId: overfitting, note: "限制深度或剪枝以避免" }
references:
  - { title: "Induction of Decision Trees", authors: "J. R. Quinlan", year: 1986, source: "Machine Learning 1(1), 81–106", url: "https://doi.org/10.1007/BF00116251", verified: true }
  - { title: "Random Forests", authors: "Leo Breiman", year: 2001, source: "Machine Learning 45(1), 5–32", url: "https://doi.org/10.1023/A:1010933404324", verified: true }
  - { title: "The Elements of Statistical Learning, 2nd edition", authors: "Trevor Hastie, Robert Tibshirani, Jerome Friedman", year: 2009, source: "Springer", url: "https://hastie.su.domains/ElemStatLearn/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-23
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

決策樹把預測變成一連串的問題。從根節點開始，依答案往下走，到葉節點就得到結論：

```mermaid
flowchart TD
  O{"天氣？"}
  O -->|晴| H{"濕度？"}
  O -->|陰| Y1(["打球"])
  O -->|雨| W{"風？"}
  H -->|高| N1(["不打"])
  H -->|正常| Y2(["打球"])
  W -->|強| N2(["不打"])
  W -->|弱| Y3(["打球"])
```

這棵樹是從 14 天的紀錄自動學出來的，用來預測「今天會不會打網球」，出自 Quinlan 1986 年的論文。

## 怎麼學？

1. 找出**最能把答案分清楚**的特徵。
2. 依它的值把資料分成幾堆。
3. 每一堆重複同樣的步驟，直到整堆答案相同。

## 優點

不需要縮放特徵，能同時處理類別與數值，而且結論的理由清清楚楚。

# 建立直覺 {#intuition level=2}

## 生活化比喻

玩「猜動物」時，第一題你會問「牠會飛嗎？」而不是「牠是企鵝嗎？」。好問題能把可能性切成差不多的兩半，爛問題則幾乎沒有幫助。

決策樹做的就是評分每一個可能的問題，挑最好的先問。

## 如何衡量「混亂」？

一堆答案全是「是」，完全不混亂；一半是、一半否，最混亂。**熵**用一個數字描述它：

| 是 : 否 | 熵（位元） |
| :-: | :-: |
| 10 : 0 | 0 |
| 9 : 1 | 0.469 |
| 5 : 5 | 1 |

好問題能讓熵大幅下降，下降的量稱為**資訊增益**。

# 運作原理 {#how-it-works level=3}

## 公式

$$
H(S) = -\sum_c p_c \log_2 p_c,
\qquad
\text{Gain}(S, A) = H(S) - \sum_v \frac{|S_v|}{|S|} H(S_v)
$$

$p_c$ 是第 $c$ 類的比例，$S_v$ 是特徵 $A$ 的值為 $v$ 的那一堆。

## 逐步範例

14 天之中，9 天打球、5 天沒打，$H = 0.940$。依天氣分堆：

| 天氣 | 是 : 否 | 熵 |
| --- | :-: | :-: |
| 晴 | 2 : 3 | 0.971 |
| 陰 | 4 : 0 | 0 |
| 雨 | 3 : 2 | 0.971 |

加權平均是 $\frac{5}{14}(0.971) + 0 + \frac{5}{14}(0.971) = 0.694$，增益為 $0.940 - 0.694 = 0.247$（以未捨入的值計算）。

四個特徵的比較：

| 特徵 | 資訊增益 |
| --- | :-: |
| **天氣** | **0.247** |
| 濕度 | 0.152 |
| 風 | 0.048 |
| 溫度 | 0.029 |

因此第一題問天氣。陰天全部打球，直接成為葉節點；晴天那堆接著問濕度，雨天那堆問風。

## 數值特徵

依值排序後，試每一個相鄰值的中點當門檻，例如「溫度是否低於 21.5？」，挑增益最大的。

# 深入分析 {#deep-dive level=4}

## 貪婪不保證最好

每一步只挑當下最好的問題，不會回頭。找出最小的決策樹是 NP-complete 問題，因此實務上接受貪婪的結果。XOR 是典型的反例：兩個特徵單獨看，增益都是 0，合起來卻能完美分類。

## 增益偏好選項多的特徵

若把「日期」當成特徵，每天自成一堆，熵全部變成 0，增益最大，卻對明天毫無預測力。對策有：

- **增益率**：除以分割本身的熵，C4.5 採用這個方法。
- 只做二分的問題，CART 採用這個方法。

## 另一種混亂指標

**Gini 不純度** $1 - \sum p_c^2$ 不需要計算對數，結果通常和熵很接近。

## 如何避免過度擬合？

不加限制的樹會把每一筆資料都背起來。常見做法：限制深度、要求葉節點至少有若干筆資料，或先長滿再**剪枝**。

## 許多棵一起投票

- **隨機森林**：每棵樹用不同的隨機抽樣資料，每次分割只考慮部分特徵，再多數決。各棵的錯誤不太相關，平均之後就穩定得多。
- **梯度提升**：一棵接一棵，每棵專門修正前面留下的誤差。

處理表格資料時，這兩種方法至今仍是很強的選擇。

# 程式實作 {#implementation level=5}

## ID3 的實作

```cpp
#include <algorithm>
#include <cmath>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

using Row = std::vector<std::string>;
using Rows = std::vector<Row>;

double entropy(const Rows& rows, int target) {
    std::map<std::string, int> count;
    for (const auto& r : rows) ++count[r[target]];
    double h = 0;
    for (const auto& [label, c] : count) {
        double p = double(c) / rows.size();
        h -= p * std::log2(p);
    }
    return h;
}

std::map<std::string, Rows> split(const Rows& rows, int feature) {
    std::map<std::string, Rows> groups;
    for (const auto& r : rows) groups[r[feature]].push_back(r);
    return groups;
}

// 依 feature 分堆後，熵下降多少
double gain(const Rows& rows, int feature, int target) {
    double after = 0;
    for (const auto& [value, group] : split(rows, feature))
        after += double(group.size()) / rows.size() * entropy(group, target);
    return entropy(rows, target) - after;
}

struct Tree {
    int feature = -1;                 // -1 代表葉節點
    std::string label;                // 這裡的多數答案
    std::map<std::string, std::unique_ptr<Tree>> branches;
};

std::unique_ptr<Tree> build(const Rows& rows, std::set<int> features, int target) {
    auto tree = std::make_unique<Tree>();
    std::map<std::string, int> count;
    for (const auto& r : rows) ++count[r[target]];
    tree->label = std::max_element(count.begin(), count.end(),
        [](const auto& a, const auto& b) { return a.second < b.second; })->first;
    if (count.size() == 1 || features.empty()) return tree;
    tree->feature = *std::max_element(features.begin(), features.end(),
        [&](int a, int b) { return gain(rows, a, target) < gain(rows, b, target); });
    features.erase(tree->feature);
    for (const auto& [value, group] : split(rows, tree->feature))
        tree->branches[value] = build(group, features, target);
    return tree;
}

std::string predict(const Tree* tree, const Row& row) {
    while (tree->feature >= 0) {
        auto it = tree->branches.find(row[tree->feature]);
        if (it == tree->branches.end()) break;
        tree = it->second.get();
    }
    return tree->label;
}
```

```python
import math
from collections import Counter

def entropy(labels):
    n = len(labels)
    return sum(-c / n * math.log2(c / n) for c in Counter(labels).values())

def split(rows, feature):
    groups = {}
    for row in rows:
        groups.setdefault(row[feature], []).append(row)
    return groups

def gain(rows, feature, target):
    """依 feature 分堆後，熵下降多少"""
    after = sum(len(g) / len(rows) * entropy([r[target] for r in g]) for g in split(rows, feature).values())
    return entropy([r[target] for r in rows]) - after

def build(rows, features, target):
    labels = [r[target] for r in rows]
    majority = Counter(labels).most_common(1)[0][0]
    if len(set(labels)) == 1 or not features:
        return majority                               # 葉節點
    best = max(features, key=lambda f: gain(rows, f, target))
    rest = [f for f in features if f != best]
    return {'feature': best, 'default': majority,
            'branches': {value: build(group, rest, target) for value, group in split(rows, best).items()}}

def predict(tree, row):
    while isinstance(tree, dict):
        tree = tree['branches'].get(row[tree['feature']], tree['default'])
    return tree
```

```javascript
function counts(values) {
  const result = new Map()
  for (const v of values) result.set(v, (result.get(v) ?? 0) + 1)
  return result
}

function entropy(labels) {
  let h = 0
  for (const c of counts(labels).values()) h -= c / labels.length * Math.log2(c / labels.length)
  return h
}

function split(rows, feature) {
  const groups = new Map()
  for (const row of rows) groups.set(row[feature], [...(groups.get(row[feature]) ?? []), row])
  return groups
}

// 依 feature 分堆後，熵下降多少
function gain(rows, feature, target) {
  let after = 0
  for (const group of split(rows, feature).values()) {
    after += group.length / rows.length * entropy(group.map((r) => r[target]))
  }
  return entropy(rows.map((r) => r[target])) - after
}

function build(rows, features, target) {
  const tally = [...counts(rows.map((r) => r[target]))]
  const majority = tally.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  if (tally.length === 1 || !features.length) return majority      // 葉節點
  const best = features.reduce((a, b) => (gain(rows, b, target) > gain(rows, a, target) ? b : a))
  const rest = features.filter((f) => f !== best)
  const branches = new Map()
  for (const [value, group] of split(rows, best)) branches.set(value, build(group, rest, target))
  return { feature: best, default: majority, branches }
}

function predict(tree, row) {
  while (tree?.branches) tree = tree.branches.get(row[tree.feature]) ?? tree.default
  return tree
}
```

## 常見錯誤

1. **沒有設定停止條件。** 特徵用完但答案仍不一致時，要改用多數決。
2. **預測時遇到沒見過的值。** 這裡回傳該節點的多數答案。
3. **用訓練資料的正確率判斷好壞。** 沒有限制的樹幾乎總是 100%。

# 延伸學習 {#beyond level=6}

## 比較

| 方法 | 優點 | 缺點 |
| --- | --- | --- |
| 單棵決策樹 | 看得懂、快 | 不穩定，容易過度擬合 |
| 隨機森林 | 穩定，幾乎不用調整 | 較大，不易解釋 |
| 梯度提升 | 表格資料上常最準確 | 需要調整，也可能過度擬合 |
| [[logistic-regression|邏輯迴歸]] | 平滑、有機率 | 只能畫直線分界 |

## 小心解釋

樹先問了某個特徵，不代表它就是**原因**。它可能只是和真正的原因一起出現。

## 接下來可以讀什麼？

- [[overfitting|過度擬合]]：深度該怎麼選。
- [[recursion|遞迴]]：建樹程式的核心寫法。
