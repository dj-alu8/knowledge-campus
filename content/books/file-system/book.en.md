---
id: file-system
summary: "Inodes record which blocks hold a file, directories map names to inodes, and journaling keeps everything consistent after a sudden power loss."
coreIdea: "A disk knows only numbered blocks; the file system turns them into named, nested files."
tags: ["inode","directory","journaling","block"]
metadata:
  constraints: ["Journaling usually guarantees structure, not that the last written data survived","Huge numbers of small files waste space and reduce speed"]
  applications: ["Storage on computers and phones","The layer under databases and logs","Network file sharing"]
relationships:
  system-call: { note: "open, read and write are how it is used" }
  b-tree: { note: "Many file systems index directories and blocks with the B-tree family" }
  page-replacement: { note: "Frequently used blocks are cached in memory" }
  virtual-memory: { note: "Files can be mapped directly into memory" }
  linux-vfs: { note: "Linux gives every file system one shared interface" }
  linux-page-cache: { note: "File contents already read stay in memory" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

A disk or SSD offers only a long row of numbered **blocks**, say 4 KB each. A file system builds three things on top:

- **Files**: a sequence of bytes, no matter which blocks really hold them.
- **Directories**: map names to files, and can be nested.
- **Attributes**: size, owner, permissions and times.

## The key: the inode

UNIX-style file systems keep everything about a file (**except its name**) in an **inode**, including the numbers of the blocks it uses. Names live in directories:

```mermaid
flowchart LR
  D["Directory /home<br/>a.txt → 27"] --> I["inode 27<br/>size, permissions, times"]
  I --> B1["Block 501"]
  I --> B2["Block 88"]
  I --> B3["Block 502"]
```

So one inode can have two names, which is a **hard link**.

# Intuition {#intuition level=2}

## An everyday analogy

A warehouse has ten thousand numbered boxes. The counter keeps two kinds of records:

- A **register** (directory): "travel photos" → card 27.
- **Cards** (inodes): card 27 → boxes 501, 88 and 502.

To find something, check the register, read the card, then open the boxes. Renaming changes only the register; no box moves.

## Is the data gone when a file is deleted?

Usually only the line in the register is removed and the boxes are marked as reusable. The contents stay until something new is put in, which is why deleted files can sometimes be recovered.

# How It Works {#how-it-works level=3}

## What happens when reading /home/a.txt

1. The inode number of the root directory is fixed. Read it to find the root's data block.
2. Read that block and find `home` → inode 11.
3. Read inode 11 to find its data block.
4. Read that block and find `a.txt` → inode 27.
5. Read inode 27 to learn the blocks of the file.
6. Read the contents.

The first time this takes about 6 reads. Afterwards the blocks stay cached in memory and the disk is hardly touched.

## Serving small and large files

A traditional inode has 12 direct pointers plus one single, one double and one triple indirect pointer. With 4 KB blocks and 4-byte pointers, a block holds 1024 pointers:

| Method | Reachable size |
| --- | --- |
| 12 direct | 48 KB |
| Single indirect | 4 MB more |
| Double indirect | 4 GB more |
| Triple indirect | 4 TB more |

Small files take one step, and only large ones pay for extra levels. Newer file systems mostly use **extents**: one record saying "200 blocks from block 500" replaces 200 pointers.

# Deep Dive {#deep-dive level=4}

## What if the power fails?

Appending one block to a file means writing at least three places: the data block, the inode and the record of free blocks. The disk finishes one at a time, so a failure in between leaves an inconsistency:

| Only this finished | Consequence |
| --- | --- |
| Data | Nobody knows it exists, as if never written |
| Inode | Points to a block with old garbage |
| Free record | The block is never used: leaked space |

## Journaling

First write what you intend to do into a dedicated area with a commit mark, and only **then** change the real locations. On restart:

- With a commit mark: do it again, with the same result.
- Without one: treat it as if it never happened.

To write less, many systems by default journal only metadata such as inodes and directories, and do not write file contents twice.

## Location matters

A traditional disk needs several milliseconds to move its head, while sequential reading is much faster. The Fast File System of 1984 placed files of one directory near each other and near their inodes, in cylinder groups, and used larger blocks, which improved performance greatly.

The log-structured file system of 1992 went further: every write is appended at the end, turning random writes into sequential ones, at the price of regularly cleaning the holes left by old data.

# Implementation {#implementation level=5}

## A tiny file system

Objects stand in for inodes, and the code counts how many disk reads a path needs:

```python
def read_path(inodes, path):
    """Inode 2 is the root. Return (contents, reads); contents is None if missing"""
    number, reads = 2, 0
    for name in path.strip('/').split('/'):
        reads += 2                    # the directory's inode and its data block
        entries = inodes[number]
        if not isinstance(entries, dict) or name not in entries:
            return None, reads
        number = entries[name]
    return inodes[number], reads + 2  # the file's inode and its contents

def pointer_level(block, direct=12, per_block=1024):
    """Levels of indirect pointers needed for this block of the file"""
    if block < direct:
        return 0
    block -= direct
    for level in (1, 2, 3):
        if block < per_block ** level:
            return level
        block -= per_block ** level
    raise ValueError('file too large')
```

```javascript
// inode 2 is the root; return [contents, reads], with null contents if missing
function readPath(inodes, path) {
  let number = 2
  let reads = 0
  for (const name of path.split('/').filter(Boolean)) {
    reads += 2                        // the directory's inode and its data block
    const entries = inodes[number]
    if (typeof entries !== 'object' || !Object.hasOwn(entries, name)) return [null, reads]
    number = entries[name]
  }
  return [inodes[number], reads + 2]  // the file's inode and its contents
}

// levels of indirect pointers needed for this block of the file
function pointerLevel(block, direct = 12, perBlock = 1024) {
  if (block < direct) return 0
  block -= direct
  for (let level = 1; level <= 3; level++) {
    if (block < perBlock ** level) return level
    block -= perBlock ** level
  }
  throw new RangeError('file too large')
}
```

`pointer_level` returns how many levels of indirect pointers the given block needs.

## Common mistakes

1. **Believing a successful `write` means the data is on disk.** It may still be in memory; `fsync` is needed to make sure.
2. **Overwriting an important file in place.** A power failure halfway ruins it. Write to a temporary file, `fsync`, then rename it over the original, because a rename within one file system is indivisible.
3. **Putting a million small files into one directory.** Many tools and systems become noticeably slower.

# Beyond {#beyond level=6}

## Comparing designs

| Design | Idea | Price |
| --- | --- | --- |
| Update in place with a journal | Fixed locations, record before changing | Metadata is written twice |
| Copy-on-write | Always write to a new place, then switch the pointer | Data scatters and needs tidying |
| Log-structured | Append every write at the end | Old segments must be cleaned |

Copy-on-write makes **snapshots** almost free: keep the old pointer and you keep the whole past state.

## What to read next

- [[b-tree|B-tree]]: an index designed for block storage.
- [[system-call|System calls]]: how a program asks to open a file.
- [[page-replacement|Page replacement]]: which block to drop when the cache is full.
