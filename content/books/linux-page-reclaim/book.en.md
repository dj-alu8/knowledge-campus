---
id: linux-page-reclaim
summary: "Reading mm/vmscan.c in v7.4: when reclaim starts, how the multi-generational LRU chooses its victims, and how the OOM killer decides when nothing else works."
coreIdea: "Sort pages into generations and evict the oldest first; when evictions prove wrong, correct course using how often pages come back."
tags: ["Linux","kswapd","MGLRU","swap","OOM"]
metadata:
  constraints: ["The multi-gen LRU is a build option that can be switched at run time, and the old active/inactive lists still exist","True LRU is too expensive, so everything here is an approximation"]
  applications: ["Understanding the output of free","Tuning swappiness","Setting memory limits for services"]
relationships:
  page-replacement: { note: "LRU and the clock algorithm" }
  linux-page-allocator: { note: "Watermarks decide when it starts" }
  linux-page-cache: { note: "File pages being evicted live here" }
  linux-cgroups: { note: "Each group can be reclaimed on its own" }
  linux-page-fault: { note: "Using an evicted page again causes a fault" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Idle memory is wasted memory, so Linux uses as much as it can to cache files. The price is that when new demand arrives, somebody must make room. That is **reclaim**.

Different pages cost different amounts to drop:

| Kind of page | How to drop it |
| --- | --- |
| Clean file page | Just drop it and read it again if needed |
| Modified file page | Write it back to disk first |
| Anonymous page (heap, stack) | Write it to swap; without swap it cannot be dropped |

## Who does it?

- **Background**: each memory node has a [`kswapd`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L7649) that wakes below the low watermark and works until the high one.
- **Direct reclaim**: when that is too slow, the program asking for memory does it itself; see [`try_to_free_pages`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L6974). This is when programs stutter.

# Intuition {#intuition level=2}

## An everyday analogy

When clearing the fridge you cannot remember when each item was last used, but you can use **batch stickers**: change the colour every so often and re-sticker whatever gets used. When space is needed, throw out the oldest colour first.

That is the **multi-generational LRU** (MGLRU). It does not track an exact order, only up to four generations:

```mermaid
flowchart LR
  N["youngest<br/>max_seq"] --- A["gen 7"] --- B["gen 6"] --- C["gen 5"] --- O["oldest<br/>min_seq"]
  O --> E["evict"]
```

## How does the processor tell the kernel which pages were used?

Every page table entry has an accessed bit that the hardware sets on use. The kernel checks and clears it now and then; if it is set again, the page was used in the meantime.

# How It Works {#how-it-works level=3}

## Aging and eviction

Two counters form a sliding window:

- **Aging**: [`inc_max_seq`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4187) opens a new generation and moves used pages into it.
- **Eviction**: takes pages from generation `min_seq`. When that generation is empty, `min_seq` goes up by one.

Generation numbers keep growing, but the array has only four slots, so the position is the number modulo 4.

## One more look before eviction

[`sort_folio`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4827) checks every page in the oldest generation:

1. It has in fact moved to a younger generation → put it on the right list.
2. It was used many times through `read` and belongs to a protected tier → move it to a younger generation.
3. Only the rest are really evicted.

Step 1 shows that lists are **sorted lazily**: using a page only updates its mark without moving it, which avoids a great deal of lock contention.

# Deep Dive {#deep-dive level=4}

## Feedback decides who goes

LRU faces two hard questions: evict file pages or anonymous pages, and should pages used only a few times be protected? Any fixed rule suits some cases badly.

MGLRU watches the **refault rate**: the share of evicted pages that are read back soon. A high rate for one kind means the evictions were wrong, so that kind is protected more:

- [`get_type_to_scan`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4995) compares file and anonymous pages, weighted by `swappiness` (60 by default).
- [`get_tier_idx`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L4975) compares tiers to decide how far protection extends. Pages fall into at most four tiers by the logarithm of their use count.

This is feedback control, just like an air conditioner adjusting to the room.

## Why not follow LRU exactly?

LRU misses every time when looping over data slightly larger than memory; see [[page-replacement|page replacement]]. By noticing that pages it just evicted keep returning, the kernel can tell it is in that situation.

## The last resort: the OOM killer

When reclaim and compaction both fail, [`out_of_memory`](https://elixir.bootlin.com/linux/v7.4/source/mm/oom_kill.c#L1096) picks a process to kill. The score is simple:

```c
/* mm/oom_kill.c:199 · Linux v7.4 · GPL-2.0 */
	points = get_mm_rss_sum(p->mm) + get_mm_counter_sum(p->mm, MM_SWAPENTS) +
		mm_pgtables_bytes(p->mm) / PAGE_SIZE;
	task_unlock(p);
/* … */
	adj *= totalpages / OOM_SCORE_ADJ_MAX;
	points += adj;
```

That is, pages in memory plus pages swapped out plus page tables, plus an adjustment set by the administrator. With `oom_score_adj` at −1000 a process is never chosen. The score says nothing about who caused the problem, only **who would release the most memory**.

## Two sets of lists

Without MGLRU, the older active and inactive lists are used; the beginning of [`shrink_node`](https://elixir.bootlin.com/linux/v7.4/source/mm/vmscan.c#L6464) is that fork. You can check and switch it through `/sys/kernel/mm/lru_gen/enabled`.

# Implementation {#implementation level=5}

## Simulating generations

Accesses are processed in order. When memory is full the oldest generation is evicted, and a new generation opens every `period` accesses:

```python
def mglru(accesses, frames, period, max_gens=4):
    gen, max_seq, evicted, misses = {}, 0, [], 0
    for i, page in enumerate(accesses):
        if i and i % period == 0:                    # aging: open a new generation
            max_seq += 1
            for p in gen:                            # the window holds only four
                gen[p] = max(gen[p], max_seq - max_gens + 1)
        if page not in gen:
            misses += 1
            if len(gen) == frames:
                victim = min(gen, key=lambda p: gen[p])   # earliest in the oldest generation
                del gen[victim]
                evicted.append(victim)
        gen[page] = max_seq                          # only the mark changes
    return [misses, "".join(evicted)]
```

```javascript
function mglru(accesses, frames, period, maxGens = 4) {
  const gen = new Map(), evicted = []
  let maxSeq = 0, misses = 0
  ;[...accesses].forEach((page, i) => {
    if (i && i % period === 0) {                     // aging: open a new generation
      maxSeq++
      for (const [p, g] of gen) gen.set(p, Math.max(g, maxSeq - maxGens + 1))   // the window holds only four
    }
    if (!gen.has(page)) {
      misses++
      if (gen.size === frames) {
        let victim = null                            // earliest in the oldest generation
        for (const [p, g] of gen) if (victim === null || g < gen.get(victim)) victim = p
        gen.delete(victim)
        evicted.push(victim)
      }
    }
    gen.set(page, maxSeq)                            // only the mark changes
  })
  return [misses, evicted.join('')]
}
```

## Common mistakes

1. **Thinking memory is short because `free` is small.** Look at `available`, which includes caches that can be reclaimed at once.
2. **Disabling swap for performance.** Without swap, anonymous pages cannot be reclaimed at all, and the pressure falls entirely on the file cache, which can make stalls worse.
3. **Running `drop_caches` regularly.** It only discards useful cache that must then be read again.

# Beyond {#beyond level=6}

## Observing

- `/proc/pressure/memory`: how much time was lost waiting for memory, a better indicator than the amount free.
- `workingset_refault_*` in `/proc/vmstat`: pages evicted and read back.
- `si` and `so` in `vmstat 1`: swap traffic in and out.

## What to read next

- Limiting just one group of programs: [[linux-cgroups|memory control in cgroups]].
- How file pages are created and written back: [[linux-page-cache|the page cache]].
