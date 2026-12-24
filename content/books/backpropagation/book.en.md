---
id: backpropagation
summary: "Uses the chain rule to get the slope of the error for every parameter at once, for about the cost of one forward pass. Modern deep learning would not exist without it."
coreIdea: "Walk backwards from the final error, sharing out responsibility to each weight layer by layer."
tags: ["chain rule","automatic differentiation","computation graph"]
metadata:
  complexityAssumptions: "V nodes and E edges in the computation graph, with constant time per basic operation"
  input: "A computation graph, input values and the final error"
  output: "The gradient of the error for each parameter"
  constraints: ["Intermediate values must be kept in memory","Gradients can vanish or explode through many layers","Every operation must be differentiable, or have a usable substitute slope"]
  designParadigm: ["Dynamic programming","Automatic differentiation"]
  applications: ["Training neural networks of all kinds","Sensitivity analysis in scientific computing","Differentiable simulation"]
relationships:
  neural-network: { note: "Understand the forward pass first" }
  gradient-descent: { note: "The gradients are used to update parameters" }
  dfs: { note: "Depth-first search gives the reverse order of computation" }
  fibonacci-dp: { note: "Also stores intermediate results to avoid recomputing" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

[[gradient-descent|Gradient descent]] needs to know how the error changes when each weight grows slightly. A network may have hundreds of millions of weights, and trying them one by one is far too slow. Backpropagation applies the **chain rule** and gets **all** the answers in one backward sweep from the output.

## A simple example

One neuron $z = wx + b$ with error $L = (z - t)^2$, where $w = 3$, $x = 2$, $b = 1$ and $t = 5$.

```mermaid
flowchart LR
  w["w = 3<br/>grad 8"] --> m["w·x = 6<br/>grad 4"]
  x["x = 2<br/>grad 12"] --> m
  m --> z["z = 7<br/>grad 4"]
  b["b = 1<br/>grad 4"] --> z
  z --> L["L = (z − 5)² = 4<br/>grad 1"]
```

- Forward: $z = 7$ and $L = 4$.
- Backward: $\frac{dL}{dz} = 2(z - t) = 4$, so $\frac{dL}{dw} = 4 \times x = 8$ and $\frac{dL}{db} = 4 \times 1 = 4$.

Check: change $w$ to 3.001. Then $z = 7.002$ and $L \approx 4.008$, a rise of 0.008, exactly $8 \times 0.001$.

# Intuition {#intuition level=2}

## An everyday analogy

The cake is too sweet. The manager asks the baker, who says: "of each extra point of sweetness, half comes from the syrup and half from the cream." Ask further back, and the syrup maker says "80% of my sweetness comes from the sugar". Multiply the ratios along the way and you know how responsible the sugar is, without baking a hundred test cakes.

Each person needs only the ratio for **their own step**, not the whole process. That is why backpropagation works on any network.

## Why from back to front?

We want the influence of every ingredient. Starting from the ingredients, each needs its own trip through the whole process. Starting from the finished cake, the intermediate results are shared by all ingredients, and one trip is enough.

# How It Works {#how-it-works level=3}

## Steps

1. **Forward**: compute the value of every node in order and remember it.
2. Set the gradient of the output node to 1 (its rate of change with itself).
3. **Backward**: visit nodes in the opposite order, multiply the node's gradient by the local slope, and **add** the result to each input.

## The local rule of each operation

| Operation | Gradient passed to the inputs |
| --- | --- |
| $c = a + b$ | $g$ to both |
| $c = a \cdot b$ | $g \cdot b$ to $a$, $g \cdot a$ to $b$ |
| $c = \max(0, a)$ | $g$ if $a > 0$, otherwise 0 |
| $c = \tanh(a)$ | $g \cdot (1 - c^2)$ |

$g$ is the gradient of node $c$ itself.

## Why "add"?

One value may be used several times. For $y = x \cdot x + x$ at $x = 3$:

- Both inputs of the multiplication are $x$, and each passes back 3.
- The addition passes back 1 more.

The total is $3 + 3 + 1 = 7$, the same as the formula $2x + 1 = 7$. The influence of every path must be added up.

# Deep Dive {#deep-dive level=4}

## Why is it so fast?

Let one forward pass take time $C$ with $P$ parameters.

| Method | Time |
| --- | --- |
| Nudging each parameter in turn | $O(P \cdot C)$ |
| Backpropagation | $O(C)$, a small constant times the forward pass |

With a million parameters the difference is about a million times. In essence it is [[fibonacci-dp|dynamic programming]]: $\frac{\partial L}{\partial z}$ is computed once and reused by every weight before it.

## Why is the order right?

A node's total is complete only after **every node that uses it** has passed its gradient back. The computation graph is directed and acyclic, so visiting nodes in reverse of the finishing order of a [[dfs|depth-first search]] satisfies this.

## Vanishing and exploding

After $n$ layers a gradient is roughly a product of $n$ slopes. At 0.25 per layer, less than a millionth is left after 10 layers. At 2 per layer, it is a billion times larger after 30. Common remedies:

- ReLU-like activations and suitable initial values.
- **Residual connections**: $y = x + F(x)$ gives the gradient a shortcut with slope 1.
- Normalization layers, and limiting the maximum length of the gradient.

## The memory cost

The backward pass uses intermediate values from the forward pass, so training needs more memory than merely using a model. It is possible to keep only some layers and recompute the rest when needed, trading time for space.

# Implementation {#implementation level=5}

## Automatic differentiation in a few dozen lines

Each `Value` remembers what it was computed from and how to pass gradients back:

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
    std::function<void(double)> back;         // passes this node's gradient to its inputs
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
    out->back = [a = a.get(), b = b.get()](double g) { a->grad += g; b->grad += g; };   // accumulate, not assign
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
    for (auto it = order.rbegin(); it != order.rend(); ++it)   // a node waits until all its users are done
        if ((*it)->back) (*it)->back((*it)->grad);
}

// return {loss, dw, dx, db}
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
            self.grad += g                     # accumulate, not assign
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
        for v in reversed(order):              # a node waits until all its users are done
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
      this.grad += g                           // accumulate, not assign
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
    for (const v of order.reverse()) v.back?.(v.grad)   // a node waits until all its users are done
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

Frameworks such as PyTorch follow the same principle, with whole tensors in place of single numbers, running on GPUs.

## Common mistakes

1. **Assigning instead of accumulating.** When a value is reused, part of its gradient is lost.
2. **Not resetting gradients before each round.** Old and new ones mix.
3. **Recording the parameter update itself in the graph.**
4. **Skipping the numerical check.** Verify custom operations with tiny changes.

# Beyond {#beyond level=6}

## Origins

The 1986 paper by Rumelhart, Hinton and Williams made it widely known by showing that middle layers could learn useful features. The core mathematics had been put forward by several people independently before that, so they cannot be called its first inventors.

## Terms often confused

| Term | Meaning |
| --- | --- |
| Backpropagation | A way to compute gradients |
| [[gradient-descent|Gradient descent]] | A way to update parameters using gradients |
| Automatic differentiation | The general technique; backpropagation is its reverse mode |
| Numerical differentiation | Estimation by tiny changes, used for checking |

## What to read next

- [[convolutional-neural-network|Convolutional neural networks]]: with shared weights, gradients add up in the same way.
- [[residual-network|Residual networks]]: shortcuts that let gradients straight through.
- [[transformer|Transformer]]: a structure that relies heavily on residual connections.
