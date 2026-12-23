---
id: linux-slab
summary: "Reading mm/slub.c in v7.4. It now uses two layers of caches, sheaves and barns, unlike the per-processor \"current slab\" that most textbooks describe."
coreIdea: "Cut pages into equal slots; each processor takes from its own bundle of free slots and restocks in batches only when it runs out."
tags: ["Linux","SLUB","kmalloc","sheaf","per-CPU cache"]
metadata:
  constraints: ["Each size has its own cache","Objects above a certain size go straight to the page allocator"]
  applications: ["kmalloc and kmem_cache","Common structures such as task_struct, inode and sk_buff","Observing kernel memory use"]
relationships:
  linux-page-allocator: { note: "Where whole pages come from" }
  memory-allocation: { note: "Allocating fixed-size blocks" }
  linux-network-receive: { note: "Every packet needs an sk_buff" }
  linux-rcu: { note: "kfree_rcu defers frees in batches" }
  stack: { note: "Each bundle is last in, first out" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

The kernel constantly allocates small things: structures of tens to hundreds of bytes. The [[linux-page-allocator|page allocator]] gives at least 4096 bytes, which is wasteful. The **slab allocator** cuts pages into equal slots, one per object.

The idea comes from the allocator Bonwick designed for SunOS in 1994. Linux's only remaining implementation is `mm/slub.c`.

## Two ways to use it

| Function | Purpose |
| --- | --- |
| `kmem_cache_alloc(cache, …)` | A dedicated cache for one kind of structure |
| `kmalloc(size, …)` | General use, from a common cache of a similar size |

`kmalloc(100)` uses a cache with 128-byte slots; the extra 28 bytes are internal fragmentation.

# Intuition {#intuition level=2}

## An everyday analogy

Think of plates in a restaurant:

- A **slab** is a full rack of plates fresh from the warehouse (the page allocator).
- A **sheaf** is the stack at each waiter's elbow. Taking and returning plates needs no conversation with anyone.
- Each waiter has two stacks: `main`, in use, and `spare`.
- A **barn** is the shared cupboard of that area, holding full and empty stacks. When yours runs out, swap an empty stack for a full one in a single trip.

Taking the top plate has another advantage: it was used most recently, so it is probably still in the processor's cache.

## Four layers

```mermaid
flowchart LR
  A["main sheaf<br/>this CPU"] --> B["spare sheaf<br/>this CPU"] --> C["barn<br/>per NUMA node"] --> D["slabs with free slots"] --> E["page allocator"]
```

# How It Works {#how-it-works level=3}

## The fast path of allocation

```c
/* mm/slub.c:4864 · Linux v7.4 · GPL-2.0 */
	pcs = this_cpu_ptr(s->cpu_sheaves);

	if (unlikely(pcs->main->size == 0)) {
		pcs = __pcs_replace_empty_main(s, pcs, gfp, alloc_flags);
		if (unlikely(!pcs))
			return NULL;
	}

	object = pcs->main->objects[pcs->main->size - 1];
/* … */
	pcs->main->size--;

	local_unlock(&s->cpu_sheaves->lock);
```

It takes a local lock, decrements `size` and grabs the last pointer. That lock only guards against interruption on the same processor; it never competes with others.

## When the stack runs out

[`__pcs_replace_empty_main`](https://elixir.bootlin.com/linux/v7.4/source/mm/slub.c#L4751) tries in order:

1. `spare` is full → swap the two.
2. Trade the empty sheaf for a full one at the barn.
3. The barn has none → release the lock and fill a sheaf from slabs.
4. Not even a slab with free slots → ask the page allocator for a new slab.

## Freeing

[`free_to_pcs`](https://elixir.bootlin.com/linux/v7.4/source/mm/slub.c#L6136) is the reverse: put it in `main`; if full, switch to `spare`; failing that, send the full sheaf to the barn for an empty one. Only when the barn is full as well are objects returned to their slabs one at a time.

[`__slab_free`](https://elixir.bootlin.com/linux/v7.4/source/mm/slub.c#L5837) returns objects to a slab. Once every slot in a slab is free and enough partial slabs are kept, the pages go back to the page allocator.

# Deep Dive {#deep-dive level=4}

## How many in a sheaf?

Too large a sheaf hoards memory and too small a one needs constant restocking. v7.4 picks a base value by object size and then rounds it up slightly to fill the space it was given:

| Object size | Base number per sheaf |
| --- | :-: |
| At least a page | 4 |
| At least 1024 bytes | 12 |
| At least 256 bytes | 26 |
| Smaller | 60 |

## Why batches?

Every dealing with a structure shared between processors costs a lock and a cache line transfer. With 60 in a sheaf, that cost is spread over 60 allocations, the same idea as in amortized analysis.

## How it differs from the old design

SLUB used to give each processor a "current slab" and take slots with a versioned compare-and-swap. Objects allocated elsewhere and freed here fell onto a slower path. A sheaf does not care which slab an object belongs to, so **frees from another processor can use the fast path too**, the exception being objects of a different NUMA node.

A separate sheaf, `rcu_free`, collects `kfree_rcu` objects and waits for a single grace period per full bundle.

## Security

`SLAB_FREELIST_RANDOM` shuffles the order of slots and `SLAB_FREELIST_HARDENED` encodes the free-list pointers, making it harder for an overflow attack to predict the next slot.

# Implementation {#implementation level=5}

## Simulating two layers of cache

`main` and `spare` hold `cap` objects each, and the program counts which layer satisfies each allocation:

```python
class Cache:
    def __init__(self, cap):
        self.cap, self.main, self.spare = cap, [], []
        self.next, self.trips = 0, 0             # next new object; trips to the shared source

    def alloc(self):
        if not self.main:
            if self.spare:
                self.main, self.spare = self.spare, self.main
            else:                                # restock in a batch
                self.trips += 1
                self.main = list(range(self.next + self.cap - 1, self.next - 1, -1))
                self.next += self.cap
        return self.main.pop()

    def free(self, obj):
        if len(self.main) == self.cap:
            if self.spare:                       # the spare is full too: send a whole sheaf away
                self.trips += 1
                self.spare = []
            self.main, self.spare = self.spare, self.main
        self.main.append(obj)
```

```javascript
class Cache {
  constructor(cap) {
    this.cap = cap; this.main = []; this.spare = []
    this.next = 0; this.trips = 0                // next new object; trips to the shared source
  }

  alloc() {
    if (!this.main.length) {
      if (this.spare.length) {
        [this.main, this.spare] = [this.spare, this.main]
      } else {                                   // restock in a batch
        this.trips++
        for (let i = this.cap - 1; i >= 0; i--) this.main.push(this.next + i)
        this.next += this.cap
      }
    }
    return this.main.pop()
  }

  free(obj) {
    if (this.main.length === this.cap) {
      if (this.spare.length) {                   // the spare is full too: send a whole sheaf away
        this.trips++
        this.spare = []
      }
      [this.main, this.spare] = [this.spare, this.main]
    }
    this.main.push(obj)
  }
}
```

With a capacity of 4, nine consecutive allocations touch the shared source only 3 times. Allocating after a free returns the most recently freed object.

## Common mistakes

1. **Use after free.** Somebody else gets the object soon, so the error shows up somewhere unrelated. KASAN catches this during development.
2. **Expecting the `free` figure to rise right after `kfree`.** Objects stay in the caches.
3. **Mistaking `SReclaimable` for a leak.** The dentry and inode caches are meant to use spare memory and can be reclaimed when needed.

# Beyond {#beyond level=6}

## Observing

- `/proc/slabinfo` or `slabtop`: objects and memory for each cache.
- `/sys/kernel/slab/<name>/`: settings and statistics for each cache.

## What to read next

- How these caches shrink when memory is short: [[linux-page-reclaim|memory reclaim]].
- Why some frees must be postponed: [[linux-rcu|RCU]].
