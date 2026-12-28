---
id: virtual-memory
summary: "Paging cuts memory into fixed-size pieces and maps them through page tables. It isolates processes, lets them share code, and offers address spaces larger than physical memory."
coreIdea: "The addresses a program sees are not real ones; hardware looks each up in a table to find the place in physical memory."
tags: ["paging","address translation","TLB","page fault"]
metadata:
  constraints: ["Every access needs a translation and relies on the TLB for speed","With far too little physical memory, constant paging brings the system almost to a halt"]
  applications: ["Process isolation","Memory-mapped files","Shared libraries","Copy-on-write"]
relationships:
  page-replacement: { note: "When memory is full, decides which page to evict" }
  process-and-thread: { note: "Each process has its own page table" }
  hash-table: { note: "Also maps quickly by table lookup" }
  memory-allocation: { note: "Divides the virtual address space into smaller blocks" }
  linux-page-fault: { note: "How Linux handles one page fault" }
  linux-page-allocator: { note: "How Linux finds contiguous frames, which huge pages need" }
  cpu-cache: { note: "The TLB is a cache just for address translation" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Every process believes it owns one continuous stretch of memory, its **virtual address space**. In reality that space is cut into fixed-size **pages** (commonly 4 KB), and each page maps to some **frame** of physical memory, in any order.

```mermaid
flowchart LR
  subgraph V["Virtual address space"]
    V0["Page 0"]
    V1["Page 1"]
    V2["Page 2"]
  end
  subgraph P["Physical memory"]
    P1["Frame 1"]
    P3["Frame 3"]
    P5["Frame 5"]
  end
  D[("Disk")]
  V0 --> P3
  V1 -.->|not in memory| D
  V2 --> P5
```

The mapping table is the **page table**, and the memory management unit (MMU) in the processor looks it up automatically.

## What are the benefits?

- **Isolation**: two processes have different page tables, so neither sees the other's memory.
- **No need to be contiguous**: scattered physical memory is fine.
- **Larger than reality**: rarely used pages can live on disk.
- **Sharing**: page tables of several processes can point to one frame, such as a shared library.

# Intuition {#intuition level=2}

## An everyday analogy

A library reader asks for "volume 5, page 20", not "second floor, window shelf, third row". The librarian checks the catalogue to see where that volume is now. Books can move to other shelves; update the catalogue and readers need change nothing.

If the catalogue says "currently in storage", the librarian asks you to wait, fetches the book, puts it on a shelf and updates the catalogue. That is a **page fault**.

## Why fixed-size pieces?

If each program needed one continuous block, freeing them would leave holes of different sizes, and a new program might not fit even with enough total space. When all pieces have the same size, any free frame can hold any page.

The price is that the last page is often partly empty, wasting about half a page on average. That is **internal fragmentation**.

# How It Works {#how-it-works level=3}

## Address translation

With a page size of $4096 = 2^{12}$, the low 12 bits of an address are the **offset** within the page, and the rest is the **virtual page number**.

Take the address `0x2ABC`:

1. Page number = `0x2`, offset = `0xABC`.
2. Look up the page table: page 2 → frame 5.
3. Physical address = `0x5` followed by `0xABC` = `0x5ABC`.

The offset stays the same; only the number in front changes.

## What does a page table entry hold?

| Field | Purpose |
| --- | --- |
| Frame number | Physical location |
| Valid bit | Whether the page is in memory now |
| Permissions | Readable, writable, executable |
| Accessed bit | Whether it was used recently, for [[page-replacement|page replacement]] |
| Dirty bit | Whether it must be written to disk before eviction |

## What happens on a page fault?

1. The hardware finds the page is not in memory and enters the kernel.
2. The kernel checks that the address is legal; if not, the program is ended (a segmentation fault).
3. It finds a free frame, evicting a page first if there is none.
4. It reads the page from disk and updates the page table.
5. It **reruns** the same instruction, and the program notices nothing.

## What kinds of page fault are there?

A page fault does not always mean that memory is short, or that the disk must be read:

| Kind | What happened | What the kernel does | Cost |
| --- | --- | --- | --- |
| Minor fault | The page is already in memory, or only a blank page is needed, but the page table is not filled in | Fills in the page table | Small |
| Major fault | The content is still on disk | Reads it, then fills in the page table | Large |
| Copy-on-write | A write to a shared, read-only page | Gives the writer its own copy | Small to medium |
| Illegal access | The address does not belong to the process, or permission is missing | Ends the program | Cannot continue |

[[linux-page-fault|Page faults in Linux]] explains how a kernel tells them apart.

# Deep Dive {#deep-dive level=4}

## TLB: remembering recent mappings

The page table itself lives in memory. If every access had to read it first, memory would be at least twice as slow. Processors therefore keep a small, fast cache of recent mappings, the **TLB**.

Let the TLB hit rate be $h$, one memory access cost $m$, and one single-level table lookup also cost $m$. Ignoring the time of the TLB itself, the average is

$$
h \cdot m + (1 - h) \cdot 2m = (2 - h) \, m
$$

At a 99% hit rate that is only 1% slower. Programs tend to access nearby places, so hit rates are usually high. This tendency is called **locality**.

## What if the page table is too large?

A 48-bit address space with 4 KB pages has $2^{36}$ pages. At 8 bytes per entry, one flat table would take 512 GB.

A **multi-level page table** splits the 36 bits into 4 parts of 9 bits and walks them like a tree. For unused regions, whole subtrees simply do not exist. The price is several more memory reads on a TLB miss.

For the address `0x7F3A12345ABC`, the hardware takes these steps:

```mermaid
flowchart TD
  A["Level 1: entry 254"] --> B["Level 2: entry 232"]
  B --> C["Level 3: entry 145"]
  C --> D["Level 4: entry 325"]
  D --> E["Frame number, joined with offset 0xABC"]
```

Four levels mean four memory reads before the data itself can be read. The program below computes the same four numbers.

## How large should a page be?

Many 64-bit processors support more than one page size. With larger pages the walk ends sooner, and each TLB entry covers more memory:

| Page size | Levels to walk | Covered by 1,500 TLB entries | Average waste (half a page) |
| ---: | :-: | ---: | ---: |
| 4 KB | 4 | about 6 MB | 2 KB |
| 2 MB | 3 | about 3 GB | 1 MB |
| 1 GB | 2 | about 1.5 TB | 512 MB |

This assumes 1,500 entries for each size. Real processors usually have far fewer entries for 1 GB pages.

The memory a TLB can cover is its **TLB reach**. A database that jumps around tens of gigabytes misses the TLB almost every time with 4 KB pages, and that is where huge pages help clearly.

Huge pages have a price too:

- **They need contiguous physical memory.** After running for a long time, memory becomes fragmented and such blocks are hard to find. That is the job of the [[linux-page-allocator|Linux page allocator]].
- **They clear or copy 2 MB at once**, so a single fault pauses for longer.
- **They waste a lot** when only a small part is used.

**Transparent huge pages** in Linux use 2 MB pages automatically where they fit, without changes to programs. Services that are sensitive to latency sometimes turn them off. Measure before deciding.

## How expensive is a page fault?

Suppose a memory access takes 100 nanoseconds and handling a page fault 100 microseconds, a factor of 1000. One fault per 1000 accesses roughly doubles the average time. If physical memory cannot even hold the pages that processes are actively using, the system spends its time paging and makes almost no progress. That is **thrashing**.

# Implementation {#implementation level=5}

## Simulating address translation

```python
PAGE_BITS = 12                        # page size 4096

def split(address):
    return address >> PAGE_BITS, address & ((1 << PAGE_BITS) - 1)

def translate(page_table, address):
    """Return the physical address, or None on a page fault"""
    page, offset = split(address)
    frame = page_table.get(page)
    if frame is None:
        return None
    return frame << PAGE_BITS | offset

def level_indexes(address, levels=4, bits=9):
    """The index to use at each level of a multi-level table"""
    page = address >> PAGE_BITS
    return [page >> bits * i & ((1 << bits) - 1) for i in reversed(range(levels))]
```

```javascript
const PAGE_SIZE = 4096

const split = (address) => [Math.floor(address / PAGE_SIZE), address % PAGE_SIZE]

// return the physical address, or null on a page fault
function translate(pageTable, address) {
  const [page, offset] = split(address)
  const frame = pageTable.get(page)
  return frame === undefined ? null : frame * PAGE_SIZE + offset
}

// the index to use at each level of a multi-level table
function levelIndexes(address, levels = 4, size = 512) {
  let page = Math.floor(address / PAGE_SIZE)   // addresses exceed 32 bits, so no bitwise operators
  const indexes = []
  for (let i = 0; i < levels; i++) {
    indexes.unshift(page % size)
    page = Math.floor(page / size)
  }
  return indexes
}
```

`None` / `null` means a page fault. In a real system the hardware does this step, and only faults go to the kernel.

## Common mistakes

1. **Thinking allocation uses physical memory at once.** Many systems assign it only when a page is first touched.
2. **Walking a large row-major array column by column.** Every step lands on another page, so the TLB and caches keep missing.
3. **Believing virtual memory removes the worry of running out.** Paging is far slower than memory.

# Beyond {#beyond level=6}

## Origins

The "one-level storage system" of the Atlas computer, published in 1962, let programs see core memory and a magnetic drum as a single level. Denning's 1970 survey organized the theory and practice of the time.

## Features built on the same mechanism

- **Copy-on-write**: after `fork`, frames are shared and read-only, and copied only when written.
- **Memory-mapped files**: read and write a file as if it were memory, loading pages on faults.
- **Non-executable pages**: data pages cannot be executed, which lowers the risk of injected code.

## What to read next

- Whom to evict: [[page-replacement|page replacement]].
- How pages are divided into smaller blocks: [[memory-allocation|memory allocation]].
