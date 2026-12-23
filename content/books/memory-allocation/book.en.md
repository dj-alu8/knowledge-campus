---
id: memory-allocation
summary: "The work behind malloc: choose a block from the free list, split it, and merge on return. The buddy system simplifies merging with powers of two."
coreIdea: "Cut one large area for requests of different sizes, and join pieces back together when they are returned."
tags: ["malloc","fragmentation","buddy system","first fit"]
metadata:
  constraints: ["No allocation method avoids all fragmentation","Blocks already handed out cannot be moved"]
  applications: ["malloc and free in C","Page frame allocation in kernels","Memory pools in games and embedded systems"]
relationships:
  linked-list: { note: "Free blocks are often linked in a list" }
  virtual-memory: { note: "The kernel hands out whole pages and the allocator subdivides them" }
  dynamic-array: { note: "Growing requires a new allocation" }
  linux-page-allocator: { note: "The kernel allocates contiguous pages with the buddy system" }
  linux-slab: { note: "How the kernel allocates small objects" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

While running, a program keeps saying "give me 100 bytes" and "I'm done with this one". The **allocator** handles this. It has to remember which parts of a large area are free and find a suitable place quickly.

That area is called the **heap**. It shares only its name with the [[binary-heap|binary heap]]; the two are unrelated.

## What makes it hard?

- Sizes vary and the order is unpredictable.
- Blocks already handed out **cannot be moved**, because the program holds their addresses.
- Over time **fragmentation** appears:

| Address | 0–29 | 30–49 | 50–69 | 70–99 |
| --- | :-: | :-: | :-: | :-: |
| State | free 30 | in use | in use | free 30 |

There are 60 free units in total, yet a request for a continuous 40 fails.

# Intuition {#intuition level=2}

## An everyday analogy

Street parking without marked spaces: cars of different lengths come and go, leaving many half-car gaps. Together the gaps could fit three cars, yet not one can park. That is **external fragmentation**.

With marked spaces of one size, any free space fits any car, but a small car wastes the rest of a large space. That is **internal fragmentation**.

Allocator design trades off these two kinds of waste and speed.

## Which gap to use?

- **First fit**: take the first gap that is big enough. Quick to find.
- **Best fit**: take the tightest one. It looks thrifty but tends to leave many gaps too small to use.

# How It Works {#how-it-works level=3}

## The free list

The allocator records the start and length of each free area:

1. **Allocate**: find one big enough; if it is too big, split it and keep the rest in the list.
2. **Free**: put it back, and if the neighbours before or after are also free, **merge** them.

Merging matters. Without it the space is cut finer and finer and can never be rejoined.

## The buddy system

All block sizes are powers of two. A request for 100 receives 128. If no free 128 exists, a 256 is split into two halves, the "buddies".

With 1024 in total, in order:

| Operation | Result |
| --- | --- |
| Request 100 (gets 128) | 1024 → 512 → 256 → 128, at address 0 |
| Request 240 (gets 256) | at address 256 |
| Request 60 (gets 64) | splits 128–255, at address 128 |
| Free address 128 | merges with 192 into size 128; its buddy at 0 is in use, so stop |

The buddy of a block of size $s$ at address $a$ is at $a \oplus s$ (XOR), found in one operation.

# Deep Dive {#deep-dive level=4}

## Why is the buddy an XOR?

A block of size $s = 2^k$ always starts at a multiple of $s$. Splitting a block of $2s$ gives starts $a$ and $a + s$, which differ only in bit $k$, so flipping that bit gives the other one.

## Waste in the buddy system

A request of $n$ receives the smallest power of two not below $n$, which is less than $2n$, so less than half of the block is wasted. In return, allocating and freeing need at most $O(\log N)$ splits or merges, where $N$ is the ratio of the total size to the smallest block.

## Which fit is better?

There is no final answer. For any strategy one can construct a request sequence on which it performs badly. The 1995 survey by Wilson and others points out that real programs behave with patterns, so simulations with fully random requests can mislead.

## The modern way: size classes

Each common small size gets its own list of equal slots. Allocation takes the next slot from the matching list, close to $O(1)$ and with almost no external fragmentation. So that threads need not fight over one lock, modern allocators also give each thread a small supply of its own.

# Implementation {#implementation level=5}

## First fit with merging

```python
class Heap:
    """A first-fit allocator; free is a list of [start, length]"""
    def __init__(self, size):
        self.free = [[0, size]]
        self.used = {}

    def malloc(self, size):
        for i, (start, length) in enumerate(self.free):
            if length >= size:
                if length == size:
                    self.free.pop(i)
                else:
                    self.free[i] = [start + size, length - size]   # split
                self.used[start] = size
                return start
        return None                   # no continuous area is big enough

    def release(self, start):
        self.free.append([start, self.used.pop(start)])
        self.free.sort()
        merged = []
        for block in self.free:
            if merged and merged[-1][0] + merged[-1][1] == block[0]:
                merged[-1][1] += block[1]                          # merge with the previous one
            else:
                merged.append(block)
        self.free = merged

def buddy_of(address, size):
    return address ^ size
```

```javascript
// a first-fit allocator; free is a list of [start, length]
class Heap {
  constructor(size) {
    this.free = [[0, size]]
    this.used = new Map()
  }

  malloc(size) {
    const i = this.free.findIndex(([, length]) => length >= size)
    if (i === -1) return null         // no continuous area is big enough
    const [start, length] = this.free[i]
    if (length === size) this.free.splice(i, 1)
    else this.free[i] = [start + size, length - size]   // split
    this.used.set(start, size)
    return start
  }

  release(start) {
    if (!this.used.has(start)) throw new Error('not allocated')
    this.free.push([start, this.used.get(start)])
    this.used.delete(start)
    this.free.sort((a, b) => a[0] - b[0])
    const merged = []
    for (const block of this.free) {
      const last = merged.at(-1)
      if (last && last[0] + last[1] === block[0]) last[1] += block[1]   // merge with the previous one
      else merged.push(block)
    }
    this.free = merged
  }
}

const buddyOf = (address, size) => address ^ size
```

The free list is sorted by address, so freeing only checks whether the pieces before and after connect.

## Common mistakes

1. **Leaks**: forgetting to free, until a long-running program runs out of memory.
2. **Use after free**: the block may belong to someone else by then, and unrelated data gets corrupted.
3. **Double free**: the same block appears in the list twice and is later given to two owners.
4. **Writing out of bounds**: many allocators keep their records next to the block, and overruns destroy them.

Languages with garbage collection avoid most of the last three, but can still leak by keeping references that are no longer needed.

# Beyond {#beyond level=6}

## Comparison

| Method | Internal fragmentation | External fragmentation | Speed |
| --- | --- | --- | --- |
| First fit | Little | Yes | Needs a search |
| Best fit | Little | Yes, often tiny leftovers | Needs a search or an ordered structure |
| Buddy system | More (under half) | Yes | $O(\log N)$ |
| Size classes | Little to moderate | Very little | Close to $O(1)$ |

## When to manage it yourself?

If many objects vanish together, such as temporary data for one request, take one large block, hand it out from front to back, and return the whole at the end. This is an arena or memory pool: fast, with no individual leaks.

## What to read next

- Where the allocator gets its space: [[virtual-memory|virtual memory]].
- The structure that links free blocks: [[linked-list|linked list]].
