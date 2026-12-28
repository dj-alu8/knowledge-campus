---
id: cpu-cache
title: Why Arrays So Often Beat Linked Lists
summary: CPU caches and the memory hierarchy. Both are O(n), yet walking an array can be hundreds of times faster than walking a linked list, because of how far the data is from the processor. This book explains how caches work, how to estimate their cost and how to write code that suits them.
coreIdea: The processor is fast and memory is far away. Having the next piece of data already at hand often matters more than doing fewer operations.
tags: [cache, memory hierarchy, locality, performance]
metadata:
  applications: [Array and matrix computation, Node design in databases and search trees, Games and simulations, The page cache of an operating system]
  constraints: [Real sizes and latencies differ between processors, The simulation in this book has a single cache level and no prefetching]
relationships:
  dynamic-array: { note: 'Items are contiguous, so a whole line arrives at once' }
  linked-list: { note: Nodes are scattered and any step may wait for memory }
  b-tree: { note: Makes one node as large as one transfer }
  virtual-memory: { note: The TLB is a cache just for address translation }
  linux-page-cache: { note: The same idea between memory and disk }
  page-replacement: { note: What to evict when full is the same question }
  big-o-notation: { note: The constant that Big-O ignores often hides here }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A processor adds two numbers in under a nanosecond, but fetching a value from main memory can take a hundred. A **cache** is a small, fast memory in between that keeps recently used data.

## Why do we need it?

Summing four million integers is $O(n)$ with either data structure. Measured on one desktop computer, the average cost per item was:

| How the data is laid out | Per item |
| --- | ---: |
| Array | about 0.2 ns |
| Linked list, nodes happen to be in order | about 1.2 ns |
| Linked list, nodes in shuffled order | about 86 ns |

The algorithm and the data are the same. Only the **placement** differs, and that alone makes a difference of about 400 times.

## Key points

- Memory does not move one number at a time. It moves a whole line, commonly 64 bytes.
- Data you just used, and the data beside it, is fast to use again.
- Walking in order is fastest; jumping around is slowest.

# Intuition {#intuition level=2}

## Desk, bookshelf and basement

You are writing a report at a desk. A few books fit on the desk, within reach. For the bookshelf you must stand up. Everything else is in a basement store, ten minutes there and back.

Two habits help:

1. Keep the book you just used on the desk, since you may need it again. This is **temporal locality**.
2. If you go to the basement anyway, carry back the neighbouring books too. This is **spatial locality**.

A cache does exactly these two things, and the hardware does them automatically.

## Why not make all memory equally fast?

Fast memory costs more and takes more space, and the larger it is, the slower it gets. So computers use a **hierarchy**: small and fast in front, large and slow behind.

| Level | Order of size | Order of access time |
| --- | --- | --- |
| L1 cache | tens of KB | about 1 ns |
| L2 cache | hundreds of KB to a few MB | a few ns |
| L3 cache | a few MB to tens of MB | ten to tens of ns |
| Main memory | several GB or more | about 100 ns |

## A staircase you can see

Let a program jump at random within ranges of different sizes, and measure how long each step takes:

```line-chart
x log: Range of data (KB) | 16 32 64 256 1024 4096 16384 65536 262144
y log: Time per access (ns)
Random jumps: 1.3 1.3 5.7 6.5 7.9 17 33 91 114
note: Measured on one desktop computer. Your numbers will differ, but the staircase looks similar
```

Whenever the range outgrows one level of cache, the time climbs a step.

# How It Works {#how-it-works level=3}

## Cache lines

A cache moves data in fixed units called **cache lines**, commonly 64 bytes. Reading one 4-byte integer brings in the 15 others on the same line.

So when you walk an integer array in order, only the first of every 16 accesses has to wait. The other 15 are hits.

## Where may a line go?

If any data could sit anywhere, a lookup would have to compare against everything, which is too slow. Real caches are **set-associative**:

1. The address decides which **set** it belongs to.
2. Only the few places in that set, called **ways**, are compared.
3. When the set is full, one line is evicted, usually by something close to "least recently used".

