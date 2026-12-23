---
id: page-replacement
summary: "Compares FIFO, LRU and the theoretically best OPT, and explains why giving FIFO more memory can make it slower."
coreIdea: "The seats are full and someone must leave; ideally the one who will not return for the longest time."
tags: ["LRU","FIFO","cache","Belady's anomaly"]
metadata:
  constraints: ["The optimal method needs the future and serves only as a yardstick","When looping over data slightly larger than memory, LRU misses every time"]
  applications: ["Operating system paging","Database buffer pools","Browser and CDN caches","Processor caches"]
relationships:
  virtual-memory: { note: "The ideas of page faults and frames" }
  queue: { note: "FIFO is simply a queue" }
  linked-list: { note: "A doubly linked list with a hash table gives an O(1) LRU" }
  hash-table: { note: "Quickly finds whether a page is present" }
  linux-page-reclaim: { note: "How Linux really chooses pages when memory runs low" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A needed page is not in memory (a page fault) and all frames are full, so one page must go. Choose well and it will not be needed soon; choose badly and it has to be read back from disk right away.

## Three basic methods

| Method | Evicts | Needs to know |
| --- | --- | --- |
| FIFO | The one that came in first | Order of arrival |
| LRU | The one unused for the longest time | When each was used |
| OPT | The one whose next use is furthest away | The future |

OPT is impossible in practice, but it can be computed afterwards to see how far other methods are from the best.

## A simple example

With 3 frames, access 1, 2, 3, 1, 4, 1 (✕ marks a page fault):

| Access | 1 | 2 | 3 | 1 | 4 | 1 |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| FIFO | ✕ | ✕ | ✕ | | ✕ | ✕ |
| LRU | ✕ | ✕ | ✕ | | ✕ | |

At step 5 FIFO evicts 1 just because it came first, and needs it again at the next step. LRU knows 1 was just used, so it evicts 2.

# Intuition {#intuition level=2}

## An everyday analogy

Your desk holds three books and the rest are downstairs. To fetch a new one you must take one back:

- **FIFO**: return the one that has been there longest, even if you read it daily.
- **LRU**: return the one you have not opened for the longest time.
- **OPT**: return the one you will not need for the longest time, if you know your future plans.

The idea of LRU is to **guess the future from the past**. What was just used is likely to be used again soon. This works for most programs because loops reuse the same data.

## When is the guess wrong?

The desk holds 3 books, but you cycle through 4: 1, 2, 3, 4, 1, 2, 3, 4 … Each time you need exactly the one LRU just returned, so every access misses. Here, evicting the **most recently** used would be better.

# How It Works {#how-it-works level=3}

## A fuller comparison

Page faults for the access sequence 1 2 3 4 1 2 5 1 2 3 4 5:

| Method | 3 frames | 4 frames |
| --- | :-: | :-: |
| FIFO | 9 | **10** |
| LRU | 10 | 8 |
| OPT | 7 | 6 |

With one more frame, FIFO has **more** faults. This is **Belady's anomaly**. Step through the interactive demo below to see why.

## Real systems: the clock algorithm

Recording the time of every access is too costly. Hardware offers only an **accessed bit**, set to 1 when the page is used. The clock algorithm arranges the frames in a circle and sweeps with one hand:

1. If the page under the hand has its bit at 1, clear it and move on (a second chance).
2. If the bit is 0, evict the page.

Recently used pages are skipped, so it approximates LRU, with almost no extra cost per access.

# Deep Dive {#deep-dive level=4}

## Why is LRU free of Belady's anomaly?

With $k$ frames, LRU keeps the $k$ most recently used distinct pages. That set is always contained in the $k+1$ most recently used:

$$
M_k(t) \subseteq M_{k+1}(t)
$$

So any hit with $k$ frames is also a hit with $k+1$, and faults cannot increase. Methods with this property are called **stack algorithms**, and OPT is one too. FIFO is not: with different frame counts the evictions shift in time, and the remaining sets need not contain one another.

## Why is OPT the best?

By an exchange argument. Suppose method S first differs from OPT by evicting $x$ where OPT evicts $y$, and $y$ is next used later than $x$. Change S to evict $y$ and keep $x$, then follow the original S as closely as possible. Page $x$ is needed first, and the modified version has no fault there; missing $y$ costs at most one fault, later. The total does not grow. Repeating this turns any method into OPT without making it worse.

## Modified pages

Evicting a clean page just discards it, while a modified page must first be written to disk, which costs more. Many systems therefore prefer to evict clean pages, and write modified ones back early in the background.

# Implementation {#implementation level=5}

## Counting page faults

```python
def faults(pages, frames, method):
    """method is 'fifo', 'lru' or 'opt'; returns the number of page faults"""
    entered, used, count = {}, {}, 0
    for t, page in enumerate(pages):
        if page not in entered:
            count += 1
            if len(entered) == frames:
                if method == 'fifo':
                    victim = min(entered, key=entered.get)
                elif method == 'lru':
                    victim = min(entered, key=used.get)
                else:
                    victim = max(entered, key=lambda p: next_use(pages, t, p))
                del entered[victim]
            entered[page] = t
        used[page] = t                # update on hits as well
    return count

def next_use(pages, t, page):
    for i in range(t + 1, len(pages)):
        if pages[i] == page:
            return i
    return len(pages)                 # never used again
```

```javascript
// method is 'fifo', 'lru' or 'opt'; returns the number of page faults
function faults(pages, frames, method) {
  const entered = new Map()
  const used = new Map()
  let count = 0
  const nextUse = (t, page) => {
    const i = pages.indexOf(page, t + 1)
    return i === -1 ? Infinity : i    // never used again
  }
  pages.forEach((page, t) => {
    if (!entered.has(page)) {
      count++
      if (entered.size === frames) {
        const score = {
          fifo: (p) => entered.get(p),
          lru: (p) => used.get(p),
          opt: (p) => -nextUse(t, p),
        }[method]
        const victim = [...entered.keys()].reduce((a, b) => (score(b) < score(a) ? b : a))
        entered.delete(victim)
      }
      entered.set(page, t)
    }
    used.set(page, t)                 // update on hits as well
  })
  return count
}
```

## LRU in O(1)

The version above scans all frames on each eviction, which is fine for teaching. A real cache finds the node with a [[hash-table|hash table]] and keeps the order of use in a doubly [[linked-list|linked list]]: move to the front when used, take from the back when evicting. `OrderedDict` in Python and `Map` in JavaScript keep insertion order, so deleting and reinserting moves an entry to the end.

## Common mistakes

1. **Not updating the time of use on a hit.** LRU degrades into FIFO.
2. **Assuming more memory is always faster.** For FIFO it may not be.
3. **Using LRU across one large scan.** The data you really use often gets flushed out.

# Beyond {#beyond level=6}

## Comparison

| Method | Strength | Weakness |
| --- | --- | --- |
| FIFO | Simplest | Ignores use, has Belady's anomaly |
| LRU | Matches locality, no anomaly | Exact tracking is costly, bad at cyclic scans |
| Clock | Cheap, close to LRU | Knows only whether a page was used recently |
| LFU | Keeps the most frequently used | Once-popular data may linger |
| OPT | Fewest faults | Needs the future |

## Not just operating systems

Web caches, database buffers and CDNs face the same problem, with web pages, data blocks or videos in place of memory pages.

## What to read next

- [[virtual-memory|Virtual memory]]: how a page fault is triggered.
- [[hash-table|Hash table]]: the lookup structure behind caches.
