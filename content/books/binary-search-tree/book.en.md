---
id: binary-search-tree
summary: "Turns the idea of binary search into a structure you can change at any time. When the tree is balanced, each operation only walks its height."
coreIdea: "Every node splits the world in two: everything on the left is smaller, everything on the right is larger."
tags: ["trees","in-order traversal","ordered data"]
metadata:
  complexityAssumptions: "For searching. The average assumes keys were inserted in random order. Inserting them in sorted order degrades the tree into a chain, giving O(n)."
  constraints: ["No automatic balancing, so performance depends on insertion order","Keys must be comparable"]
  applications: ["Ordered sets and maps","Range queries","The basis of balanced trees"]
relationships:
  binary-search: { note: "Uses the same idea of ruling out half with one comparison" }
  recursion: { note: "Trees and their operations are defined recursively" }
  avl-tree: { note: "Rotations guarantee a height of O(log n)" }
  hash-table: { note: "Faster at average O(1) when order does not matter" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Each node of a binary search tree has at most two children and obeys one rule:

> Every key in the left subtree is **smaller** than the node, and every key in the right subtree is **larger**.

```mermaid
flowchart TD
  A((8)) --> B((3))
  A --> C((10))
  B --> D((1))
  B --> E((6))
  C --> F((9))
  C --> G((14))
```

## A simple example

Find `6`: compare with 8, go left; compare with 3, go right; arrive at 6 after only 3 comparisons.

## Why do we need it?

[[binary-search|Binary search]] is fast, but it needs a sorted array, where inserting one item shifts $O(n)$ elements. A search tree stores the order in the links between nodes, so an insertion just attaches a new node.

## Complexity at a glance

| Operation | When balanced | Worst |
| --- | --- | --- |
| Search, insert, delete | $O(\log n)$ | $O(n)$ |
| List everything in order | $O(n)$ | $O(n)$ |

# Intuition {#intuition level=2}

## An everyday analogy

When asking for directions, the person at each junction says "smaller numbers left, larger numbers right". You do not need the whole map, just one decision per junction.

## From binary search to a tree

1. Binary search always looks at the middle. Draw what it looks at first, second and so on as levels, and you get a tree.
2. If the search paths form a tree, why not store the data as that tree?
3. Then you no longer need a contiguous array to find the middle, and adding data just attaches a node where the path ends.

## The price

The middle of an array is always the middle, but the shape of a tree depends on insertion order. Insert 1, 2, 3, 4, 5 and every node has only a right child: the tree becomes a [[linked-list|linked list]].

# How It Works {#how-it-works level=3}

## Search and insertion

Start at the root and compare: equal means found, smaller goes left, larger goes right. Reaching an empty position means the key is absent; for an insertion, attach the new node right there.

## Three cases of deletion

1. **No children**: remove it.
2. **One child**: let the child take its place.
3. **Two children**: find the smallest node in the right subtree (the **successor**), copy its key here, and delete the successor.

The successor works because it is the key that is just barely larger. After the swap, everything on the left is still smaller and everything on the right still larger. The successor never has a left child, so deleting it is one of the two easy cases.

## In-order traversal

Visit the left subtree, then the node, then the right subtree, and the keys come out in ascending order.

Use the interactive demo below to change the insertion order and watch the height.

# Deep Dive {#deep-dive level=4}

## Why is the search correct?

**Invariant**: if the target exists, it is in the subtree of the current node.

- At the start the current node is the root, so it holds.
- If the target is smaller than the current node, the right subtree is entirely larger and cannot contain it, so going left keeps the invariant. The other side is symmetric.
- At an empty node the subtree has no keys, so the target does not exist.

## Height decides everything

Every operation follows one path down from the root and takes $O(h)$, where $h$ is the height.

- A tree of height $h$ (counted in levels) has at most $2^h - 1$ nodes, so $h \ge \log_2(n + 1)$.
- In the worst case each level has one node and $h = n$.
- If $n$ keys are inserted in random order, the expected height is $O(\log n)$.

Real data is often nearly sorted, so you cannot rely on randomness. [[avl-tree|Balanced trees]] exist to guarantee the height.

## Checking whether a tree is valid

Comparing each parent with its children is not enough. Suppose the root is 8, its left child is 3, and the right child of 3 is 10: every parent and child look fine, yet 10 sits to the left of 8. Pass allowed bounds downward instead, or check that the in-order traversal increases.

# Implementation {#implementation level=5}

## Insertion, deletion and traversal

```python
class Node:
    def __init__(self, key):
        self.key, self.left, self.right = key, None, None

def insert(node, key):
    """Return the root of the updated subtree"""
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    return node                      # duplicate keys are ignored

def contains(node, key):
    while node and node.key != key:
        node = node.left if key < node.key else node.right
    return node is not None

def delete(node, key):
    if node is None:
        return None
    if key < node.key:
        node.left = delete(node.left, key)
    elif key > node.key:
        node.right = delete(node.right, key)
    elif node.left is None:
        return node.right
    elif node.right is None:
        return node.left
    else:
        succ = node.right            # smallest node in the right subtree
        while succ.left:
            succ = succ.left
        node.key = succ.key
        node.right = delete(node.right, succ.key)
    return node

def in_order(node):
    return in_order(node.left) + [node.key] + in_order(node.right) if node else []
```

```javascript
// return the root of the updated subtree
function insert(node, key) {
  if (!node) return { key, left: null, right: null }
  if (key < node.key) node.left = insert(node.left, key)
  else if (key > node.key) node.right = insert(node.right, key)
  return node                        // duplicate keys are ignored
}

function contains(node, key) {
  while (node && node.key !== key) node = key < node.key ? node.left : node.right
  return Boolean(node)
}

function remove(node, key) {
  if (!node) return null
  if (key < node.key) node.left = remove(node.left, key)
  else if (key > node.key) node.right = remove(node.right, key)
  else if (!node.left) return node.right
  else if (!node.right) return node.left
  else {
    let succ = node.right            // smallest node in the right subtree
    while (succ.left) succ = succ.left
    node.key = succ.key
    node.right = remove(node.right, succ.key)
  }
  return node
}

function inOrder(node) {
  return node ? [...inOrder(node.left), node.key, ...inOrder(node.right)] : []
}
```

## Common mistakes

1. **Forgetting to reattach the new subtree to its parent after deletion.** Returning the updated subtree root avoids this.
2. **Having no consistent rule for duplicate keys.** Here they are ignored.
3. **Assuming the tree is balanced.** If data may arrive in order, use a balanced tree.

# Beyond {#beyond level=6}

## In practice

Standard libraries rarely use the unbalanced version directly, but ordered collections are built on this idea: `std::map` in C++ and `TreeMap` in Java are typically red-black trees.

## What it can do that a hash table cannot

- Walk through keys in ascending order.
- Find every key in a range $[a, b]$.
- Find the key nearest to a value, and the smallest and largest keys.

## The family

| Structure | What it adds |
| --- | --- |
| [[avl-tree|AVL tree]] | Left and right heights differ by at most 1 |
| Red-black tree | Looser balance with fewer adjustments on update |
| [[b-tree|B-tree]] | Many keys per node, suited to disks |