```mermaid
flowchart TD
  A["Address"] --> B["Divide by 64: which cache line"]
  B --> C["Remainder by number of sets: which set"]
  C --> D{"Is it in this set?"}
  D -->|"Yes"| E["Hit: use it at once"]
  D -->|"No"| F["Miss: ask the next level and evict a line"]
```

## Worked example

A 32 KB cache with 64-byte lines and 8 ways has $32768 / 64 / 8 = 64$ sets.

Address 100,000 is on line $\lfloor 100000 / 64 \rfloor = 1562$, and $1562 \bmod 64 = 26$, so it can only be in set 26.

## By row or by column?

A $256 \times 256$ matrix of integers stored row by row takes 256 KB and does not fit in a 32 KB cache. The simulator in this book counts, over 65,536 accesses:

| Order | Misses | Share |
| --- | ---: | ---: |
| Row by row | 4,096 | 6.25% |
| Column by column | 65,536 | 100% |

Going down a column, every step skips 1 KB and lands on another line. By the time you return to a line, it has long been evicted. On the same desktop computer, summing an $8192 \times 8192$ matrix by column was more than twenty times slower than by row.

# Deep Dive {#deep-dive level=4}

## Average access time

Let the hit time be $t_h$, the miss rate $m$ and the extra wait on a miss $t_p$:

$$
\text{average time} = t_h + m \cdot t_p
$$

With $t_h = 1$ and $t_p = 100$ nanoseconds:

| Miss rate | Average time |
| ---: | ---: |
| 1% | 2 ns |
| 6.25% | 7.25 ns |
| 100% | 101 ns |

A hit rate that falls from 99% to 98% looks like a 1% change, but the average goes from 2 to 3 ns, half as slow again. The number to watch is the **miss rate**.

The formula also explains the **memory wall** that Wulf and McKee described in 1995: however fast the processor becomes, memory holds the whole system back unless $t_p$ shrinks too.

## Three kinds of miss

| Kind | Cause | Remedy |
| --- | --- | --- |
| Compulsory | First use | Prefetch; pack data tightly |
| Capacity | Data in use is larger than the cache | Work in small blocks, one at a time |
| Conflict | Too much data competes for one set | More ways; avoid strides that are powers of two |

The column walk above is a conflict case: with a stride of exactly 1 KB, 256 rows use only 4 of the 64 sets.

## Why n items need at least n/B transfers

Suppose a cache line holds $B$ items. Each transfer brings in at most $B$ new items, so seeing $n$ items takes at least $\lceil n/B \rceil$ transfers. Walking in order meets this bound exactly. It is not merely fast: **fewer is impossible**.

A shuffled linked list may need $n$ transfers, $B$ times as many. That is the gap between two algorithms that are both $O(n)$.

## Trade-offs

| Choice | What you gain | What you pay |
| --- | --- | --- |
| Longer cache lines | Faster sequential access | Random access moves data you never use |
| More ways | Fewer conflicts | More comparisons, more power and time |
| A larger cache | Holds more data | Every access is slower |
| Packing data tightly | More useful content per line | Less obvious code that is harder to change |

# Implementation {#implementation level=5}

## A small cache simulator

Give it a series of addresses and it counts hits and misses. `walk` compares row order with column order.

```cpp
#include <algorithm>
#include <cstdint>
#include <vector>

// Set-associative cache that evicts the least recently used line of a set
class Cache {
    std::size_t line_, sets_, ways_;
    std::vector<std::vector<std::uint64_t>> data_;   // each set, newest first
public:
    std::size_t hits = 0, misses = 0;
    Cache(std::size_t size, std::size_t line, std::size_t ways)
        : line_(line), sets_(size / line / ways), ways_(ways), data_(sets_) {}

    bool access(std::uint64_t address) {
        std::uint64_t block = address / line_;
        auto& set = data_[block % sets_];
        auto at = std::find(set.begin(), set.end(), block);
        bool hit = at != set.end();
        if (hit) set.erase(at);
        else if (set.size() == ways_) set.pop_back();
        set.insert(set.begin(), block);
        ++(hit ? hits : misses);
        return hit;
    }
};

// Walk an n × n matrix of integers and return the number of misses
std::size_t walk(Cache cache, std::size_t n, bool byRow) {
    for (std::size_t a = 0; a < n; ++a)
        for (std::size_t b = 0; b < n; ++b)
            cache.access(4 * (byRow ? a * n + b : b * n + a));
    return cache.misses;
}
```

