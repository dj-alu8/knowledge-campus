---
id: linux-page-allocator
summary: "Reading mm/page_alloc.c in v7.4: how the buddy system finds its merge partner with one XOR, and which caches and watermarks the kernel adds around it."
coreIdea: "Keep memory in power-of-two blocks: split in half when a smaller one is needed, and merge with the buddy when both are free."
tags: ["Linux","buddy system","physical memory","fragmentation"]
metadata:
  complexityAssumptions: "n is the number of pages managed. Merging and splitting take at most MAX_PAGE_ORDER steps, a constant 10 in the kernel"
  constraints: ["Sizes must be a power of two pages","Handles only physically contiguous memory in whole pages"]
  applications: ["New pages for page faults","The source for the slab allocator","Huge pages and device buffers"]
relationships:
  memory-allocation: { note: "Internal and external fragmentation" }
  linux-kernel: { note: "The overall map" }
  linux-slab: { note: "Takes whole pages and cuts them into objects" }
  linux-page-fault: { note: "Called when a new page is needed" }
  linux-page-reclaim: { note: "Reclaim begins below the watermarks" }
  linked-list: { note: "Free blocks of each order form a doubly linked list" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The kernel divides physical memory into 4 KiB pages. Everyone who needs memory ultimately asks the **page allocator** for $2^k$ contiguous pages, where $k$ is the **order**, from 0 to 10, that is, 4 KiB to 4 MiB.

At its heart is the **buddy system** proposed by Knowlton in 1965.

## A simple example

Eight pages in all, and a request for 1:

| Step | Free blocks |
| --- | --- |
| Start | One block of 8 |
| Split in half | 4 and 4 |
| Split again | 2, 2 and 4 |
| Split again | **1 (handed out)**, 1, 2 and 4 |

When that page returns, the neighbouring 1 is free, so they merge into 2; the neighbouring 2 is free, giving 4; and in the end a single block of 8 is back.

# Intuition {#intuition level=2}

## An everyday analogy

Imagine a paper strip that may only be folded in half. To get a shorter piece, fold, cut and keep the other half. The two pieces are **buddies**: only they can be glued back into the original.

Two neighbouring pieces that were not cut from the same strip may not be joined. The rule seems wasteful, yet it means "who is my buddy?" can be computed instantly.

## One XOR finds the buddy

```c
/* mm/page_alloc.h:182 · Linux v7.4 · GPL-2.0 */
__find_buddy_pfn(unsigned long page_pfn, unsigned int order)
{
	return page_pfn ^ (1 << order);
}
```

A block of size $2^k$ always starts at a multiple of $2^k$, and two buddies differ only in bit $k$. Flipping that bit gives the other:

| Start | Order | Buddy |
| :-: | :-: | :-: |
| 4 | 0 | 5 |
| 4 | 1 | 6 |
| 4 | 2 | 0 |

# How It Works {#how-it-works level=3}

## Allocating: find a big enough block and halve it

[`__rmqueue_smallest`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L1903) searches upwards from the requested order and takes the first block available:

```c
/* mm/page_alloc.c:1903 · Linux v7.4 · GPL-2.0 */
	for (current_order = order; current_order < NR_PAGE_ORDERS; ++current_order) {
		area = &(zone->free_area[current_order]);
		page = get_page_from_free_area(area, migratetype);
		if (!page)
			continue;

		page_del_and_expand(zone, page, order, current_order,
				    migratetype);
```

If the block is larger than needed, [`expand`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L1716) halves it repeatedly, putting the **second half** on the list of a lower order and continuing with the first.

## Freeing: merge all the way up

[`__free_one_page`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L935) repeats these steps until the highest order or until the buddy is not free:

1. Compute where the buddy is.
2. The buddy must be on a free list and have **the same order**; see [`page_is_buddy`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.h#L143).
3. Remove the buddy from its list. The merged block starts at `buddy_pfn & pfn`, one order higher.

The order check in step 2 matters: the buddy's first page may be free while the block has been split and its second half is still in use.

The interactive demo below lets you arrange your own sequence of requests.

# Deep Dive {#deep-dive level=4}

## A layer of caches around the buddy system

Locking the whole zone every time is too slow. Requests of order 3 or below (and those of transparent huge page size) are served first from **a list belonging to each processor**; see [`rmqueue_pcplist`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L3382). Only when it is empty is it refilled in a batch from the buddy system.

## Three watermarks

Each zone has three lines, `min`, `low` and `high`:

| Free memory | Behaviour |
| --- | --- |
| Above low | Allocate directly |
| Below low | Wake `kswapd` to reclaim in the background until high is reached |
| Below min | The requester reclaims memory itself (direct reclaim), and the program feels a pause |

The fast path is [`get_page_from_freelist`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L3811). On failure, [`__alloc_pages_slowpath`](https://elixir.bootlin.com/linux/v7.4/source/mm/page_alloc.c#L4793) tries waking `kswapd`, compaction and direct reclaim, with the OOM killer as the last resort.

## Grouping by mobility

Some pages can be moved (user data) and some cannot (kernel structures). Mixed together, a few immovable pages would break up large stretches of memory. Each order's list is therefore divided again by **migrate type**. When one type runs out it borrows from others in a fixed order:

```c
/* mm/page_alloc.c:1935 · Linux v7.4 · GPL-2.0 */
static int fallbacks[MIGRATE_PCPTYPES][MIGRATE_PCPTYPES - 1] = {
	[MIGRATE_UNMOVABLE]   = { MIGRATE_RECLAIMABLE, MIGRATE_MOVABLE   },
	[MIGRATE_MOVABLE]     = { MIGRATE_RECLAIMABLE, MIGRATE_UNMOVABLE },
	[MIGRATE_RECLAIMABLE] = { MIGRATE_UNMOVABLE,   MIGRATE_MOVABLE   },
};
```

## Why do high-order allocations often fail?

There may be plenty of free memory yet no 1024 contiguous pages. **Compaction** gathers movable pages at one end to create contiguous space, but it is expensive. The kernel therefore treats orders above 3 as "costly" and does not retry forever; large buffers should use `vmalloc`, which needs only virtual contiguity.

## Complexity

Allocation and freeing pass through at most 11 orders, logarithmic in the number of pages and constant for a kernel with a fixed maximum. As for space, every page has a `struct page` in which the order and type are recorded, so no separate tree is needed.

# Implementation {#implementation level=5}

## Code

`free[k]` is the set of starting points of free blocks of order $k$:

```python
class Buddy:
    def __init__(self, max_order):
        self.free = [set() for _ in range(max_order + 1)]
        self.free[max_order].add(0)

    def alloc(self, order):
        for high in range(order, len(self.free)):
            if self.free[high]:
                pfn = min(self.free[high])
                self.free[high].remove(pfn)
                while high > order:                  # halve it and put the second half back
                    high -= 1
                    self.free[high].add(pfn + (1 << high))
                return pfn
        return None

    def release(self, pfn, order):
        while order < len(self.free) - 1:
            buddy = pfn ^ (1 << order)
            if buddy not in self.free[order]:        # free only if it has the same order
                break
            self.free[order].remove(buddy)
            pfn &= buddy                             # start of the merged block
            order += 1
        self.free[order].add(pfn)

    def state(self):
        return [sorted(s) for s in self.free]
```

```javascript
class Buddy {
  constructor(maxOrder) {
    this.free = Array.from({ length: maxOrder + 1 }, () => new Set())
    this.free[maxOrder].add(0)
  }

  alloc(order) {
    for (let high = order; high < this.free.length; high++) {
      if (!this.free[high].size) continue
      const pfn = Math.min(...this.free[high])
      this.free[high].delete(pfn)
      while (high > order) {                         // halve it and put the second half back
        high--
        this.free[high].add(pfn + (1 << high))
      }
      return pfn
    }
    return null
  }

  release(pfn, order) {
    while (order < this.free.length - 1) {
      const buddy = pfn ^ (1 << order)
      if (!this.free[order].has(buddy)) break        // free only if it has the same order
      this.free[order].delete(buddy)
      pfn &= buddy                                   // start of the merged block
      order++
    }
    this.free[order].add(pfn)
  }

  state() {
    return this.free.map((s) => [...s].sort((a, b) => a - b))
  }
}
```

The kernel uses marks inside `struct page` rather than sets to tell whether a buddy is free, and doubly linked lists let it unlink a block in $O(1)$.

## Common mistakes

1. **Checking only that the buddy's start is free and not its order.** Pages still in use would be merged.
2. **Freeing with the wrong order.** Allocating 4 pages and freeing 1 loses the other 3.
3. **Using `GFP_KERNEL` where sleeping is forbidden.** It may enter direct reclaim and wait; use `GFP_ATOMIC` in interrupts and handle failure.

# Beyond {#beyond level=6}

## Observing

- `/proc/buddyinfo`: the number of free blocks of each order in each zone. Zeros on the right mean memory is fragmented.
- `/proc/pagetypeinfo`: the same, further divided by migrate type.
- `/proc/zoneinfo`: the three watermarks and the per-processor lists.

## What to read next

- When a page is too big for a small object: [[linux-slab|the slab allocator]].
- Below the watermarks: [[linux-page-reclaim|memory reclaim]].
