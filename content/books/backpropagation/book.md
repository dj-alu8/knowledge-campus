---
id: backpropagation
slug: backpropagation
title: "反向傳播"
englishTitle: "Backpropagation"
type: algorithm
collectionIds: [artificial-intelligence]
categoryIds: [artificial-intelligence/deep-learning]
tags: ["連鎖律","自動微分","計算圖"]
difficulty: intermediate
summary: "用連鎖律一次算出誤差對所有參數的斜率，成本只和一次前向計算差不多。沒有它，就沒有現代的深度學習。"
coreIdea: "從最後的誤差往回走，把責任一層一層分給每個權重。"
cover: { motif: graph/dfs, palette: rose }
metadata:
  timeComplexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" }
  spaceComplexity: "O(V)"
  complexityAssumptions: "V 為計算圖的節點數、E 為邊數，每個基本運算視為常數時間"
  input: "計算圖、輸入值與最後的誤差"
  output: "誤差對每個參數的梯度"
  constraints: ["必須保留前向計算的中間值，占用記憶體","層數很多時梯度可能消失或爆炸","每個運算都要能微分（或有可用的替代斜率）"]
  designParadigm: ["動態規劃","自動微分"]
  applications: ["訓練各種神經網路","科學計算的靈敏度分析","可微分的模擬"]
  implementations: [cpp, python, javascript]
relationships:
  - { type: prerequisite, targetId: neural-network, note: "先理解前向計算" }
  - { type: prerequisite, targetId: gradient-descent, note: "算出的梯度用來更新參數" }
  - { type: related, targetId: dfs, note: "以深度優先找出計算的反向順序" }
  - { type: related, targetId: fibonacci-dp, note: "同樣是保存中間結果避免重算" }
