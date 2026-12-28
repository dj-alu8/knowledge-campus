---
id: bloom-filter
summary: "Uses a few bits to tell whether an item is definitely not in a set or possibly in it. It can report false positives but never misses a real member."
coreIdea: "Store only the footprints of items, never the items. No footprint means it was never here."
tags: ["probabilistic data structure","false positive rate","bit array"]
metadata:
  complexityAssumptions: "k is the number of hash functions and m the number of bits. The false positive formula assumes independent, uniform hashes."
  constraints: ["May report an absent item as present","The standard version cannot delete items","Cannot list its contents"]
  applications: ["Avoiding needless disk reads in databases","Summaries of web caches","Exchanging set summaries in distributed systems"]
relationships:
  hash-table: { note: "Understand hash functions and collisions first" }
  bayes-theorem: { note: How far a "maybe present" can be trusted }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A Bloom filter is a row of bits together with a few hash functions. Adding an item sets the computed positions to 1. A query checks the same positions:

- If any is 0, the item is **definitely not** in the set.
- If all are 1, the item is **possibly** in the set.

## A simple example

10 bits and 2 hash functions:

```diagram-array
0 0 *1* 0 0 0 *1* 0 0 0 | Add "cat": set bits 2 and 6
0 0 1 0 *1* 0 *1* 0 0 0 | Add "dog": bits 4 and 6; bit 6 was already 1
0 ~0~ 1 0 *1* 0 1 0 0 0 | Query "fish": bit 1 is 0, so definitely not
0 0 *1* 0 *1* 0 1 0 0 0 | Query "bird": bits 2 and 4 are both 1, a false positive
```

## Why do we need it?

To answer "have we seen this URL?" for a hundred million URLs, a hash table takes a lot of memory. A Bloom filter needs about 10 bits per item for a false positive rate near 1%, however long the items are.

## Complexity at a glance

Adding and querying are both $O(k)$, and the space is fixed at $m$ bits.

# Intuition {#intuition level=2}

## An everyday analogy

In the snow, each kind of animal leaves its own set of footprints. If one expected footprint is missing, that animal was never here. If all are present, it may have passed, or several other animals may have happened to leave the same prints between them.

## Why is something imperfect still useful?

It usually stands guard in front of an expensive action. Before a database reads the disk for a record, it asks the filter:

- "Definitely not": one disk read saved.
- "Possibly": read as usual. Occasionally the trip is wasted, but the answer is still right.

An error costs a little extra work; it never makes the result wrong.

# How It Works {#how-it-works level=3}

## Steps

1. Create $m$ bits, all 0.
2. **Add** $x$: compute $h_1(x), \dots, h_k(x)$ and set those positions to 1.
3. **Query** $x$: if all those positions are 1, answer "possibly"; otherwise "definitely not".

## Why can't you delete?

One bit may be a footprint of several items. Clearing it would make other items look "definitely not" present and break the only guarantee. If deletion is needed, use a counting version with a small counter per slot, at several times the space.

## Using just two hash functions

An implementation does not need $k$ real functions. Compute two hashes $a$ and $b$, then use $a + i \cdot b$ for the $i$-th position. In practice this works well enough.

# Deep Dive {#deep-dive level=4}

## Deriving the false positive rate

After one hash of one item, a given bit is still 0 with probability $1 - \frac{1}{m}$. After $n$ items with $k$ hashes each:

$$
P(\text{0}) = \left(1 - \frac{1}{m}\right)^{kn} \approx e^{-kn/m}
$$

An absent item is misreported only when all $k$ of its positions happen to be 1, which has probability about

$$
p \approx \left(1 - e^{-kn/m}\right)^k
$$

This treats the positions as independent, a common approximation.

## How many hash functions?

Too few and each check is too lenient; too many and the bits fill up quickly. The best value is

$$
k = \frac{m}{n} \ln 2
$$

About half of the bits are then 1, and the false positive rate is about $0.6185^{\,m/n}$.

| Bits per item | Best $k$ | Rate, about |
| :-: | :-: | :-: |
| 8 | 6 | 2.2% |
| 10 | 7 | 0.8% |
| 16 | 11 | 0.05% |

## Why members are never missed

A bit set to 1 never returns to 0, so for any item that was added, all of its positions are 1 at query time.

# Implementation {#implementation level=5}

## Implementation

Compute $m$ and $k$ from the expected number of items and the target rate:

```python
import hashlib
import math

class BloomFilter:
    def __init__(self, expected, rate):
        self.m = math.ceil(-expected * math.log(rate) / math.log(2) ** 2)
        self.k = max(1, round(self.m / expected * math.log(2)))
        self._bits = bytearray((self.m + 7) // 8)

    def _positions(self, item):
        d = hashlib.sha256(item.encode()).digest()
        a, b = int.from_bytes(d[:8], 'big'), int.from_bytes(d[8:16], 'big') | 1
        return [(a + i * b) % self.m for i in range(self.k)]

    def add(self, item):
        for p in self._positions(item):
            self._bits[p // 8] |= 1 << (p % 8)

    def might_contain(self, item):
        return all(self._bits[p // 8] >> (p % 8) & 1 for p in self._positions(item))
```

```javascript
class BloomFilter {
  constructor(expected, rate) {
    this.m = Math.ceil((-expected * Math.log(rate)) / Math.log(2) ** 2)
    this.k = Math.max(1, Math.round((this.m / expected) * Math.log(2)))
    this.bits = new Uint8Array(Math.ceil(this.m / 8))
  }
  // two 32-bit hashes from different seeds
  static hash(item, seed) {
    let h = seed
    for (const ch of item) {
      h = Math.imul(h ^ ch.codePointAt(0), 0x01000193)
      h ^= h >>> 15
    }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    return (h ^ (h >>> 16)) >>> 0
  }
  positions(item) {
    const a = BloomFilter.hash(item, 0x811c9dc5)
    const b = BloomFilter.hash(item, 0x9747b28c) | 1
    return Array.from({ length: this.k }, (_, i) => (a + i * (b >>> 0)) % this.m)
  }
  add(item) {
    for (const p of this.positions(item)) this.bits[p >> 3] |= 1 << (p & 7)
  }
  mightContain(item) {
    return this.positions(item).every((p) => (this.bits[p >> 3] >> (p & 7)) & 1)
  }
}
```

## Common mistakes

1. **Treating "possibly" as "yes".** When certainty matters, check the real data afterwards.
2. **Adding far more items than planned.** Once the bits fill up, the false positive rate rushes towards 100%.
3. **Using a poor hash function.** Clustered positions push the real rate far above the formula.

# Beyond {#beyond level=6}

## In practice

- Storage engines check whether a key might exist before reading a data file from disk.
- Network nodes exchange summaries of their caches instead of full lists.
- Crawlers skip URLs they have very likely fetched already.

## Comparison

| Structure | False positives | Deletion | Space |
| --- | :-: | :-: | --- |
| Hash set | None | Yes | Depends on item size |
| Bloom filter | Yes | No | About 10 bits per item |
| Counting Bloom filter | Yes | Yes | Several times more |