```python
class Cache:
    """Set-associative cache that evicts the least recently used line of a set"""
    def __init__(self, size, line, ways):
        self.line, self.ways = line, ways
        self.sets = [[] for _ in range(size // line // ways)]   # each set, oldest first
        self.hits = self.misses = 0

    def access(self, address):
        block = address // self.line
        group = self.sets[block % len(self.sets)]
        hit = block in group
        if hit:
            group.remove(block)
            self.hits += 1
        else:
            if len(group) == self.ways:
                group.pop(0)
            self.misses += 1
        group.append(block)
        return hit


def walk(cache, n, by_row):
    """Walk an n × n matrix of integers and return the number of misses"""
    for a in range(n):
        for b in range(n):
            cache.access(4 * (a * n + b if by_row else b * n + a))
    return cache.misses


print(walk(Cache(32768, 64, 8), 256, True))    # 4096
print(walk(Cache(32768, 64, 8), 256, False))   # 65536
```

```javascript
// Set-associative cache that evicts the least recently used line of a set
class Cache {
  constructor(size, line, ways) {
    Object.assign(this, { line, ways, hits: 0, misses: 0 })
    this.sets = Array.from({ length: size / line / ways }, () => [])   // each set, oldest first
  }
  access(address) {
    const block = Math.floor(address / this.line)
    const group = this.sets[block % this.sets.length]
    const at = group.indexOf(block)
    if (at >= 0) group.splice(at, 1)
    else if (group.length === this.ways) group.shift()
    group.push(block)
    if (at >= 0) this.hits++
    else this.misses++
    return at >= 0
  }
}

// Walk an n × n matrix of integers and return the number of misses
function walk(cache, n, byRow) {
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      cache.access(4 * (byRow ? a * n + b : b * n + a))
  return cache.misses
}
```

## Input and output

| Call | Misses |
| --- | ---: |
| 32 KB cache, $256 \times 256$, by row | 4,096 |
| 32 KB cache, $256 \times 256$, by column | 65,536 |
| 512 KB cache, $256 \times 256$, by column | 4,096 |

In the last row the cache holds the whole matrix, so the order no longer affects the count.

## Common mistakes

1. **Choosing a data structure by Big-O alone.** For small data, moving a few dozen contiguous items may be faster than following one pointer.
2. **Nesting the loops of a two-dimensional array the wrong way round.** The innermost loop should follow the contiguous direction.
3. **Filling each record with fields you rarely use.** Every transfer carries them, which in effect shrinks the cache.
4. **Two threads changing different variables on the same cache line.** The line bounces between cores, which is called **false sharing**.
5. **Optimizing without measuring.** First confirm with a tool that misses really are the bottleneck, for example with [[linux-perf|perf]].

# Beyond {#beyond level=6}

## How the real world uses it

- **B-trees**: make a node as large as one transfer, so a single read compares many keys.
- **Matrix computation**: cut a large matrix into blocks that fit in the cache, which is called **blocking**.
- **Merge sort**: merging reads and writes in order, which suits caches well.
- **Column-oriented databases**: summing one column does not drag whole records into the cache.

## The same idea at different distances

| Fast side | Slow side | Name |
| --- | --- | --- |
| Processor | Main memory | CPU cache |
| Processor | Page tables | [[virtual-memory|TLB]] |
| Main memory | Disk | [[linux-page-cache|Page cache]] |
| A server near the user | A distant server | CDN |

## When is a linked list still worth it?

- You already hold a node and must remove or move it in $O(1)$ time.
- Items are large, so the cost of walking matters little.
- The address of an item must not change, as with objects inside an operating system kernel.

## What to read next

- [[virtual-memory|Virtual memory]]: address translation has a cache of its own.
- [[page-replacement|Page replacement]]: what to evict when memory is full.
- [[linked-list|Linked list]] and [[dynamic-array|dynamic array]]: go back and compare the two again.