references:
  - { title: "Learning Representations by Back-Propagating Errors", authors: "David E. Rumelhart, Geoffrey E. Hinton, Ronald J. Williams", year: 1986, source: "Nature 323(6088), 533–536", url: "https://doi.org/10.1038/323533a0", verified: true }
  - { title: "Deep Learning", authors: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", year: 2016, source: "MIT Press", url: "https://www.deeplearningbook.org/", verified: true }
status: published
createdAt: 2026-12-23
updatedAt: 2026-12-24
schemaVersion: 1
---

# 快速理解 {#quick-insight level=1}

## 這是什麼？

[[gradient-descent|梯度下降]]需要知道「每個權重稍微增加時，誤差會怎麼變」。網路可能有上億個權重，一個一個試太慢。反向傳播用**連鎖律**，從輸出往回走一遍，就得到**全部**的答案。

## 簡單範例

一個神經元 $z = wx + b$，誤差 $L = (z - t)^2$，其中 $w = 3$、$x = 2$、$b = 1$、$t = 5$。

```mermaid
flowchart LR
  w["w = 3<br/>梯度 8"] --> m["w·x = 6<br/>梯度 4"]
  x["x = 2<br/>梯度 12"] --> m
  m --> z["z = 7<br/>梯度 4"]
  b["b = 1<br/>梯度 4"] --> z
  z --> L["L = (z − 5)² = 4<br/>梯度 1"]
```

- 前向：$z = 7$，$L = 4$。
- 反向：$\frac{dL}{dz} = 2(z - t) = 4$，因此 $\frac{dL}{dw} = 4 \times x = 8$，$\frac{dL}{db} = 4 \times 1 = 4$。

驗算：把 $w$ 改成 3.001，$z = 7.002$，$L \approx 4.008$，增加了 0.008，正是 $8 \times 0.001$。

# 建立直覺 {#intuition level=2}

## 生活化比喻

蛋糕太甜了。店長問烘焙師，烘焙師說：「甜度每多 1 分，有一半來自糖漿，一半來自奶油。」再往回問：糖漿的人說「我的甜度，八成來自砂糖」。把比例沿路相乘，就知道砂糖該負多少責任，不必重做一百個蛋糕來試。

每個人只需要知道**自己這一步**的比例，不必了解整個流程。這正是反向傳播能套用到任何網路的原因。

## 為什麼要從後往前？

想知道每一種原料的影響。若從原料開始往後推，每種原料都要走完整條流程一次。從成品往回走，中間的結果被所有原料共用，走一次就夠了。

# 運作原理 {#how-it-works level=3}

## 步驟

1. **前向**：依序計算每個節點的值，並記住它們。
2. 輸出節點的梯度設為 1（自己對自己的變化率）。
3. **反向**：依相反的順序走訪節點，把自己的梯度乘上局部斜率，**加**到每個輸入上。

## 每種運算的局部規則

| 運算 | 傳回輸入的梯度 |
| --- | --- |
| $c = a + b$ | 兩邊都是 $g$ |
| $c = a \cdot b$ | $a$ 得到 $g \cdot b$，$b$ 得到 $g \cdot a$ |
| $c = \max(0, a)$ | $a > 0$ 時為 $g$，否則 0 |
| $c = \tanh(a)$ | $g \cdot (1 - c^2)$ |

$g$ 是節點 $c$ 自己的梯度。

## 為什麼是「加」？

同一個值可能被用很多次。$y = x \cdot x + x$，$x = 3$ 時：

- 乘法的兩個輸入都是 $x$，各傳回 3。
- 加法再傳回 1。

合計 $3 + 3 + 1 = 7$，與公式 $2x + 1 = 7$ 相同。每條路徑的影響必須全部加起來。

# 深入分析 {#deep-dive level=4}

## 為什麼這麼快？

設一次前向計算要 $C$ 的時間，參數有 $P$ 個。

| 方法 | 時間 |
| --- | --- |
| 逐一微調每個參數 | $O(P \cdot C)$ |
| 反向傳播 | $O(C)$，約為前向的小常數倍 |

一百萬個參數時，差距約是一百萬倍。它本質上是[[fibonacci-dp|動態規劃]]：$\frac{\partial L}{\partial z}$ 算好一次，就被前面所有的權重重複使用。

## 為什麼順序正確？

一個節點必須等**所有用到它的節點**都把梯度傳回來，總和才完整。計算圖是有向無環圖，按照[[dfs|深度優先搜尋]]的完成順序反過來走訪，就能滿足這個條件。

## 消失與爆炸

經過 $n$ 層，梯度大約是 $n$ 個斜率的乘積。每層 0.25 時，10 層之後剩下不到百萬分之一；每層 2 時，30 層之後變成十億倍。常用對策：

- ReLU 類的激活函數與合適的初始值。
- **殘差連接**：$y = x + F(x)$，讓梯度有一條斜率為 1 的捷徑。
- 正規化層，以及限制梯度的最大長度。

## 記憶體的代價

反向時要用到前向的中間值，所以訓練比單純使用模型耗費更多記憶體。可以只保存部分的層，需要時再重算，以時間換空間。

# 程式實作 {#implementation level=5}

## 幾十行的自動微分

每個 `Value` 記得自己由誰算出來，以及如何把梯度傳回去：

```cpp
#include <array>
#include <cmath>
#include <functional>
#include <memory>
#include <unordered_set>
#include <vector>

struct Node {
    double data = 0, grad = 0;
    std::vector<std::shared_ptr<Node>> parents;
    std::function<void(double)> back;         // 把自己的梯度傳給輸入
};
using Value = std::shared_ptr<Node>;

Value value(double data) {
    auto v = std::make_shared<Node>();
    v->data = data;
    return v;
}

Value operator+(const Value& a, const Value& b) {
    auto out = value(a->data + b->data);
    out->parents = {a, b};
    out->back = [a = a.get(), b = b.get()](double g) { a->grad += g; b->grad += g; };   // 累加，不是指定
    return out;
}

Value operator*(const Value& a, const Value& b) {
    auto out = value(a->data * b->data);
    out->parents = {a, b};
    out->back = [a = a.get(), b = b.get()](double g) { a->grad += g * b->data; b->grad += g * a->data; };
    return out;
}

Value tanh(const Value& a) {
    double t = std::tanh(a->data);
    auto out = value(t);
    out->parents = {a};
    out->back = [a = a.get(), t](double g) { a->grad += g * (1 - t * t); };
    return out;
}

void backward(const Value& root) {
    std::vector<Node*> order;
    std::unordered_set<Node*> seen;
    std::function<void(Node*)> visit = [&](Node* v) {
        if (!seen.insert(v).second) return;
        for (const auto& p : v->parents) visit(p.get());
        order.push_back(v);
    };
    visit(root.get());
    root->grad = 1;
    for (auto it = order.rbegin(); it != order.rend(); ++it)   // 用到它的節點都處理完，才輪到它
        if ((*it)->back) (*it)->back((*it)->grad);
}

// 回傳 {誤差, dw, dx, db}
std::array<double, 4> neuron_gradients(double w0, double x0, double b0, double t) {
    auto w = value(w0), x = value(x0), b = value(b0);
    auto d = w * x + b + value(-t);
    auto loss = d * d;
    backward(loss);
    return {loss->data, w->grad, x->grad, b->grad};
}
```

```python
import math

class Value:
    def __init__(self, data, parents=(), back=None):
        self.data, self.grad = data, 0.0
        self.parents, self.back = parents, back

    def __add__(self, other):
        def back(g):
            self.grad += g                     # 累加，不是指定
            other.grad += g
        return Value(self.data + other.data, (self, other), back)

    def __mul__(self, other):
        def back(g):
            self.grad += g * other.data
            other.grad += g * self.data
        return Value(self.data * other.data, (self, other), back)

    def tanh(self):
        t = math.tanh(self.data)
        def back(g):
            self.grad += g * (1 - t * t)
        return Value(t, (self,), back)

    def backward(self):
        order, seen = [], set()
        def visit(v):
            if id(v) not in seen:
                seen.add(id(v))
                for p in v.parents:
                    visit(p)
                order.append(v)
        visit(self)
        self.grad = 1.0
        for v in reversed(order):              # 用到它的節點都處理完，才輪到它
            if v.back:
                v.back(v.grad)

def neuron_gradients(w, x, b, t):
    w, x, b = Value(w), Value(x), Value(b)
    d = w * x + b + Value(-t)
    loss = d * d
    loss.backward()
    return loss.data, w.grad, x.grad, b.grad
```

```javascript
class Value {
  constructor(data, parents = [], back = null) {
    Object.assign(this, { data, grad: 0, parents, back })
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], (g) => {
      this.grad += g                           // 累加，不是指定
      other.grad += g
    })
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], (g) => {
      this.grad += g * other.data
      other.grad += g * this.data
    })
  }

  tanh() {
    const t = Math.tanh(this.data)
    return new Value(t, [this], (g) => { this.grad += g * (1 - t * t) })
  }

  backward() {
    const order = []
    const seen = new Set()
    const visit = (v) => {
      if (seen.has(v)) return
      seen.add(v)
      v.parents.forEach(visit)
      order.push(v)
    }
    visit(this)
    this.grad = 1
    for (const v of order.reverse()) v.back?.(v.grad)   // 用到它的節點都處理完，才輪到它
  }
}

function neuronGradients(w, x, b, t) {
  const [W, X, B] = [w, x, b].map((v) => new Value(v))
  const d = W.mul(X).add(B).add(new Value(-t))
  const loss = d.mul(d)
  loss.backward()
  return [loss.data, W.grad, X.grad, B.grad]
}
```

PyTorch 等框架的原理相同，只是把單一數字換成整個張量，並在 GPU 上執行。

## 常見錯誤

1. **以指定取代累加。** 值被重複使用時，梯度會漏掉一部分。
2. **每一輪開始前沒有把梯度歸零。** 新舊梯度會混在一起。
3. **更新參數時也被記錄進計算圖。**
4. **沒有做數值檢查。** 自訂的運算應以微小變動驗證。

# 延伸學習 {#beyond level=6}

## 由來

Rumelhart、Hinton 與 Williams 在 1986 年的論文展示了它能讓中間層學到有用的特徵，因而廣為人知。核心的數學方法在更早之前就有多人分別提出，因此不能說是他們首先發明。

## 容易混淆的名詞

| 名詞 | 意思 |
| --- | --- |
| 反向傳播 | 計算梯度的方法 |
| [[gradient-descent|梯度下降]] | 使用梯度更新參數的方法 |
| 自動微分 | 更一般的技術，反向傳播是它的反向模式 |
| 數值微分 | 以微小變動估計，用於檢查 |

## 接下來可以讀什麼？

- [[convolutional-neural-network|卷積神經網路]]：權重共用時，梯度同樣累加。
- [[residual-network|殘差網路]]：讓梯度直接通過的捷徑。
- [[transformer|Transformer]]：大量使用殘差連接的結構。
