---
id: linked-list
summary: "A sequence made of linked nodes. At a known position, insertion and deletion only change pointers, but reaching the i-th element means walking there."
coreIdea: "Elements need not be neighbours; each node simply remembers where the next one is."
tags: ["pointers","nodes","lists"]
metadata:
  complexityAssumptions: "O(1) insertion and deletion assume you already hold the node at that position. If you must find it first, the whole operation is O(n)."
  constraints: ["No direct access by index","Every node stores extra pointers","Scattered nodes are unfriendly to the cache"]
  applications: ["Recency order in an LRU cache","Process lists and free lists in operating systems","Collision chains in hash tables"]
relationships:
  big-o-notation: { note: "Compare the cost of each operation" }
  dynamic-array: { note: "Usually faster when you need indexing or sequential scans" }
  hash-table: { note: "Separate chaining stores colliding items in lists" }
  page-replacement: { note: "LRU keeps recency order in a doubly linked list" }
  cpu-cache: { note: Why walking a list is often much slower than an array }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A linked list is made of **nodes**. Each node stores a value and a pointer to the next node. Remember the first node (the head) and you can follow the pointers through everything.

```mermaid
flowchart LR
  H([head]) --> A[3] --> B[8] --> C[5] --> N([none])
```

## Why do we need it?

Inserting into the middle of an array shifts everything after it. Elements of a linked list need not be adjacent, so an insertion changes two pointers and leaves the rest alone.

## Complexity at a glance

| Operation | Time |
| --- | --- |
| Insert or delete at the front | $O(1)$ |
| Insert after a known node | $O(1)$ |
| Reach element $i$ or find a value | $O(n)$ |

# Intuition {#intuition level=2}

## An everyday analogy

In a treasure hunt, each note only says where the next note is. Notes can be anywhere, and adding a stop in the middle means rewriting just the previous note. But if someone asks "where is stop 10?", you have to start from the first note and walk.

## Reaching the idea step by step

1. The cost of an array comes from requiring elements to be adjacent.
2. If they are not adjacent, the order must be recorded separately.
3. The simplest record is for each element to carry "who comes next".

We trade the ability to jump to element $i$ for the ability to avoid shifting.

# How It Works {#how-it-works level=3}

## Insertion

To insert a new node `x` after node `p`, the order matters:

1. First set `x.next = p.next`.
2. Then set `p.next = x`.

If you do step 2 first, nobody remembers the rest of the list and it is lost.

## Deletion

To delete the node after `p`: `p.next = p.next.next`. In a singly linked list you need the **previous** node to delete one. A doubly linked list also stores `prev`, so holding the node itself is enough.

## Reversal

Turn each pointer around while walking. Three variables are enough:

| Step | prev | cur | Reversed part |
| :-: | --- | --- | --- |
| Start | none | 1 | (empty) |
| 1 | 1 | 2 | 1 |
| 2 | 2 | 3 | 2 → 1 |
| 3 | 3 | none | 3 → 2 → 1 |

# Deep Dive {#deep-dive level=4}

## Why is the reversal correct?

**Invariant**: at the start of each iteration, `prev` is the reversal of the processed part and `cur` is the head of the unprocessed part. Together they contain every node.

- At the start the processed part is empty, so it holds.
- Each round saves `next`, then attaches `cur` in front of `prev`. The processed part gains one node and is still reversed.
- When `cur` is empty everything is processed, and `prev` is the new head.

## Tortoise and hare: detecting a cycle

If the tail links back into the middle, a walk never ends. Move one pointer by one step and another by two. Once both are inside the cycle, the gap shrinks by 1 every round, so they must meet. Time $O(n)$, space $O(1)$.

## The practical price

- Each node needs at least one extra pointer. For small values the overhead can exceed the data.
- Nodes are scattered in memory and walks often wait for it. Both are $O(n)$ in theory, yet a list can be much slower than an array.
- "$O(1)$ insertion in the middle" is often misapplied: if you must first walk to the spot, the total is still $O(n)$.

# Implementation {#implementation level=5}

## Reversal and cycle detection

```python
class Node:
    def __init__(self, value, next=None):
        self.value, self.next = value, next

def from_list(values):
    head = None
    for v in reversed(values):
        head = Node(v, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.value)
        head = head.next
    return out

def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next               # remember the next node first
        cur.next = prev
        prev, cur = cur, nxt
    return prev

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False
```

```javascript
function fromList(values) {
  let head = null
  for (let i = values.length - 1; i >= 0; i--) head = { value: values[i], next: head }
  return head
}

function toList(head) {
  const out = []
  for (let p = head; p; p = p.next) out.push(p.value)
  return out
}

function reverse(head) {
  let prev = null
  let cur = head
  while (cur) {
    const next = cur.next            // remember the next node first
    cur.next = prev
    prev = cur
    cur = next
  }
  return prev
}

function hasCycle(head) {
  let slow = head
  let fast = head
  while (fast && fast.next) {
    slow = slow.next
    fast = fast.next.next
    if (slow === fast) return true
  }
  return false
}
```

## Common mistakes

1. **Changing a pointer before saving the next node.** The rest of the list is lost.
2. **Forgetting an empty list or a single node.**
3. **Not updating the head when deleting the first node.** A sentinel node without data at the front lets every deletion use the same code.

# Beyond {#beyond level=6}

## In practice

- **LRU cache**: a [[hash-table|hash table]] finds the node and a doubly linked list moves it to the front, both in $O(1)$ on average.
- **Operating system kernels**: processes, timers and free memory are often linked together, because the objects already exist and only need embedded pointers.
- **Lock-free structures**: a change is concentrated in one pointer, which suits an atomic compare-and-swap instruction.

## Variants

| Kind | What it adds | Benefit |
| --- | --- | --- |
| Singly linked | — | Smallest |
| Doubly linked | A pointer to the previous node | Delete a node you hold; walk backwards |
| Circular | The tail points to the head | Suits taking turns |
