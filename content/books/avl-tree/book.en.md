---
id: avl-tree
summary: "Requires the two subtrees of every node to differ in height by at most 1, restoring balance with rotations, so even the worst case is O(log n)."
coreIdea: "Straighten any tilt right after each update, so the tree can never grow into a chain."
tags: ["balance","rotation","tree height"]
metadata:
  complexityAssumptions: "For searching. Insertion and deletion are also O(log n), and one rotation is O(1)."
  constraints: ["Each node stores a height or balance factor","Updates need adjustments, which costs more when writes are frequent"]
  applications: ["Ordered maps","Indexes read far more often than written"]
relationships:
  binary-search-tree: { note: "An AVL tree is a search tree with a balance condition" }
  b-tree: { note: "When data lives on disk, a short and wide tree suits better" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

An AVL tree is a [[binary-search-tree|binary search tree]] with one more rule: at every node, the heights of the two subtrees differ by at most 1. The name comes from its inventors, Adelson-Velsky and Landis.

## Why do we need it?

Inserting 1, 2, 3 into a plain search tree produces a chain. After inserting 3, an AVL tree notices that node 1 leans too far right and immediately performs a **rotation**:

```mermaid
flowchart LR
  subgraph S1 ["After inserting 3"]
    direction TB
    A((1)) --> B((2)) --> C((3))
  end
  subgraph S2 ["After a left rotation"]
    direction TB
    D((2)) --> E((1))
    D --> F((3))
  end
  S1 --> S2
```

The order is unchanged (still 1, 2, 3), but the height drops from 3 to 2.

## Complexity at a glance

Search, insertion and deletion are all $O(\log n)$ in the worst case.

# Intuition {#intuition level=2}

## An everyday analogy

A hanging mobile tilts when one side is too heavy. You do not rebuild it; you move the pivot towards the heavy side and it levels out. A rotation moves the pivot.

## Why not demand perfect balance?

If every level had to be full, inserting one item could disturb the whole tree. "Differ by at most 1" is just loose enough:

- Strict enough that the height stays $O(\log n)$.
- Loose enough that one adjustment restores balance after an insertion.

# How It Works {#how-it-works level=3}

## The balance factor

Balance factor = height of the left subtree − height of the right subtree. Valid values are −1, 0 and 1. After an insertion, check upward from the new node; a value of 2 or −2 needs fixing.

## Four cases

| Case | Shape | Fix |
| --- | --- | --- |
| Left-left | The left of the left subtree is too tall | One right rotation |
| Right-right | The right of the right subtree is too tall | One left rotation |
| Left-right | The right of the left subtree is too tall | Rotate the left child left, then this node right |
| Right-left | The left of the right subtree is too tall | Rotate the right child right, then this node left |

## What does a right rotation do?

Let `x` be the left child of `y`, and `B` the right subtree of `x`:

1. `x` moves up to become the new root.
2. `y` becomes the right child of `x`.
3. `B` moves to the left of `y`.

The keys in `B` were always between `x` and `y`, and the new position is also between them, so the search tree rule still holds.

# Deep Dive {#deep-dive level=4}

## Proving the height bound

Let $N(h)$ be the **fewest** nodes an AVL tree of height $h$ can have. To reach height $h$ with as few nodes as possible, one side must have height $h-1$ and the other only $h-2$:

$$
N(h) = N(h-1) + N(h-2) + 1, \qquad N(0) = 0,\; N(1) = 1
$$

This grows like the Fibonacci numbers, so $N(h)$ increases roughly as $1.618^h$. Conversely, a tree with $n$ nodes has height at most about $1.44 \log_2 n$.

For a million nodes, perfect balance needs 20 levels, and an AVL tree has at most 28.

## One fix is enough after insertion

Before the insertion the subtree had height $h$. It becomes unbalanced, and after the rotation its height is exactly $h$ again. Nothing has changed for the levels above, so no further fixes are needed.

**Deletion is different**: after a rotation the subtree may be 1 shorter than before, so the imbalance can travel upward and need up to $O(\log n)$ rotations.

## Compared with red-black trees

Red-black trees use a looser condition with a height bound of $2\log_2(n+1)$. Lookups may follow slightly longer paths, but deletion needs only a constant number of rotations. AVL trees favour read-heavy work; red-black trees are often chosen when updates are frequent.

# Implementation {#implementation level=5}

## Insertion with rotations

```python
class Node:
    def __init__(self, key):
        self.key, self.left, self.right, self.height = key, None, None, 1

def height(node):
    return node.height if node else 0

def update(node):
    node.height = 1 + max(height(node.left), height(node.right))

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)                        # update the one that moved down first
    update(x)
    return x

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x
    update(x)
    update(y)
    return y

def rebalance(node):
    update(node)
    balance = height(node.left) - height(node.right)
    if balance > 1:
        if height(node.left.left) < height(node.left.right):
            node.left = rotate_left(node.left)       # left-right case
        return rotate_right(node)
    if balance < -1:
        if height(node.right.right) < height(node.right.left):
            node.right = rotate_right(node.right)    # right-left case
        return rotate_left(node)
    return node

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    return rebalance(node)

def in_order(node):
    return in_order(node.left) + [node.key] + in_order(node.right) if node else []
```

```javascript
const height = (node) => (node ? node.height : 0)
const update = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)) }

function rotateRight(y) {
  const x = y.left
  y.left = x.right
  x.right = y
  update(y)                          // update the one that moved down first
  update(x)
  return x
}

function rotateLeft(x) {
  const y = x.right
  x.right = y.left
  y.left = x
  update(x)
  update(y)
  return y
}

function rebalance(node) {
  update(node)
  const balance = height(node.left) - height(node.right)
  if (balance > 1) {
    if (height(node.left.left) < height(node.left.right)) node.left = rotateLeft(node.left)       // left-right case
    return rotateRight(node)
  }
  if (balance < -1) {
    if (height(node.right.right) < height(node.right.left)) node.right = rotateRight(node.right)  // right-left case
    return rotateLeft(node)
  }
  return node
}

function insert(node, key) {
  if (!node) return { key, left: null, right: null, height: 1 }
  if (key < node.key) node.left = insert(node.left, key)
  else if (key > node.key) node.right = insert(node.right, key)
  return rebalance(node)
}

function inOrder(node) {
  return node ? [...inOrder(node.left), node.key, ...inOrder(node.right)] : []
}
```

## Common mistakes

1. **Forgetting to update heights after a rotation, or doing it in the wrong order.** Update the node that moved down first, then the one that moved up.
2. **Rotating only once in the left-right case.** That just moves the tall part to the other side.
3. **Not reattaching the new subtree root to its parent.**

# Beyond {#beyond level=6}

## When to use it

- You need ordered data with a guarantee even in the worst case.
- All data fits in memory, and lookups far outnumber updates.

## Other ways to stay balanced

| Method | Idea |
| --- | --- |
| Red-black tree | Colours keep the longest path within twice the shortest |
| [[b-tree|B-tree]] | Full nodes split, and all leaves have the same depth |
| Treap | Random priorities balance the tree by chance |
| Skip list | Layered lists instead of a tree |
