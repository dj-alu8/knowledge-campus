---
id: linux-page-cache
summary: "Reading mm/filemap.c and mm/readahead.c in v7.4: how a read hits the cache, how the readahead window doubles, and when modified data really reaches the disk."
coreIdea: "Files you read stay in memory; sequential reading triggers reading ahead, and writes are remembered and written back later in batches."
tags: ["Linux","page cache","folio","readahead","writeback"]
metadata:
  constraints: ["A successful write does not mean the data is on disk","Readahead does not help random access"]
  applications: ["Ordinary file reads and writes","File mappings with mmap","Why databases choose O_DIRECT"]
relationships:
  linux-vfs: { note: "How read gets here" }
  virtual-memory: { note: "The idea of a page" }
  linux-page-reclaim: { note: "Clean pages are dropped first when memory is short" }
  linux-page-fault: { note: "Pages of mmapped files arrive through faults" }
  linux-io-uring: { note: "Asynchronous reads pass through here too" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

Disks are far slower than memory, so the kernel keeps file contents it has read in memory: the **page cache**. However many processes open a file, and whether through `read` or `mmap`, there is only one cached copy.

## Three jobs

| Action | What the kernel does |
| --- | --- |
| Read | Copy straight from the cache if present |
| Sequential read | Guess that you will continue and ask the disk for more in advance |
| Write | Change only the cache, mark it **dirty** and write it back later |

That is why reading a large file a second time is much faster, and why a power cut can lose data just written.

# Intuition {#intuition level=2}

## An everyday analogy

A librarian fetches books from the storeroom for you:

- Books already read stay on the shelf behind the desk, ready at once next time (the cache).
- You borrowed volumes 1 and 2 in order, so the librarian brings 3 to 6 in advance; keep going and the next trip brings more (readahead).
- Notes you hand back pile up in a basket and go to the storeroom together when it is full or they have waited too long (writeback).

## What structure finds a page?

Each file has an [`address_space`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L472) whose `i_pages` is an XArray, a multi-level array indexed by page number, the same idea as a [[trie|trie]].

The unit of caching is the **folio**: one page or $2^k$ contiguous pages. Managing larger units means shorter lists and fewer counter updates.

# How It Works {#how-it-works level=3}

## How a read works

[`filemap_read`](https://elixir.bootlin.com/linux/v7.4/source/mm/filemap.c#L2816) repeats two things: get a batch of folios, then copy their contents to the program. Getting them happens in [`filemap_get_pages`](https://elixir.bootlin.com/linux/v7.4/source/mm/filemap.c#L2715):

```c
/* mm/filemap.c:2715 · Linux v7.4 · GPL-2.0 */
	filemap_get_read_batch(mapping, index, last_index - 1, fbatch);
	if (!folio_batch_count(fbatch)) {
/* … */
		page_cache_sync_ra(&ractl, last_index - index);
/* … */
	}
/* … */
	folio = fbatch->folios[folio_batch_count(fbatch) - 1];
	if (folio_test_readahead(folio)) {
		err = filemap_readahead(iocb, filp, mapping, folio, last_index);
```

1. Look in the cache and use what is there.
2. Nothing → trigger **synchronous readahead**, reading a few following pages as well.
3. The last folio carries the readahead mark → trigger **asynchronous readahead** while the program is still busy with earlier data.
4. The contents have not arrived yet → wait.

## How does the window grow?

[`get_init_ra_size`](https://elixir.bootlin.com/linux/v7.4/source/mm/readahead.c#L390) sets the first one and [`get_next_ra_size`](https://elixir.bootlin.com/linux/v7.4/source/mm/readahead.c#L408) the following ones:

```c
/* mm/readahead.c:408 · Linux v7.4 · GPL-2.0 */
	unsigned long cur = ra->size;

	if (cur < max / 16)
		return 4 * cur;
	if (cur <= max / 2)
		return 2 * cur;
	return max;
```

It grows fourfold at first, then doubles near the limit, and finally stays there. The limit comes from the device setting `read_ahead_kb`, commonly 128 KiB by default, or 32 pages.

When reading 1 page at a time, the windows are 4, 8, 16, 32, 32… pages.

# Deep Dive {#deep-dive level=4}

## Where does the readahead mark go?

If the next batch were read only when the window ran out, the program would always stop to wait. So the kernel marks a page inside the window, and reaching it starts the next transfer. Ideally data always arrives before it is needed and the program never notices the disk.

When access is not sequential, the window does not grow; if nothing is contiguous, only what was asked for is read, to avoid waste.

## Writing: mark first, write back later

[`generic_perform_write`](https://elixir.bootlin.com/linux/v7.4/source/mm/filemap.c#L4379) copies the contents into the cache, marks them dirty and returns. They really go to disk when:

| Occasion | Default |
| --- | --- |
| Data has been dirty too long | 30 seconds |
| The writeback thread makes its rounds | Every 5 seconds |
| Dirty data exceeds the background ratio | 10% of available memory |
| It exceeds the hard ratio, and writers are slowed down | 20% of available memory |
| The program asks | `fsync` |

Postponing has two benefits: repeated changes in a short time are written once, and neighbouring changes merge into one large write. The function in charge is [`wb_workfn`](https://elixir.bootlin.com/linux/v7.4/source/fs/fs-writeback.c#L2506).

## Reliability must be explicit

Only after `fsync` returns is the data guaranteed to have reached the storage device. The usual way to update an important file is: write to a temporary file → `fsync` → `rename` over the original → `fsync` the directory.

## When you do not want it cached

- `O_DIRECT` bypasses the cache. Databases have their own and do not need two copies.
- `RWF_DONTCACHE` still goes through the cache but drops pages after use, which suits one-off scans of large files.

# Implementation {#implementation level=5}

## Computing readahead windows

These two functions match the kernel's; the unit is pages:

```python
def init_size(size, limit):
    new = 1 << (size - 1).bit_length()           # round up to a power of two
    if new <= limit // 32:
        return new * 4
    if new <= limit // 4:
        return new * 2
    return limit

def next_size(cur, limit):
    if cur < limit // 16:
        return 4 * cur
    if cur <= limit // 2:
        return 2 * cur
    return limit

def windows(request, limit, count):
    sizes = [init_size(request, limit)]
    while len(sizes) < count:
        sizes.append(max(sizes[-1], next_size(sizes[-1], limit)))
    return sizes
```

```javascript
function initSize(size, limit) {
  const next = 2 ** Math.ceil(Math.log2(size))   // round up to a power of two
  if (next <= Math.floor(limit / 32)) return next * 4
  if (next <= Math.floor(limit / 4)) return next * 2
  return limit
}

function nextSize(cur, limit) {
  if (cur < Math.floor(limit / 16)) return 4 * cur
  if (cur <= Math.floor(limit / 2)) return 2 * cur
  return limit
}

function windows(request, limit, count) {
  const sizes = [initSize(request, limit)]
  while (sizes.length < count) sizes.push(Math.max(sizes.at(-1), nextSize(sizes.at(-1), limit)))
  return sizes
}
```

## Common mistakes

1. **Treating a successful `write` as saved.** When durability matters, call `fsync` and check its result.
2. **Benchmarking a disk twice without ruling out the cache.** The second run measures memory.
3. **Raising `read_ahead_kb` for random access.** That only reads more data you will not use; turn it off with `posix_fadvise(POSIX_FADV_RANDOM)`.

# Beyond {#beyond level=6}

## Observing

- The `buff/cache` column of `free` is mostly the page cache.
- `Dirty` and `Writeback` in `/proc/meminfo`: how much awaits writing and how much is being written.
- `/proc/sys/vm/dirty_*`: the thresholds in the table above.

## What to read next

- How the cache shrinks when too large: [[linux-page-reclaim|memory reclaim]].
- When you would rather not wait for the disk: [[linux-io-uring|io_uring]].
