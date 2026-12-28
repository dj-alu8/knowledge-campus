---
id: hash-table
summary: "A hash function turns a key into an array index, so lookup, insertion and deletion take constant time on average."
coreIdea: "Compute instead of search: work out from the key which slot it belongs in."
tags: ["hash function","collisions","load factor","dictionary"]
metadata:
  complexityAssumptions: "Average O(1) requires a hash function that spreads keys evenly and a load factor kept below a constant. Insertion also amortizes the cost of growing."
  constraints: ["Does not keep sorted order, so no range queries","Keys must be hashable and must not change after insertion"]
  applications: ["Dictionaries and sets in programming languages","Removing duplicates","Caches","Hash joins in databases"]
relationships:
  dynamic-array: { note: "An array lies underneath, and it grows the same way" }
  linked-list: { note: "Separate chaining links colliding items together" }
  binary-search-tree: { note: "Use it when you need order or range queries" }
  linear-search: { note: "For small data searched once, just scan" }
  bloom-filter: { note: "Answers only \"maybe\" or \"definitely not\", but saves a great deal of space" }
  cpu-cache: { note: "Explains why open addressing is often faster" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A hash table uses a **hash function** to turn a key into an array index. To find `"apple"` you do not compare it with other keys; you compute which slot it belongs in and look there.

## A simple example

A table with 7 slots and the hash function $h(k) = k \bmod 7$. Insert 10, 22 and 31:

| Key | Computation | Goes to |
| :-: | --- | :-: |
| 10 | $10 \bmod 7 = 3$ | slot 3 |
| 22 | $22 \bmod 7 = 1$ | slot 1 |
| 31 | $31 \bmod 7 = 3$ | slot 3, a **collision** with 10 |

Two keys landing in the same slot is called a collision. Handling collisions is the heart of hash table design.

## Complexity at a glance

| Operation | Average | Worst |
| --- | --- | --- |
| Look up, insert, delete | $O(1)$ | $O(n)$ |

# Intuition {#intuition level=2}

## An everyday analogy

If a library piled its books at random, finding one would mean searching the whole building. If books are shelved by the first letter of the title, the title tells you which shelf to visit. As long as no shelf is crowded, finding a book is quick.

## Reaching the idea step by step

1. An array gives direct access by integer index. If keys are small integers, use them as the index.
2. If keys are strings or huge numbers, convert them into small integers first.
3. There are far more possible keys than slots, so different keys must sometimes share a slot. Collisions cannot be avoided, only handled well.

## Collisions come sooner than you expect

With just 23 people, the chance that two share a birthday is already above one half. Likewise, putting 23 keys into 365 slots gives a better than even chance of a collision. Collisions are routine, not exceptions.

# How It Works {#how-it-works level=3}

## Separate chaining

Each slot holds a small list, and colliding keys join the same list. A lookup computes the slot, then compares items in that list.

## Linear probing (open addressing)

All keys live directly in the array. If the target slot is taken, try the next one, wrapping to the start at the end.

Insert 10, 22, 31 and 4 with $h(k) = k \bmod 7$:

```diagram-array
~_~ +22+ ~_~ +10+ ~_~ ~_~ ~_~ | 10 goes to slot 3 and 22 to slot 1
~_~ 22 ~_~ 10 *31* ~_~ ~_~ | 31 also wants slot 3; it is taken, so move on to slot 4
~_~ 22 ~_~ 10 31 *4* ~_~ | 4 wants slot 4; it is taken, so move on to slot 5
```

A lookup follows the same route: start at $h(k)$ and move forward. Finding the key is a success; reaching an **empty slot** proves the key is absent.

## The deletion trap

With linear probing you cannot simply empty a slot. If 10 is cleared, a later search for 31 meets an empty slot 3 and wrongly concludes it is absent. The usual fix is a "deleted" marker: lookups skip it and insertions may reuse it.

## Growing

The number of items divided by the number of slots is the **load factor** $\alpha$. Above a threshold, double the slots and recompute the position of **every** key, because the index depends on the number of slots.

Use the interactive demo below to try your own keys and watch the probing path.

# Deep Dive {#deep-dive level=4}

## Where does the average cost come from?

Assume each key lands in any slot independently and uniformly. With separate chaining, an unsuccessful lookup reads the whole list in one slot, whose expected length is exactly

$$
\alpha = \frac{n}{m}
$$

so the expected time is $O(1 + \alpha)$. As long as growing keeps $\alpha$ below a constant, that is $O(1)$.

Linear probing is far more sensitive, because runs of occupied slots keep getting longer. Under the same uniform assumption, the expected number of probes for an unsuccessful lookup is about $\frac{1}{2}\left(1 + \frac{1}{(1-\alpha)^2}\right)$:

```line-chart
x: Load factor α | 0 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9
y: Places checked by one unsuccessful lookup
Linear probing: 1 1.12 1.28 1.52 1.89 2.5 3.62 6.06 13 50.5
Separate chaining: 1 1.1 1.2 1.3 1.4 1.5 1.6 1.7 1.8 1.9
note: Calculated from the formulas for uniform hashing; chaining counts looking at the slot itself as one
```

At $\alpha = 0.5$ it takes 2.5 probes, but at $\alpha = 0.9$ it takes 50.5. That is why open addressing must grow while plenty of slots are still free.

## Chaining versus open addressing

| Aspect | Separate chaining | Open addressing |
| --- | --- | --- |
| Extra space | A pointer for every item | More slots must stay empty |
| Load factor | May exceed 1 | Must stay below 1, usually at most 0.5 to 0.9 |
| Deletion | Remove the node | Needs a "deleted" marker or shifting |
| Walking through memory | Nodes are scattered and often wait for memory | Neighbouring places, friendly to the [[cpu-cache|cache]] |
| Address of an item | Can stay the same when growing | Changes when growing |
| Suits | Large items, frequent deletion, fixed addresses | Small items, mostly lookups |

## The worst case

If every key lands in one slot, a lookup degrades to linear search, $O(n)$. An attacker who knows the hash function can cause collisions on purpose. The remedy is **universal hashing**: pick a function at random from a family in which any two distinct keys collide with probability at most $1/m$, whatever the input.

## Case study: bringing down a server with collisions

Websites often put form fields in a hash table. If the hash function is public and fixed, an attacker can work out tens of thousands of field names that all land in one slot. Inserting $n$ such keys takes $1 + 2 + \cdots + n$ comparisons, which is $O(n^2)$:

| Number of keys | Comparisons when spread out | When all collide |
| ---: | ---: | ---: |
| 1,000 | about 1,000 | about 500,000 |
| 100,000 | about 100,000 | about 5 billion |

Crosby and Wallach demonstrated the attack in 2003. Using less bandwidth than a typical dial-up modem, they made a network monitoring system drop as much as 71% of its traffic.

Languages have responded in two ways:

- **Make it impossible to guess**: since version 3.3, Python mixes a different random value into string hashes each time it starts. Since 3.4 it uses SipHash, which was designed for this purpose.
- **Make the worst case less bad**: since Java 8, `HashMap` turns the list in an overcrowded slot into a balanced tree, which brings a lookup from $O(n)$ down to $O(\log n)$ (the keys must be comparable).

## The pause when growing

Insertion is $O(1)$ amortized, but the one that triggers growth moves every item. With a hundred million entries, that single operation may pause for several seconds.

**Incremental rehashing** spreads the work out:

1. Create a new table twice the size and keep the old one.
2. On every later operation, also move one slot from the old table to the new.
3. Until it is finished, lookups check both tables and insertions go only to the new one.
4. Discard the old table once it is empty.

The price is keeping two tables for a while and slightly slower operations. Redis works this way, because it cannot make all its users wait together.

## What makes a good hash function?

- The same key always gives the same result.
- Similar keys are still spread apart.
- It is fast. It is not the same as a cryptographic hash, which has different goals.

# Implementation {#implementation level=5}

## Linear probing with deletion and growth

```python
EMPTY, DELETED = object(), object()

class HashTable:
    def __init__(self, capacity=8):
        self._keys = [EMPTY] * capacity
        self._values = [None] * capacity
        self.size = 0                # live items
        self._used = 0               # includes deleted markers; decides when to grow

    def _find(self, key):
        """Return (slot holding the key, slot where it could be placed)"""
        n = len(self._keys)
        i, free = hash(key) % n, None
        while self._keys[i] is not EMPTY:
            if self._keys[i] is DELETED:
                if free is None:
                    free = i
            elif self._keys[i] == key:
                return i, i
            i = (i + 1) % n
        return None, i if free is None else free

    def set(self, key, value):
        if (self._used + 1) * 2 > len(self._keys):
            self._grow()
        at, free = self._find(key)
        if at is None:
            if self._keys[free] is EMPTY:
                self._used += 1
            self._keys[free] = key
            self.size += 1
        self._values[free] = value

    def get(self, key, default=None):
        at, _ = self._find(key)
        return default if at is None else self._values[at]

    def delete(self, key):
        at, _ = self._find(key)
        if at is None:
            return False
        self._keys[at], self._values[at] = DELETED, None
        self.size -= 1
        return True

    def _grow(self):
        old = [(k, v) for k, v in zip(self._keys, self._values) if k is not EMPTY and k is not DELETED]
        self.__init__(len(self._keys) * 2)
        for k, v in old:             # every key gets a new position
            self.set(k, v)
```

```javascript
const EMPTY = Symbol('empty')
const DELETED = Symbol('deleted')

// turn a string into an integer
function hash(key) {
  let h = 5381
  for (const ch of String(key)) h = (h * 33 + ch.codePointAt(0)) >>> 0
  return h
}

class HashTable {
  constructor(capacity = 8) {
    this.reset(capacity)
  }
  reset(capacity) {
    this.keys = new Array(capacity).fill(EMPTY)
    this.values = new Array(capacity)
    this.size = 0                    // live items
    this.used = 0                    // includes deleted markers; decides when to grow
  }
  // return [slot holding the key or -1, slot where it could be placed]
  find(key) {
    const n = this.keys.length
    let free = -1
    let i = hash(key) % n
    for (; this.keys[i] !== EMPTY; i = (i + 1) % n) {
      if (this.keys[i] === DELETED) {
        if (free < 0) free = i
      } else if (this.keys[i] === key) return [i, i]
    }
    return [-1, free < 0 ? i : free]
  }
  set(key, value) {
    if ((this.used + 1) * 2 > this.keys.length) this.grow()
    const [at, free] = this.find(key)
    if (at < 0) {
      if (this.keys[free] === EMPTY) this.used++
      this.keys[free] = key
      this.size++
    }
    this.values[free] = value
  }
  get(key) {
    const [at] = this.find(key)
    return at < 0 ? undefined : this.values[at]
  }
  delete(key) {
    const [at] = this.find(key)
    if (at < 0) return false
    this.keys[at] = DELETED
    this.values[at] = undefined
    this.size--
    return true
  }
  grow() {
    const old = this.keys.map((k, i) => [k, this.values[i]]).filter(([k]) => k !== EMPTY && k !== DELETED)
    this.reset(this.keys.length * 2)
    for (const [k, v] of old) this.set(k, v)   // every key gets a new position
  }
}
```

## Common mistakes

1. **Using a mutable object as a key.** When its content changes, so does its hash, and the entry can no longer be found.
2. **Emptying a slot on deletion.** This cuts the probing path of later items.
3. **Copying data on growth without recomputing positions.**
4. **Relying on iteration order.** Unless the language guarantees it, the order may change after growing.

# Beyond {#beyond level=6}

## In practice

- `dict` in Python, `Map` in JavaScript and `std::unordered_map` in C++.
- Counting, removing duplicates and memoization.
- Caches: go from a key straight to a stored result.

## When not to use it

- You need sorted traversal, the nearest value or range queries; use a [[binary-search-tree|search tree]].
- Every single operation needs a strict time limit, because the one that triggers growth is unusually slow.

## How do languages do it?

| Implementation | Collisions | When it grows | What is special |
| --- | --- | --- | --- |
| Python `dict` (CPython 3.13) | Open addressing with a scattered probing order | More than 2/3 full | Keeps indices apart from the data and preserves insertion order |
| Java `HashMap` (JDK 21) | Separate chaining | Load factor above 0.75 | A slot with 8 items becomes a tree if the table is large enough |
| C++ `std::unordered_map` | Separate chaining in practice | Load factor above 1.0 (default) | The standard guarantees that items keep their addresses when it grows |
| Redis 7.2 | Separate chaining | Normally at about 1 | Incremental rehashing |

The thresholds differ because collisions are handled differently: open addressing must leave slots empty, while chaining can be filled further.

## Consistent hashing: sharing data among servers

Suppose `hash(key) % 4` decides which server holds an item. Add a fifth server and switch to `% 5`, and about **80%** of the data has to move. For a cache that is almost like losing everything.

**Consistent hashing** arranges the hash values in a ring:

1. Each server stands somewhere on the ring, according to its own hash.
2. Each item goes clockwise from its position to the first server it meets.
3. When a server joins, only the items in the stretch just before it have to move.

Going from 4 servers to 5 moves only about **20%** on average, exactly the share the new server should have anyway.

With a single point each, the stretches differ greatly in length. In practice every server takes many places on the ring, called **virtual nodes**, which makes the shares much more even.

## Comparison

| Structure | Lookup | Ordered |
| --- | --- | :-: |
| Hash table | Average $O(1)$ | No |
| Balanced search tree | $O(\log n)$ | Yes |
| Sorted array | $O(\log n)$ | Yes, but insertion is $O(n)$ |
