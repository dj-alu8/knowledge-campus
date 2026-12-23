---
id: queue
summary: "A container that adds at one end and removes at the other. Processing follows arrival order, and it often buffers two components that run at different speeds."
coreIdea: "First come, first served, with indices that wrap around so nobody has to shift."
tags: ["first in first out","circular buffer","producer and consumer"]
metadata:
  complexityAssumptions: "For adding and removing, using a circular buffer or a linked list with head and tail pointers. If the buffer grows automatically, adding is amortized O(1)."
  constraints: ["Only the oldest element can be removed","A fixed-capacity version must handle being full"]
  applications: ["Breadth-first search","Printer and job scheduling","Network packet buffers","Message queues"]
relationships:
  bfs: { note: "Expanding nodes in discovery order is what guarantees fewest steps" }
  stack: { note: "Last in, first out: the opposite order" }
  cpu-scheduling: { note: "Round robin keeps waiting processes in a queue" }
  binary-heap: { note: "Use it when items must leave by priority" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A queue has two ends: items join at the back (enqueue) and leave from the front (dequeue), so it is **first in, first out** (FIFO), like people waiting in line.

## A simple example

```diagram-array
*7* 2 9 | The left end is the front; 7 arrived first
~7~ 2 9 | Remove 7
2 9 *4* | 4 joins at the back
```

## Why do we need it?

When work arrives at an uneven pace, a queue accepts it now and processes it later in arrival order. It provides fairness and buffering at once.

## Complexity at a glance

Adding and removing are both $O(1)$. Note that deleting the first element of a plain array is $O(n)$, which is not how a queue should behave.

# Intuition {#intuition level=2}

## An everyday analogy

A breakfast shop hands out numbers and calls the lowest first. Nobody has to step forward; the staff only remember "the number being served" and "the next number to give out".

## From an array to a circular buffer

1. Store items in an array and shift everyone forward on each removal: too slow.
2. Move only the front index and leave the data alone. But the freed slots at the front are never used again.
3. Let the index wrap back to 0 after the end, and the free slots are reused. That is a **circular buffer**.

# How It Works {#how-it-works level=3}

## Steps of a circular buffer

Keep `head` (the position of the oldest item) and `size`. With capacity $c$:

- Add: write to $(head + size) \bmod c$ and add 1 to `size`.
- Remove: read the value at `head`, set `head = (head + 1) mod c`, and subtract 1 from `size`.
- `size = 0` means empty and `size = c` means full.

## A worked example

Capacity 4. A, B, C and D went in, two were removed, and then E is added:

| Operation | Slot 0 | Slot 1 | Slot 2 | Slot 3 | head | size |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Filled | A | B | C | D | 0 | 4 |
| Remove A and B | — | — | C | D | 2 | 2 |
| Add E | E | — | C | D | 2 | 3 |

E goes to $(2 + 2) \bmod 4 = 0$, wrapping to the front.

# Deep Dive {#deep-dive level=4}

## Why track size separately?

With only `head` and `tail`, equal values could mean empty or full, and you cannot tell which. Either keep `size` as well, or always leave one slot unused.

## A queue from two stacks

Receive on stack `in` and serve from stack `out`. Only when `out` is empty, pour all of `in` into it, which reverses the order into first in, first out. Each element is moved at most once, so removal is amortized $O(1)$.

## What if the queue is full?

| Policy | Suits |
| --- | --- |
| Make the producer wait | Data that must not be lost |
| Drop the new item | Network packets, which the sender retransmits |
| Overwrite the oldest | Monitoring, where only recent state matters |
| Grow the capacity | Short peaks with memory to spare |

If arrivals outpace processing **in the long run**, any queue fills up. A buffer absorbs fluctuations; it does not add processing capacity.

# Implementation {#implementation level=5}

## A circular buffer

```python
class CircularQueue:
    def __init__(self, capacity):
        self._data = [None] * capacity
        self._head = 0
        self.size = 0

    def enqueue(self, value):
        if self.size == len(self._data):
            raise OverflowError('queue is full')
        self._data[(self._head + self.size) % len(self._data)] = value
        self.size += 1

    def dequeue(self):
        if self.size == 0:
            raise IndexError('queue is empty')
        value = self._data[self._head]
        self._data[self._head] = None          # do not keep the removed object alive
        self._head = (self._head + 1) % len(self._data)
        self.size -= 1
        return value
```

```javascript
class CircularQueue {
  constructor(capacity) {
    this.data = new Array(capacity).fill(null)
    this.head = 0
    this.size = 0
  }
  enqueue(value) {
    if (this.size === this.data.length) throw new Error('queue is full')
    this.data[(this.head + this.size) % this.data.length] = value
    this.size++
  }
  dequeue() {
    if (this.size === 0) throw new Error('queue is empty')
    const value = this.data[this.head]
    this.data[this.head] = null                // do not keep the removed object alive
    this.head = (this.head + 1) % this.data.length
    this.size--
    return value
  }
}
```

## Common mistakes

1. **Using `list.pop(0)` or `shift()` as a queue.** The former moves every element each time; for large data use `collections.deque` or a circular buffer.
2. **Forgetting the modulo.** The index runs off the end.
3. **Testing emptiness by comparing head and tail only.** They are also equal when the queue is full.

# Beyond {#beyond level=6}

## In practice

- [[bfs|Breadth-first search]] uses a queue to process nearer nodes first.
- Ready queues in operating systems, and request queues for disks and networks.
- Back-end systems use message queues to separate accepting a request from doing the work.

## Variants

| Variant | Difference |
| --- | --- |
| Double-ended queue (deque) | Add and remove at both ends |
| Priority queue | Removes the highest priority, usually with a [[binary-heap|binary heap]] |
| Blocking queue | Makes threads wait when empty or full |
