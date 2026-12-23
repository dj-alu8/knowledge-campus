---
id: linux-vfs
summary: "Reading fs/ in v7.4: how open turns a path into a file, how read reaches the real file system, and why the dentry cache keeps most lookups off the disk."
coreIdea: "Every file system fills in the same function pointers, and paths are walked one component at a time, trying a lock-free walk first."
tags: ["Linux","VFS","dentry","inode","path lookup"]
metadata:
  constraints: ["When the fast walk fails it must start over","Symbolic links in one path are limited in total (40)"]
  applications: ["Following open and read","Virtual file systems such as procfs and sysfs","Debugging permission and mount problems"]
relationships:
  file-system: { note: "Directories, inodes and blocks" }
  linux-system-call: { note: "How read and open enter the kernel" }
  linux-page-cache: { note: "read_iter for ordinary files is served by the page cache" }
  linux-rcu: { note: "The fast walk runs entirely under RCU" }
  linux-namespaces: { note: "Each process can see different mounts" }
  hash-table: { note: "The dentry cache is one large hash table" }
---

# Quick Insight {#quick-insight level=1}

## What is it?

`read(fd, …)` can read a file on ext4, a pipe, a network connection or contents conjured up in `/proc`. What makes them all look alike is the **virtual file system** (VFS).

## Four main characters

