---
id: b-tree
summary: "A balanced search tree with many keys per node. The tree becomes short and wide, so a few disk reads find a target among hundreds of millions of records."
coreIdea: "Reading the disk once is expensive, so fill every block you read with useful keys."
tags: ["database index","disk","splitting","multiway search tree"]
metadata:
  complexityAssumptions: "Counts comparisons for a search. The number of disk reads is O(log_t n), where t is the minimum degree."
  constraints: ["Splitting and merging make it complex to implement","Nodes may be only half full, wasting some space"]
  applications: ["Indexes in relational databases","Directories and block maps in file systems","Key-value storage engines"]
relationships:
  binary-search-tree: { note: "The same idea of choosing a direction by comparison" }
  binary-search: { note: "Finds the right branch inside a node" }
  file-system: { note: "Many file systems use variants of it for directories and blocks" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A B-tree is a search tree in which each node holds not one key but **many** sorted keys. $k$ keys cut the range into $k + 1$ parts, and each part has its own child.

```mermaid
flowchart TD
  R["20 | 40"] --> A["5 | 12"]
  R --> B["25 | 33"]
  R --> C["47 | 58"]
```

To find `25`: in the root, 25 lies between 20 and 40, so take the middle branch, and there it is.

## Why do we need it?

In the time of one disk read, a processor can make a huge number of comparisons. Disks are also read in blocks, so reading one key costs about the same as reading a whole block. So let one node fill one block.

With 200 branches per node, 4 levels already cover $200^4 = 1.6$ billion records.

## Complexity at a glance

Search, insertion and deletion are all $O(\log n)$, and the number of disk reads equals the number of levels.

# Intuition {#intuition level=2}

## An everyday analogy

In a huge warehouse, walking to each sign takes time. If every sign only says "left or right", you pass many of them. If one sign lists the ranges of 200 aisles, a single look narrows the search to one two-hundredth. Reading a few more lines at a sign is far quicker than walking to another.

## From binary trees to B-trees

1. A [[avl-tree|balanced binary tree]] with a hundred million records has about 27 levels, which means 27 disk reads.
2. The cost lies in the number of reads, not in how much each one brings.
3. So squeeze several levels into one node, trading cheap comparisons inside a node for fewer expensive reads.

# How It Works {#how-it-works level=3}

## The rules

Defined with a minimum degree $t$ ($t \ge 2$):

- Each node has at most $2t - 1$ keys.
- Every node except the root has at least $t - 1$ keys.
- All leaves are on the same level.

## Insertion and splitting

New keys always go into a leaf. If a node is full ($2t - 1$ keys), **split** it first:

1. The middle key moves up to the parent.
2. The $t - 1$ keys on each side become two nodes.

With $t = 2$, the node `[10, 20, 30]` is full and 25 arrives:

```mermaid
flowchart LR
  F["10 | 20 | 30"] -->|split| R["20"]
  R --> A["10"]
  R --> B["25 | 30"]
```

Splitting the root creates a new root, the **only** way a B-tree gets taller. It grows from the top, so all leaves always stay at the same depth.

## Deletion

If a node is left with too few keys, borrow one from a sibling; if that is impossible, merge with the sibling.

# Deep Dive {#deep-dive level=4}

## Bounding the height

For height $h$ (root at level 0), the fewest keys occur when the root has 1 key and every other node has $t - 1$. Level $i$ has at least $2t^{i-1}$ nodes, so

$$
n \ge 1 + (t - 1)\sum_{i=1}^{h} 2t^{i-1} = 2t^h - 1
\quad\Rightarrow\quad
h \le \log_t \frac{n + 1}{2}
$$

With $t = 100$ and $n = 10^9$, $h \le 4.35$, which means at most 5 levels. The top one or two usually stay in memory, so real reads are fewer still.

## Why does splitting keep the rules?

A full node has $2t - 1$ keys. Remove the middle one and each side keeps $t - 1$, exactly the allowed minimum.

## B+ trees

Most databases use a variant, the **B+ tree**:

- Data lives only in the leaves and inner nodes hold only keys, so there are more branches and fewer levels.
- Leaves are joined in a [[linked-list|linked list]], so a range query finds its start and then simply reads to the right.

# Implementation {#implementation level=5}

## Search and insertion

On the way down, split any full node you meet. The leaf is then guaranteed to have room, and there is no need to go back up:

```python
from bisect import bisect_left

class Node:
    def __init__(self, leaf=True):
        self.keys, self.children, self.leaf = [], [], leaf

class BTree:
    def __init__(self, t=2):
        self.t, self.root = t, Node()

    def has(self, key):
        node = self.root
        while True:
            i = bisect_left(node.keys, key)      # binary search inside the node
            if i < len(node.keys) and node.keys[i] == key:
                return True
            if node.leaf:
                return False
            node = node.children[i]

    def add(self, key):
        if self.has(key):
            return
        if len(self.root.keys) == 2 * self.t - 1:
            old, self.root = self.root, Node(leaf=False)
            self.root.children.append(old)       # the only moment the tree gets taller
            self._split(self.root, 0)
        node = self.root
        while not node.leaf:
            i = bisect_left(node.keys, key)
            if len(node.children[i].keys) == 2 * self.t - 1:
                self._split(node, i)
                if key > node.keys[i]:
                    i += 1
            node = node.children[i]
        node.keys.insert(bisect_left(node.keys, key), key)

    def _split(self, parent, i):
        t, full = self.t, parent.children[i]
        right = Node(full.leaf)
        parent.keys.insert(i, full.keys[t - 1])
        parent.children.insert(i + 1, right)
        full.keys, right.keys = full.keys[:t - 1], full.keys[t:]
        full.children, right.children = full.children[:t], full.children[t:]

    def items(self, node=None):
        node = node or self.root
        if node.leaf:
            return list(node.keys)
        out = self.items(node.children[0])
        for k, child in zip(node.keys, node.children[1:]):
            out += [k] + self.items(child)
        return out

    def depth(self):
        node, d = self.root, 1
        while not node.leaf:
            node, d = node.children[0], d + 1
        return d
```

```javascript
// first position whose key is not smaller
function lowerBound(keys, key) {
  let lo = 0
  let hi = keys.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (keys[mid] < key) lo = mid + 1
    else hi = mid
  }
  return lo
}

class BTree {
  constructor(t = 2) {
    this.t = t
    this.root = { keys: [], children: [] }
  }
  has(key) {
    for (let node = this.root; node; ) {
      const i = lowerBound(node.keys, key)
      if (node.keys[i] === key) return true
      node = node.children[i]                    // a leaf has no children, so the loop ends
    }
    return false
  }
  add(key) {
    if (this.has(key)) return
    if (this.root.keys.length === 2 * this.t - 1) {
      this.root = { keys: [], children: [this.root] }   // the only moment the tree gets taller
      this.split(this.root, 0)
    }
    let node = this.root
    while (node.children.length) {
      let i = lowerBound(node.keys, key)
      if (node.children[i].keys.length === 2 * this.t - 1) {
        this.split(node, i)
        if (key > node.keys[i]) i++
      }
      node = node.children[i]
    }
    node.keys.splice(lowerBound(node.keys, key), 0, key)
  }
  split(parent, i) {
    const { t } = this
    const full = parent.children[i]
    const right = { keys: full.keys.slice(t), children: full.children.slice(t) }
    parent.keys.splice(i, 0, full.keys[t - 1])
    parent.children.splice(i + 1, 0, right)
    full.keys = full.keys.slice(0, t - 1)
    full.children = full.children.slice(0, t)
  }
  items(node = this.root) {
    if (!node.children.length) return [...node.keys]
    return node.children.flatMap((c, i) => [...this.items(c), ...(i < node.keys.length ? [node.keys[i]] : [])])
  }
  depth() {
    let d = 1
    for (let node = this.root; node.children.length; node = node.children[0]) d++
    return d
  }
}
```

## Common mistakes

1. **Forgetting to move the children when splitting.** Moving only the keys loses the subtrees of the right half.
2. **Not handling a full root.** Create a new root first, then split the old one.
3. **Thinking B stands for binary.** A B-tree is not a binary tree, and its authors never said what the B means.

# Beyond {#beyond level=6}

## In practice

- Primary and secondary indexes in databases.
- File systems use it or its variants for directory contents and file blocks; see [[file-system|file systems]].

## When not to use it

- All data is in memory and lookups are for single keys: a [[hash-table|hash table]] is faster.
- Writes far outnumber reads: each update may rewrite a whole block, so a structure that logs first and merges later (an LSM tree) is often used.

## Comparison

| | Balanced binary tree | B-tree |
| --- | --- | --- |
| Keys per node | 1 | Tens to hundreds |
| Levels for a billion records | About 30 or more | About 4 to 5 |
| Suits | Memory | Disks and solid-state drives |
