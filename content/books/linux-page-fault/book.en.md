---
id: linux-page-fault
summary: "Reading mm/memory.c in v7.4: when the processor finds no mapping, how the kernel tells a legitimate first use, a copy-on-write, a swapped-out page and a program bug apart."
coreIdea: "Allocating memory only records a promise; the page fault on first touch decides which page to hand over."
tags: ["Linux","page fault","copy-on-write","VMA","page table"]
metadata:
  constraints: ["Assumes four- or five-level page tables with 4 KiB pages","Skips the details of huge pages and userfaultfd"]
  applications: ["Understanding RSS versus VSZ","Why fork is fast","Tracking down segmentation faults"]
relationships:
  virtual-memory: { note: "Address translation and page tables" }
  linux-kernel: { note: "The overall map" }
  linux-process: { note: "fork postpones copying through copy-on-write" }
  linux-page-allocator: { note: "Supplies the page when a new one is needed" }
  linux-page-cache: { note: "Supplies pages for file mappings" }
  linux-page-reclaim: { note: "Swapped-out pages come back through here" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

When `malloc` or `mmap` succeeds, the kernel has usually **given out no physical memory yet**; it has only noted that this range may be used. On first access the processor finds no mapping in the page tables and raises a **page fault**, and only then does the kernel act.

So most page faults are not errors but a way of postponing work.

## Six outcomes

| Situation | Response |
| --- | --- |
| Anonymous memory, first read | Map the shared zero page |
| Anonymous memory, first write | Give a new page filled with zeros |
| File mapping | Take it from the page cache |
| Swapped out | Read it back from swap |
| Writing a read-only shared page | Make a copy (copy-on-write) |
| Invalid address | Send `SIGSEGV` |

# Intuition {#intuition level=2}

## An everyday analogy

A hotel does not assign room numbers when it takes a booking; it writes "this guest may use 100 rooms" in its book. Only when the guest actually reaches a door does the desk:

1. Look in the book to confirm the booking (find the VMA).
2. Turn away anyone without one (`SIGSEGV`).
3. Otherwise find an empty room and write its number on the key card (fill in the page table).

If the guest only wants a look and has nothing to store, they are shown a shared, empty sample room (the zero page).

## Two data structures

- **VMA** (`struct vm_area_struct`): a line in the booking book, recording a contiguous range, its permissions and the file behind it.
- **Page tables**: the actual room numbers, in four or five levels, each using 9 bits to choose an entry.

| Bits | 47–39 | 38–30 | 29–21 | 20–12 | 11–0 |
| --- | :-: | :-: | :-: | :-: | :-: |
| Use | PGD | PUD | PMD | PTE | Offset in page |

# How It Works {#how-it-works level=3}

## From exception to handler

1. [`exc_page_fault`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/mm/fault.c#L1492) reads the faulting address from the CR2 register.
2. [`do_user_addr_fault`](https://elixir.bootlin.com/linux/v7.4/source/arch/x86/mm/fault.c#L1216) turns the hardware's error code into flags: was it a write, an instruction fetch, from user mode?
3. [`lock_vma_under_rcu`](https://elixir.bootlin.com/linux/v7.4/source/mm/mmap_lock.c#L322) finds the VMA containing the address.
4. After checking permissions, [`handle_mm_fault`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L6976) walks down the page tables, allocating missing levels on the way.

## Deciding which kind it is

At the last level, [`handle_pte_fault`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L6648) checks in order:

```c
/* mm/memory.c:6648 · Linux v7.4 · GPL-2.0 */
	if (!vmf->pte)
		return do_pte_missing(vmf);

	if (!pte_present(vmf->orig_pte))
		return do_swap_page(vmf);
```

- The entry is empty → [`do_pte_missing`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L4795), which splits into anonymous and file.
- It has contents but is not in memory → [`do_swap_page`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L5004).
- It is present but writing is forbidden → [`do_wp_page`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L4480).

Afterwards **the same instruction runs again**, and this time it succeeds. The program never notices.

# Deep Dive {#deep-dive level=4}

## Copy-on-write, but copy only if necessary

After `fork`, the anonymous pages of parent and child become read-only and shared. When either writes, it enters `do_wp_page`:

```c
/* mm/memory.c:4480 · Linux v7.4 · GPL-2.0 */
	if (folio && folio_test_anon(folio) &&
	    (PageAnonExclusive(vmf->page) || wp_can_reuse_anon_folio(folio, vma))) {
		if (!PageAnonExclusive(vmf->page))
			SetPageAnonExclusive(vmf->page);
```

If the page **already belongs to this process alone**, because the other side has exited or made its own copy, it is simply made writable again, saving a copy. Otherwise [`wp_page_copy`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L4077) allocates a page, copies the contents and replaces the entry.

The `PageAnonExclusive` mark means the kernel need not guess from the reference count alone, avoiding mistakes when something else holds the page for a moment.

## No more fighting over one big lock

Every page fault used to take the `mmap_lock` of the entire address space, and multithreaded programs queued there. Now the VMA's own lock is tried first: find the VMA in the maple tree under RCU and lock only that. Only if it is not found or cannot be locked does the kernel fall back to `mmap_lock`; see the second half of `do_user_addr_fault`.

## A few extra pages at a time

For read faults on files, [`do_fault_around`](https://elixir.bootlin.com/linux/v7.4/source/mm/memory.c#L6073) also maps nearby pages that are **already in the page cache**, within 64 KiB by default, since the program will probably use them next.

## Minor and major faults

A fault that needs no disk read is minor and typically takes from under a microsecond to a few; one that needs a read is major and is as slow as the storage device. Actual numbers depend on the hardware.

# Implementation {#implementation level=5}

## Splitting an address and classifying the fault

`indices` splits a 48-bit virtual address into four table indices and an offset; `classify` follows the order used by `handle_pte_fault`:

```python
def indices(addr):
    """Four table indices and the offset within the page"""
    return [addr >> s & 511 for s in (39, 30, 21, 12)] + [addr & 4095]

def classify(vma, pte, write):
    if vma is None or (write and not vma["write"]):
        return "SIGSEGV"
    if pte is None:                                 # do_pte_missing
        if vma["file"]:
            return "page cache"
        return "zeroed page" if write else "zero page"
    if not pte["present"]:
        return "swap in"                            # do_swap_page
    if write and not pte["write"]:                  # do_wp_page
        return "reuse" if pte["exclusive"] else "copy"
    return "retry"
```

```javascript
// Four table indices and the offset; BigInt because addresses exceed 32 bits
function indices(addr) {
  const a = BigInt(addr)
  return [39n, 30n, 21n, 12n].map((s) => Number((a >> s) & 511n)).concat(Number(a & 4095n))
}

function classify(vma, pte, write) {
  if (!vma || (write && !vma.write)) return 'SIGSEGV'
  if (!pte) {                                       // do_pte_missing
    if (vma.file) return 'page cache'
    return write ? 'zeroed page' : 'zero page'
  }
  if (!pte.present) return 'swap in'                // do_swap_page
  if (write && !pte.write) return pte.exclusive ? 'reuse' : 'copy'   // do_wp_page
  return 'retry'
}
```

## Common mistakes

1. **Assuming memory exists because `malloc` succeeded.** Linux allows overcommitment, and a shortage shows up only on use; see [[linux-page-reclaim|reclaim and the OOM killer]].
2. **Judging usage by VSZ.** VSZ is a promise; RSS counts mapped physical pages, and shared pages are counted repeatedly.
3. **Ignoring first-touch cost in latency-sensitive programs.** Prepare memory in advance with `MAP_POPULATE` or `mlock`.

# Beyond {#beyond level=6}

## Observing

- `/proc/<pid>/maps` lists every VMA, and `smaps` also shows how much each really occupies.
- `/usr/bin/time -v` prints the number of minor and major faults.
- `perf trace -F all` shows every page fault; see [[linux-perf|perf]].

## What to read next

- Where the new page comes from: [[linux-page-allocator|the page allocator]].
- What happens when no page is free: [[linux-page-reclaim|memory reclaim]].