| Structure | Represents | Example |
| --- | --- | --- |
| [`super_block`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs/super_types.h#L142) | One mounted file system | The ext4 mounted on `/` |
| [`inode`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L765) | A file itself: size, permissions, data location | Inode 131 |
| [`dentry`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/dcache.h#L93) | A name in a directory, pointing to an inode | `etc` |
| [`file`](https://elixir.bootlin.com/linux/v7.4/source/include/linux/fs.h#L1260) | One opening: current position and mode | File descriptor 3 |

One file can have several names (hard links) and can be opened many times, each with its own position. Names, files and openings must therefore be separate.

# Intuition {#intuition level=2}

## An everyday analogy

Think of power sockets in different countries. The VFS is a socket of one standard shape and each file system is an adapter: the wiring inside differs, but the outside looks the same.

Finding a path is like finding someone by address: get to the country, ask where the city is, get there and ask for the district. At each step you must be allowed in.

## The dentry cache

If every step read the disk, opening one file would mean several waits. The kernel keeps names it has looked up in the **dentry cache** (dcache), a large hash table keyed by "parent directory + name".

It also remembers names that do not exist, as **negative dentries**. Compilers often search a dozen directories for one header; thanks to these, the second search need not ask the disk.

# How It Works {#how-it-works level=3}

## Opening: a path becomes a file

The three attempts in [`do_file_open`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L5046) sum up the whole design:

```c
/* fs/namei.c:5046 · Linux v7.4 · GPL-2.0 */
	filp = path_openat(&nd, op, flags | LOOKUP_RCU);
	if (unlikely(filp == ERR_PTR(-ECHILD)))
		filp = path_openat(&nd, op, flags);
	if (unlikely(filp == ERR_PTR(-ESTALE)))
		filp = path_openat(&nd, op, flags | LOOKUP_REVAL);
```

1. **RCU walk**: no locks at all and no counters changed.
2. If something changed on the way, it returns `-ECHILD` → start again with a **reference-counted walk**.
3. If a network file system's data is stale, it returns `-ESTALE` → force revalidation and try once more.

Each attempt uses [`link_path_walk`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L2589) to process one component at a time: check permission on the directory, hash the name, then hand over to [`walk_component`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L2276):

- Ask the cache first ([`lookup_fast`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L1854)).
- Only if absent, call the file system's `lookup` ([`lookup_slow`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L1940)).
- Cross over at mount points, and continue with the contents of symbolic links.

## Reading: find the right function

[`vfs_read`](https://elixir.bootlin.com/linux/v7.4/source/fs/read_write.c#L534) checks permission and range, then function pointers decide where to go:

```c
/* fs/read_write.c:534 · Linux v7.4 · GPL-2.0 */
	if (file->f_op->read)
		ret = file->f_op->read(file, buf, count, pos);
	else if (file->f_op->read_iter)
		ret = new_sync_read(file, buf, count, pos);
	else
		ret = -EINVAL;
```

ext4 fills in its own functions in [`ext4_file_operations`](https://elixir.bootlin.com/linux/v7.4/source/fs/ext4/file.c#L1060). For ordinary files the path usually ends in the [[linux-page-cache|page cache]].

# Deep Dive {#deep-dive level=4}

## Why a lock-free walk?

Every process opening a file passes through `/`. Incrementing and decrementing its reference count each time would make all processors fight for one cache line, getting slower with more cores.

The RCU walk writes no shared data. How does it know that what it read did not change midway? Every dentry has a **sequence number**, `d_seq`:

1. Note the number before reading.
2. Read the name, parent and inode.
3. Look at the number again; if it differs someone made a change, so give up and retry.

`read_seqcount_retry` in `lookup_fast` is step 3. Renames and deletions change the number, but they are far rarer than lookups, so the walk almost always succeeds first time.

## Correctness: never reaching a path that did not exist

If someone moves a directory during the walk, the check invalidates the whole lookup rather than returning something half old and half new. At the end, [`try_to_unlazy`](https://elixir.bootlin.com/linux/v7.4/source/fs/namei.c#L946) takes real reference counts and verifies once more before leaving the RCU section.

## Cost

For a path with $k$ components, a fully cached lookup needs $k$ hash lookups of expected $O(1)$ time plus reading the characters. Without the cache each component may need one or more disk reads.

## Executables, devices and virtual files

- `/proc` has no contents on disk; functions generate them when read.
- When a device node is opened, the kernel switches to the driver's `file_operations` by device number.
- overlayfs stacks several directories into one, which is what container images rely on.

# Implementation {#implementation level=5}

## Simulating path lookup

Directories are dictionaries and strings stand for symbolic links. The result is what was found and how many times the disk was asked; `cache` can be reused between calls:

```python
MAXSYMLINKS = 40

def lookup(root, path, cache):
    """Return [result, number of disk queries]"""
    here, todo, links, disk = ("",), path.split("/")[::-1], 0, 0
    node = {(): None}
    def get(full):
        nonlocal disk
        if full not in cache:                    # lookup_slow
            disk += 1
            d = root
            for name in full[1:]:
                d = d.get(name) if isinstance(d, dict) else None
            cache[full] = d                      # remember misses too: a negative dentry
        return cache[full]
    cache.setdefault(("",), root)
    while todo:
        name = todo.pop()
        if name in ("", "."):
            continue
        if name == "..":
            here = here[:-1] or ("",)
            continue
        if not isinstance(cache[here], dict):
            return ["ENOTDIR", disk]
        found = get(here + (name,))
        if found is None:
            return ["ENOENT", disk]
        if isinstance(found, str):               # symlink: continue with its contents
            links += 1
            if links > MAXSYMLINKS:
                return ["ELOOP", disk]
            if found.startswith("/"):
                here = ("",)
            todo += found.split("/")[::-1]
        else:
            here += (name,)
    return ["/".join(here) or "/", disk]
```

```javascript
const MAXSYMLINKS = 40

// Return [result, number of disk queries]
function lookup(root, path, cache) {
  let here = [], links = 0, disk = 0
  const todo = path.split('/').reverse()
  const key = (parts) => '/' + parts.join('/')
  const get = (full) => {
    if (!cache.has(key(full))) {                 // lookup_slow
      disk++
      let d = root
      for (const name of full) d = d && typeof d === 'object' && Object.hasOwn(d, name) ? d[name] : null
      cache.set(key(full), d)                    // remember misses too: a negative dentry
    }
    return cache.get(key(full))
  }
  cache.set('/', root)
  while (todo.length) {
    const name = todo.pop()
    if (name === '' || name === '.') continue
    if (name === '..') { here = here.slice(0, -1); continue }
    if (typeof cache.get(key(here)) !== 'object') return ['ENOTDIR', disk]
    const found = get([...here, name])
    if (found === null) return ['ENOENT', disk]
    if (typeof found === 'string') {             // symlink: continue with its contents
      if (++links > MAXSYMLINKS) return ['ELOOP', disk]
      if (found.startsWith('/')) here = []
      todo.push(...found.split('/').reverse())
    } else {
      here = [...here, name]
    }
  }
  return [key(here), disk]
}
```

The second lookup of the same path asks the disk 0 times.

## Common mistakes

1. **Checking with `access()` before `open()`.** The path may be replaced between the two lookups. Open directly and handle the error.
2. **Expecting space back as soon as a file is deleted.** The inode lives on while anyone has it open.
3. **Ignoring errors from `close()` and `fsync()`.** Write errors may be reported only then.

# Beyond {#beyond level=6}

## Observing

- `/proc/<pid>/fd`: every file a process has open.
- `strace -e trace=file program`: every path lookup.
- `/proc/sys/fs/dentry-state`: the size of the dentry cache.

## What to read next

- After `read_iter`: [[linux-page-cache|the page cache and readahead]].
- Giving each container a different `/`: [[linux-namespaces|namespaces]].
